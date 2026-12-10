import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});

// Same Neon idle-termination guard as db.module.ts: swallow idle-client
// errors so a dropped connection can't crash the process.
pool.on('error', (err) => {
  console.error(`[db] Idle DB connection dropped: ${err.message}. Pool will replace it.`);
});

export const db = drizzle(pool, { schema });
