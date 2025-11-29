import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { StoredPromo, PromoPlanItem } from "@/lib/types";

// GET /api/promos - List promos, optionally filtered by status
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");

  try {
    let query = `
      SELECT id, title, discount_percent, duration_days, items, explanation, status, created_at, activated_at
      FROM promos
    `;
    const values: string[] = [];

    if (status) {
      query += ` WHERE status = $1`;
      values.push(status);
    }

    query += ` ORDER BY created_at DESC`;

    const result = await pool.query(query, values);

    const promos: StoredPromo[] = result.rows.map((row) => ({
      id: row.id,
      title: row.title,
      discountPercent: row.discount_percent,
      durationDays: row.duration_days,
      items: row.items as PromoPlanItem[],
      explanation: row.explanation,
      status: row.status,
      createdAt: row.created_at.toISOString(),
      activatedAt: row.activated_at?.toISOString(),
    }));

    return NextResponse.json({ promos });
  } catch (error) {
    console.error("Failed to fetch promos:", error);
    return NextResponse.json(
      { error: "Failed to fetch promos" },
      { status: 500 }
    );
  }
}

// POST /api/promos - Create a new promo (or update existing suggested one)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, discountPercent, durationDays, items, explanation } = body;

    if (!title || !discountPercent || !durationDays || !items || !explanation) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Delete any existing suggested promos (we only keep one suggestion at a time)
    await pool.query(`DELETE FROM promos WHERE status = 'suggested'`);

    // Insert new promo
    const result = await pool.query(
      `INSERT INTO promos (title, discount_percent, duration_days, items, explanation, status)
       VALUES ($1, $2, $3, $4, $5, 'suggested')
       RETURNING id, title, discount_percent, duration_days, items, explanation, status, created_at`,
      [title, discountPercent, durationDays, JSON.stringify(items), explanation]
    );

    const row = result.rows[0];
    const promo: StoredPromo = {
      id: row.id,
      title: row.title,
      discountPercent: row.discount_percent,
      durationDays: row.duration_days,
      items: row.items as PromoPlanItem[],
      explanation: row.explanation,
      status: row.status,
      createdAt: row.created_at.toISOString(),
    };

    return NextResponse.json({ promo });
  } catch (error) {
    console.error("Failed to create promo:", error);
    return NextResponse.json(
      { error: "Failed to create promo" },
      { status: 500 }
    );
  }
}

// PATCH /api/promos - Update a promo (status, items, etc.)
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, status, items } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Missing id" },
        { status: 400 }
      );
    }

    // Build dynamic update query
    const updates: string[] = [];
    const values: (string | number)[] = [];
    let paramIndex = 1;

    if (status) {
      updates.push(`status = $${paramIndex++}`);
      values.push(status);
      if (status === "active") {
        updates.push(`activated_at = NOW()`);
      }
    }

    if (items) {
      updates.push(`items = $${paramIndex++}`);
      values.push(JSON.stringify(items));
    }

    if (updates.length === 0) {
      return NextResponse.json(
        { error: "No updates provided" },
        { status: 400 }
      );
    }

    values.push(id);
    const result = await pool.query(
      `UPDATE promos 
       SET ${updates.join(", ")}
       WHERE id = $${paramIndex}
       RETURNING id, title, discount_percent, duration_days, items, explanation, status, created_at, activated_at`,
      values
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Promo not found" }, { status: 404 });
    }

    const row = result.rows[0];
    const promo: StoredPromo = {
      id: row.id,
      title: row.title,
      discountPercent: row.discount_percent,
      durationDays: row.duration_days,
      items: row.items as PromoPlanItem[],
      explanation: row.explanation,
      status: row.status,
      createdAt: row.created_at.toISOString(),
      activatedAt: row.activated_at?.toISOString(),
    };

    return NextResponse.json({ promo });
  } catch (error) {
    console.error("Failed to update promo:", error);
    return NextResponse.json(
      { error: "Failed to update promo" },
      { status: 500 }
    );
  }
}

