import { OrderStage, ServiceType } from '@prisma/client';

export type RiskStatus = 'LATE' | 'AT_RISK' | 'DELIVERED' | 'ON_TRACK';

export interface ApiErrorBody {
  message: string;
  details?: unknown;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiErrorBody;
}

export interface AuthUserDTO {
  id: string;
  username: string;
  email: string;
  createdAt: string;
}

export interface OrderDTO {
  id: string;
  reference: string;
  customerName: string;
  email: string;
  service: ServiceType;
  serviceLabel: string;
  receivedOn: string;
  dueDate: string;
  stage: OrderStage;
  stageLabel: string;
  stageSince: string;
  neededBy: string | null;
  heldFrom: OrderStage | null;
  holdReason: string | null;
  riskStatus: RiskStatus;
  daysUntilDue: number;
  waitingWorkingDays: number;
  nextStage: OrderStage | null;
  canHold: boolean;
  canResume: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrderHistoryDTO {
  id: string;
  orderId: string;
  action: string;
  previousStage: string | null;
  newStage: string | null;
  reason: string | null;
  actorName: string;
  createdAt: string;
}

export interface DashboardStatsDTO {
  totalOrders: number;
  openOrders: number;
  lateOrders: number;
  atRiskOrders: number;
  onHoldOrders: number;
  deliveredOrders: number;
  appToday: string;
}

export interface PriorityOrderDTO {
  rank: number;
  orderId: string;
  reference: string;
  customerName: string;
  service: ServiceType;
  serviceLabel: string;
  stage: OrderStage;
  stageLabel: string;
  dueDate: string;
  neededBy: string | null;
  riskStatus: RiskStatus;
  score: number;
  reasons: string[];
  explanation: string;
}

export interface CustomerTrackingDTO {
  reference: string;
  service: ServiceType;
  serviceLabel: string;
  stage: OrderStage;
  statusLabel: string;
  receivedOn: string;
  expectedCompletionDate: string;
  isDelayed: boolean;
  isOnHold: boolean;
  currentStepIndex: number;
  friendlyMessage: string;
  heldFromStage: OrderStage | null;
}

export const SERVICE_LABELS: Record<ServiceType, string> = {
  POLICE_CERT: 'Police Certificate',
  APOSTILLE: 'Apostille Service',
  FINGERPRINT: 'Fingerprinting',
};

export const STAGE_LABELS: Record<OrderStage, string> = {
  RECEIVED: 'Received',
  DOCS_CHECKED: 'Docs Checked',
  SUBMITTED: 'Submitted',
  ISSUED: 'Issued',
  DELIVERED: 'Delivered',
  ON_HOLD: 'On Hold',
};
