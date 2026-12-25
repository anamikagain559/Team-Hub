import { Goal, GoalStatus, WorkspaceRole } from '@prisma/client';
import prisma from '../../shared/prisma';
import { AppError } from '../../shared/AppError';
import { assertUserIsWorkspaceMember, assertWorkspaceMember } from '../../shared/authorization';
import { SocketHelper } from '../../helper/socketHelper';

const createGoal = async (userId: string, data: any): Promise<Goal> => {
  await assertWorkspaceMember(userId, data.workspaceId, [WorkspaceRole.ADMIN]);

  const ownerId = data.ownerId || userId;
  if (ownerId !== userId) {
    await assertUserIsWorkspaceMember(ownerId, data.workspaceId, 'Goal owner must be a member of this workspace');
  }

  let dueDate: Date | undefined;
  if (data.dueDate && data.dueDate !== '') {
    const date = new Date(data.dueDate);
    if (!isNaN(date.getTime())) {
      dueDate = date;
    }
  }

  const result = await prisma.goal.create({
    data: {
      title: data.title,
      description: data.description,
      workspaceId: data.workspaceId,
      ownerId,
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(dueDate ? { dueDate } : {}),
    },
    include: {
      owner: {
        select: { id: true, name: true, avatar: true },
      },
      milestones: true,
      activity: true,
    },
  });

  // Track activity
  await prisma.activity.create({
    data: {
      goalId: result.id,
      content: `Goal "${result.title}" created`,
    },
  });

  // Emit Socket Event
  SocketHelper.emitToWorkspace(result.workspaceId, 'new_goal', result);

  return result;
};

const getWorkspaceGoals = async (workspaceId: string, userId: string) => {
  await assertWorkspaceMember(userId, workspaceId);
  const result = await prisma.goal.findMany({
    where: { workspaceId },
    include: {
      milestones: true,
      owner: {
        select: { id: true, name: true, avatar: true },
      },
      activity: {
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
    },
    orderBy: { createdAt: 'desc' },
  });
  return result;
};

const updateGoal = async (userId: string, goalId: string, data: any) => {
  const goal = await prisma.goal.findUnique({
    where: { id: goalId },
  });

  if (!goal) throw AppError.notFound('Goal not found');
  const member = await assertWorkspaceMember(userId, goal.workspaceId);

  if (goal.ownerId !== userId && member.role !== WorkspaceRole.ADMIN) {
    throw AppError.forbidden('You are not authorized to update this goal');
  }

  const updateData: any = {};
  if (data.title !== undefined) updateData.title = data.title;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.status !== undefined) updateData.status = data.status;
  if (data.dueDate !== undefined) {
    if (data.dueDate && data.dueDate !== '') {
      const date = new Date(data.dueDate);
      updateData.dueDate = !isNaN(date.getTime()) ? date : null;
    } else {
      updateData.dueDate = null;
    }
  }

  const result = await prisma.goal.update({
    where: { id: goalId },
    data: updateData,
  });

  await prisma.activity.create({
    data: {
      goalId,
      content: `Goal details updated`,
    },
  });

  return result;
};

const deleteGoal = async (userId: string, goalId: string) => {
  const goal = await prisma.goal.findUnique({
    where: { id: goalId },
  });

  if (!goal) throw AppError.notFound('Goal not found');
  const member = await assertWorkspaceMember(userId, goal.workspaceId);

  if (goal.ownerId !== userId && member.role !== WorkspaceRole.ADMIN) {
    throw AppError.forbidden('You are not authorized to delete this goal');
  }

  await prisma.milestone.deleteMany({ where: { goalId } });
  await prisma.activity.deleteMany({ where: { goalId } });
  await prisma.actionItem.deleteMany({ where: { goalId } });
  
  const result = await prisma.goal.delete({
    where: { id: goalId },
  });
  return result;
};

