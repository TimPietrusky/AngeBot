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

    // Dishes table
    await client.query('DROP TABLE IF EXISTS dishes');
    console.log("Dropped table 'dishes' if it existed.");

    const createDishesTableQuery = `
      CREATE TABLE dishes (
        id UUID PRIMARY KEY,
        name TEXT NOT NULL,
        base_price NUMERIC(10, 2) NOT NULL,
        currency TEXT NOT NULL DEFAULT 'EUR',
        ingredients JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;
    await client.query(createDishesTableQuery);
    console.log("Table 'dishes' created.");

    // Inventory snapshots table
    await client.query('DROP TABLE IF EXISTS inventory_snapshots');
    console.log("Dropped table 'inventory_snapshots' if it existed.");

    const createInventoryTableQuery = `
      CREATE TABLE inventory_snapshots (
        id UUID PRIMARY KEY,
        items JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;
    await client.query(createInventoryTableQuery);
    console.log("Table 'inventory_snapshots' created.");

  } catch (err) {
    console.error('Error initializing database:', err);
    process.exit(1);
  } finally {
    await client.end();
  }
}

main();
