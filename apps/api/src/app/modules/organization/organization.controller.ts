import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../shared/catchAsync';
import sendResponse from '../../shared/sendResponse';
import { OrganizationService } from './organization.service';

const createOrganization = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  const result = await OrganizationService.createOrganization(userId as string, req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Organization created successfully!',
    data: result,
  });
});

const getMyOrganizations = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  const result = await OrganizationService.getMyOrganizations(userId as string);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Organizations fetched successfully!',
    data: result,
  });
});

const getOrganizationById = catchAsync(async (req: Request, res: Response) => {
  const { organizationId } = req.params;
  const userId = req.user?.userId;
  const result = await OrganizationService.getOrganizationById(
    organizationId as string,
    userId as string
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Organization details fetched successfully!',
    data: result,
  });
});

const updateOrganization = catchAsync(async (req: Request, res: Response) => {
  const { organizationId } = req.params;
  const actorRole = req.orgMember?.role;
  const result = await OrganizationService.updateOrganization(
    organizationId as string,
    req.body,
    actorRole
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Organization updated successfully!',
    data: result,
  });
});

const inviteOrgMember = catchAsync(async (req: Request, res: Response) => {
  const { organizationId } = req.params;
  const { email, role } = req.body;
  const inviterId = req.user?.userId;
  const actorRole = req.orgMember?.role;
  const result = await OrganizationService.inviteOrgMember(
    organizationId as string,
    email,
    role,
    inviterId as string,
    actorRole
  );
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Member added to organization successfully!',
    data: result,
  });
});

const updateOrgMemberRole = catchAsync(async (req: Request, res: Response) => {
  const { organizationId, memberId } = req.params;
  const { role } = req.body;
  const actorRole = req.orgMember?.role;
  const result = await OrganizationService.updateOrgMemberRole(
    organizationId as string,
    memberId as string,
    role,
    actorRole
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Member role updated successfully!',
    data: result,
  });
});

const removeOrgMember = catchAsync(async (req: Request, res: Response) => {
  const { organizationId, memberId } = req.params;
  const actorRole = req.orgMember?.role;
  const result = await OrganizationService.removeOrgMember(
    organizationId as string,
    memberId as string,
    actorRole
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Member removed from organization successfully!',
    data: result,
  });
});

const getSuperAdminOverview = catchAsync(async (req: Request, res: Response) => {
  const result = await OrganizationService.getSuperAdminOverview();
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Super Admin SaaS overview fetched successfully!',
    data: result,
  });
});

const adminUpdateOrgPlan = catchAsync(async (req: Request, res: Response) => {
  const { organizationId } = req.params;
  const { plan } = req.body;
  const result = await OrganizationService.adminUpdateOrgPlan(organizationId as string, plan);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Organization plan updated by Super Admin!',
    data: result,
  });
});

const adminCreateOrganization = catchAsync(async (req: Request, res: Response) => {
  const actorId = req.user?.userId;
  const result = await OrganizationService.adminCreateOrganization(actorId as string, req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Organization created by Super Admin!',
    data: result,
  });
});

const adminUpdateOrganization = catchAsync(async (req: Request, res: Response) => {
  const { organizationId } = req.params;
  const actorId = req.user?.userId;
  const result = await OrganizationService.adminUpdateOrganization(
    organizationId as string,
    actorId as string,
    req.body
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Organization updated by Super Admin!',
    data: result,
  });
});

const adminDeleteOrganization = catchAsync(async (req: Request, res: Response) => {
  const { organizationId } = req.params;
  const actorId = req.user?.userId;
  const result = await OrganizationService.adminDeleteOrganization(
    organizationId as string,
    actorId as string
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Organization deleted by Super Admin!',
    data: result,
  });
});

export const OrganizationController = {
  createOrganization,
  getMyOrganizations,
  getOrganizationById,
  updateOrganization,
  inviteOrgMember,
  updateOrgMemberRole,
  removeOrgMember,
  getSuperAdminOverview,
  adminUpdateOrgPlan,
  adminCreateOrganization,
  adminUpdateOrganization,
  adminDeleteOrganization,
};
