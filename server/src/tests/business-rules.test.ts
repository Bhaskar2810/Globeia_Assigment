import { Order, OrderStage, ServiceType } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import {
  addWorkingDays,
  calculateDueDate,
  countWorkingDays,
  getRiskStatus,
  isAtRisk,
  isLate,
  toDateOnlyString,
} from '../utils/dates';
import { getTopPriorityOrders } from '../utils/priority';
import {
  canHold,
  canResume,
  getNextStage,
  isValidForwardTransition,
} from '../utils/workflow';

const APP_TODAY = '2027-01-11'; // Monday

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    reference: 'PT-TEST-001',
    customerName: 'Test Customer',
    email: 'test@example.com',
    service: ServiceType.POLICE_CERT,
    receivedOn: new Date(Date.UTC(2027, 0, 4)),
    stage: OrderStage.RECEIVED,
    stageSince: new Date(Date.UTC(2027, 0, 4)),
    neededBy: null,
    heldFrom: null,
    holdReason: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

describe('Working-day calculations', () => {
  it('treats Day 1 as the first working day after receivedOn (Fri Jan 8 -> Mon Jan 11)', () => {
    const day1 = addWorkingDays('2027-01-08', 1);
    expect(toDateOnlyString(day1)).toBe('2027-01-11');
  });

  it('skips weekends when adding working days', () => {
    // Fri Jan 8 + 3 working days -> Mon Jan 11 (1), Tue Jan 12 (2), Wed Jan 13 (3)
    expect(toDateOnlyString(addWorkingDays('2027-01-08', 3))).toBe('2027-01-13');
    // Sat Jan 9 + 1 working day -> Mon Jan 11
    expect(toDateOnlyString(addWorkingDays('2027-01-09', 1))).toBe('2027-01-11');
  });

  it('calculates due dates accurately for each service target', () => {
    // Mon Jan 4, 2027:
    // FINGERPRINT (3 days): Tue 5, Wed 6, Thu 7
    expect(toDateOnlyString(calculateDueDate('2027-01-04', ServiceType.FINGERPRINT))).toBe(
      '2027-01-07'
    );
    // APOSTILLE (7 days): Tue5..Fri8 (4) + Mon11..Wed13 (3) -> 2027-01-13
    expect(toDateOnlyString(calculateDueDate('2027-01-04', ServiceType.APOSTILLE))).toBe(
      '2027-01-13'
    );
    // POLICE_CERT (10 days): Tue5..Fri8 (4) + Mon11..Fri15 (5) + Mon18 (1) -> 2027-01-18
    expect(toDateOnlyString(calculateDueDate('2027-01-04', ServiceType.POLICE_CERT))).toBe(
      '2027-01-18'
    );
  });

  it('counts working days forward and backward across weekends', () => {
    expect(countWorkingDays('2027-01-08', '2027-01-11')).toBe(1);
    expect(countWorkingDays('2027-01-11', '2027-01-08')).toBe(-1);
    expect(countWorkingDays('2027-01-11', '2027-01-11')).toBe(0);
    expect(countWorkingDays('2027-01-11', '2027-01-15')).toBe(4);
  });
});

describe('Late and At-Risk detection', () => {
  it('marks overdue open orders as late', () => {
    expect(isLate('2027-01-08', OrderStage.SUBMITTED, APP_TODAY)).toBe(true);
    expect(isAtRisk('2027-01-08', OrderStage.SUBMITTED, APP_TODAY)).toBe(false);
    expect(getRiskStatus('2027-01-08', OrderStage.SUBMITTED, APP_TODAY)).toBe('LATE');
  });

  it('marks orders due today or within next 2 working days as at risk', () => {
    expect(isAtRisk('2027-01-11', OrderStage.RECEIVED, APP_TODAY)).toBe(true);
    expect(isAtRisk('2027-01-12', OrderStage.DOCS_CHECKED, APP_TODAY)).toBe(true);
    expect(isAtRisk('2027-01-13', OrderStage.SUBMITTED, APP_TODAY)).toBe(true);
    // 3 working days out -> ON_TRACK, not at risk
    expect(isAtRisk('2027-01-14', OrderStage.RECEIVED, APP_TODAY)).toBe(false);
    expect(getRiskStatus('2027-01-14', OrderStage.RECEIVED, APP_TODAY)).toBe('ON_TRACK');
  });

  it('never marks DELIVERED orders as late or at risk', () => {
    expect(isLate('2026-12-31', OrderStage.DELIVERED, APP_TODAY)).toBe(false);
    expect(isAtRisk('2027-01-11', OrderStage.DELIVERED, APP_TODAY)).toBe(false);
    expect(getRiskStatus('2026-12-31', OrderStage.DELIVERED, APP_TODAY)).toBe('DELIVERED');
  });
});

