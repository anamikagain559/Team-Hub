import express from 'express';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { BillingController } from './billing.controller';
import { BillingValidation } from './billing.validation';

const router = express.Router();

router.post(
  '/create-checkout',
  auth(),
  validateRequest(BillingValidation.createCheckout),
  BillingController.createCheckoutSession
);

router.get('/session/:sessionId', auth(), BillingController.getCheckoutSession);

router.post(
  '/confirm',
  auth(),
  validateRequest(BillingValidation.confirmPayment),
  BillingController.confirmCheckoutSession
);

router.post(
  '/cancel',
  auth(),
  validateRequest(BillingValidation.cancelPayment),
  BillingController.cancelCheckoutSession
);

router.post(
  '/downgrade',
  auth(),
  validateRequest(BillingValidation.downgradePlan),
  BillingController.downgradeToFree
);

router.get(
  '/organization/:organizationId',
  auth(),
  BillingController.getOrganizationBillingHistory
);

export const BillingRoutes = router;
