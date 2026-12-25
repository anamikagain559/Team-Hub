import { OrgRole, Workspace, WorkspaceRole } from '@prisma/client';
import prisma from '../../shared/prisma';
import { AppError } from '../../shared/AppError';
import { EmailHelper } from '../../helper/emailHelper';
import { InvitationService } from '../invitation/invitation.service';
import { NotificationService } from '../notification/notification.service';

const createWorkspace = async (userId: string, data: any): Promise<Workspace> => {
  // Attaching a workspace to an organization requires org admin/owner access
  if (data.organizationId) {
    const orgMembership = await prisma.organizationMember.findUnique({
      where: {
        userId_organizationId: {
          userId,
          organizationId: data.organizationId,
        },
      },
    });
    if (
      !orgMembership ||
      (orgMembership.role !== OrgRole.OWNER && orgMembership.role !== OrgRole.ADMIN)
    ) {
      throw AppError.forbidden('Only organization owners or admins can create workspaces');
    }
  }

  const workspace = await prisma.workspace.create({
    data: {
      name: data.name,
      ...(data.slug !== undefined ? { slug: data.slug } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.accentColor !== undefined ? { accentColor: data.accentColor } : {}),
      ...(data.organizationId ? { organizationId: data.organizationId } : {}),
      members: {
        create: [
          {
            userId,
            role: WorkspaceRole.ADMIN,
          },
        ],
      },
    },
  });

  return {
    ...workspace,
    currentUserRole: WorkspaceRole.ADMIN,
  } as any;
};

const getMyWorkspaces = async (userId: string, organizationId?: string) => {
  const result = await prisma.workspaceMember.findMany({
    where: {
      userId,
      ...(organizationId ? { workspace: { organizationId } } : {}),
    },
    include: {
      workspace: {
        include: {
          organization: {
            select: { id: true, name: true, slug: true, plan: true },
          },
          _count: {
            select: { projects: true, actionItems: true },
          },
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  avatar: true,
                },
              },
            },
          },
        },
      },
    },
  });
  return result.map((m: any) => ({
    ...m.workspace,
    currentUserRole: m.role,
  }));
};

const inviteMember = async (workspaceId: string, email: string, role: WorkspaceRole = WorkspaceRole.MEMBER, inviterId?: string) => {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  // Fetch workspace and inviter details for email
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId }
  });

  if (!workspace) {
    throw AppError.notFound('Workspace not found');
  }

  const inviter = inviterId ? await prisma.user.findUnique({
    where: { id: inviterId }
  }) : null;

  // If user does NOT exist yet, create a token-based invitation link & send email
  if (!user) {
    return await InvitationService.createOrSendInvitation({
      email: normalizedEmail,
      workspaceId,
      organizationId: workspace.organizationId || undefined,
      role,
      invitedById: inviterId || '',
      targetName: workspace.name,
      inviterName: inviter?.name || 'A TeamHub Admin',
    });
  }

  const isAlreadyMember = await prisma.workspaceMember.findUnique({
    where: {
      userId_workspaceId: {
        userId: user.id,
        workspaceId,
      },
    },
  });

  if (isAlreadyMember) {
    throw AppError.conflict('User is already a member of this workspace');
  }

  const result = await prisma.workspaceMember.create({
    data: {
      userId: user.id,
      workspaceId,
      role,
    },
  });

  // Ensure user is also added to parent organization if applicable
  if (workspace.organizationId) {
    await prisma.organizationMember.upsert({
      where: {
        userId_organizationId: {
          userId: user.id,
          organizationId: workspace.organizationId,
        },
      },
      update: {},
      create: {
        userId: user.id,
        organizationId: workspace.organizationId,
        role: 'MEMBER',
      },
    });
  }

  // Real-time in-app notification + Socket.io
  await NotificationService.createNotification({
    userId: user.id,
    type: 'INVITATION',
    content: `${inviter?.name || 'An Admin'} invited you to join "${workspace.name}"`,
  }).catch((e) => console.error('Failed to create invite notification:', e));

  // Send Email Notification
  try {
    const emailTemplate = EmailHelper.getInvitationTemplate(
      workspace.name,
      inviter?.name || 'Someone'
    );
    await EmailHelper.sendEmail(
      normalizedEmail,
      `You've been invited to ${workspace.name} on TeamHub`,
      emailTemplate
    );
  } catch (error) {
    console.error('Failed to send invitation email:', error);
  }

  return result;
};

const getWorkspaceMembers = async (workspaceId: string) => {
  const result = await prisma.workspaceMember.findMany({
    where: { workspaceId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          avatar: true,
        },
      },
    },
  });
  return result;
};

