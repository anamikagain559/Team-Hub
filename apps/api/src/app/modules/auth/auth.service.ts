import { OrgRole, SubscriptionPlan, User, WorkspaceRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import config from '../../../config';
import { jwtHelpers } from '../../helper/jwtHelpers';
import prisma from '../../shared/prisma';
import { AppError } from '../../shared/AppError';
import { Secret } from 'jsonwebtoken';
import { InvitationService } from '../invitation/invitation.service';

const syncPendingInvitations = async (userId: string, email: string) => {
  try {
    const pendingInvites = await prisma.invitation.findMany({
      where: {
        email: email.toLowerCase().trim(),
        status: 'PENDING',
        expiresAt: { gt: new Date() },
      },
    });
    for (const inv of pendingInvites) {
      await InvitationService.acceptInvitation(inv.token, userId).catch(() => {});
    }
  } catch (err) {
    console.error('[AuthService] Failed to sync pending invitations:', err);
  }
};

const slugify = (text: string) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const registerUser = async (data: any): Promise<any> => {
  const { email, password: rawPassword, name, organizationName, plan } = data;
  const hashedPassword = await bcrypt.hash(rawPassword, 10);

  const user = await prisma.user.create({
    data: {
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      name,
    },
  });

  // Auto-join any pending Organization/Workspace invitations for this email
  await syncPendingInvitations(user.id, user.email);

  let organization = null;

  if (organizationName && organizationName.trim().length >= 2) {
    const cleanOrgName = organizationName.trim();
    const baseSlug = slugify(cleanOrgName) || 'org';
    const existing = await prisma.organization.findUnique({ where: { slug: baseSlug } });
    const slug = existing ? `${baseSlug}-${Math.floor(1000 + Math.random() * 9000)}` : baseSlug;
    const selectedPlan =
      plan && ['FREE', 'PRO', 'ENTERPRISE'].includes(plan)
        ? (plan as SubscriptionPlan)
        : SubscriptionPlan.FREE;

    organization = await prisma.organization.create({
      data: {
        name: cleanOrgName,
        slug,
        plan: selectedPlan,
        members: {
          create: [{ userId: user.id, role: OrgRole.OWNER }],
        },
      },
    });
  }

  const { password, ...userWithoutPassword } = user;
  return {
    ...userWithoutPassword,
    organization,
  };
};

const loginUser = async (payload: any) => {
  const { email, password } = payload;
  const isUserExist = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
  });

  if (!isUserExist) {
    throw AppError.unauthorized('User does not exist');
  }

  const isPasswordMatched = await bcrypt.compare(password, isUserExist.password);
  if (!isPasswordMatched) {
    throw AppError.unauthorized('Password does not match');
  }

  // Ensure any pending invitations sent to this email are activated on login
  await syncPendingInvitations(isUserExist.id, isUserExist.email);

  const { id, role } = isUserExist;
  const accessToken = jwtHelpers.generateToken(
    { userId: id, role },
    config.jwt.access_secret as Secret,
    config.jwt.access_expires_in as string
  );

  const refreshToken = jwtHelpers.generateToken(
    { userId: id, role },
    config.jwt.refresh_secret as Secret,
    config.jwt.refresh_expires_in as string
  );

  return {
    accessToken,
    refreshToken,
  };
};

const refreshToken = async (token: string) => {
  let verifiedToken = null;
  try {
    verifiedToken = jwtHelpers.verifyToken(
      token,
      config.jwt.refresh_secret as Secret
    );
  } catch (err) {
    throw AppError.unauthorized('Invalid Refresh Token');
  }

  const { userId } = verifiedToken;
  const isUserExist = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!isUserExist) {
    throw AppError.unauthorized('User does not exist');
  }

  const newAccessToken = jwtHelpers.generateToken(
    { userId: isUserExist.id, role: isUserExist.role },
    config.jwt.access_secret as Secret,
    config.jwt.access_expires_in as string
  );

  return {
    accessToken: newAccessToken,
  };
};

export const AuthService = {
  registerUser,
  loginUser,
  refreshToken,
};
