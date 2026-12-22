import express from 'express';
import { UserRole } from '@prisma/client';
import auth from '../../middlewares/auth';
import orgAuth from '../../middlewares/orgAuth';
import validateRequest from '../../middlewares/validateRequest';
import { OrganizationController } from './organization.controller';
import { OrganizationValidation } from './organization.validation';

const router = express.Router();

// Super Admin Platform Routes (Strict UserRole.ADMIN only)
router.get(
  '/admin/overview',
  auth(UserRole.ADMIN),
  OrganizationController.getSuperAdminOverview
);

router.post(
  '/admin',
  auth(UserRole.ADMIN),
  OrganizationController.adminCreateOrganization
);

router.patch(
  '/admin/:organizationId',
  auth(UserRole.ADMIN),
  OrganizationController.adminUpdateOrganization
);

router.patch(
  '/admin/:organizationId/plan',
  auth(UserRole.ADMIN),
  OrganizationController.adminUpdateOrgPlan
);

router.delete(
  '/admin/:organizationId',
  auth(UserRole.ADMIN),
  OrganizationController.adminDeleteOrganization
);

router.post(
  '/',
  auth(),
  validateRequest(OrganizationValidation.create),
  OrganizationController.createOrganization
);

router.get('/', auth(), OrganizationController.getMyOrganizations);

router.get(
  '/:organizationId',
  auth(),
  orgAuth(),
  OrganizationController.getOrganizationById
);

router.patch(
  '/:organizationId',
  auth(),
  orgAuth('OWNER', 'ADMIN'),
  validateRequest(OrganizationValidation.update),
  OrganizationController.updateOrganization
);

router.post(
  '/:organizationId/members',
  auth(),
  orgAuth('OWNER', 'ADMIN'),
  validateRequest(OrganizationValidation.inviteMember),
  OrganizationController.inviteOrgMember
);

router.patch(
  '/:organizationId/members/:memberId',
  auth(),
  orgAuth('OWNER', 'ADMIN'),
  validateRequest(OrganizationValidation.updateMemberRole),
  OrganizationController.updateOrgMemberRole
);

router.delete(
  '/:organizationId/members/:memberId',
  auth(),
  orgAuth('OWNER', 'ADMIN'),
  OrganizationController.removeOrgMember
);

export const OrganizationRoutes = router;
