import { OrderStage } from '@prisma/client';

export const STAGE_SEQUENCE: readonly OrderStage[] = [
  OrderStage.RECEIVED,
  OrderStage.DOCS_CHECKED,
  OrderStage.SUBMITTED,
  OrderStage.ISSUED,
  OrderStage.DELIVERED,
] as const;

export function getNextStage(currentStage: OrderStage): OrderStage | null {
  if (currentStage === OrderStage.ON_HOLD || currentStage === OrderStage.DELIVERED) {
    return null;
  }
  const currentIndex = STAGE_SEQUENCE.indexOf(currentStage);
  if (currentIndex === -1 || currentIndex >= STAGE_SEQUENCE.length - 1) {
    return null;
  }
  return STAGE_SEQUENCE[currentIndex + 1];
}

export function canAdvance(currentStage: OrderStage): boolean {
  return getNextStage(currentStage) !== null;
}

export function canHold(currentStage: OrderStage): boolean {
  return currentStage !== OrderStage.DELIVERED && currentStage !== OrderStage.ON_HOLD;
}

export function canResume(currentStage: OrderStage): boolean {
  return currentStage === OrderStage.ON_HOLD;
}

export function isValidForwardTransition(from: OrderStage, to: OrderStage): boolean {
  return getNextStage(from) === to;
}

export function getStageStepIndex(stage: OrderStage, heldFrom: OrderStage | null): number {
  const effectiveStage = stage === OrderStage.ON_HOLD ? heldFrom ?? OrderStage.RECEIVED : stage;
  const idx = STAGE_SEQUENCE.indexOf(effectiveStage);
  return idx === -1 ? 0 : idx;
}
