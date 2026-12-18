import { Pool, type QueryResultRow } from 'pg';
import { env } from './env';

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
});

export async function query<T extends QueryResultRow = any>(text: string, params: unknown[] = []) {
  return pool.query<T>(text, params as any[]);
}

export async function queryOne<T extends QueryResultRow = any>(text: string, params: unknown[] = []): Promise<T | null> {
  const res = await query<T>(text, params);
  return res.rows[0] || null;
}

export async function checkDb() {
  await query('SELECT 1');
}

export async function disconnectDb() {
  await pool.end();
}

export function now() {
  return new Date();
}
