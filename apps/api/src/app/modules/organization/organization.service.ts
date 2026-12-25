import prisma from '../../shared/prisma';
import { AppError } from '../../shared/AppError';
import { OrgRole, SubscriptionPlan, WorkspaceRole } from '@prisma/client';
import { EmailHelper } from '../../helper/emailHelper';
import { ActivityService } from '../activity/activity.service';
import { InvitationService } from '../invitation/invitation.service';
import { NotificationService } from '../notification/notification.service';

const slugify = (text: string) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const createOrganization = async (userId: string, data: any) => {
  const baseSlug = slugify(data.slug || data.name || 'org');
  let slug = baseSlug || 'org';

  const existing = await prisma.organization.findUnique({ where: { slug } });
  if (existing) {
    slug = `${slug}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  const org = await prisma.organization.create({
    data: {
      name: data.name,
      slug,
      description: data.description || null,
      logo: data.logo || null,
      plan: data.plan || SubscriptionPlan.FREE,
      members: {
        create: [{ userId, role: OrgRole.OWNER }],
      },
    },
  });

  const result = {
    ...org,
    currentUserRole: OrgRole.OWNER,
  };

  await ActivityService.logActivity({
    action: 'ORG_CREATED',
    content: `Created organization "${result.name}"`,
    actorId: userId,
    organizationId: result.id,
  });

  return result;
};

const getMyOrganizations = async (userId: string) => {
  const memberships = await prisma.organizationMember.findMany({
    where: { userId },
    include: {
      organization: {
        include: {
          _count: {
            select: {
              members: true,
              workspaces: true,
            },
          },
          workspaces: {
            select: {
              id: true,
              name: true,
              slug: true,
              accentColor: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'asc' },
  });

  return memberships.map((m: any) => ({
    ...m.organization,
    currentUserRole: m.role,
  }));
};

const getOrganizationById = async (organizationId: string, userId: string) => {
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    include: {
      members: {
        include: {
          user: {
            select: { id: true, name: true, email: true, avatar: true },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
      workspaces: {
        include: {
          _count: {
            select: {
              members: true,
              projects: true,
              actionItems: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!org) {
    throw AppError.notFound('Organization not found');
  }

  const membership = org.members.find((m: any) => m.userId === userId);
  if (!membership) {
    throw AppError.forbidden('You are not a member of this organization');
  }
  return {
    ...org,
    currentUserRole: membership.role,
  };
};

const updateOrganization = async (organizationId: string, data: any, actorRole?: string) => {
  if (data.plan !== undefined && actorRole !== OrgRole.OWNER) {
    throw AppError.forbidden('Forbidden: Only the Organization OWNER can change the subscription plan');
  }

  return await prisma.organization.update({
    where: { id: organizationId },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.logo !== undefined ? { logo: data.logo } : {}),
      ...(data.plan !== undefined ? { plan: data.plan } : {}),
    },
  });
};

const inviteOrgMember = async (
  organizationId: string,
  email: string,
  role: OrgRole = OrgRole.MEMBER,
  inviterId?: string,
  actorRole?: string
) => {
  if (role === OrgRole.OWNER && actorRole !== OrgRole.OWNER) {
    throw AppError.forbidden('Forbidden: Only an Organization OWNER can assign OWNER roles');
  }

  const normalizedEmail = email.toLowerCase().trim();
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    include: { _count: { select: { members: true } } },
  });

  if (!org) {
    throw AppError.notFound('Organization not found');
  }

  // Enforce SaaS Free plan member quota
  if (org.plan === SubscriptionPlan.FREE && org._count.members >= 10) {
    throw AppError.forbidden('Free plan limit reached (max 10 members). Upgrade to PRO to invite more members.', 'PLAN_LIMIT_REACHED');
  }

  const inviter = inviterId ? await prisma.user.findUnique({ where: { id: inviterId } }) : null;
  const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

  if (!user) {
    return await InvitationService.createOrSendInvitation({
      email: normalizedEmail,
      organizationId,
      role,
      invitedById: inviterId || '',
      targetName: org.name,
      inviterName: inviter?.name || 'An Organization Admin',
    });
  }

  const existing = await prisma.organizationMember.findUnique({
    where: {
      userId_organizationId: {
        userId: user.id,
        organizationId,
      },
    },
  });

  if (existing) {
    throw AppError.conflict('User is already a member of this organization');
  }

  const member = await prisma.organizationMember.create({
    data: {
      userId: user.id,
      organizationId,
      role,
    },
    include: {
      user: { select: { id: true, name: true, email: true, avatar: true } },
    },
  });

  await NotificationService.createNotification({
    userId: user.id,
    type: 'INVITATION',
    content: `${inviter?.name || 'An Admin'} added you to organization "${org.name}"`,
  }).catch((e) => console.error('Failed to create org notification:', e));

  // Notify via email (best effort)
  try {
    const html = EmailHelper.getInvitationTemplate(org.name, inviter?.name || 'An Admin');
    await EmailHelper.sendEmail(normalizedEmail, `You've been added to ${org.name} on TeamHub`, html);
  } catch (err) {
    console.error('Failed to send org invite email:', err);
  }

  return member;
};

