import { WorkspaceRole } from '@prisma/client';
import prisma from '../../shared/prisma';
import { GoalService } from './goal.service';

jest.mock('../../shared/prisma', () => ({
  __esModule: true,
  default: {
    goal: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    workspaceMember: { findUnique: jest.fn() },
    milestone: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn(),
    },
    activity: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
    },
    actionItem: { deleteMany: jest.fn() },
  },
}));
jest.mock('../../helper/socketHelper', () => ({
  SocketHelper: { emitToWorkspace: jest.fn() },
}));

const goalFindUnique = prisma.goal.findUnique as jest.Mock;
const goalFindMany = prisma.goal.findMany as jest.Mock;
const goalUpdate = prisma.goal.update as jest.Mock;
const goalDelete = prisma.goal.delete as jest.Mock;
const goalCreate = prisma.goal.create as jest.Mock;
const memberFindUnique = prisma.workspaceMember.findUnique as jest.Mock;
const milestoneFindUnique = prisma.milestone.findUnique as jest.Mock;
const milestoneCreate = prisma.milestone.create as jest.Mock;
const milestoneUpdate = prisma.milestone.update as jest.Mock;
const milestoneDelete = prisma.milestone.delete as jest.Mock;
const activityFindMany = prisma.activity.findMany as jest.Mock;

const member = (overrides: any = {}) => ({
  userId: 'u1',
  workspaceId: 'ws1',
  role: WorkspaceRole.MEMBER,
  ...overrides,
});

const goal = (overrides: any = {}) => ({
  id: 'g1',
  workspaceId: 'ws1',
  ownerId: 'owner',
  ...overrides,
});

describe('GoalService authorization', () => {
  it('blocks listing goals of a workspace the user is not in', async () => {
    memberFindUnique.mockResolvedValue(null);

    await expect(
      GoalService.getWorkspaceGoals('ws1', 'outsider')
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(goalFindMany).not.toHaveBeenCalled();
  });

  it('blocks creating goals in another workspace and for non-admins', async () => {
    memberFindUnique.mockResolvedValueOnce(null);
    await expect(
      GoalService.createGoal('outsider', { title: 'Goal', workspaceId: 'ws1' })
    ).rejects.toMatchObject({ statusCode: 403 });

    memberFindUnique.mockResolvedValueOnce(member());
    await expect(
      GoalService.createGoal('u1', { title: 'Goal', workspaceId: 'ws1' })
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(goalCreate).not.toHaveBeenCalled();
  });

  it('blocks assigning a goal owner from outside the workspace', async () => {
    memberFindUnique
      .mockResolvedValueOnce(member({ role: WorkspaceRole.ADMIN }))
      .mockResolvedValueOnce(null);

    await expect(
      GoalService.createGoal('admin', {
        title: 'Goal',
        workspaceId: 'ws1',
        ownerId: 'outsider',
      })
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(goalCreate).not.toHaveBeenCalled();
  });

  it('blocks updating, deleting, or changing status of another workspace goal', async () => {
    goalFindUnique.mockResolvedValue(goal());
    memberFindUnique.mockResolvedValue(null);

    await expect(
      GoalService.updateGoal('outsider', 'g1', { title: 'Hacked' })
    ).rejects.toMatchObject({ statusCode: 403 });
    await expect(
      GoalService.deleteGoal('outsider', 'g1')
    ).rejects.toMatchObject({ statusCode: 403 });
    await expect(
      GoalService.updateGoalStatus('outsider', 'g1', 'COMPLETED' as any)
    ).rejects.toMatchObject({ statusCode: 403 });

    expect(goalUpdate).not.toHaveBeenCalled();
    expect(goalDelete).not.toHaveBeenCalled();
  });

  it('blocks workspace members who are neither owner nor admin from editing goals', async () => {
    goalFindUnique.mockResolvedValue(goal({ ownerId: 'someone-else' }));
    memberFindUnique.mockResolvedValue(member({ userId: 'u1' }));

    await expect(
      GoalService.updateGoal('u1', 'g1', { title: 'Hacked' })
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(goalUpdate).not.toHaveBeenCalled();
  });

  it('blocks cross-workspace milestone operations', async () => {
    goalFindUnique.mockResolvedValue(goal());
    memberFindUnique.mockResolvedValue(null);

    await expect(
      GoalService.addMilestone('outsider', 'g1', { title: 'Milestone' })
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(milestoneCreate).not.toHaveBeenCalled();

    milestoneFindUnique.mockResolvedValue({
      id: 'm1',
      goalId: 'g1',
      goal: { workspaceId: 'ws1' },
    });
    await expect(
      GoalService.updateMilestone('outsider', 'm1', { progress: 50 })
    ).rejects.toMatchObject({ statusCode: 403 });
    await expect(
      GoalService.deleteMilestone('outsider', 'm1')
    ).rejects.toMatchObject({ statusCode: 403 });

    expect(milestoneUpdate).not.toHaveBeenCalled();
    expect(milestoneDelete).not.toHaveBeenCalled();
  });

  it('blocks reading goal activity from another workspace', async () => {
    goalFindUnique.mockResolvedValue({ workspaceId: 'ws1' });
    memberFindUnique.mockResolvedValue(null);

    await expect(
      GoalService.getGoalActivity('g1', 'outsider')
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(activityFindMany).not.toHaveBeenCalled();
  });
});
