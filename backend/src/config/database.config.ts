import { DataSourceOptions } from 'typeorm';

export function buildDbOptions(env: NodeJS.ProcessEnv): DataSourceOptions {
  const url = env.DATABASE_URL ?? '';
  const needsSsl =
    env.DATABASE_SSL === 'true' ||
    url.includes('sslmode=require') ||
    url.includes('sslmode=verify-full') ||
    url.includes('.neon.tech');

  return {
    type: 'postgres',
    url: env.DATABASE_URL,
    ssl: needsSsl ? { rejectUnauthorized: false } : false,
    extra: { max: 5 },
    synchronize: false, // never true: schema changes go through migrations
    logging: env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  };
}
