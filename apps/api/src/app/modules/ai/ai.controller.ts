import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../shared/catchAsync';
import sendResponse from '../../shared/sendResponse';
import { AiService } from './ai.service';

const generateWorkspaceSummary = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  const { workspaceId } = req.body;

  const result = await AiService.generateWorkspaceSummary(userId as string, workspaceId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'AI workspace insights generated successfully',
    data: result,
  });
});

export const AiController = {
  generateWorkspaceSummary,
};
