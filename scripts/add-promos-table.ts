import { Client } from 'pg';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });
if (!process.env.DATABASE_URL) {
  dotenv.config({ path: '.env' });
}

const dbUrl = process.env.DATABASE_URL || 'postgres://stock2sale:stock2sale@localhost:5432/stock2sale';

const client = new Client({
  connectionString: dbUrl,
});

async function main() {
  try {
    await client.connect();
    console.log('Connected to database');

    // Create promos table if it doesn't exist
    const createPromosTableQuery = `
      CREATE TABLE IF NOT EXISTS promos (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        title TEXT NOT NULL,
        discount_percent INTEGER NOT NULL,
        duration_days INTEGER NOT NULL,
        items JSONB NOT NULL,
        explanation TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'suggested',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        activated_at TIMESTAMPTZ
      );
    `;
    await client.query(createPromosTableQuery);
    console.log("Table 'promos' created (or already exists).");

    // Create index on status for efficient queries
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_promos_status ON promos(status);
    `);
    console.log("Index on 'promos.status' created (or already exists).");

  } catch (err) {
    console.error('Error adding promos table:', err);
    process.exit(1);
  } finally {
    await client.end();
  }
}

main();

