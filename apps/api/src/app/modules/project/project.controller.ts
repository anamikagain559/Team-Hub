import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../shared/catchAsync';
import sendResponse from '../../shared/sendResponse';
import { ProjectService } from './project.service';

const createProject = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  const result = await ProjectService.createProject(userId as string, req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Project created successfully!',
    data: result,
  });
});

const getWorkspaceProjects = catchAsync(async (req: Request, res: Response) => {
  const { workspaceId } = req.params;
  const result = await ProjectService.getWorkspaceProjects(workspaceId as string);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Projects fetched successfully!',
    data: result,
  });
});

const getProjectById = catchAsync(async (req: Request, res: Response) => {
  const { projectId } = req.params;
  const userId = req.user?.userId;
  const result = await ProjectService.getProjectById(projectId as string, userId as string);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Project details fetched successfully!',
    data: result,
  });
});

const updateProject = catchAsync(async (req: Request, res: Response) => {
  const { projectId } = req.params;
  const userId = req.user?.userId;
  const result = await ProjectService.updateProject(
    projectId as string,
    userId as string,
    req.body
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Project updated successfully!',
    data: result,
  });
});

const deleteProject = catchAsync(async (req: Request, res: Response) => {
  const { projectId } = req.params;
  const userId = req.user?.userId;
  const result = await ProjectService.deleteProject(projectId as string, userId as string);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Project deleted successfully!',
    data: result,
  });
});

export const ProjectController = {
  createProject,
  getWorkspaceProjects,
  getProjectById,
  updateProject,
  deleteProject,
};
