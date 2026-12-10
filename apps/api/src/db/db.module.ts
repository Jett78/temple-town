import { Module, Logger } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const DB_CONNECTION = 'DB_CONNECTION';

@Module({
  providers: [
    {
      provide: DB_CONNECTION,
      useFactory: async () => {
        const logger = new Logger('Database');
        const pool = new Pool({
          connectionString: process.env.DATABASE_URL,
          max: 10,
          // Recycle idle clients before the server/pooler drops them.
          idleTimeoutMillis: 30_000,
          connectionTimeoutMillis: 10_000,
        });
        // Neon (PgBouncer pooler) terminates idle connections routinely.
        // Without an 'error' listener that event is thrown and kills the
        // whole API process; with one, the pool discards the dead client
        // and opens a fresh connection on the next query.
        pool.on('error', (err) => {
          logger.error(`Idle DB connection dropped: ${err.message}. Pool will replace it.`);
        });
        const client = await pool.connect();
        logger.log('Database connected successfully');
        client.release();
        return drizzle(pool, { schema });
      },
    },
  ],
  exports: [DB_CONNECTION],
})
export class DbModule {}
