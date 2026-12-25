import { ActionItem, WorkspaceRole } from '@prisma/client';
import prisma from '../../shared/prisma';
import { AppError } from '../../shared/AppError';
import { assertUserIsWorkspaceMember, assertWorkspaceMember } from '../../shared/authorization';
import { EmailHelper } from '../../helper/emailHelper';
import { SocketHelper } from '../../helper/socketHelper';
import { ActivityService } from '../activity/activity.service';
import { FileUploadHelper } from '../../helper/uploadHelper';

const createTask = async (data: any, assignerId: string): Promise<ActionItem> => {
  await assertWorkspaceMember(assignerId, data.workspaceId);
  await assertUserIsWorkspaceMember(
    data.assigneeId,
    data.workspaceId,
    'Assignee must be a member of this workspace'
  );

  if (data.projectId) {
    const project = await prisma.project.findUnique({
      where: { id: data.projectId },
      select: { workspaceId: true },
    });
    if (!project || project.workspaceId !== data.workspaceId) {
      throw AppError.badRequest('Project must belong to the same workspace');
    }
  }

  if (data.goalId) {
    const goal = await prisma.goal.findUnique({
      where: { id: data.goalId },
      select: { workspaceId: true },
    });
    if (!goal || goal.workspaceId !== data.workspaceId) {
      throw AppError.badRequest('Goal must belong to the same workspace');
    }
  }

  const assigner = await prisma.user.findUnique({ where: { id: assignerId } });

  const payload: any = {
    title: data.title,
    description: data.description,
    assigneeId: data.assigneeId,
    workspaceId: data.workspaceId,
    dueDate: data.dueDate ? new Date(data.dueDate) : null,
  };
  if (data.goalId !== undefined) payload.goalId = data.goalId || null;
  if (data.projectId !== undefined) payload.projectId = data.projectId || null;
  if (data.priority !== undefined) payload.priority = data.priority;
  if (data.status !== undefined) payload.status = data.status;
  if (data.position !== undefined) payload.position = data.position;

  const result = await prisma.actionItem.create({
    data: payload,
    include: {
      assignee: { select: { id: true, name: true, avatar: true, email: true } },
      goal: { select: { id: true, title: true } },
      project: { select: { id: true, name: true, key: true, color: true } },
      _count: { select: { comments: true, attachments: true } },
    },
  });

  // Log activity
  await ActivityService.logActivity({
    action: 'TASK_CREATED',
    content: `${assigner?.name || 'Someone'} created task "${result.title}" assigned to ${result.assignee?.name || 'a member'}`,
    actorId: assignerId,
    workspaceId: result.workspaceId,
    projectId: result.projectId || undefined,
    taskId: result.id,
  });

  // Notify assignee in DB
  if (result.assigneeId && result.assigneeId !== assignerId) {
    try {
      await prisma.notification.create({
        data: {
          type: 'TASK_ASSIGNED',
          content: `${assigner?.name || 'A teammate'} assigned you to "${result.title}"`,
          userId: result.assigneeId,
        },
      });
    } catch (e) {
      console.warn('Notification insert skipped:', e);
    }
  }

  // Send Email Notification to Assignee
  if (result.assignee?.email) {
    try {
      const emailTemplate = EmailHelper.getTaskAssignmentTemplate(
        assigner?.name || 'A team member',
        result.title,
        result.priority,
        result.dueDate?.toISOString()
      );
      await EmailHelper.sendEmail(
        result.assignee.email,
        `New Task Assigned: ${result.title}`,
        emailTemplate
      );
    } catch (error) {
      console.error('Failed to send task assignment email:', error);
    }
  }

  SocketHelper.emitToWorkspace(result.workspaceId, 'new_task', result);
  return result;
};

const getWorkspaceTasks = async (workspaceId: string, projectId?: string) => {
  const result = await prisma.actionItem.findMany({
    where: {
      workspaceId,
      ...(projectId ? { projectId } : {}),
    },
    include: {
      assignee: { select: { id: true, name: true, avatar: true, email: true } },
      goal: { select: { id: true, title: true } },
      project: { select: { id: true, name: true, key: true, color: true } },
      _count: { select: { comments: true, attachments: true } },
    },
    orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
  });
  return result;
};

