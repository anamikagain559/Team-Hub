import prisma from '../../shared/prisma';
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
    throw new Error('Organization not found');
  }

  const membership = org.members.find((m: any) => m.userId === userId);
  return {
    ...org,
    currentUserRole: membership?.role || null,
  };
};

const updateOrganization = async (organizationId: string, data: any, actorRole?: string) => {
  if (data.plan !== undefined) {
    if (actorRole !== OrgRole.OWNER) {
      throw new Error('Forbidden: Only the Organization OWNER can change the subscription plan');
    }
    if (data.plan === SubscriptionPlan.PRO || data.plan === SubscriptionPlan.ENTERPRISE) {
      throw new Error('Payment required: Please upgrade via the Billing Checkout Gateway.');
    }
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
  inviterId?: string
) => {
  const normalizedEmail = email.toLowerCase().trim();
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    include: { _count: { select: { members: true } } },
  });

  if (!org) {
    throw new Error('Organization not found');
  }

  // Enforce SaaS Free plan member quota
  if (org.plan === SubscriptionPlan.FREE && org._count.members >= 10) {
    throw new Error('Free plan limit reached (max 10 members). Upgrade to PRO to invite more members.');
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
    throw new Error('User is already a member of this organization');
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
    throw new Error('Organization member not found in this tenant');
  }
  if ((target.role === OrgRole.OWNER || role === OrgRole.OWNER) && actorRole !== OrgRole.OWNER) {
    throw new Error('Forbidden: Only an Organization OWNER can assign or modify OWNER roles');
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
    throw new Error('Organization member not found in this tenant');
  }
  if (target.role === OrgRole.OWNER && actorRole !== OrgRole.OWNER) {
    throw new Error('Forbidden: Only an Organization OWNER can remove an OWNER');
  }

  return await prisma.organizationMember.delete({
    where: { id: memberId },
  });
};

const getSuperAdminOverview = async () => {
  const [
    organizations,
    totalUsers,
    totalWorkspaces,
    totalProjects,
    recentActivities,
    revenueAgg,
    recentPayments,
  ] = await Promise.all([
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
    prisma.payment.aggregate({
      where: { status: 'PAID' },
      _sum: { amount: true },
    }),
    prisma.payment.findMany({
      where: { status: 'PAID' },
      include: {
        organization: { select: { name: true, slug: true } },
        user: { select: { name: true, email: true } },
      },
      orderBy: { paidAt: 'desc' },
      take: 15,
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
      collectedRevenue: revenueAgg._sum.amount || 0,
      planBreakdown,
    },
    organizations: formattedOrgs,
    recentActivities,
    recentPayments,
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
      throw new Error(`No registered user found with email: ${data.ownerEmail}`);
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
    throw new Error('Organization not found');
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
