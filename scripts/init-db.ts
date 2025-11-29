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

    // Dropping table to ensure clean schema change from TEXT[] to JSONB
    await client.query('DROP TABLE IF EXISTS dishes');
    console.log("Dropped table 'dishes' if it existed.");

    const createTableQuery = `
      CREATE TABLE dishes (
        id UUID PRIMARY KEY,
        name TEXT NOT NULL,
        base_price NUMERIC(10, 2) NOT NULL,
        currency TEXT NOT NULL DEFAULT 'EUR',
        ingredients JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;

    await client.query(createTableQuery);
    console.log("Table 'dishes' created with JSONB ingredients.");
  } catch (err) {
    console.error('Error initializing database:', err);
    process.exit(1);
  } finally {
    await client.end();
  }
}

main();
