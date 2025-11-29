import { pool } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const query = `
      SELECT id, items, created_at as "createdAt"
      FROM inventory_snapshots
      ORDER BY created_at DESC
      LIMIT 1
    `;
    const { rows } = await pool.query(query);

    if (rows.length === 0) {
      return NextResponse.json({ snapshot: null });
    }

    const snapshot = rows[0];
    // pg returns JSONB columns as objects, so no need to parse
    return NextResponse.json({ snapshot });
  } catch (error) {
    console.error('Error fetching inventory:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}

