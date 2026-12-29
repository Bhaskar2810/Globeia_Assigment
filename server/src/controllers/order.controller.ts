import { NextFunction, Request, Response } from 'express';
import * as orderService from '../services/order.service';
import {
  AdvanceOrderInput,
  HoldOrderInput,
  ResumeOrderInput,
  listOrdersQuerySchema,
} from '../validators/order.validator';

export async function listOrders(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = listOrdersQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }
    const orders = await orderService.listOrders(parsed.data);
    res.status(200).json({ success: true, data: orders });
  } catch (error) {
    next(error);
  }
}

export async function getOrderById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const order = await orderService.getOrderById(req.params.id);
    res.status(200).json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
}

export async function getOrderHistory(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const history = await orderService.getOrderHistory(req.params.id);
    res.status(200).json({ success: true, data: history });
  } catch (error) {
    next(error);
  }
}

export async function advanceOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = req.body as AdvanceOrderInput;
    const actorName = body.actorName?.trim() || req.user?.username || 'Operations Staff';
    const order = await orderService.advanceOrder(req.params.id, actorName, body.reason);
    res.status(200).json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
}

export async function holdOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = req.body as HoldOrderInput;
    const actorName = body.actorName?.trim() || req.user?.username || 'Operations Staff';
    const order = await orderService.holdOrder(req.params.id, body.reason, actorName);
    res.status(200).json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
}

export async function resumeOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = req.body as ResumeOrderInput;
    const actorName = body.actorName?.trim() || req.user?.username || 'Operations Staff';
    const order = await orderService.resumeOrder(req.params.id, actorName, body.reason);
    res.status(200).json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
}

export async function getDashboardStats(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const stats = await orderService.getDashboardStats();
    res.status(200).json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
}

export async function getPriorityOrders(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const recommendations = await orderService.getPriorityRecommendations(10);
    res.status(200).json({ success: true, data: recommendations });
  } catch (error) {
    next(error);
  }
}
