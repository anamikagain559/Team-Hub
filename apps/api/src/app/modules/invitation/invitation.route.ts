import express from 'express';
import auth from '../../middlewares/auth';
import { InvitationController } from './invitation.controller';

const router = express.Router();

router.get('/:token', InvitationController.getInvitationDetails);
router.post('/accept', auth(), InvitationController.acceptInvitation);

export const InvitationRoutes = router;
