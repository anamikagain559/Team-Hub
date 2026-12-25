import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../app';
import prisma from './shared/prisma';

jest.mock('../config', () => ({
  __esModule: true,
  default: {
    env: 'test',
    port: 5000,
    jwt: {
      access_secret: 'test-access-secret',
      access_expires_in: '1h',
      refresh_secret: 'test-refresh-secret',
      refresh_expires_in: '1d',
    },
    cloudinary: {},
  },
}));

jest.mock('./shared/prisma', () => ({
  __esModule: true,
  default: {
    workspaceMember: { findUnique: jest.fn(), findMany: jest.fn() },
    actionItem: { findUnique: jest.fn() },
    goal: { findUnique: jest.fn() },
    announcement: { findUnique: jest.fn() },
  },
}));

const workspaceMemberFindUnique = prisma.workspaceMember.findUnique as jest.Mock;
const workspaceMemberFindMany = prisma.workspaceMember.findMany as jest.Mock;
const actionItemFindUnique = prisma.actionItem.findUnique as jest.Mock;
const goalFindUnique = prisma.goal.findUnique as jest.Mock;
const announcementFindUnique = prisma.announcement.findUnique as jest.Mock;

const tokenFor = (userId: string, role = 'MEMBER') =>
  jwt.sign({ userId, role }, 'test-access-secret', { expiresIn: '1h' });

describe('Route-level authorization integration', () => {
  it('requires authentication for workspace member listing', async () => {
    const res = await request(app).get('/api/v1/workspaces/ws1/members');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('blocks outsiders from listing workspace members', async () => {
    workspaceMemberFindUnique.mockResolvedValue(null);

    const res = await request(app)
      .get('/api/v1/workspaces/ws1/members')
      .set('Authorization', tokenFor('outsider'));

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('allows workspace members to list members', async () => {
    workspaceMemberFindUnique.mockResolvedValue({
      userId: 'u1',
      workspaceId: 'ws1',
      role: 'MEMBER',
    });
    workspaceMemberFindMany.mockResolvedValue([]);

    const res = await request(app)
      .get('/api/v1/workspaces/ws1/members')
      .set('Authorization', tokenFor('u1'));

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual([]);
  });

  it('blocks outsiders from analytics for another workspace', async () => {
    workspaceMemberFindUnique.mockResolvedValue(null);

    const res = await request(app)
      .get('/api/v1/analytics/stats/ws1')
      .set('Authorization', tokenFor('outsider'));

    expect(res.status).toBe(403);
  });

  it('blocks task creation in another workspace at the route middleware', async () => {
    workspaceMemberFindUnique.mockResolvedValue(null);

    const res = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', tokenFor('outsider'))
      .send({
        title: 'Sneaky task',
        workspaceId: '00000000-0000-4000-8000-000000000001',
        assigneeId: '00000000-0000-4000-8000-000000000002',
      });

    expect(res.status).toBe(403);
  });

  it('blocks updating a task from another workspace', async () => {
    actionItemFindUnique.mockResolvedValue({
      id: 't1',
      title: 'Secret task',
      workspaceId: 'ws1',
      assigneeId: 'u1',
    });
    workspaceMemberFindUnique.mockResolvedValue(null);

    const res = await request(app)
      .patch('/api/v1/tasks/t1')
      .set('Authorization', tokenFor('outsider'))
      .send({ title: 'Hacked task' });

    expect(res.status).toBe(403);
  });

  it('blocks updating a goal status from another workspace', async () => {
    goalFindUnique.mockResolvedValue({
      id: 'g1',
      workspaceId: 'ws1',
      ownerId: 'owner',
    });
    workspaceMemberFindUnique.mockResolvedValue(null);

    const res = await request(app)
      .patch('/api/v1/goals/g1/status')
      .set('Authorization', tokenFor('outsider'))
      .send({ status: 'COMPLETED' });

    expect(res.status).toBe(403);
  });

  it('blocks commenting on an announcement from another workspace', async () => {
    announcementFindUnique.mockResolvedValue({
      id: 'a1',
      workspaceId: 'ws1',
      authorId: 'owner',
      title: 'News',
    });
    workspaceMemberFindUnique.mockResolvedValue(null);

    const res = await request(app)
      .post('/api/v1/announcements/a1/comments')
      .set('Authorization', tokenFor('outsider'))
      .send({ content: 'Should not work' });

    expect(res.status).toBe(403);
  });

  it('requires authentication for AI workspace insights', async () => {
    const res = await request(app)
      .post('/api/v1/ai/workspace-summary')
      .send({ workspaceId: 'ws1' });

    expect(res.status).toBe(401);
  });

  it('blocks outsiders from generating AI workspace insights', async () => {
    workspaceMemberFindUnique.mockResolvedValue(null);

    const res = await request(app)
      .post('/api/v1/ai/workspace-summary')
      .set('Authorization', tokenFor('outsider'))
      .send({ workspaceId: 'ws1' });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });
});
