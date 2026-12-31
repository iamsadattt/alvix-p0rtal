import 'dotenv/config';
import { DataSource } from 'typeorm';
import { buildDbOptions } from './database.config';

export default new DataSource({
  ...buildDbOptions({
    ...process.env,
    DATABASE_URL: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL,
  }),
  entities: [__dirname + '/../**/*.entity.{ts,js}'],
  subscribers: [__dirname + '/../**/*.subscriber.{ts,js}'],
  migrations: [__dirname + '/../database/migrations/*.{ts,js}'],
} as any);
