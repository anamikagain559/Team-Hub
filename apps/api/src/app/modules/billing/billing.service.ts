import * as crypto from 'crypto';
import prisma from '../../shared/prisma';
import { OrgRole, SubscriptionPlan } from '@prisma/client';
import { ActivityService } from '../activity/activity.service';

const PLAN_PRICING: Record<string, { amount: number; name: string }> = {
  PRO: { amount: 29, name: 'TeamHub Pro Plan (Monthly)' },
  ENTERPRISE: { amount: 99, name: 'TeamHub Enterprise Plan (Monthly)' },
};

const getClientUrl = () => process.env.CLIENT_URL || 'http://localhost:3000';

const verifyOrgOwner = async (organizationId: string, userId: string) => {
  const member = await prisma.organizationMember.findUnique({
    where: { userId_organizationId: { userId, organizationId } },
  });
  if (!member || member.role !== OrgRole.OWNER) {
    throw new Error('Forbidden: Only the Organization OWNER can manage billing & subscriptions.');
  }
  return member;
};

const createCheckoutSession = async (
  userId: string,
  payload: { organizationId: string; plan: 'PRO' | 'ENTERPRISE' }
) => {
  await verifyOrgOwner(payload.organizationId, userId);

  const org = await prisma.organization.findUnique({
    where: { id: payload.organizationId },
  });
  if (!org) {
    throw new Error('Organization not found');
  }

  const pricing = PLAN_PRICING[payload.plan];
  if (!pricing) {
    throw new Error('Invalid subscription plan selected');
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, name: true },
  });

  const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();

  // 1. Live / Test Stripe Checkout Mode (when STRIPE_SECRET_KEY is configured)
  if (stripeKey && stripeKey.startsWith('sk_')) {
    const params = new URLSearchParams();
    params.append('mode', 'payment');
    params.append(
      'success_url',
      `${getClientUrl()}/dashboard/organization?payment=success&session_id={CHECKOUT_SESSION_ID}`
    );
    params.append('cancel_url', `${getClientUrl()}/dashboard/organization?payment=cancelled`);
    if (user?.email) params.append('customer_email', user.email);
    params.append('line_items[0][price_data][currency]', 'usd');
    params.append('line_items[0][price_data][unit_amount]', String(pricing.amount * 100));
    params.append('line_items[0][price_data][product_data][name]', `${pricing.name} — ${org.name}`);
    params.append('line_items[0][quantity]', '1');
    params.append('metadata[organizationId]', org.id);
    params.append('metadata[plan]', payload.plan);
    params.append('metadata[userId]', userId);

    const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    if (!stripeRes.ok) {
      const errBody = await stripeRes.text();
      console.error('[BillingService] Stripe error:', errBody);
      throw new Error('Failed to initialize Stripe Checkout session. Check STRIPE_SECRET_KEY.');
    }

    const session: any = await stripeRes.json();

    await prisma.payment.create({
      data: {
        organizationId: org.id,
        userId,
        plan: payload.plan as SubscriptionPlan,
        amount: pricing.amount,
        currency: 'USD',
        provider: 'STRIPE',
        sessionId: session.id,
        status: 'PENDING',
      },
    });

    return {
      provider: 'STRIPE',
      sessionId: session.id,
      checkoutUrl: session.url,
    };
  }

  // 2. Built-in Sandbox Payment Gateway Mode (works immediately with zero external keys)
  const sessionId = `cs_sandbox_${crypto.randomBytes(16).toString('hex')}`;

  await prisma.payment.create({
    data: {
      organizationId: org.id,
      userId,
      plan: payload.plan as SubscriptionPlan,
      amount: pricing.amount,
      currency: 'USD',
      provider: 'SANDBOX',
      sessionId,
      status: 'PENDING',
    },
  });

  return {
    provider: 'SANDBOX',
    sessionId,
    checkoutUrl: `${getClientUrl()}/checkout/${sessionId}`,
  };
};

