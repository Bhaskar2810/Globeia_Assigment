import { OrderStage } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { CustomerTrackingDTO, SERVICE_LABELS, STAGE_LABELS } from '../types/api';
import { calculateDueDate, isLate, toDateOnlyString } from '../utils/dates';
import { AppError } from '../utils/errors';
import { getStageStepIndex } from '../utils/workflow';
import type { CustomerTrackInput } from '../validators/order.validator';

const FRIENDLY_STAGE_MESSAGES: Record<OrderStage, string> = {
  RECEIVED:
    'We have received your order and logged it into our queue. Our team will review your documents shortly.',
  DOCS_CHECKED:
    'Your submitted documents have been checked and verified. Next, we will submit your request to the issuing authority.',
  SUBMITTED:
    'Your request has been submitted to the official authority and is currently being processed.',
  ISSUED:
    'Great news! Your document has been issued and is being prepared for final dispatch and delivery.',
  DELIVERED:
    'Your order has been completed and delivered. Thank you for choosing PaperTrail!',
  ON_HOLD:
    'Additional information or action is required before we can continue processing your order. Please check your email or contact our support team for assistance.',
};

export async function trackCustomerOrder(
  input: CustomerTrackInput
): Promise<CustomerTrackingDTO> {
  const normalizedReference = input.reference.trim().toUpperCase();
  const normalizedEmail = input.email.trim().toLowerCase();

  const order = await prisma.order.findFirst({
    where: {
      reference: normalizedReference,
      email: normalizedEmail,
    },
    select: {
      reference: true,
      service: true,
      stage: true,
      receivedOn: true,
      heldFrom: true,
    },
  });

  // Return a generic error so attackers cannot enumerate valid order references or emails
  if (!order) {
    throw new AppError(
      'We could not find an order matching that reference and email address.',
      404
    );
  }

  const dueDateObj = calculateDueDate(order.receivedOn, order.service);
  const delayed = isLate(dueDateObj, order.stage, env.appToday);

  return {
    reference: order.reference,
    service: order.service,
    serviceLabel: SERVICE_LABELS[order.service],
    stage: order.stage,
    statusLabel:
      order.stage === OrderStage.ON_HOLD ? 'Action Required (On Hold)' : STAGE_LABELS[order.stage],
    receivedOn: toDateOnlyString(order.receivedOn),
    expectedCompletionDate: toDateOnlyString(dueDateObj),
    isDelayed: delayed,
    isOnHold: order.stage === OrderStage.ON_HOLD,
    currentStepIndex: getStageStepIndex(order.stage, order.heldFrom),
    friendlyMessage: FRIENDLY_STAGE_MESSAGES[order.stage],
    heldFromStage: order.stage === OrderStage.ON_HOLD ? order.heldFrom : null,
  };
}
