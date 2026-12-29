import { Order, OrderStage } from '@prisma/client';
import { env } from '../config/env';
import {
  PriorityOrderDTO,
  SERVICE_LABELS,
  STAGE_LABELS,
} from '../types/api';
import {
  calculateDueDate,
  countWorkingDays,
  getRiskStatus,
  toDateOnlyString,
} from './dates';

export const PRIORITY_WEIGHTS = {
  LATE: 100,
  AT_RISK: 60,
  NEEDED_BY_WITHIN_2_DAYS: 30,
  NEEDED_BY_WITHIN_5_DAYS: 15,
  WAITING_PER_WORKING_DAY: 1,
  WAITING_CAP: 20,
} as const;

export function scoreOrderPriority(
  order: Order,
  today: string = env.appToday
): PriorityOrderDTO | null {
  // Never recommend DELIVERED or ON_HOLD orders for normal processing
  if (order.stage === OrderStage.DELIVERED || order.stage === OrderStage.ON_HOLD) {
    return null;
  }

  const dueDateObj = calculateDueDate(order.receivedOn, order.service);
  const dueDate = toDateOnlyString(dueDateObj);
  const riskStatus = getRiskStatus(dueDateObj, order.stage, today);

  let score = 0;
  const reasons: string[] = [];

  if (riskStatus === 'LATE') {
    score += PRIORITY_WEIGHTS.LATE;
    const overdueDays = Math.abs(countWorkingDays(today, dueDateObj));
    reasons.push(`Late by ${overdueDays} working ${overdueDays === 1 ? 'day' : 'days'} (+100)`);
  } else if (riskStatus === 'AT_RISK') {
    score += PRIORITY_WEIGHTS.AT_RISK;
    const remaining = countWorkingDays(today, dueDateObj);
    reasons.push(
      remaining === 0
        ? 'Due today (+60)'
        : `At risk — due in ${remaining} working ${remaining === 1 ? 'day' : 'days'} (+60)`
    );
  }

  if (order.neededBy) {
    const neededDays = countWorkingDays(today, order.neededBy);
    if (neededDays <= 2) {
      score += PRIORITY_WEIGHTS.NEEDED_BY_WITHIN_2_DAYS;
      reasons.push(
        neededDays < 0
          ? 'Customer needed-by date has passed (+30)'
          : neededDays === 0
            ? 'Needed by customer today (+30)'
            : `Needed by customer within 2 working days (+30)`
      );
    } else if (neededDays <= 5) {
      score += PRIORITY_WEIGHTS.NEEDED_BY_WITHIN_5_DAYS;
      reasons.push(`Needed by customer in ${neededDays} working days (+15)`);
    }
  }

  const rawWaitingDays = Math.max(0, countWorkingDays(order.receivedOn, today));
  const waitingScore = Math.min(
    rawWaitingDays * PRIORITY_WEIGHTS.WAITING_PER_WORKING_DAY,
    PRIORITY_WEIGHTS.WAITING_CAP
  );
  if (waitingScore > 0) {
    score += waitingScore;
    reasons.push(`Waiting ${rawWaitingDays} working ${rawWaitingDays === 1 ? 'day' : 'days'} (+${waitingScore})`);
  }

  return {
    rank: 0,
    orderId: order.id,
    reference: order.reference,
    customerName: order.customerName,
    service: order.service,
    serviceLabel: SERVICE_LABELS[order.service],
    stage: order.stage,
    stageLabel: STAGE_LABELS[order.stage],
    dueDate,
    neededBy: order.neededBy ? toDateOnlyString(order.neededBy) : null,
    riskStatus,
    score,
    reasons,
    explanation: reasons.length > 0 ? reasons.join(' · ') : 'Standard open order',
  };
}

export function getTopPriorityOrders(
  orders: Order[],
  limit = 10,
  today: string = env.appToday
): PriorityOrderDTO[] {
  const scored = orders
    .map((order) => scoreOrderPriority(order, today))
    .filter((item): item is PriorityOrderDTO => item !== null);

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    return a.reference.localeCompare(b.reference);
  });

  return scored.slice(0, limit).map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));
}
