import { OrderStage, ServiceType } from '@prisma/client';
import { env } from '../config/env';
import type { RiskStatus } from '../types/api';

export const SERVICE_TARGET_DAYS: Record<ServiceType, number> = {
  POLICE_CERT: 10,
  APOSTILLE: 7,
  FINGERPRINT: 3,
};

/**
 * Parses a Date or "YYYY-MM-DD" string into a UTC-midnight Date to avoid timezone bugs.
 */
export function parseDateOnly(input: Date | string): Date {
  if (input instanceof Date) {
    return new Date(Date.UTC(input.getUTCFullYear(), input.getUTCMonth(), input.getUTCDate()));
  }

  const trimmed = input.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    throw new Error(`Invalid date-only format "${input}". Expected YYYY-MM-DD.`);
  }

  const [year, month, day] = trimmed.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new Error(`Invalid calendar date "${input}".`);
  }

  return parsed;
}

/**
 * Formats a Date or date string as "YYYY-MM-DD" in UTC.
 */
export function toDateOnlyString(input: Date | string): string {
  const d = parseDateOnly(input);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns true if the given UTC date falls on Monday–Friday.
 */
export function isWorkingDay(date: Date): boolean {
  const day = date.getUTCDay();
  return day !== 0 && day !== 6;
}

/**
 * Adds (or subtracts) working days (Mon–Fri) from a date.
 * Day 1 is the first working day AFTER the starting date.
 */
export function addWorkingDays(date: Date | string, numberOfDays: number): Date {
  const current = parseDateOnly(date);
  if (numberOfDays === 0) {
    return current;
  }

  const direction = numberOfDays > 0 ? 1 : -1;
  let remaining = Math.abs(numberOfDays);

  while (remaining > 0) {
    current.setUTCDate(current.getUTCDate() + direction);
    if (isWorkingDay(current)) {
      remaining -= 1;
    }
  }

  return current;
}

/**
 * Counts working days strictly after startDate up to and including endDate.
 * Returns 0 if dates are equal, positive if endDate > startDate, negative if endDate < startDate.
 */
export function countWorkingDays(startDate: Date | string, endDate: Date | string): number {
  const start = parseDateOnly(startDate);
  const end = parseDateOnly(endDate);

  const startTime = start.getTime();
  const endTime = end.getTime();
  if (startTime === endTime) {
    return 0;
  }

  const forward = endTime > startTime;
  const cursor = new Date(forward ? startTime : endTime);
  const targetTime = forward ? endTime : startTime;
  let count = 0;

  while (cursor.getTime() < targetTime) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    if (isWorkingDay(cursor)) {
      count += 1;
    }
  }

  return forward ? count : -count;
}

/**
 * Calculates the due date for an order based on its service SLA in working days.
 * Day 1 is the first working day AFTER receivedOn.
 */
export function calculateDueDate(receivedOn: Date | string, service: ServiceType): Date {
  const targetDays = SERVICE_TARGET_DAYS[service];
  return addWorkingDays(receivedOn, targetDays);
}

/**
 * An order is LATE if its due date is strictly before APP_TODAY and it is not DELIVERED.
 */
export function isLate(
  dueDate: Date | string,
  stage: OrderStage,
  today: string = env.appToday
): boolean {
  if (stage === OrderStage.DELIVERED) {
    return false;
  }
  return toDateOnlyString(dueDate) < toDateOnlyString(today);
}

/**
 * An order is AT_RISK if it is not DELIVERED, not already LATE,
 * and is due today or within the next 2 working days.
 */
export function isAtRisk(
  dueDate: Date | string,
  stage: OrderStage,
  today: string = env.appToday
): boolean {
  if (stage === OrderStage.DELIVERED) {
    return false;
  }
  if (isLate(dueDate, stage, today)) {
    return false;
  }
  const daysRemaining = countWorkingDays(today, dueDate);
  return daysRemaining >= 0 && daysRemaining <= 2;
}

export function getRiskStatus(
  dueDate: Date | string,
  stage: OrderStage,
  today: string = env.appToday
): RiskStatus {
  if (stage === OrderStage.DELIVERED) {
    return 'DELIVERED';
  }
  if (isLate(dueDate, stage, today)) {
    return 'LATE';
  }
  if (isAtRisk(dueDate, stage, today)) {
    return 'AT_RISK';
  }
  return 'ON_TRACK';
}
