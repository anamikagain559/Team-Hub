import prisma from '../../shared/prisma';
import { SocketHelper } from '../../helper/socketHelper';

interface LogActivityInput {
  action: string;
  content: string;
  actorId?: string;
  organizationId?: string;
  workspaceId?: string;
  projectId?: string;
  taskId?: string;
  goalId?: string;
}

const logActivity = async (payload: LogActivityInput) => {
  try {
    const activity = await prisma.activity.create({
      data: payload,
      include: {
        actor: {
          select: { id: true, name: true, avatar: true, email: true },
        },
        project: {
          select: { id: true, name: true, key: true, color: true },
        },
        task: {
          select: { id: true, title: true, status: true },
        },
      },
    });

    if (payload.workspaceId) {
      SocketHelper.emitToWorkspace(payload.workspaceId, 'new_activity', activity);
    }

    return activity;
  } catch (error) {
    console.error('[ActivityService] Failed to log activity:', error);
    return null;
  }
};

const getWorkspaceActivities = async (
  workspaceId: string,
  filters?: { projectId?: string; taskId?: string; limit?: number }
) => {
  const where: any = { workspaceId };
  if (filters?.projectId) where.projectId = filters.projectId;
  if (filters?.taskId) where.taskId = filters.taskId;

  const limit = filters?.limit ? Math.min(Number(filters.limit), 100) : 50;

  return await prisma.activity.findMany({
    where,
    include: {
      actor: {
        select: { id: true, name: true, avatar: true, email: true },
      },
      project: {
        select: { id: true, name: true, key: true, color: true },
      },
      task: {
        select: { id: true, title: true, status: true },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
};

export const ActivityService = {
  logActivity,
  getWorkspaceActivities,
};
