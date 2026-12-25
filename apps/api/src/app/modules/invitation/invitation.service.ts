import * as crypto from 'crypto';
import prisma from '../../shared/prisma';
import { AppError } from '../../shared/AppError';
import { EmailHelper } from '../../helper/emailHelper';
import { OrgRole, WorkspaceRole } from '@prisma/client';

const getClientUrl = () => process.env.CLIENT_URL || 'http://localhost:3000';

const createOrSendInvitation = async (params: {
  email: string;
  organizationId?: string;
  workspaceId?: string;
  role: string;
  invitedById: string;
  targetName: string;
  inviterName: string;
}) => {
  const token = crypto.randomBytes(24).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  const invitation = await prisma.invitation.create({
    data: {
      email: params.email.toLowerCase().trim(),
      token,
      organizationId: params.organizationId || null,
      workspaceId: params.workspaceId || null,
      role: params.role || 'MEMBER',
      invitedById: params.invitedById,
      expiresAt,
    },
  });

  const inviteLink = `${getClientUrl()}/invite/accept?token=${token}`;

  try {
    const html = EmailHelper.getInvitationTemplate(
      params.targetName,
      params.inviterName,
      inviteLink
    );
    await EmailHelper.sendEmail(
      params.email,
      `You've been invited to ${params.targetName} on TeamHub`,
      html
    );
  } catch (err) {
    console.error('[InvitationService] Email send failed:', err);
  }

  return {
    invitation,
    inviteLink,
    pendingRegistration: true,
  };
};

const getInvitationDetails = async (token: string) => {
  const invitation = await prisma.invitation.findUnique({ where: { token } });
  if (!invitation) {
    throw AppError.badRequest('Invitation link is invalid.');
  }
  if (invitation.status === 'ACCEPTED') {
    throw AppError.conflict('This invitation has already been accepted.');
  }
  if (invitation.expiresAt < new Date()) {
    throw AppError.gone('This invitation link has expired. Please request a new one.');
  }

  const [workspace, organization, inviter] = await Promise.all([
    invitation.workspaceId
      ? prisma.workspace.findUnique({
          where: { id: invitation.workspaceId },
          select: { id: true, name: true, description: true, accentColor: true },
        })
      : null,
    invitation.organizationId
      ? prisma.organization.findUnique({
          where: { id: invitation.organizationId },
          select: { id: true, name: true, slug: true },
        })
      : null,
    prisma.user.findUnique({
      where: { id: invitation.invitedById },
      select: { name: true, email: true },
    }),
  ]);

  return {
    id: invitation.id,
    email: invitation.email,
    role: invitation.role,
    workspace,
    organization,
    inviter,
    expiresAt: invitation.expiresAt,
  };
};

const acceptInvitation = async (token: string, userId: string) => {
  const invitation = await prisma.invitation.findUnique({ where: { token } });
  if (!invitation) {
    throw AppError.badRequest('Invitation link is invalid.');
  }
  if (invitation.status === 'ACCEPTED') {
    throw AppError.conflict('This invitation has already been accepted.');
  }
  if (invitation.expiresAt < new Date()) {
    throw AppError.gone('This invitation link has expired.');
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });
  if (!user) {
    throw AppError.unauthorized('You are not authorized');
  }
  if (user.email.toLowerCase().trim() !== invitation.email.toLowerCase().trim()) {
    throw AppError.forbidden('This invitation was sent to a different email address.');
  }

  const isWorkspaceInvitation = Boolean(invitation.workspaceId);
  let orgId = invitation.organizationId;

  // If workspace invite, also ensure user belongs to its parent organization if any
  if (invitation.workspaceId) {
    const ws = await prisma.workspace.findUnique({
      where: { id: invitation.workspaceId },
      select: { organizationId: true },
    });
    if (ws?.organizationId && !orgId) {
      orgId = ws.organizationId;
    }

    const existingWsMember = await prisma.workspaceMember.findUnique({
      where: { userId_workspaceId: { userId, workspaceId: invitation.workspaceId } },
    });

    if (!existingWsMember) {
      const wsRole = invitation.role === 'ADMIN' ? WorkspaceRole.ADMIN : WorkspaceRole.MEMBER;
      await prisma.workspaceMember.create({
        data: {
          userId,
          workspaceId: invitation.workspaceId,
          role: wsRole,
        },
      });
    }
  }

  if (orgId) {
    const existingOrgMember = await prisma.organizationMember.findUnique({
      where: { userId_organizationId: { userId, organizationId: orgId } },
    });

    if (!existingOrgMember) {
      // Workspace invitations only convey a workspace role; they must never
      // escalate the user's organization-wide role.
      const orgRole = isWorkspaceInvitation
        ? OrgRole.MEMBER
        : invitation.role === 'OWNER'
        ? OrgRole.OWNER
        : invitation.role === 'ADMIN'
        ? OrgRole.ADMIN
        : OrgRole.MEMBER;
      await prisma.organizationMember.create({
        data: {
          userId,
          organizationId: orgId,
          role: orgRole,
        },
      });
    }
  }

  await prisma.invitation.update({
    where: { id: invitation.id },
    data: { status: 'ACCEPTED' },
  });

  return {
    accepted: true,
    workspaceId: invitation.workspaceId,
    organizationId: orgId,
  };
};

export const InvitationService = {
  createOrSendInvitation,
  getInvitationDetails,
  acceptInvitation,
};
