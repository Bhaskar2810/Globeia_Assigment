import { Order, OrderHistory, OrderStage } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import {
  DashboardStatsDTO,
  OrderDTO,
  OrderHistoryDTO,
  PriorityOrderDTO,
  SERVICE_LABELS,
  STAGE_LABELS,
} from '../types/api';
import {
  calculateDueDate,
  countWorkingDays,
  getRiskStatus,
  parseDateOnly,
  toDateOnlyString,
} from '../utils/dates';
import { AppError } from '../utils/errors';
import { getTopPriorityOrders } from '../utils/priority';
import { canHold, canResume, getNextStage } from '../utils/workflow';
import type { ListOrdersQuery } from '../validators/order.validator';

export function mapOrderToDTO(order: Order, today: string = env.appToday): OrderDTO {
  const dueDateObj = calculateDueDate(order.receivedOn, order.service);
  const dueDate = toDateOnlyString(dueDateObj);
  const riskStatus = getRiskStatus(dueDateObj, order.stage, today);

  return {
    id: order.id,
    reference: order.reference,
    customerName: order.customerName,
    email: order.email,
    service: order.service,
    serviceLabel: SERVICE_LABELS[order.service],
    receivedOn: toDateOnlyString(order.receivedOn),
    dueDate,
    stage: order.stage,
    stageLabel: STAGE_LABELS[order.stage],
    stageSince: toDateOnlyString(order.stageSince),
    neededBy: order.neededBy ? toDateOnlyString(order.neededBy) : null,
    heldFrom: order.heldFrom,
    holdReason: order.holdReason,
    riskStatus,
    daysUntilDue: countWorkingDays(today, dueDateObj),
    waitingWorkingDays: Math.max(0, countWorkingDays(order.receivedOn, today)),
    nextStage: getNextStage(order.stage),
    canHold: canHold(order.stage),
    canResume: canResume(order.stage),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

function mapHistoryToDTO(entry: OrderHistory): OrderHistoryDTO {
  return {
    id: entry.id,
    orderId: entry.orderId,
    action: entry.action,
    previousStage: entry.previousStage,
    newStage: entry.newStage,
    reason: entry.reason,
    actorName: entry.actorName,
    createdAt: entry.createdAt.toISOString(),
  };
}

export async function listOrders(query: ListOrdersQuery): Promise<OrderDTO[]> {
  const orders = await prisma.order.findMany({
    where: query.stage ? { stage: query.stage } : undefined,
    orderBy: [{ receivedOn: 'asc' }, { reference: 'asc' }],
  });

  let mapped = orders.map((order) => mapOrderToDTO(order));

  if (query.risk === 'late' || query.late === 'true') {
    mapped = mapped.filter((o) => o.riskStatus === 'LATE');
  } else if (query.risk === 'at_risk' || query.atRisk === 'true') {
    mapped = mapped.filter((o) => o.riskStatus === 'AT_RISK');
  } else if (query.risk === 'on_track') {
    mapped = mapped.filter((o) => o.riskStatus === 'ON_TRACK');
  } else if (query.risk === 'delivered') {
    mapped = mapped.filter((o) => o.riskStatus === 'DELIVERED');
  }

  if (query.search && query.search.trim().length > 0) {
    const term = query.search.trim().toLowerCase();
    mapped = mapped.filter(
      (o) =>
        o.reference.toLowerCase().includes(term) ||
        o.customerName.toLowerCase().includes(term) ||
        o.email.toLowerCase().includes(term)
    );
  }

  return mapped;
}

export async function getOrderById(id: string): Promise<OrderDTO> {
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) {
    throw new AppError('Order not found.', 404);
  }
  return mapOrderToDTO(order);
}

export async function getOrderHistory(id: string): Promise<OrderHistoryDTO[]> {
  const exists = await prisma.order.findUnique({ where: { id }, select: { id: true } });
  if (!exists) {
    throw new AppError('Order not found.', 404);
  }

  const history = await prisma.orderHistory.findMany({
    where: { orderId: id },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  });

  return history.map(mapHistoryToDTO);
}

export async function advanceOrder(
  id: string,
  actorName: string,
  reason?: string
): Promise<OrderDTO> {
  const todayDate = parseDateOnly(env.appToday);

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Order not found.', 404);
    }

    if (existing.stage === OrderStage.ON_HOLD) {
      throw new AppError(
        'Cannot advance an order while it is ON_HOLD. Resume the order first.',
        409
      );
    }

    const nextStage = getNextStage(existing.stage);
    if (!nextStage) {
      throw new AppError('Delivered orders cannot be advanced further.', 409);
    }

    // Conditional update prevents race conditions if two staff members click simultaneously
    const result = await tx.order.updateMany({
      where: {
        id: existing.id,
        stage: existing.stage,
      },
      data: {
        stage: nextStage,
        stageSince: todayDate,
      },
    });

    if (result.count !== 1) {
      throw new AppError(
        'Order stage changed by another request. Please refresh and try again.',
        409
      );
    }

    await tx.orderHistory.create({
      data: {
        orderId: existing.id,
        action: 'STAGE_ADVANCED',
        previousStage: existing.stage,
        newStage: nextStage,
        reason: reason?.trim() || null,
        actorName: actorName.trim(),
      },
    });

    return tx.order.findUniqueOrThrow({ where: { id: existing.id } });
  });

  return mapOrderToDTO(updated);
}

