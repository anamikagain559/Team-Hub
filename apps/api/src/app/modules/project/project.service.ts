import prisma from '../../shared/prisma';
import { AppError } from '../../shared/AppError';
import { ActivityService } from '../activity/activity.service';
import { SocketHelper } from '../../helper/socketHelper';

const generateProjectKey = (name: string) => {
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) {
    return words
      .slice(0, 4)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
  }
  return name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'PRJ';
};

const createProject = async (userId: string, data: any) => {
  const key = (data.key || generateProjectKey(data.name)).toUpperCase();
  const workspace = await prisma.workspace.findUnique({
    where: { id: data.workspaceId },
    select: { id: true, organizationId: true },
  });

  if (!workspace) {
    throw AppError.notFound('Workspace not found');
  }

  const project = await prisma.project.create({
    data: {
      name: data.name,
      key,
      description: data.description || null,
      color: data.color || '#6366f1',
      workspaceId: data.workspaceId,
      leadId: data.leadId || userId,
      deadline: data.deadline ? new Date(data.deadline) : null,
    },
    include: {
      lead: { select: { id: true, name: true, avatar: true, email: true } },
      _count: { select: { tasks: true } },
    },
  });

  const actor = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });

  await ActivityService.logActivity({
    action: 'PROJECT_CREATED',
    content: `${actor?.name || 'Someone'} created project board "${project.name}" (${project.key})`,
    actorId: userId,
    organizationId: workspace.organizationId || undefined,
    workspaceId: project.workspaceId,
    projectId: project.id,
  });

  SocketHelper.emitToWorkspace(project.workspaceId, 'project_created', project);
  return project;
};

const getWorkspaceProjects = async (workspaceId: string) => {
  const projects = await prisma.project.findMany({
    where: { workspaceId },
    include: {
      lead: { select: { id: true, name: true, avatar: true, email: true } },
      tasks: {
        select: {
          id: true,
          status: true,
          dueDate: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const now = new Date();

  return projects.map((p: any) => {
    const totalTasks = p.tasks.length;
    const completedTasks = p.tasks.filter(
      (t: any) => t.status === 'DONE' || t.status === 'COMPLETED'
    ).length;
    const overdueTasks = p.tasks.filter(
      (t: any) =>
        t.status !== 'DONE' &&
        t.status !== 'COMPLETED' &&
        t.dueDate &&
        new Date(t.dueDate) < now
    ).length;

    const { tasks, ...projectMeta } = p;
    return {
      ...projectMeta,
      stats: {
        totalTasks,
        completedTasks,
        overdueTasks,
        progress: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
      },
    };
  });
};

const getProjectById = async (projectId: string, userId?: string) => {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      lead: { select: { id: true, name: true, avatar: true, email: true } },
      workspace: {
        select: {
          id: true,
          name: true,
          organizationId: true,
          members: {
            include: {
              user: { select: { id: true, name: true, email: true, avatar: true } },
            },
          },
        },
      },
      tasks: {
        include: {
          assignee: { select: { id: true, name: true, avatar: true, email: true } },
          _count: { select: { comments: true, attachments: true } },
        },
        orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
      },
    },
  });

  if (!project) {
    throw AppError.notFound('Project not found');
  }

  // Enforce strict tenant/workspace access for members
  if (userId) {
    const isMember = project.workspace?.members?.some((m: any) => m.userId === userId);
    if (!isMember) {
      throw AppError.forbidden('Forbidden: You do not have access to this project');
    }
  }

  return project;
};

const updateProject = async (projectId: string, userId: string, data: any) => {
  const existing = await prisma.project.findUnique({ where: { id: projectId } });
  if (!existing) {
    throw AppError.notFound('Project not found');
  }

  const membership = await prisma.workspaceMember.findUnique({
    where: { userId_workspaceId: { userId, workspaceId: existing.workspaceId } },
  });
  if (!membership || membership.role !== 'ADMIN') {
    throw AppError.forbidden('Forbidden: Only Workspace Admins/Managers can update projects');
  }

  const updated = await prisma.project.update({
    where: { id: projectId },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.key !== undefined ? { key: data.key.toUpperCase() } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.color !== undefined ? { color: data.color } : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.leadId !== undefined ? { leadId: data.leadId } : {}),
      ...(data.deadline !== undefined
        ? { deadline: data.deadline ? new Date(data.deadline) : null }
        : {}),
    },
    include: {
      lead: { select: { id: true, name: true, avatar: true, email: true } },
    },
  });

  const actor = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
  await ActivityService.logActivity({
    action: 'PROJECT_UPDATED',
    content: `${actor?.name || 'Someone'} updated project "${updated.name}"`,
    actorId: userId,
    workspaceId: updated.workspaceId,
    projectId: updated.id,
  });

  return updated;
};

const deleteProject = async (projectId: string, userId: string) => {
  const existing = await prisma.project.findUnique({ where: { id: projectId } });
  if (!existing) {
    throw AppError.notFound('Project not found');
  }

  const membership = await prisma.workspaceMember.findUnique({
    where: { userId_workspaceId: { userId, workspaceId: existing.workspaceId } },
  });
  if (!membership || membership.role !== 'ADMIN') {
    throw AppError.forbidden('Forbidden: Only Workspace Admins/Managers can delete projects');
  }

  await prisma.project.delete({ where: { id: projectId } });

  const actor = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
  await ActivityService.logActivity({
    action: 'PROJECT_DELETED',
    content: `${actor?.name || 'Someone'} deleted project "${existing.name}"`,
    actorId: userId,
    workspaceId: existing.workspaceId,
  });

  return existing;
};

export const ProjectService = {
  createProject,
  getWorkspaceProjects,
  getProjectById,
  updateProject,
  deleteProject,
};