const getCheckoutSession = async (sessionId: string, userId: string) => {
  const payment = await prisma.payment.findUnique({
    where: { sessionId },
    include: {
      organization: { select: { id: true, name: true, slug: true, plan: true } },
      user: { select: { id: true, name: true, email: true } },
    },
  });

  if (!payment) {
    throw new Error('Checkout session not found or expired.');
  }

  if (payment.userId !== userId) {
    await verifyOrgOwner(payment.organizationId, userId);
  }

  return payment;
};

const confirmCheckoutSession = async (
  sessionId: string,
  userId: string,
  paymentMethod?: string
) => {
  const payment = await prisma.payment.findUnique({
    where: { sessionId },
    include: { organization: true },
  });

  if (!payment) {
    throw new Error('Payment session not found.');
  }

  await verifyOrgOwner(payment.organizationId, userId);

  if (payment.status === 'PAID') {
    return { alreadyPaid: true, payment };
  }

  let transactionId = `TXN-${Date.now().toString(36).toUpperCase()}-${crypto
    .randomBytes(3)
    .toString('hex')
    .toUpperCase()}`;
  let methodUsed = paymentMethod || 'CARD_4242';

  // If Stripe provider, verify payment status directly with Stripe API
  if (payment.provider === 'STRIPE') {
    const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (!stripeKey) {
      throw new Error('STRIPE_SECRET_KEY missing on server while verifying payment.');
    }

    const verifyRes = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
      {
        headers: { Authorization: `Bearer ${stripeKey}` },
      }
    );

    if (!verifyRes.ok) {
      throw new Error('Could not verify Stripe Checkout session.');
    }

    const stripeSession: any = await verifyRes.json();
    if (stripeSession.payment_status !== 'paid') {
      throw new Error('Payment has not been completed on Stripe yet.');
    }

    transactionId = stripeSession.payment_intent || stripeSession.id;
    methodUsed = 'STRIPE_CARD';
  }

  const now = new Date();
  const periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30-day cycle

  const updatedPayment = await prisma.payment.update({
    where: { id: payment.id },
    data: {
      status: 'PAID',
      transactionId,
      paymentMethod: methodUsed,
      paidAt: now,
      periodEnd,
    },
  });

  const updatedOrg = await prisma.organization.update({
    where: { id: payment.organizationId },
    data: {
      plan: payment.plan,
      subscriptionEndsAt: periodEnd,
    },
  });

  await ActivityService.logActivity({
    action: 'PLAN_UPGRADED',
    content: `Upgraded "${updatedOrg.name}" to ${payment.plan} Plan ($${payment.amount} paid via ${methodUsed})`,
    actorId: userId,
    organizationId: updatedOrg.id,
  });

  return {
    payment: updatedPayment,
    organization: updatedOrg,
  };
};

const cancelCheckoutSession = async (sessionId: string, userId: string) => {
  const payment = await prisma.payment.findUnique({ where: { sessionId } });
  if (!payment) {
    throw new Error('Payment session not found');
  }
  await verifyOrgOwner(payment.organizationId, userId);

  if (payment.status === 'PENDING') {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'CANCELLED' },
    });
  }

  return { cancelled: true };
};

const downgradeToFree = async (organizationId: string, userId: string) => {
  await verifyOrgOwner(organizationId, userId);

  const updatedOrg = await prisma.organization.update({
    where: { id: organizationId },
    data: {
      plan: SubscriptionPlan.FREE,
      subscriptionEndsAt: null,
    },
  });

  await ActivityService.logActivity({
    action: 'PLAN_DOWNGRADED',
    content: `Downgraded "${updatedOrg.name}" subscription to FREE Plan`,
    actorId: userId,
    organizationId: updatedOrg.id,
  });

  return updatedOrg;
};

const getOrganizationBillingHistory = async (organizationId: string, userId: string) => {
  const member = await prisma.organizationMember.findUnique({
    where: { userId_organizationId: { userId, organizationId } },
  });
  if (!member) {
    throw new Error('Forbidden: You do not belong to this organization');
  }

  return await prisma.payment.findMany({
    where: { organizationId },
    include: {
      user: { select: { name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 25,
  });
};

export const BillingService = {
  createCheckoutSession,
  getCheckoutSession,
  confirmCheckoutSession,
  cancelCheckoutSession,
  downgradeToFree,
  getOrganizationBillingHistory,
};
