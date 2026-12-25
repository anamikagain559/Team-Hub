import { WorkspaceRole } from '@prisma/client';
import prisma from '../../shared/prisma';
import { ProjectService } from './project.service';

jest.mock('../../shared/prisma', () => ({
  __esModule: true,
  default: {
    project: { findUnique: jest.fn(), create: jest.fn(), update: jest.fn(), delete: jest.fn() },
    workspace: { findUnique: jest.fn() },
    workspaceMember: { findUnique: jest.fn() },
    user: { findUnique: jest.fn() },
  },
}));
jest.mock('../activity/activity.service', () => ({
  ActivityService: { logActivity: jest.fn().mockResolvedValue(null) },
}));
jest.mock('../../helper/socketHelper', () => ({
  SocketHelper: { emitToWorkspace: jest.fn() },
}));

const projectFindUnique = prisma.project.findUnique as jest.Mock;
const workspaceFindUnique = prisma.workspace.findUnique as jest.Mock;
const memberFindUnique = prisma.workspaceMember.findUnique as jest.Mock;
const projectCreate = prisma.project.create as jest.Mock;
const projectUpdate = prisma.project.update as jest.Mock;

describe('ProjectService authorization', () => {
  it('rejects reading a project from another workspace', async () => {
    projectFindUnique.mockResolvedValue({ id: 'p1', workspaceId: 'ws1' });
    memberFindUnique.mockResolvedValue(null);

    await expect(ProjectService.getProjectById('p1', 'outsider')).rejects.toMatchObject({
      statusCode: 403,
    });
  });

  it('rejects non-admin members creating projects', async () => {
    memberFindUnique.mockResolvedValue({
      userId: 'u1',
      workspaceId: 'ws1',
      role: WorkspaceRole.MEMBER,
    });

    await expect(
      ProjectService.createProject('u1', { name: 'Test', workspaceId: 'ws1' })
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(projectCreate).not.toHaveBeenCalled();
  });

  it('rejects non-admin members updating or deleting projects', async () => {
    projectFindUnique.mockResolvedValue({ id: 'p1', workspaceId: 'ws1' });
    memberFindUnique.mockResolvedValue({
      userId: 'u1',
      workspaceId: 'ws1',
      role: WorkspaceRole.MEMBER,
    });

    await expect(
      ProjectService.updateProject('p1', 'u1', { name: 'Hacked' })
    ).rejects.toMatchObject({ statusCode: 403 });
    await expect(ProjectService.deleteProject('p1', 'u1')).rejects.toMatchObject({
      statusCode: 403,
    });

    expect(projectUpdate).not.toHaveBeenCalled();
    expect((prisma.project.delete as jest.Mock)).not.toHaveBeenCalled();
  });

  it('rejects assigning a project lead from outside the workspace', async () => {
    memberFindUnique
      .mockResolvedValueOnce({ userId: 'u1', workspaceId: 'ws1', role: WorkspaceRole.ADMIN })
      .mockResolvedValueOnce(null);
    projectFindUnique.mockResolvedValue({ id: 'p1', workspaceId: 'ws1' });

    await expect(
      ProjectService.updateProject('p1', 'u1', { leadId: 'outsider' })
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(projectUpdate).not.toHaveBeenCalled();
  });

  it('allows workspace admins to create projects', async () => {
    memberFindUnique
      .mockResolvedValueOnce({ userId: 'u1', workspaceId: 'ws1', role: WorkspaceRole.ADMIN })
      .mockResolvedValueOnce({ userId: 'u1', workspaceId: 'ws1', role: WorkspaceRole.ADMIN });
    workspaceFindUnique.mockResolvedValue({ id: 'ws1', organizationId: 'org1' });
    projectCreate.mockResolvedValue({ id: 'p1', name: 'Test', key: 'TEST', workspaceId: 'ws1' });
    (prisma.user.findUnique as jest.Mock).mockResolvedValue({ name: 'Admin' });

    const result = await ProjectService.createProject('u1', {
      name: 'Test',
      workspaceId: 'ws1',
    });

    expect(result.id).toBe('p1');
    expect(projectCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ workspaceId: 'ws1', leadId: 'u1' }),
      })
    );
  });
});
