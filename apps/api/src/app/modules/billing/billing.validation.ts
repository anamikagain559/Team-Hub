import { z } from 'zod';

const createCheckout = z.object({
  body: z.object({
    organizationId: z.string().min(1, 'Organization ID is required'),
    plan: z.enum(['PRO', 'ENTERPRISE']),
  }),
});

const confirmPayment = z.object({
  body: z.object({
    sessionId: z.string().min(3, 'Session ID is required'),
    paymentMethod: z.string().optional(),
  }),
});

const cancelPayment = z.object({
  body: z.object({
    sessionId: z.string().min(3, 'Session ID is required'),
  }),
});

const downgradePlan = z.object({
  body: z.object({
    organizationId: z.string().min(1, 'Organization ID is required'),
  }),
});

export const BillingValidation = {
  createCheckout,
  confirmPayment,
  cancelPayment,
  downgradePlan,
};
