import { NextFunction, Request, Response } from 'express';
import * as customerService from '../services/customer.service';
import type { CustomerTrackInput } from '../validators/order.validator';

export async function trackOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const input = req.body as CustomerTrackInput;
    const result = await customerService.trackCustomerOrder(input);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}
