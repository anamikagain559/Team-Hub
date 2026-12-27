import { Workspace, WorkspaceRole } from '@prisma/client';
import prisma from '../../shared/prisma';
import { EmailHelper } from '../../helper/emailHelper';
import { InvitationService } from '../invitation/invitation.service';
import { NotificationService } from '../notification/notification.service';

const createWorkspace = async (userId: string, data: any): Promise<Workspace> => {
  // Verify user is an Organization OWNER or ADMIN (plain invited Users cannot create workspaces)
  const orgMembership = await prisma.organizationMember.findFirst({
    where: {
      userId,
      ...(data.organizationId ? { organizationId: data.organizationId } : {}),
      role: { in: ['OWNER', 'ADMIN'] },
    },
  });

  if (!orgMembership) {
    throw new Error('Forbidden: Only Organization Owners or Admins can create new workspaces.');
  }

  const workspace = await prisma.workspace.create({
    data: {
      ...data,
      organizationId: data.organizationId || orgMembership.organizationId,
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
    throw new Error('Workspace not found');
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
    throw new Error('User is already a member of this workspace');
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
  updateMemberRole: async (memberId: string, role: WorkspaceRole) => {
    return await prisma.workspaceMember.update({
      where: { id: memberId },
      data: { role },
    });
  },
  removeMember: async (memberId: string) => {
    return await prisma.workspaceMember.delete({
      where: { id: memberId },
    });
  },
  updateWorkspace: async (id: string, userId: string, data: any) => {
    const workspace = await prisma.workspace.update({
      where: { id },
      data,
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
