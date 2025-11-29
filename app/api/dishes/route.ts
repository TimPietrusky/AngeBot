import { pool } from '@/lib/db';
import { Dish } from '@/lib/types';

export async function GET() {
  try {
    const result = await pool.query('SELECT * FROM dishes ORDER BY created_at DESC');
    
    const dishes: Dish[] = result.rows.map(row => ({
      id: row.id,
      name: row.name,
      basePrice: parseFloat(row.base_price),
      currency: row.currency,
      ingredients: row.ingredients, // pg automatically parses JSONB
      createdAt: row.created_at
    }));

    return Response.json({ dishes });
  } catch (error) {
    console.error('Error fetching dishes:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}
