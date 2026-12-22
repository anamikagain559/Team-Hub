import { GoalStatus } from '@prisma/client';
import prisma from '../../shared/prisma';
import { startOfWeek, endOfWeek, subWeeks, format } from 'date-fns';

const getDashboardStats = async (workspaceId: string) => {
  const now = new Date();
  const weekStart = startOfWeek(now);

  const [
    totalGoals,
    totalProjects,
    allTasks,
    itemsCompletedThisWeek,
    overdueCount,
    recentActivities,
  ] = await Promise.all([
    prisma.goal.count({ where: { workspaceId } }),
    prisma.project.count({ where: { workspaceId } }),
    prisma.actionItem.findMany({
      where: { workspaceId },
      include: {
        assignee: { select: { id: true, name: true, avatar: true } },
        project: { select: { id: true, name: true, key: true, color: true } },
      },
    }),
    prisma.actionItem.count({
      where: {
        workspaceId,
        status: { in: ['DONE', 'COMPLETED'] },
        updatedAt: { gte: weekStart },
      },
    }),
    prisma.actionItem.count({
      where: {
        workspaceId,
        status: { notIn: ['DONE', 'COMPLETED'] },
        dueDate: { lt: now },
      },
    }),
    prisma.activity.findMany({
      where: { workspaceId },
      include: {
        actor: { select: { id: true, name: true, avatar: true } },
        project: { select: { id: true, name: true, key: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
  ]);

  // Task status breakdown
  const statusMap: Record<string, number> = {
    TODO: 0,
    IN_PROGRESS: 0,
    IN_REVIEW: 0,
    DONE: 0,
  };
  allTasks.forEach((t: any) => {
    const normalized = t.status === 'COMPLETED' ? 'DONE' : t.status;
    statusMap[normalized] = (statusMap[normalized] || 0) + 1;
  });

  const taskStatusBreakdown = Object.entries(statusMap).map(([status, count]) => ({
    status: status.replace('_', ' '),
    key: status,
    count,
  }));

  // Team member workload breakdown
  const memberMap: Record<
    string,
    { name: string; total: number; completed: number; inProgress: number }
  > = {};
  allTasks.forEach((t: any) => {
    const name = t.assignee?.name || 'Unassigned';
    if (!memberMap[name]) {
      memberMap[name] = { name, total: 0, completed: 0, inProgress: 0 };
    }
    memberMap[name].total += 1;
    if (t.status === 'DONE' || t.status === 'COMPLETED') {
      memberMap[name].completed += 1;
    } else {
      memberMap[name].inProgress += 1;
    }
  });
  const memberWorkload = Object.values(memberMap);

  // Weekly completion trends (last 4 weeks)
  const chartData = [];
  for (let i = 3; i >= 0; i--) {
    const start = startOfWeek(subWeeks(now, i));
    const end = endOfWeek(subWeeks(now, i));
    const [completedGoals, completedTasks] = await Promise.all([
      prisma.goal.count({
        where: {
          workspaceId,
          status: GoalStatus.COMPLETED,
          updatedAt: { gte: start, lte: end },
        },
      }),
      prisma.actionItem.count({
        where: {
          workspaceId,
          status: { in: ['DONE', 'COMPLETED'] },
          updatedAt: { gte: start, lte: end },
        },
      }),
    ]);
    chartData.push({
      week: format(start, 'MMM dd'),
      completed: completedTasks + completedGoals,
      tasks: completedTasks,
      goals: completedGoals,
    });
  }

  const totalTasks = allTasks.length;
  const completedTasksCount = statusMap.DONE ?? 0;
  const completionRate =
    totalTasks > 0 ? Math.round((completedTasksCount / totalTasks) * 100) : 0;

  return {
    totalGoals,
    totalProjects,
    totalTasks,
    completionRate,
    itemsCompletedThisWeek,
    overdueCount,
    chartData,
    taskStatusBreakdown,
    memberWorkload,
    recentActivities,
  };
};

const getWorkspaceExportData = async (workspaceId: string) => {
  const [projects, goals, actionItems, members] = await Promise.all([
    prisma.project.findMany({
      where: { workspaceId },
      include: { lead: true },
    }),
    prisma.goal.findMany({
      where: { workspaceId },
      include: { owner: true },
    }),
    prisma.actionItem.findMany({
      where: { workspaceId },
      include: { assignee: true, goal: true, project: true },
    }),
    prisma.workspaceMember.findMany({
      where: { workspaceId },
      include: { user: true },
    }),
  ]);

  return { projects, goals, actionItems, members };
};

export const AnalyticsService = {
  getDashboardStats,
  getWorkspaceExportData,
};
