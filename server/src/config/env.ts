import dotenv from 'dotenv';

dotenv.config();

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const configuredToday = process.env.APP_TODAY ?? '2027-01-11';
if (!DATE_REGEX.test(configuredToday)) {
  throw new Error(`Invalid APP_TODAY format "${configuredToday}". Expected YYYY-MM-DD.`);
}

export const env = {
  port: Number(process.env.PORT) || 4000,
  nodeEnv: process.env.NODE_ENV ?? 'development',
  clientUrl: process.env.CLIENT_URL ?? 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL ?? '',
  appToday: configuredToday,
} as const;