const updateOrgMemberRole = async (
  organizationId: string,
  memberId: string,
  role: OrgRole,
  actorRole?: string
) => {
  const target = await prisma.organizationMember.findUnique({ where: { id: memberId } });
  if (!target || target.organizationId !== organizationId) {
    throw AppError.notFound('Organization member not found in this tenant');
  }
  if ((target.role === OrgRole.OWNER || role === OrgRole.OWNER) && actorRole !== OrgRole.OWNER) {
    throw AppError.forbidden('Forbidden: Only an Organization OWNER can assign or modify OWNER roles');
  }

  if (target.role === OrgRole.OWNER && role !== OrgRole.OWNER) {
    const ownerCount = await prisma.organizationMember.count({
      where: { organizationId, role: OrgRole.OWNER },
    });
    if (ownerCount <= 1) {
      throw AppError.badRequest('Cannot demote the last organization owner');
    }
  }

  return await prisma.organizationMember.update({
    where: { id: memberId },
    data: { role },
    include: {
      user: { select: { id: true, name: true, email: true, avatar: true } },
    },
  });
};

const removeOrgMember = async (organizationId: string, memberId: string, actorRole?: string) => {
  const target = await prisma.organizationMember.findUnique({ where: { id: memberId } });
  if (!target || target.organizationId !== organizationId) {
    throw AppError.notFound('Organization member not found in this tenant');
  }
  if (target.role === OrgRole.OWNER && actorRole !== OrgRole.OWNER) {
    throw AppError.forbidden('Forbidden: Only an Organization OWNER can remove an OWNER');
  }

  if (target.role === OrgRole.OWNER) {
    const ownerCount = await prisma.organizationMember.count({
      where: { organizationId, role: OrgRole.OWNER },
    });
    if (ownerCount <= 1) {
      throw AppError.badRequest('Cannot remove the last organization owner');
    }
  }

  return await prisma.organizationMember.delete({
    where: { id: memberId },
  });
};

