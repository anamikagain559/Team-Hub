import express from 'express';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { AiController } from './ai.controller';
import { AiValidation } from './ai.validation';

const router = express.Router();

router.post(
  '/generate-task',
  auth(),
  validateRequest(AiValidation.generateTask),
  AiController.generateTaskDetails
);

export const AiRoutes = router;
