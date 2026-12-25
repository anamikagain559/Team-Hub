import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../shared/catchAsync';
import sendResponse from '../../shared/sendResponse';
import { TaskService } from './task.service';

const createTask = catchAsync(async (req: Request, res: Response) => {
  const assignerId = req.user?.userId;
  const result = await TaskService.createTask(req.body, assignerId as string);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Task created successfully!',
    data: result,
  });
});

const getWorkspaceTasks = catchAsync(async (req: Request, res: Response) => {
  const { workspaceId } = req.params;
  const projectId = req.query.projectId as string | undefined;
  const result = await TaskService.getWorkspaceTasks(workspaceId as string, projectId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Tasks fetched successfully!',
    data: result,
  });
});

const getTaskById = catchAsync(async (req: Request, res: Response) => {
  const { taskId } = req.params;
  const userId = req.user?.userId;
  const result = await TaskService.getTaskById(taskId as string, userId as string);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Task details fetched successfully!',
    data: result,
  });
});

const updateTask = catchAsync(async (req: Request, res: Response) => {
  const { taskId } = req.params;
  const actorId = req.user?.userId;
  const result = await TaskService.updateTask(taskId as string, req.body, actorId as string);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Task updated successfully!',
    data: result,
  });
});

const deleteTask = catchAsync(async (req: Request, res: Response) => {
  const { taskId } = req.params;
  const actorId = req.user?.userId;
  const result = await TaskService.deleteTask(taskId as string, actorId as string);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Task deleted successfully!',
    data: result,
  });
});

const updateTaskStatus = catchAsync(async (req: Request, res: Response) => {
  const { taskId } = req.params;
  const { status } = req.body;
  const actorId = req.user?.userId;
  const result = await TaskService.updateTaskStatus(
    taskId as string,
    status as string,
    actorId as string
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Task status updated successfully!',
    data: result,
  });
});

const addTaskComment = catchAsync(async (req: Request, res: Response) => {
  const { taskId } = req.params;
  const userId = req.user?.userId;
  const { content } = req.body;
  const result = await TaskService.addTaskComment(
    taskId as string,
    userId as string,
    content
  );
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Comment added successfully!',
    data: result,
  });
});

const getTaskComments = catchAsync(async (req: Request, res: Response) => {
  const { taskId } = req.params;
  const userId = req.user?.userId;
  const result = await TaskService.getTaskComments(taskId as string, userId as string);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Comments fetched successfully!',
    data: result,
  });
});

const deleteTaskComment = catchAsync(async (req: Request, res: Response) => {
  const { commentId } = req.params;
  const userId = req.user?.userId;
  const result = await TaskService.deleteTaskComment(commentId as string, userId as string);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Comment deleted successfully!',
    data: result,
  });
});

const addTaskAttachment = catchAsync(async (req: Request, res: Response) => {
  const { taskId } = req.params;
  const userId = req.user?.userId;
  const result = await TaskService.addTaskAttachment(
    taskId as string,
    userId as string,
    (req as any).file
  );
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Attachment uploaded successfully!',
    data: result,
  });
});

const deleteTaskAttachment = catchAsync(async (req: Request, res: Response) => {
  const { attachmentId } = req.params;
  const userId = req.user?.userId;
  const result = await TaskService.deleteTaskAttachment(attachmentId as string, userId as string);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Attachment deleted successfully!',
    data: result,
  });
});

export const TaskController = {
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
