import { OrgRole } from '@prisma/client';
import prisma from '../../shared/prisma';
import { OrganizationService } from './organization.service';

jest.mock('../../shared/prisma', () => ({
  __esModule: true,
  default: {
    organization: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    organizationMember: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    user: { findUnique: jest.fn() },
  },
}));
jest.mock('../../helper/emailHelper', () => ({
  EmailHelper: { sendEmail: jest.fn(), getInvitationTemplate: jest.fn() },
}));
jest.mock('../activity/activity.service', () => ({
  ActivityService: { logActivity: jest.fn() },
}));
jest.mock('../invitation/invitation.service', () => ({
  InvitationService: { createOrSendInvitation: jest.fn() },
}));
jest.mock('../notification/notification.service', () => ({
  NotificationService: { createNotification: jest.fn() },
}));

const orgFindUnique = prisma.organization.findUnique as jest.Mock;
const orgMemberFindUnique = prisma.organizationMember.findUnique as jest.Mock;
const orgMemberUpdate = prisma.organizationMember.update as jest.Mock;
const orgMemberDelete = prisma.organizationMember.delete as jest.Mock;
const orgMemberCount = prisma.organizationMember.count as jest.Mock;
const orgMemberCreate = prisma.organizationMember.create as jest.Mock;

describe('OrganizationService authorization', () => {
  it('rejects non-members reading organization details', async () => {
    orgFindUnique.mockResolvedValue({
      id: 'org1',
      name: 'Acme',
      members: [{ userId: 'owner', role: OrgRole.OWNER }],
      workspaces: [],
    });

    await expect(
      OrganizationService.getOrganizationById('org1', 'outsider')
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('prevents org admins from inviting a new owner', async () => {
    await expect(
      OrganizationService.inviteOrgMember(
        'org1',
        'new@example.com',
        OrgRole.OWNER,
        'admin1',
        OrgRole.ADMIN
      )
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(orgFindUnique).not.toHaveBeenCalled();
    expect(orgMemberCreate).not.toHaveBeenCalled();
  });

  it('rejects modifying or removing members from another organization', async () => {
    orgMemberFindUnique.mockResolvedValue({
      id: 'm1',
      organizationId: 'other-org',
      role: OrgRole.MEMBER,
    });

    await expect(
      OrganizationService.updateOrgMemberRole(
        'org1',
        'm1',
        OrgRole.ADMIN,
        OrgRole.OWNER
      )
    ).rejects.toMatchObject({ statusCode: 404 });
    await expect(
      OrganizationService.removeOrgMember('org1', 'm1', OrgRole.OWNER)
    ).rejects.toMatchObject({ statusCode: 404 });

    expect(orgMemberUpdate).not.toHaveBeenCalled();
    expect(orgMemberDelete).not.toHaveBeenCalled();
  });

  it('prevents demoting or removing the last organization owner', async () => {
    orgMemberFindUnique.mockResolvedValue({
      id: 'm1',
      organizationId: 'org1',
      role: OrgRole.OWNER,
    });
    orgMemberCount.mockResolvedValue(1);

    await expect(
      OrganizationService.updateOrgMemberRole(
        'org1',
        'm1',
        OrgRole.ADMIN,
        OrgRole.OWNER
      )
    ).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      OrganizationService.removeOrgMember('org1', 'm1', OrgRole.OWNER)
    ).rejects.toMatchObject({ statusCode: 400 });

    expect(orgMemberUpdate).not.toHaveBeenCalled();
    expect(orgMemberDelete).not.toHaveBeenCalled();
  });
});
