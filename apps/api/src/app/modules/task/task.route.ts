import express from 'express';
import auth from '../../middlewares/auth';
import workspaceAuth from '../../middlewares/workspaceAuth';
import validateRequest from '../../middlewares/validateRequest';
import { FileUploadHelper } from '../../helper/uploadHelper';
import { TaskController } from './task.controller';
import { TaskValidation } from './task.validation';

const router = express.Router();

router.post(
  '/',
  auth(),
  validateRequest(TaskValidation.create),
  workspaceAuth(),
  TaskController.createTask
);

router.get('/detail/:taskId', auth(), TaskController.getTaskById);

router.post(
  '/:taskId/comments',
  auth(),
  validateRequest(TaskValidation.createComment),
  TaskController.addTaskComment
);

router.get('/:taskId/comments', auth(), TaskController.getTaskComments);

router.delete('/comments/:commentId', auth(), TaskController.deleteTaskComment);

router.post(
  '/:taskId/attachments',
  auth(),
  FileUploadHelper.upload.single('file'),
  TaskController.addTaskAttachment
);

router.delete('/attachments/:attachmentId', auth(), TaskController.deleteTaskAttachment);

router.get('/:workspaceId', auth(), workspaceAuth(), TaskController.getWorkspaceTasks);

router.patch(
  '/:taskId',
  auth(),
  validateRequest(TaskValidation.update),
  TaskController.updateTask
);

router.patch(
  '/:taskId/status',
  auth(),
  validateRequest(TaskValidation.updateStatus),
  TaskController.updateTaskStatus
);

router.delete('/:taskId', auth(), TaskController.deleteTask);

export const TaskRoutes = router;
