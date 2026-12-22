import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../shared/catchAsync';
import sendResponse from '../../shared/sendResponse';
import { InvitationService } from './invitation.service';

const getInvitationDetails = catchAsync(async (req: Request, res: Response) => {
  const { token } = req.params;
  const result = await InvitationService.getInvitationDetails(token as string);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Invitation details fetched successfully!',
    data: result,
  });
});

const acceptInvitation = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  const { token } = req.body;
  const result = await InvitationService.acceptInvitation(token as string, userId as string);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Invitation accepted! You now have access.',
    data: result,
  });
});

export const InvitationController = {
  getInvitationDetails,
  acceptInvitation,
};
