import express from 'express';
import auth from '../../middlewares/auth';
import workspaceAuth from '../../middlewares/workspaceAuth';
import validateRequest from '../../middlewares/validateRequest';
import { ProjectController } from './project.controller';
import { ProjectValidation } from './project.validation';

const router = express.Router();

router.post(
  '/',
  auth(),
  validateRequest(ProjectValidation.create),
  workspaceAuth('ADMIN'),
  ProjectController.createProject
);

router.get(
  '/workspace/:workspaceId',
  auth(),
  workspaceAuth(),
  ProjectController.getWorkspaceProjects
);

router.get('/:projectId', auth(), ProjectController.getProjectById);

router.patch(
  '/:projectId',
  auth(),
  validateRequest(ProjectValidation.update),
  ProjectController.updateProject
);

router.delete('/:projectId', auth(), ProjectController.deleteProject);

export const ProjectRoutes = router;