export async function holdOrder(
  id: string,
  reason: string,
  actorName: string
): Promise<OrderDTO> {
  const trimmedReason = reason.trim();
  if (trimmedReason.length < 3) {
    throw new AppError('A hold reason is required.', 400);
  }

  const todayDate = parseDateOnly(env.appToday);

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Order not found.', 404);
    }

    if (existing.stage === OrderStage.DELIVERED) {
      throw new AppError('Delivered orders cannot be placed on hold.', 409);
    }

    if (existing.stage === OrderStage.ON_HOLD) {
      throw new AppError('Order is already on hold.', 409);
    }

    const result = await tx.order.updateMany({
      where: {
        id: existing.id,
        stage: existing.stage,
      },
      data: {
        stage: OrderStage.ON_HOLD,
        heldFrom: existing.stage,
        holdReason: trimmedReason,
        stageSince: todayDate,
      },
    });

    if (result.count !== 1) {
      throw new AppError(
        'Order stage changed by another request. Please refresh and try again.',
        409
      );
    }

    await tx.orderHistory.create({
      data: {
        orderId: existing.id,
        action: 'PLACED_ON_HOLD',
        previousStage: existing.stage,
        newStage: OrderStage.ON_HOLD,
        reason: trimmedReason,
        actorName: actorName.trim(),
      },
    });

    return tx.order.findUniqueOrThrow({ where: { id: existing.id } });
  });

  return mapOrderToDTO(updated);
}

export async function resumeOrder(
  id: string,
  actorName: string,
  reason?: string
): Promise<OrderDTO> {
  const todayDate = parseDateOnly(env.appToday);

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Order not found.', 404);
    }

    if (existing.stage !== OrderStage.ON_HOLD) {
      throw new AppError('Only orders that are currently ON_HOLD can be resumed.', 409);
    }

    if (!existing.heldFrom || existing.heldFrom === OrderStage.ON_HOLD || existing.heldFrom === OrderStage.DELIVERED) {
      throw new AppError(
        'Order cannot be resumed automatically because its previous stage is missing.',
        409
      );
    }

    const restoreStage = existing.heldFrom;

    const result = await tx.order.updateMany({
      where: {
        id: existing.id,
        stage: OrderStage.ON_HOLD,
      },
      data: {
        stage: restoreStage,
        heldFrom: null,
        holdReason: null,
        stageSince: todayDate,
      },
    });

    if (result.count !== 1) {
      throw new AppError(
        'Order stage changed by another request. Please refresh and try again.',
        409
      );
    }

    await tx.orderHistory.create({
      data: {
        orderId: existing.id,
        action: 'ORDER_RESUMED',
        previousStage: OrderStage.ON_HOLD,
        newStage: restoreStage,
        reason: reason?.trim() || 'Order resumed and returned to previous stage',
        actorName: actorName.trim(),
      },
    });

    return tx.order.findUniqueOrThrow({ where: { id: existing.id } });
  });

  return mapOrderToDTO(updated);
}

export async function getDashboardStats(): Promise<DashboardStatsDTO> {
  const orders = await prisma.order.findMany();
  const mapped = orders.map((order) => mapOrderToDTO(order));

  let openOrders = 0;
  let lateOrders = 0;
  let atRiskOrders = 0;
  let onHoldOrders = 0;
  let deliveredOrders = 0;

  for (const order of mapped) {
    if (order.stage === OrderStage.DELIVERED) {
      deliveredOrders += 1;
    } else {
      openOrders += 1;
    }

    if (order.stage === OrderStage.ON_HOLD) {
      onHoldOrders += 1;
    }
    if (order.riskStatus === 'LATE') {
      lateOrders += 1;
    } else if (order.riskStatus === 'AT_RISK') {
      atRiskOrders += 1;
    }
  }

  return {
    totalOrders: mapped.length,
    openOrders,
    lateOrders,
    atRiskOrders,
    onHoldOrders,
    deliveredOrders,
    appToday: env.appToday,
  };
}

export async function getPriorityRecommendations(limit = 10): Promise<PriorityOrderDTO[]> {
  const orders = await prisma.order.findMany();
  return getTopPriorityOrders(orders, limit, env.appToday);
}