const getSuperAdminOverview = async () => {
  const [organizations, totalUsers, totalWorkspaces, totalProjects, recentActivities] =
    await Promise.all([
      prisma.organization.findMany({
        include: {
          members: {
            where: { role: OrgRole.OWNER },
            include: {
              user: { select: { id: true, name: true, email: true, avatar: true } },
            },
            take: 1,
          },
          workspaces: {
            select: {
              id: true,
              name: true,
              _count: { select: { projects: true, members: true } },
            },
          },
          _count: {
            select: { members: true, workspaces: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count(),
      prisma.workspace.count(),
      prisma.project.count(),
      prisma.activity.findMany({
        include: {
          actor: { select: { id: true, name: true, avatar: true, email: true } },
          organization: { select: { id: true, name: true, slug: true } },
          workspace: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ]);

  const PLAN_PRICE: Record<string, number> = {
    FREE: 0,
    PRO: 29,
    ENTERPRISE: 99,
  };

  const planBreakdown = { FREE: 0, PRO: 0, ENTERPRISE: 0 };
  let estimatedMRR = 0;

  const formattedOrgs = organizations.map((org: any) => {
    planBreakdown[org.plan as keyof typeof planBreakdown] =
      (planBreakdown[org.plan as keyof typeof planBreakdown] || 0) + 1;
    estimatedMRR += PLAN_PRICE[org.plan] || 0;

    const projectCount = (org.workspaces || []).reduce(
      (sum: number, ws: any) => sum + (ws._count?.projects || 0),
      0
    );

    return {
      id: org.id,
      name: org.name,
      slug: org.slug,
      description: org.description || '',
      plan: org.plan,
      createdAt: org.createdAt,
      owner: org.members?.[0]?.user || null,
      memberCount: org._count?.members || 0,
      workspaceCount: org._count?.workspaces || 0,
      projectCount,
      workspaces: (org.workspaces || []).map((w: any) => ({
        id: w.id,
        name: w.name,
        projectCount: w._count?.projects || 0,
        memberCount: w._count?.members || 0,
      })),
    };
  });

  return {
    stats: {
      totalOrganizations: organizations.length,
      totalUsers,
      totalWorkspaces,
      totalProjects,
      estimatedMRR,
      planBreakdown,
    },
    organizations: formattedOrgs,
    recentActivities,
  };
};

const adminUpdateOrgPlan = async (organizationId: string, plan: SubscriptionPlan) => {
  return await prisma.organization.update({
    where: { id: organizationId },
    data: { plan },
  });
};

const adminCreateOrganization = async (actorId: string, data: any) => {
  const baseSlug = slugify(data.slug || data.name || 'org') || 'org';
  const existing = await prisma.organization.findUnique({ where: { slug: baseSlug } });
  const slug = existing ? `${baseSlug}-${Math.floor(1000 + Math.random() * 9000)}` : baseSlug;

  let ownerUserId = actorId;
  if (data.ownerEmail && data.ownerEmail.trim()) {
    const ownerUser = await prisma.user.findUnique({
      where: { email: data.ownerEmail.trim() },
    });
    if (!ownerUser) {
      throw AppError.notFound(`No registered user found with email: ${data.ownerEmail}`);
    }
    ownerUserId = ownerUser.id;
  }

  const org = await prisma.organization.create({
    data: {
      name: data.name.trim(),
      slug,
      description: data.description?.trim() || null,
      plan: (data.plan as SubscriptionPlan) || SubscriptionPlan.FREE,
      members: {
        create: [{ userId: ownerUserId, role: OrgRole.OWNER }],
      },
    },
  });

  await ActivityService.logActivity({
    action: 'ORG_CREATED',
    content: `Super Admin created organization "${org.name}" (${org.plan})`,
    actorId,
    organizationId: org.id,
  });

  return org;
};

const adminUpdateOrganization = async (organizationId: string, actorId: string, data: any) => {
  const updated = await prisma.organization.update({
    where: { id: organizationId },
    data: {
      ...(data.name !== undefined ? { name: data.name.trim() } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.plan !== undefined ? { plan: data.plan as SubscriptionPlan } : {}),
    },
  });

  await ActivityService.logActivity({
    action: 'ORG_UPDATED',
    content: `Super Admin updated organization "${updated.name}"`,
    actorId,
    organizationId: updated.id,
  });

  return updated;
};

const adminDeleteOrganization = async (organizationId: string, actorId: string) => {
  const existing = await prisma.organization.findUnique({
    where: { id: organizationId },
    include: { workspaces: { select: { id: true } } },
  });

  if (!existing) {
    throw AppError.notFound('Organization not found');
  }

  const workspaceIds = existing.workspaces.map((w: any) => w.id);

  // Cleanly remove child workspaces & their items if present, then delete org
  if (workspaceIds.length > 0) {
    await prisma.activity.deleteMany({ where: { workspaceId: { in: workspaceIds } } });
    await prisma.actionItem.deleteMany({ where: { workspaceId: { in: workspaceIds } } });
    await prisma.project.deleteMany({ where: { workspaceId: { in: workspaceIds } } });
    await prisma.announcement.deleteMany({ where: { workspaceId: { in: workspaceIds } } });
    await prisma.goal.deleteMany({ where: { workspaceId: { in: workspaceIds } } });
    await prisma.workspaceMember.deleteMany({ where: { workspaceId: { in: workspaceIds } } });
    await prisma.workspace.deleteMany({ where: { id: { in: workspaceIds } } });
  }

  await prisma.organization.delete({ where: { id: organizationId } });

  await ActivityService.logActivity({
    action: 'ORG_DELETED',
    content: `Super Admin deleted organization "${existing.name}"`,
    actorId,
  });

  return existing;
};

export const OrganizationService = {
  createOrganization,
  getMyOrganizations,
  getOrganizationById,
  updateOrganization,
  inviteOrgMember,
  updateOrgMemberRole,
  removeOrgMember,
  getSuperAdminOverview,
  adminUpdateOrgPlan,
  adminCreateOrganization,
  adminUpdateOrganization,
  adminDeleteOrganization,
};
