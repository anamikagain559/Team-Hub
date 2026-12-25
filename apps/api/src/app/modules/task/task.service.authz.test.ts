import { WorkspaceRole } from '@prisma/client';
import prisma from '../../shared/prisma';
import { TaskService } from './task.service';
import { ActivityService } from '../activity/activity.service';
import { FileUploadHelper } from '../../helper/uploadHelper';

jest.mock('../../shared/prisma', () => ({
  __esModule: true,
  default: {
    actionItem: { findUnique: jest.fn(), create: jest.fn(), update: jest.fn(), delete: jest.fn(), findMany: jest.fn() },
    workspaceMember: { findUnique: jest.fn() },
    project: { findUnique: jest.fn() },
    goal: { findUnique: jest.fn() },
    user: { findUnique: jest.fn() },
    notification: { create: jest.fn() },
    taskComment: { create: jest.fn(), findMany: jest.fn(), findUnique: jest.fn(), delete: jest.fn() },
    taskAttachment: { create: jest.fn(), findUnique: jest.fn(), delete: jest.fn() },
  },
}));
jest.mock('../activity/activity.service', () => ({
  ActivityService: { logActivity: jest.fn() },
}));
jest.mock('../../helper/socketHelper', () => ({
  SocketHelper: { emitToWorkspace: jest.fn() },
}));
jest.mock('../../helper/emailHelper', () => ({
  EmailHelper: {
    sendEmail: jest.fn(),
    getTaskAssignmentTemplate: jest.fn(),
  },
}));
jest.mock('../../helper/uploadHelper', () => ({
  FileUploadHelper: {
    uploadToCloudinary: jest.fn(),
    upload: { single: jest.fn() },
  },
}));

const taskFindUnique = prisma.actionItem.findUnique as jest.Mock;
const taskCreate = prisma.actionItem.create as jest.Mock;
const taskUpdate = prisma.actionItem.update as jest.Mock;
const taskDelete = prisma.actionItem.delete as jest.Mock;
const memberFindUnique = prisma.workspaceMember.findUnique as jest.Mock;
const projectFindUnique = prisma.project.findUnique as jest.Mock;
const taskCommentCreate = prisma.taskComment.create as jest.Mock;
const taskCommentFindMany = prisma.taskComment.findMany as jest.Mock;
const taskCommentFindUnique = prisma.taskComment.findUnique as jest.Mock;
const taskCommentDelete = prisma.taskComment.delete as jest.Mock;
const attachmentFindUnique = prisma.taskAttachment.findUnique as jest.Mock;
const attachmentDelete = prisma.taskAttachment.delete as jest.Mock;

const member = (overrides: any = {}) => ({
  userId: 'u1',
  workspaceId: 'ws1',
  role: WorkspaceRole.MEMBER,
  ...overrides,
});

const outsiderTask = { id: 't1', title: 'Secret task', workspaceId: 'ws1', assigneeId: 'u1' };

