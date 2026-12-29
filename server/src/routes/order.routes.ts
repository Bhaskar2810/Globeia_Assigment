import { Router } from 'express';
import * as orderController from '../controllers/order.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { validateBody, validateParams } from '../middleware/validate.middleware';
import {
  advanceOrderSchema,
  holdOrderSchema,
  orderIdParamSchema,
  resumeOrderSchema,
} from '../validators/order.validator';

const router = Router();

// All operations endpoints require authentication
router.use(requireAuth);

// Register static /priority route BEFORE dynamic /:id route
router.get('/priority', orderController.getPriorityOrders);

router.get('/', orderController.listOrders);
router.get('/:id', validateParams(orderIdParamSchema), orderController.getOrderById);
router.get('/:id/history', validateParams(orderIdParamSchema), orderController.getOrderHistory);
router.patch(
  '/:id/advance',
  validateParams(orderIdParamSchema),
  validateBody(advanceOrderSchema),
  orderController.advanceOrder
);
router.patch(
  '/:id/hold',
  validateParams(orderIdParamSchema),
  validateBody(holdOrderSchema),
  orderController.holdOrder
);
router.patch(
  '/:id/resume',
  validateParams(orderIdParamSchema),
  validateBody(resumeOrderSchema),
  orderController.resumeOrder
);

export default router;