const updateGoalStatus = async (userId: string, goalId: string, status: GoalStatus) => {
  const goal = await prisma.goal.findUnique({
    where: { id: goalId },
  });

  if (!goal) throw AppError.notFound('Goal not found');
  const member = await assertWorkspaceMember(userId, goal.workspaceId);

  if (goal.ownerId !== userId && member.role !== WorkspaceRole.ADMIN) {
    throw AppError.forbidden('You are not authorized to update this goal status');
  }

  const result = await prisma.goal.update({
    where: { id: goalId },
    data: { status },
  });

  // Track activity
  await prisma.activity.create({
    data: {
      goalId,
      content: `Goal status updated to ${status}`,
    },
  });

  // Emit Socket Event
  SocketHelper.emitToWorkspace(result.workspaceId, 'goal_status_updated', {
    goalId,
    status,
  });

  return result;
};

const addMilestone = async (userId: string, goalId: string, data: any) => {
  const goal = await prisma.goal.findUnique({
    where: { id: goalId },
  });

  if (!goal) throw AppError.notFound('Goal not found');
  await assertWorkspaceMember(userId, goal.workspaceId);

  const result = await prisma.milestone.create({
    data: {
      title: data.title,
      ...(data.progress !== undefined ? { progress: data.progress } : {}),
      goalId,
    },
  });

  await prisma.activity.create({
    data: {
      goalId,
      content: `New milestone added: "${data.title}"`,
    },
  });

  return result;
};

const updateMilestone = async (userId: string, milestoneId: string, data: any) => {
  const milestone = await prisma.milestone.findUnique({
    where: { id: milestoneId },
    include: { goal: true },
  });

  if (!milestone) throw AppError.notFound('Milestone not found');
  await assertWorkspaceMember(userId, milestone.goal.workspaceId);

  const updateData: any = {};
  if (data.title !== undefined) updateData.title = data.title;
  if (data.progress !== undefined) updateData.progress = data.progress;

  const result = await prisma.milestone.update({
    where: { id: milestoneId },
    data: updateData,
  });

  // Smart Activity Logging: If the last activity was also a progress update 
  // for THIS milestone within the last 5 minutes, update it instead of creating new
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
  const lastActivity = await prisma.activity.findFirst({
    where: {
      goalId: result.goalId,
      content: { contains: `Milestone "${result.title}" updated` },
      createdAt: { gte: fiveMinutesAgo }
    },
    orderBy: { createdAt: 'desc' }
  });

  if (lastActivity) {
    await prisma.activity.update({
      where: { id: lastActivity.id },
      data: { 
        content: `Milestone "${result.title}" updated to ${data.progress}%`,
        createdAt: new Date() // Refresh the timestamp
      }
    });
  } else {
    await prisma.activity.create({
      data: {
        goalId: result.goalId,
        content: `Milestone "${result.title}" updated to ${data.progress}%`,
      },
    });
  }

  return result;
};

const deleteMilestone = async (userId: string, milestoneId: string) => {
  const milestone = await prisma.milestone.findUnique({
    where: { id: milestoneId },
    include: { goal: true },
  });

  if (!milestone) throw AppError.notFound('Milestone not found');
  await assertWorkspaceMember(userId, milestone.goal.workspaceId);

  await prisma.activity.create({
    data: {
      goalId: milestone.goalId,
      content: `Milestone "${milestone.title}" deleted`,
    },
  });

  const result = await prisma.milestone.delete({
    where: { id: milestoneId },
  });
  return result;
};

const getGoalActivity = async (goalId: string, userId: string) => {
  const goal = await prisma.goal.findUnique({
    where: { id: goalId },
    select: { workspaceId: true },
  });
  if (!goal) throw AppError.notFound('Goal not found');

  await assertWorkspaceMember(userId, goal.workspaceId);

  const result = await prisma.activity.findMany({
    where: { goalId },
    orderBy: { createdAt: 'desc' },
  });
  return result;
};

export const GoalService = {
  createGoal,
  getWorkspaceGoals,
  updateGoal,
  deleteGoal,
  updateGoalStatus,
  addMilestone,
  updateMilestone,
  deleteMilestone,
  getGoalActivity,
};
