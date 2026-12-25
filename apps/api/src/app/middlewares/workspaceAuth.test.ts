import { WorkspaceRole } from '@prisma/client';
import prisma from '../shared/prisma';
import workspaceAuth from './workspaceAuth';

jest.mock('../shared/prisma', () => ({
  __esModule: true,
  default: {
    workspaceMember: {
      findUnique: jest.fn(),
    },
  },
}));

const findUnique = prisma.workspaceMember.findUnique as jest.Mock;

const makeReq = (overrides: any = {}) =>
  ({
    user: { userId: 'user1' },
    params: {},
    body: {},
    query: {},
    ...overrides,
  }) as any;

const makeRes = () => {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('workspaceAuth middleware', () => {
  it('allows a workspace member and attaches membership to the request', async () => {
    const membership = { userId: 'user1', workspaceId: 'ws1', role: WorkspaceRole.MEMBER };
    findUnique.mockResolvedValue(membership);
    const req = makeReq({ params: { workspaceId: 'ws1' } });
    const res = makeRes();
    const next = jest.fn();

    await workspaceAuth()(req, res, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.workspaceMember).toEqual(membership);
  });

  it('rejects cross-workspace access with 403', async () => {
    findUnique.mockResolvedValue(null);
    const req = makeReq({ params: { workspaceId: 'other-ws' } });
    const res = makeRes();
    const next = jest.fn();

    await workspaceAuth()(req, res, next);

    const error = next.mock.calls[0][0];
    expect(error.name).toBe('AppError');
    expect(error.statusCode).toBe(403);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('enforces required workspace roles', async () => {
    findUnique.mockResolvedValue({ userId: 'user1', workspaceId: 'ws1', role: WorkspaceRole.MEMBER });
    const req = makeReq({ body: { workspaceId: 'ws1' } });
    const next = jest.fn();

    await workspaceAuth(WorkspaceRole.ADMIN)(req, makeRes(), next);

    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });
});
