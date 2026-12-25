import { WorkspaceRole } from '@prisma/client';
import prisma from './prisma';
import { AppError } from './AppError';
import {
  assertUserIsWorkspaceMember,
  assertWorkspaceMember,
  getWorkspaceMembership,
} from './authorization';

jest.mock('./prisma', () => ({
  __esModule: true,
  default: {
    workspaceMember: {
      findUnique: jest.fn(),
    },
  },
}));

const findUnique = prisma.workspaceMember.findUnique as jest.Mock;

describe('authorization helpers', () => {
  it('requires an authenticated userId', async () => {
    await expect(assertWorkspaceMember(undefined, 'ws1')).rejects.toMatchObject({
      name: 'AppError',
      statusCode: 401,
    });
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('requires a workspaceId', async () => {
    await expect(assertWorkspaceMember('user1', undefined)).rejects.toMatchObject({
      name: 'AppError',
      statusCode: 400,
    });
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('rejects non-members with 403', async () => {
    findUnique.mockResolvedValue(null);

    const error = await assertWorkspaceMember('outsider', 'ws1').catch((e) => e);

    expect(error).toBeInstanceOf(AppError);
    expect(error.statusCode).toBe(403);
  });

  it('rejects members without an allowed role', async () => {
    findUnique.mockResolvedValue({ userId: 'user1', workspaceId: 'ws1', role: WorkspaceRole.MEMBER });

    await expect(
      assertWorkspaceMember('user1', 'ws1', [WorkspaceRole.ADMIN])
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('returns the membership for valid members', async () => {
    const membership = { userId: 'user1', workspaceId: 'ws1', role: WorkspaceRole.ADMIN };
    findUnique.mockResolvedValue(membership);

    await expect(
      assertWorkspaceMember('user1', 'ws1', [WorkspaceRole.ADMIN])
    ).resolves.toEqual(membership);
  });

  it('validates referenced users are workspace members', async () => {
    findUnique.mockResolvedValue(null);

    await expect(
      assertUserIsWorkspaceMember('user2', 'ws1', 'Assignee must be a member')
    ).rejects.toMatchObject({ statusCode: 400, message: 'Assignee must be a member' });
  });

  it('exposes getWorkspaceMembership result', async () => {
    findUnique.mockResolvedValue(null);
    await expect(getWorkspaceMembership('user1', 'ws1')).resolves.toBeNull();
  });
});
