import { OrgRole, WorkspaceRole } from '@prisma/client';
import prisma from '../../shared/prisma';
import { WorkspaceService } from './workspace.service';

jest.mock('../../shared/prisma', () => ({
  __esModule: true,
  default: {
    workspace: { findUnique: jest.fn(), create: jest.fn(), update: jest.fn(), delete: jest.fn() },
    workspaceMember: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    organizationMember: { findUnique: jest.fn(), upsert: jest.fn() },
    user: { findUnique: jest.fn() },
    activity: { deleteMany: jest.fn() },
    milestone: { deleteMany: jest.fn() },
    comment: { deleteMany: jest.fn() },
    reaction: { deleteMany: jest.fn() },
    actionItem: { deleteMany: jest.fn() },
    announcement: { deleteMany: jest.fn() },
    goal: { deleteMany: jest.fn() },
    project: { deleteMany: jest.fn() },
  },
}));
jest.mock('../../helper/emailHelper', () => ({
  EmailHelper: { sendEmail: jest.fn(), getInvitationTemplate: jest.fn() },
}));
jest.mock('../invitation/invitation.service', () => ({
  InvitationService: { createOrSendInvitation: jest.fn() },
}));
jest.mock('../notification/notification.service', () => ({
  NotificationService: { createNotification: jest.fn() },
}));

const workspaceCreate = prisma.workspace.create as jest.Mock;
const workspaceMemberFindUnique = prisma.workspaceMember.findUnique as jest.Mock;
const workspaceMemberUpdate = prisma.workspaceMember.update as jest.Mock;
const workspaceMemberDelete = prisma.workspaceMember.delete as jest.Mock;
const workspaceMemberCount = prisma.workspaceMember.count as jest.Mock;
const orgMemberFindUnique = prisma.organizationMember.findUnique as jest.Mock;

describe('WorkspaceService authorization', () => {
  it('requires organization admin/owner to create a workspace inside an org', async () => {
    orgMemberFindUnique.mockResolvedValue({
      userId: 'u1',
      organizationId: 'org1',
      role: OrgRole.MEMBER,
    });

    await expect(
      WorkspaceService.createWorkspace('u1', {
        name: 'Sneaky',
        organizationId: 'org1',
      })
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(workspaceCreate).not.toHaveBeenCalled();

    orgMemberFindUnique.mockResolvedValue(null);
    await expect(
      WorkspaceService.createWorkspace('outsider', {
        name: 'Sneaky',
        organizationId: 'org1',
      })
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(workspaceCreate).not.toHaveBeenCalled();
  });

  it('allows organization owners/admins to create a workspace in their org', async () => {
    orgMemberFindUnique.mockResolvedValue({
      userId: 'u1',
      organizationId: 'org1',
      role: OrgRole.ADMIN,
    });
    workspaceCreate.mockResolvedValue({ id: 'ws1', name: 'Team' });

    const result = await WorkspaceService.createWorkspace('u1', {
      name: 'Team',
      organizationId: 'org1',
    });

    expect((result as any).currentUserRole).toBe(WorkspaceRole.ADMIN);
    expect(workspaceCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: 'Team',
          organizationId: 'org1',
        }),
      })
    );
  });

  it('does not let a workspace target a member belonging to another workspace', async () => {
    workspaceMemberFindUnique.mockResolvedValue({
      id: 'm1',
      workspaceId: 'other-ws',
      role: WorkspaceRole.MEMBER,
    });

    await expect(
      WorkspaceService.updateMemberRole('ws1', 'm1', WorkspaceRole.ADMIN)
    ).rejects.toMatchObject({ statusCode: 404 });
    await expect(
      WorkspaceService.removeMember('ws1', 'm1')
    ).rejects.toMatchObject({ statusCode: 404 });

    expect(workspaceMemberUpdate).not.toHaveBeenCalled();
    expect(workspaceMemberDelete).not.toHaveBeenCalled();
  });

  it('prevents demoting or removing the last workspace admin', async () => {
    workspaceMemberFindUnique.mockResolvedValue({
      id: 'm1',
      workspaceId: 'ws1',
      role: WorkspaceRole.ADMIN,
    });
    workspaceMemberCount.mockResolvedValue(1);

    await expect(
      WorkspaceService.updateMemberRole('ws1', 'm1', WorkspaceRole.MEMBER)
    ).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      WorkspaceService.removeMember('ws1', 'm1')
    ).rejects.toMatchObject({ statusCode: 400 });

    expect(workspaceMemberUpdate).not.toHaveBeenCalled();
    expect(workspaceMemberDelete).not.toHaveBeenCalled();
  });
});
