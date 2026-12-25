import { WorkspaceMember, WorkspaceRole } from '@prisma/client';
import prisma from './prisma';
import { AppError } from './AppError';

export const getWorkspaceMembership = async (
  userId: string,
  workspaceId: string
): Promise<WorkspaceMember | null> => {
  return prisma.workspaceMember.findUnique({
    where: {
      userId_workspaceId: {
        userId,
        workspaceId,
      },
    },
  });
};

/**
 * Ensures the user is a member of the given workspace (and optionally has one
 * of the allowed roles). Throws an AppError otherwise.
 */
export const assertWorkspaceMember = async (
  userId: string | undefined | null,
  workspaceId: string | undefined | null,
  allowedRoles?: WorkspaceRole[]
): Promise<WorkspaceMember> => {
  if (!userId) {
    throw AppError.unauthorized('You are not authorized');
  }
  if (!workspaceId) {
    throw AppError.badRequest('Workspace ID is required for this action');
  }

  const member = await getWorkspaceMembership(userId, workspaceId);
  if (!member) {
    throw AppError.forbidden('You are not a member of this workspace');
  }
  if (allowedRoles?.length && !allowedRoles.includes(member.role)) {
    throw AppError.forbidden(
      `Forbidden: You need ${allowedRoles.join(' or ')} role in this workspace`
    );
  }

  return member;
};

export const assertUserIsWorkspaceMember = async (
  userId: string,
  workspaceId: string,
  message = 'User is not a member of this workspace'
): Promise<WorkspaceMember> => {
  const membership = await getWorkspaceMembership(userId, workspaceId);
  if (!membership) {
    throw AppError.badRequest(message);
  }
  return membership;
};