describe('Workflow stage transition rules', () => {
  it('allows only one-step forward transitions', () => {
    expect(getNextStage(OrderStage.RECEIVED)).toBe(OrderStage.DOCS_CHECKED);
    expect(getNextStage(OrderStage.DOCS_CHECKED)).toBe(OrderStage.SUBMITTED);
    expect(getNextStage(OrderStage.SUBMITTED)).toBe(OrderStage.ISSUED);
    expect(getNextStage(OrderStage.ISSUED)).toBe(OrderStage.DELIVERED);
    expect(getNextStage(OrderStage.DELIVERED)).toBeNull();
    expect(getNextStage(OrderStage.ON_HOLD)).toBeNull();

    expect(isValidForwardTransition(OrderStage.RECEIVED, OrderStage.DOCS_CHECKED)).toBe(true);
    expect(isValidForwardTransition(OrderStage.RECEIVED, OrderStage.SUBMITTED)).toBe(false);
    expect(isValidForwardTransition(OrderStage.SUBMITTED, OrderStage.DELIVERED)).toBe(false);
    expect(isValidForwardTransition(OrderStage.DELIVERED, OrderStage.RECEIVED)).toBe(false);
  });

  it('enforces hold and resume eligibility rules', () => {
    expect(canHold(OrderStage.RECEIVED)).toBe(true);
    expect(canHold(OrderStage.ISSUED)).toBe(true);
    expect(canHold(OrderStage.DELIVERED)).toBe(false);
    expect(canHold(OrderStage.ON_HOLD)).toBe(false);

    expect(canResume(OrderStage.ON_HOLD)).toBe(true);
    expect(canResume(OrderStage.SUBMITTED)).toBe(false);
  });
});

describe('Priority scoring recommendations', () => {
  it('excludes DELIVERED and ON_HOLD orders and ranks late orders first', () => {
    const orders: Order[] = [
      makeOrder({
        id: '1',
        reference: 'PT-DELIVERED',
        stage: OrderStage.DELIVERED,
        receivedOn: new Date(Date.UTC(2026, 11, 1)),
      }),
      makeOrder({
        id: '2',
        reference: 'PT-HOLD',
        stage: OrderStage.ON_HOLD,
        heldFrom: OrderStage.RECEIVED,
        holdReason: 'Missing ID',
        receivedOn: new Date(Date.UTC(2026, 11, 1)),
      }),
      makeOrder({
        id: '3',
        reference: 'PT-LATE',
        service: ServiceType.FINGERPRINT,
        stage: OrderStage.SUBMITTED,
        receivedOn: new Date(Date.UTC(2027, 0, 4)), // Due Jan 7 -> LATE (+100)
        neededBy: new Date(Date.UTC(2027, 0, 12)), // +30
      }),
      makeOrder({
        id: '4',
        reference: 'PT-ATRISK',
        service: ServiceType.FINGERPRINT,
        stage: OrderStage.RECEIVED,
        receivedOn: new Date(Date.UTC(2027, 0, 6)), // Due Jan 11 -> AT_RISK (+60)
      }),
      makeOrder({
        id: '5',
        reference: 'PT-NORMAL',
        service: ServiceType.POLICE_CERT,
        stage: OrderStage.RECEIVED,
        receivedOn: new Date(Date.UTC(2027, 0, 8)), // Due Jan 22 -> ON_TRACK
      }),
    ];

    const top = getTopPriorityOrders(orders, 10, APP_TODAY);
    expect(top.map((item) => item.reference)).toEqual(['PT-LATE', 'PT-ATRISK', 'PT-NORMAL']);
    expect(top[0].rank).toBe(1);
    expect(top[0].score).toBeGreaterThan(top[1].score);
    expect(top[1].score).toBeGreaterThan(top[2].score);
  });
});
