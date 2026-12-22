import express from 'express';
import auth from '../../middlewares/auth';
import workspaceAuth from '../../middlewares/workspaceAuth';
import { ActivityController } from './activity.controller';

const router = express.Router();

router.get(
  '/workspace/:workspaceId',
  auth(),
  workspaceAuth(),
  ActivityController.getWorkspaceActivities
);

export const ActivityRoutes = router;
