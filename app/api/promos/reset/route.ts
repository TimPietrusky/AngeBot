import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

// DELETE /api/promos/reset - Delete all promos
export async function DELETE() {
  try {
    await pool.query(`DELETE FROM promos`);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to reset promos:", error);
    return NextResponse.json(
      { error: "Failed to reset promos" },
      { status: 500 }
    );
  }
}

