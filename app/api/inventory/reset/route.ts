import { pool } from '@/lib/db';

export async function DELETE() {
  try {
    await pool.query('DELETE FROM inventory_snapshots');
    return Response.json({ success: true });
  } catch (error) {
    console.error('Error resetting inventory:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}

