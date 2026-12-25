import { OrgRole, WorkspaceRole } from '@prisma/client';
import prisma from '../../shared/prisma';
import { InvitationService } from './invitation.service';

jest.mock('../../shared/prisma', () => ({
  __esModule: true,
  default: {
    invitation: { findUnique: jest.fn(), update: jest.fn(), create: jest.fn() },
    user: { findUnique: jest.fn() },
    workspace: { findUnique: jest.fn() },
    workspaceMember: { findUnique: jest.fn(), create: jest.fn() },
    organizationMember: { findUnique: jest.fn(), create: jest.fn() },
  },
}));
jest.mock('../../helper/emailHelper', () => ({
  EmailHelper: { sendEmail: jest.fn(), getInvitationTemplate: jest.fn() },
}));

const invitationFindUnique = prisma.invitation.findUnique as jest.Mock;
const invitationUpdate = prisma.invitation.update as jest.Mock;
const userFindUnique = prisma.user.findUnique as jest.Mock;
const workspaceFindUnique = prisma.workspace.findUnique as jest.Mock;
const workspaceMemberFindUnique = prisma.workspaceMember.findUnique as jest.Mock;
const workspaceMemberCreate = prisma.workspaceMember.create as jest.Mock;
const organizationMemberFindUnique = prisma.organizationMember.findUnique as jest.Mock;
const organizationMemberCreate = prisma.organizationMember.create as jest.Mock;

const pendingInvitation = (overrides: any = {}) => ({
  id: 'inv1',
  token: 'tok',
  email: 'invitee@example.com',
  status: 'PENDING',
  expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  organizationId: null,
  workspaceId: null,
  role: 'MEMBER',
  ...overrides,
});

describe('InvitationService security', () => {
  it('rejects invitations accepted by a different email address', async () => {
    invitationFindUnique.mockResolvedValue(pendingInvitation());
    userFindUnique.mockResolvedValue({ email: 'someone-else@example.com' });

    await expect(
      InvitationService.acceptInvitation('tok', 'u2')
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(workspaceMemberCreate).not.toHaveBeenCalled();
    expect(organizationMemberCreate).not.toHaveBeenCalled();
    expect(invitationUpdate).not.toHaveBeenCalled();
  });

  it('rejects expired invitations with 410', async () => {
    invitationFindUnique.mockResolvedValue(
      pendingInvitation({ expiresAt: new Date(Date.now() - 1000) })
    );

    await expect(
      InvitationService.acceptInvitation('tok', 'u1')
    ).rejects.toMatchObject({ statusCode: 410 });
  });

  it('does not grant organization ADMIN from a workspace invitation', async () => {
    invitationFindUnique.mockResolvedValue(
      pendingInvitation({
        workspaceId: 'ws1',
        organizationId: 'org1',
        role: 'ADMIN',
      })
    );
    userFindUnique.mockResolvedValue({ email: 'invitee@example.com' });
    workspaceFindUnique.mockResolvedValue({ organizationId: 'org1' });
    workspaceMemberFindUnique.mockResolvedValue(null);
    organizationMemberFindUnique.mockResolvedValue(null);
    workspaceMemberCreate.mockResolvedValue({});
    organizationMemberCreate.mockResolvedValue({});
    invitationUpdate.mockResolvedValue({});

    await InvitationService.acceptInvitation('tok', 'u1');

    expect(workspaceMemberCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ role: WorkspaceRole.ADMIN }),
      })
    );
    expect(organizationMemberCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ role: OrgRole.MEMBER }),
      })
    );
  });

  it('still grants organization roles from organization invitations', async () => {
    invitationFindUnique.mockResolvedValue(
      pendingInvitation({ organizationId: 'org1', role: 'ADMIN' })
    );
    userFindUnique.mockResolvedValue({ email: 'invitee@example.com' });
    organizationMemberFindUnique.mockResolvedValue(null);
    organizationMemberCreate.mockResolvedValue({});
    invitationUpdate.mockResolvedValue({});

    await InvitationService.acceptInvitation('tok', 'u1');

    expect(organizationMemberCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ role: OrgRole.ADMIN }),
      })
    );
    expect(workspaceMemberCreate).not.toHaveBeenCalled();
  });
});
