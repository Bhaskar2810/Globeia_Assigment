export type ServiceType = 'POLICE_CERT' | 'APOSTILLE' | 'FINGERPRINT';

export type OrderStage =
  | 'RECEIVED'
  | 'DOCS_CHECKED'
  | 'SUBMITTED'
  | 'ISSUED'
  | 'DELIVERED'
  | 'ON_HOLD';

export type RiskStatus = 'LATE' | 'AT_RISK' | 'DELIVERED' | 'ON_TRACK';

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    message: string;
    details?: unknown;
  };
}

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  createdAt: string;
}

export interface AuthResult {
  token: string;
  user: AuthUser;
}

export interface Order {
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

export interface OrderHistoryEntry {
  id: string;
  orderId: string;
  action: string;
  previousStage: string | null;
  newStage: string | null;
  reason: string | null;
  actorName: string;
  createdAt: string;
}

export interface DashboardStats {
  totalOrders: number;
  openOrders: number;
  lateOrders: number;
  atRiskOrders: number;
  onHoldOrders: number;
  deliveredOrders: number;
  appToday: string;
}

export interface PriorityOrder {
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

export interface CustomerTrackingResult {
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

export interface OrderFilters {
  stage?: OrderStage | '';
  risk?: 'late' | 'at_risk' | 'on_track' | 'delivered' | '';
  search?: string;
}

export const STAGE_LABELS: Record<OrderStage, string> = {
  RECEIVED: 'Received',
  DOCS_CHECKED: 'Docs Checked',
  SUBMITTED: 'Submitted',
  ISSUED: 'Issued',
  DELIVERED: 'Delivered',
  ON_HOLD: 'On Hold',
};