export const WorkspaceService = {
  createWorkspace,
  getMyWorkspaces,
  inviteMember,
  getWorkspaceMembers,
  updateMemberRole: async (workspaceId: string, memberId: string, role: WorkspaceRole) => {
    const target = await prisma.workspaceMember.findUnique({ where: { id: memberId } });
    if (!target || target.workspaceId !== workspaceId) {
      throw AppError.notFound('Workspace member not found');
    }

    if (target.role === WorkspaceRole.ADMIN && role !== WorkspaceRole.ADMIN) {
      const adminCount = await prisma.workspaceMember.count({
        where: { workspaceId, role: WorkspaceRole.ADMIN },
      });
      if (adminCount <= 1) {
        throw AppError.badRequest('Cannot demote the last workspace admin');
      }
    }

    return await prisma.workspaceMember.update({
      where: { id: memberId },
      data: { role },
    });
  },
  removeMember: async (workspaceId: string, memberId: string) => {
    const target = await prisma.workspaceMember.findUnique({ where: { id: memberId } });
    if (!target || target.workspaceId !== workspaceId) {
      throw AppError.notFound('Workspace member not found');
    }

    if (target.role === WorkspaceRole.ADMIN) {
      const adminCount = await prisma.workspaceMember.count({
        where: { workspaceId, role: WorkspaceRole.ADMIN },
      });
      if (adminCount <= 1) {
        throw AppError.badRequest('Cannot remove the last workspace admin');
      }
    }

    return await prisma.workspaceMember.delete({
      where: { id: memberId },
    });
  },
  updateWorkspace: async (id: string, userId: string, data: any) => {
    const updateData: any = {};
    for (const field of ['name', 'slug', 'description', 'accentColor']) {
      if (data[field] !== undefined) updateData[field] = data[field];
    }

    const workspace = await prisma.workspace.update({
      where: { id },
      data: updateData,
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                avatar: true,
              },
            },
          },
        },
      },
    });

    const member = await prisma.workspaceMember.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId: id,
        },
      },
    });

    return {
      ...workspace,
      currentUserRole: member?.role,
    };
  },
  deleteWorkspace: async (id: string) => {
    console.log(`[Service] START: Manual step-by-step purge for Workspace ID: ${id}`);
    
    // Step 1: Purge Goal children
    try {
      console.log("[Service] Step 1: Purging Activities and Milestones...");
      await prisma.activity.deleteMany({ where: { goal: { workspaceId: id } } });
      await prisma.milestone.deleteMany({ where: { goal: { workspaceId: id } } });
    } catch (e) { console.warn("[Service] Step 1 Failed (skipping):", e); }

    // Step 2: Purge Announcement children
    try {
      console.log("[Service] Step 2: Purging Comments and Reactions...");
      await prisma.comment.deleteMany({ where: { announcement: { workspaceId: id } } });
      await prisma.reaction.deleteMany({ where: { announcement: { workspaceId: id } } });
    } catch (e) { console.warn("[Service] Step 2 Failed (skipping):", e); }

    // Step 3: Purge ActionItems
    try {
      console.log("[Service] Step 3: Purging ActionItems...");
      await prisma.actionItem.deleteMany({ where: { workspaceId: id } });
    } catch (e) { console.warn("[Service] Step 3 Failed (skipping):", e); }

    // Step 4: Purge Announcements
    try {
      console.log("[Service] Step 4: Purging Announcements...");
      await prisma.announcement.deleteMany({ where: { workspaceId: id } });
    } catch (e) { console.warn("[Service] Step 4 Failed (skipping):", e); }

    // Step 5: Purge Goals
    try {
      console.log("[Service] Step 5: Purging Goals...");
      await prisma.goal.deleteMany({ where: { workspaceId: id } });
    } catch (e) { console.warn("[Service] Step 5 Failed (skipping):", e); }

    // Step 6: Purge Workspace Members
    try {
      console.log("[Service] Step 6: Purging Workspace Members...");
      await prisma.workspaceMember.deleteMany({ where: { workspaceId: id } });
    } catch (e) { console.warn("[Service] Step 6 Failed (skipping):", e); }

    // Step 7: Final delete
    try {
      console.log("[Service] Step 7: Finalizing Workspace deletion...");
      const result = await prisma.workspace.delete({ where: { id } });
      console.log("[Service] SUCCESS: Workspace purged.");
      return result;
    } catch (error: any) {
      console.error("[Service] CRITICAL: Final workspace deletion failed!", error);
      throw error;
    }
  },
};
