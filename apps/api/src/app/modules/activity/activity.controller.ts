import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../shared/catchAsync';
import sendResponse from '../../shared/sendResponse';
import { ActivityService } from './activity.service';

const getWorkspaceActivities = catchAsync(async (req: Request, res: Response) => {
  const { workspaceId } = req.params;
  const { projectId, taskId, limit } = req.query;

  const result = await ActivityService.getWorkspaceActivities(workspaceId as string, {
    projectId: projectId as string | undefined,
    taskId: taskId as string | undefined,
    limit: limit ? Number(limit) : undefined,
  });

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Activity logs fetched successfully!',
    data: result,
  });
});

export const ActivityController = {
  getWorkspaceActivities,
};
