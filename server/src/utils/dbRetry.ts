import { Prisma } from '@prisma/client';

const RETRYABLE_PRISMA_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017']);

export function isDatabaseConnectionError(err: unknown): boolean {
  if (err instanceof Prisma.PrismaClientInitializationError) {
    return true;
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    return RETRYABLE_PRISMA_CODES.has(err.code);
  }
  if (err instanceof Error && /Can't reach database server|ConnectionReset|Closed/i.test(err.message)) {
    return true;
  }
  return false;
}

/**
 * Retries a DB operation once if a serverless PostgreSQL host (e.g. Neon)
 * dropped an idle TCP connection.
 */
export async function withDbRetry<T>(operation: () => Promise<T>, retries = 1): Promise<T> {
  try {
    return await operation();
  } catch (err) {
    if (retries > 0 && isDatabaseConnectionError(err)) {
      await new Promise((resolve) => setTimeout(resolve, 400));
      return withDbRetry(operation, retries - 1);
    }
    throw err;
  }
}
