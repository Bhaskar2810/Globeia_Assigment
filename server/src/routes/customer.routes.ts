import { Router } from 'express';
import * as customerController from '../controllers/customer.controller';
import { validateBody } from '../middleware/validate.middleware';
import { customerTrackSchema } from '../validators/order.validator';

const router = Router();

// Public customer tracking endpoint — no auth required, verified by reference + email
router.post('/track', validateBody(customerTrackSchema), customerController.trackOrder);

export default router;
