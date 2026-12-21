import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

const cleanUrl = (process.env.DATABASE_URL ?? '')
  .trim()
  .replace(/^["']|["']$/g, '');

const sql = neon(cleanUrl);
export const db = drizzle({ client: sql, schema });