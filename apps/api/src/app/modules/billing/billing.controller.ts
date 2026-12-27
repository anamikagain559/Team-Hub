import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../shared/catchAsync';
import sendResponse from '../../shared/sendResponse';
import { BillingService } from './billing.service';

const createCheckoutSession = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  const result = await BillingService.createCheckoutSession(userId as string, req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Checkout session initialized!',
    data: result,
  });
});

const getCheckoutSession = catchAsync(async (req: Request, res: Response) => {
  const { sessionId } = req.params;
  const userId = req.user?.userId;
  const result = await BillingService.getCheckoutSession(sessionId as string, userId as string);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Checkout session fetched!',
    data: result,
  });
});

const confirmCheckoutSession = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  const { sessionId, paymentMethod } = req.body;
  const result = await BillingService.confirmCheckoutSession(
    sessionId,
    userId as string,
    paymentMethod
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Payment successful! Organization plan upgraded.',
    data: result,
  });
});

const cancelCheckoutSession = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  const { sessionId } = req.body;
  const result = await BillingService.cancelCheckoutSession(sessionId, userId as string);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Checkout cancelled.',
    data: result,
  });
});

const downgradeToFree = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  const { organizationId } = req.body;
  const result = await BillingService.downgradeToFree(organizationId, userId as string);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Organization downgraded to FREE plan.',
    data: result,
  });
});

const getOrganizationBillingHistory = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  const { organizationId } = req.params;
  const result = await BillingService.getOrganizationBillingHistory(
    organizationId as string,
    userId as string
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Billing history fetched successfully!',
    data: result,
  });
});

export const BillingController = {
  createCheckoutSession,
  getCheckoutSession,
  confirmCheckoutSession,
  cancelCheckoutSession,
  downgradeToFree,
  getOrganizationBillingHistory,
};
