import { Pool } from 'pg';

const globalForDb = globalThis as unknown as {
  pool: Pool | undefined;
};

const dbUrl = process.env.DATABASE_URL || 'postgres://stock2sale:stock2sale@localhost:5432/stock2sale';

export const pool =
  globalForDb.pool ??
  new Pool({
    connectionString: dbUrl,
  });

if (process.env.NODE_ENV !== 'production') globalForDb.pool = pool;