const getTaskById = async (taskId: string, userId: string) => {
  const task = await prisma.actionItem.findUnique({
    where: { id: taskId },
    include: {
      assignee: { select: { id: true, name: true, avatar: true, email: true } },
      goal: { select: { id: true, title: true } },
      project: { select: { id: true, name: true, key: true, color: true } },
      comments: {
        include: {
          user: { select: { id: true, name: true, avatar: true, email: true } },
        },
        orderBy: { createdAt: 'asc' },
      },
      attachments: {
        include: {
          uploadedBy: { select: { id: true, name: true, avatar: true } },
        },
        orderBy: { createdAt: 'desc' },
      },
      activities: {
        include: {
          actor: { select: { id: true, name: true, avatar: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
      },
    },
  });

  if (!task) {
    throw AppError.notFound('Task not found');
  }

  await assertWorkspaceMember(userId, task.workspaceId);

  return task;
};

const updateTaskStatus = async (taskId: string, status: string, actorId: string) => {
  const existing = await prisma.actionItem.findUnique({ where: { id: taskId } });
  if (!existing) {
    throw AppError.notFound('Task not found');
  }
  await assertWorkspaceMember(actorId, existing.workspaceId);

  const result = await prisma.actionItem.update({
    where: { id: taskId },
    data: { status },
    include: {
      assignee: { select: { id: true, name: true, avatar: true } },
      project: { select: { id: true, name: true, key: true, color: true } },
      _count: { select: { comments: true, attachments: true } },
    },
  });

  const actor = actorId
    ? await prisma.user.findUnique({ where: { id: actorId }, select: { name: true } })
    : null;

  await ActivityService.logActivity({
    action: status === 'DONE' || status === 'COMPLETED' ? 'TASK_COMPLETED' : 'STATUS_CHANGED',
    content: `${actor?.name || 'Someone'} moved "${result.title}" to ${status.replace('_', ' ')}`,
    actorId,
    workspaceId: result.workspaceId,
    projectId: result.projectId || undefined,
    taskId: result.id,
  });

  SocketHelper.emitToWorkspace(result.workspaceId, 'task_status_updated', {
    taskId,
    status,
    task: result,
  });

  return result;
};

const updateTask = async (taskId: string, data: any, actorId: string) => {
  const existing = await prisma.actionItem.findUnique({ where: { id: taskId } });
  if (!existing) {
    throw AppError.notFound('Task not found');
  }
  await assertWorkspaceMember(actorId, existing.workspaceId);

  if (data.assigneeId !== undefined) {
    await assertUserIsWorkspaceMember(
      data.assigneeId,
      existing.workspaceId,
      'Assignee must be a member of this workspace'
    );
  }

  if (data.projectId) {
    const project = await prisma.project.findUnique({
      where: { id: data.projectId },
      select: { workspaceId: true },
    });
    if (!project || project.workspaceId !== existing.workspaceId) {
      throw AppError.badRequest('Project must belong to the same workspace');
    }
  }

  if (data.goalId) {
    const goal = await prisma.goal.findUnique({
      where: { id: data.goalId },
      select: { workspaceId: true },
    });
    if (!goal || goal.workspaceId !== existing.workspaceId) {
      throw AppError.badRequest('Goal must belong to the same workspace');
    }
  }

  const payload: any = {};
  for (const field of ['title', 'description', 'assigneeId', 'priority', 'status', 'position']) {
    if (data[field] !== undefined) payload[field] = data[field];
  }
  if (data.goalId !== undefined) payload.goalId = data.goalId || null;
  if (data.projectId !== undefined) payload.projectId = data.projectId || null;
  if (data.dueDate !== undefined) {
    payload.dueDate = data.dueDate ? new Date(data.dueDate) : null;
  }

  const result = await prisma.actionItem.update({
    where: { id: taskId },
    data: payload,
    include: {
      assignee: { select: { id: true, name: true, avatar: true, email: true } },
      goal: { select: { id: true, title: true } },
      project: { select: { id: true, name: true, key: true, color: true } },
      _count: { select: { comments: true, attachments: true } },
    },
  });

  const actor = actorId
    ? await prisma.user.findUnique({ where: { id: actorId }, select: { name: true } })
    : null;

  await ActivityService.logActivity({
    action: 'TASK_UPDATED',
    content: `${actor?.name || 'Someone'} updated task "${result.title}"`,
    actorId,
    workspaceId: result.workspaceId,
    projectId: result.projectId || undefined,
    taskId: result.id,
  });

  SocketHelper.emitToWorkspace(result.workspaceId, 'task_updated', result);
  return result;
};

const deleteTask = async (taskId: string, actorId: string) => {
  const existing = await prisma.actionItem.findUnique({ where: { id: taskId } });
  if (!existing) {
    throw AppError.notFound('Task not found');
  }

  await assertWorkspaceMember(actorId, existing.workspaceId, [WorkspaceRole.ADMIN]);

  const result = await prisma.actionItem.delete({
    where: { id: taskId },
  });

  const actor = actorId
    ? await prisma.user.findUnique({ where: { id: actorId }, select: { name: true } })
    : null;

  await ActivityService.logActivity({
    action: 'TASK_DELETED',
    content: `${actor?.name || 'Someone'} deleted task "${existing.title}"`,
    actorId,
    workspaceId: existing.workspaceId,
    projectId: existing.projectId || undefined,
  });

  return result;
};

// --- Task Comments ---
const addTaskComment = async (taskId: string, userId: string, content: string) => {
  const task = await prisma.actionItem.findUnique({ where: { id: taskId } });
  if (!task) {
    throw AppError.notFound('Task not found');
  }
  await assertWorkspaceMember(userId, task.workspaceId);

  const comment = await prisma.taskComment.create({
    data: {
      content,
      taskId,
      userId,
    },
    include: {
      user: { select: { id: true, name: true, avatar: true, email: true } },
    },
  });

  await ActivityService.logActivity({
    action: 'COMMENT_ADDED',
    content: `${comment.user.name} commented on "${task.title}"`,
    actorId: userId,
    workspaceId: task.workspaceId,
    projectId: task.projectId || undefined,
    taskId: task.id,
  });

  if (task.assigneeId && task.assigneeId !== userId) {
    try {
      await prisma.notification.create({
        data: {
          type: 'COMMENT',
          content: `${comment.user.name} commented on "${task.title}"`,
          userId: task.assigneeId,
        },
      });
    } catch (e) {
      console.warn('Comment notification skipped:', e);
    }
  }

  SocketHelper.emitToWorkspace(task.workspaceId, 'task_comment_added', {
    taskId,
    comment,
  });

  return comment;
};

const getTaskComments = async (taskId: string, userId: string) => {
  const task = await prisma.actionItem.findUnique({
    where: { id: taskId },
    select: { workspaceId: true },
  });
  if (!task) {
    throw AppError.notFound('Task not found');
  }
  await assertWorkspaceMember(userId, task.workspaceId);

  return await prisma.taskComment.findMany({
    where: { taskId },
    include: {
      user: { select: { id: true, name: true, avatar: true, email: true } },
    },
    orderBy: { createdAt: 'asc' },
  });
};

const deleteTaskComment = async (commentId: string, userId: string) => {
  const comment = await prisma.taskComment.findUnique({
    where: { id: commentId },
    include: { task: { select: { workspaceId: true } } },
  });
  if (!comment) {
    throw AppError.notFound('Comment not found');
  }
  await assertWorkspaceMember(userId, comment.task.workspaceId);
  if (comment.userId !== userId) {
    throw AppError.forbidden('You can only delete your own comments');
  }
  return await prisma.taskComment.delete({ where: { id: commentId } });
};

// --- Task File Attachments ---
const addTaskAttachment = async (taskId: string, userId: string, file: any) => {
  const task = await prisma.actionItem.findUnique({ where: { id: taskId } });
  if (!task) {
    throw AppError.notFound('Task not found');
  }
  await assertWorkspaceMember(userId, task.workspaceId);

  if (!file) {
    throw AppError.badRequest('No file provided');
  }

  const uploaded = await FileUploadHelper.uploadToCloudinary(file);
  if (!uploaded?.secure_url) {
    throw AppError.badGateway('File upload to Cloudinary failed');
  }

  const attachment = await prisma.taskAttachment.create({
    data: {
      fileName: file.originalname || 'attachment',
      fileUrl: uploaded.secure_url,
      fileType: file.mimetype || 'application/octet-stream',
      fileSize: file.size || null,
      taskId,
      uploadedById: userId,
    },
    include: {
      uploadedBy: { select: { id: true, name: true, avatar: true } },
    },
  });

  await ActivityService.logActivity({
    action: 'FILE_ATTACHED',
    content: `${attachment.uploadedBy.name} attached "${attachment.fileName}" to "${task.title}"`,
    actorId: userId,
    workspaceId: task.workspaceId,
    projectId: task.projectId || undefined,
    taskId: task.id,
  });

  SocketHelper.emitToWorkspace(task.workspaceId, 'task_attachment_added', {
    taskId,
    attachment,
  });

  return attachment;
};

const deleteTaskAttachment = async (attachmentId: string, userId: string) => {
  const attachment = await prisma.taskAttachment.findUnique({
    where: { id: attachmentId },
    include: { task: { select: { workspaceId: true } } },
  });
  if (!attachment) {
    throw AppError.notFound('Attachment not found');
  }

  const member = await assertWorkspaceMember(userId, attachment.task.workspaceId);
  if (attachment.uploadedById !== userId && member.role !== WorkspaceRole.ADMIN) {
    throw AppError.forbidden('You can only delete your own attachments');
  }

  return await prisma.taskAttachment.delete({
    where: { id: attachmentId },
  });
};

export const TaskService = {
  createTask,
  getWorkspaceTasks,
  getTaskById,
  updateTaskStatus,
  updateTask,
  deleteTask,
  addTaskComment,
  getTaskComments,
  deleteTaskComment,
  addTaskAttachment,
  deleteTaskAttachment,
};
