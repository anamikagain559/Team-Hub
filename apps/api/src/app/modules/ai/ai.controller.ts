import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../shared/catchAsync';
import sendResponse from '../../shared/sendResponse';
import { AiService } from './ai.service';

const generateTaskDetails = catchAsync(async (req: Request, res: Response) => {
  const result = await AiService.generateTaskDetails(req.body);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'AI task details generated successfully!',
    data: result,
  });
});

export const AiController = {
  generateTaskDetails,
};
