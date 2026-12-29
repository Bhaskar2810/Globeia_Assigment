import { OrderStage } from '@prisma/client';
import { z } from 'zod';

export const orderIdParamSchema = z.object({
  id: z.string().uuid('Invalid order ID format'),
});

export const listOrdersQuerySchema = z.object({
  stage: z.nativeEnum(OrderStage).optional(),
  risk: z.enum(['late', 'at_risk', 'on_track', 'delivered']).optional(),
  late: z.enum(['true', 'false']).optional(),
  atRisk: z.enum(['true', 'false']).optional(),
  search: z.string().trim().max(100).optional(),
});

export const advanceOrderSchema = z.object({
  actorName: z.string().trim().min(1, 'Actor name is required').max(80).optional(),
  reason: z.string().trim().max(250).optional(),
});

export const holdOrderSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, 'A hold reason is required (at least 3 characters)')
    .max(300, 'Hold reason must be at most 300 characters'),
  actorName: z.string().trim().min(1, 'Actor name is required').max(80).optional(),
});

export const resumeOrderSchema = z.object({
  actorName: z.string().trim().min(1, 'Actor name is required').max(80).optional(),
  reason: z.string().trim().max(250).optional(),
});

export const customerTrackSchema = z.object({
  reference: z.string().trim().min(1, 'Order reference is required').max(50),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
});

export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;
export type AdvanceOrderInput = z.infer<typeof advanceOrderSchema>;
export type HoldOrderInput = z.infer<typeof holdOrderSchema>;
export type ResumeOrderInput = z.infer<typeof resumeOrderSchema>;
export type CustomerTrackInput = z.infer<typeof customerTrackSchema>;
