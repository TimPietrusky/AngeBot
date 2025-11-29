"use client";

import { useState } from "react";
import Link from "next/link";

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white rounded-xl shadow-sm border border-gray-200 p-6 ${className}`}>
      {children}
    </div>
  );
}

export default function AdminPage() {
  const [isResettingInventory, setIsResettingInventory] = useState(false);
  const [isResettingPromos, setIsResettingPromos] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleResetInventory = async () => {
    if (!confirm("Are you sure you want to reset all inventory data? This cannot be undone.")) {
      return;
    }

    setIsResettingInventory(true);
    setMessage(null);

    try {
      const res = await fetch("/api/inventory/reset", {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Failed to reset inventory");

      setMessage("Inventory has been reset successfully.");
    } catch (e) {
      setMessage("Failed to reset inventory. Please try again.");
    } finally {
      setIsResettingInventory(false);
    }
  };

  const handleResetPromos = async () => {
    if (!confirm("Are you sure you want to reset all promos? This cannot be undone.")) {
      return;
    }

    setIsResettingPromos(true);
    setMessage(null);

    try {
      const res = await fetch("/api/promos/reset", {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Failed to reset promos");

      setMessage("Promos have been reset successfully.");
    } catch (e) {
      setMessage("Failed to reset promos. Please try again.");
    } finally {
      setIsResettingPromos(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">Admin</h1>
        <p className="text-gray-600">Manage your AngeBot data.</p>
      </section>

      {message && (
        <div
          className={`p-4 rounded-lg ${
            message.includes("successfully")
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
              : "bg-red-50 text-red-700 border border-red-200"
          }`}
        >
          {message}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-gray-900">Reset Inventory</h2>
            <p className="text-sm text-gray-600">
              This will delete all inventory snapshots. Use this to start fresh with new receipts.
            </p>
            <button
              onClick={handleResetInventory}
              disabled={isResettingInventory}
              className="bg-red-600 text-white font-medium py-2.5 px-4 rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isResettingInventory ? "Resetting..." : "Reset Inventory"}
            </button>
          </div>
        </Card>

        <Card>
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-gray-900">Reset Promos</h2>
            <p className="text-sm text-gray-600">
              This will delete all promos (suggested and active). Use this to clear promo history.
            </p>
            <button
              onClick={handleResetPromos}
              disabled={isResettingPromos}
              className="bg-red-600 text-white font-medium py-2.5 px-4 rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isResettingPromos ? "Resetting..." : "Reset Promos"}
            </button>
          </div>
        </Card>
      </div>

      <Link
        href="/"
        className="inline-block text-sm text-gray-500 hover:text-[#0066ff] hover:underline"
      >
        &larr; Back to dashboard
      </Link>
    </div>
  );
}