describe('TaskService authorization', () => {
  beforeEach(() => {
    (ActivityService.logActivity as jest.Mock).mockResolvedValue(null);
  });

  it('blocks reading a task from a workspace the user does not belong to', async () => {
    taskFindUnique.mockResolvedValue(outsiderTask);
    memberFindUnique.mockResolvedValue(null);

    await expect(TaskService.getTaskById('t1', 'outsider')).rejects.toMatchObject({
      statusCode: 403,
    });
  });

  it('blocks creating a task in another workspace', async () => {
    memberFindUnique.mockResolvedValue(null);

    await expect(
      TaskService.createTask(
        { title: 'Sneaky', workspaceId: 'ws1', assigneeId: 'u1' },
        'outsider'
      )
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(taskCreate).not.toHaveBeenCalled();
  });

  it('blocks assigning a task to a user outside the workspace', async () => {
    memberFindUnique
      .mockResolvedValueOnce(member())
      .mockResolvedValueOnce(null);

    await expect(
      TaskService.createTask(
        { title: 'Task', workspaceId: 'ws1', assigneeId: 'outsider' },
        'u1'
      )
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(taskCreate).not.toHaveBeenCalled();
  });

  it('blocks linking a task to a project from another workspace', async () => {
    memberFindUnique
      .mockResolvedValueOnce(member())
      .mockResolvedValueOnce(member({ userId: 'u2' }));
    projectFindUnique.mockResolvedValue({ workspaceId: 'other-ws' });

    await expect(
      TaskService.createTask(
        { title: 'Task', workspaceId: 'ws1', assigneeId: 'u2', projectId: 'p-other' },
        'u1'
      )
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(taskCreate).not.toHaveBeenCalled();
  });

  it('blocks updating a task from another workspace', async () => {
    taskFindUnique.mockResolvedValue(outsiderTask);
    memberFindUnique.mockResolvedValue(null);

    await expect(
      TaskService.updateTask('t1', { title: 'Hacked' }, 'outsider')
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(taskUpdate).not.toHaveBeenCalled();
  });

  it('blocks reassigning a task to a user outside the workspace', async () => {
    taskFindUnique.mockResolvedValue(outsiderTask);
    memberFindUnique
      .mockResolvedValueOnce(member())
      .mockResolvedValueOnce(null);

    await expect(
      TaskService.updateTask('t1', { assigneeId: 'outsider' }, 'u1')
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(taskUpdate).not.toHaveBeenCalled();
  });

  it('blocks updating task status in another workspace', async () => {
    taskFindUnique.mockResolvedValue(outsiderTask);
    memberFindUnique.mockResolvedValue(null);

    await expect(
      TaskService.updateTaskStatus('t1', 'DONE', 'outsider')
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(taskUpdate).not.toHaveBeenCalled();
  });

  it('allows only workspace admins to delete tasks', async () => {
    taskFindUnique.mockResolvedValue(outsiderTask);
    memberFindUnique.mockResolvedValue(member({ role: WorkspaceRole.MEMBER }));

    await expect(TaskService.deleteTask('t1', 'u1')).rejects.toMatchObject({
      statusCode: 403,
    });
    expect(taskDelete).not.toHaveBeenCalled();
  });

  it('blocks task comments from users outside the workspace', async () => {
    taskFindUnique.mockResolvedValue(outsiderTask);
    memberFindUnique.mockResolvedValue(null);

    await expect(
      TaskService.addTaskComment('t1', 'outsider', 'hello')
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(taskCommentCreate).not.toHaveBeenCalled();

    taskFindUnique.mockResolvedValue({ workspaceId: 'ws1' });
    await expect(
      TaskService.getTaskComments('t1', 'outsider')
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(taskCommentFindMany).not.toHaveBeenCalled();
  });

  it('blocks deleting comments across workspaces and by non-owners', async () => {
    taskCommentFindUnique.mockResolvedValue({
      id: 'c1',
      userId: 'owner',
      task: { workspaceId: 'ws1' },
    });
    memberFindUnique.mockResolvedValue(null);

    await expect(
      TaskService.deleteTaskComment('c1', 'outsider')
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(taskCommentDelete).not.toHaveBeenCalled();

    memberFindUnique.mockResolvedValue(member({ userId: 'u2' }));
    await expect(
      TaskService.deleteTaskComment('c1', 'u2')
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(taskCommentDelete).not.toHaveBeenCalled();
  });

  it('blocks task attachments from users outside the workspace', async () => {
    taskFindUnique.mockResolvedValue(outsiderTask);
    memberFindUnique.mockResolvedValue(null);

    await expect(
      TaskService.addTaskAttachment('t1', 'outsider', { originalname: 'x.txt' })
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(FileUploadHelper.uploadToCloudinary).not.toHaveBeenCalled();

    attachmentFindUnique.mockResolvedValue({
      id: 'a1',
      uploadedById: 'u1',
      task: { workspaceId: 'ws1' },
    });
    await expect(
      TaskService.deleteTaskAttachment('a1', 'outsider')
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(attachmentDelete).not.toHaveBeenCalled();
  });

  it('blocks deleting another member attachment unless admin', async () => {
    attachmentFindUnique.mockResolvedValue({
      id: 'a1',
      uploadedById: 'u1',
      task: { workspaceId: 'ws1' },
    });
    memberFindUnique.mockResolvedValue(member({ userId: 'u2' }));

    await expect(
      TaskService.deleteTaskAttachment('a1', 'u2')
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(attachmentDelete).not.toHaveBeenCalled();
  });
});
