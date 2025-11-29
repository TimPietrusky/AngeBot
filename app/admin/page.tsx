"use client";

import { useState } from "react";

export default function AdminPage() {
  const [isResetting, setIsResetting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleResetInventory = async () => {
    if (!confirm("Are you sure you want to reset all inventory data? This cannot be undone.")) {
      return;
    }

    setIsResetting(true);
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
      setIsResetting(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black p-8 font-sans">
      <main className="max-w-2xl mx-auto space-y-8">
        <section className="space-y-4">
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">
            Admin
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400">
            Manage your Stock2Sale data.
          </p>
        </section>

        <section className="bg-white dark:bg-zinc-900 p-6 rounded-xl shadow-sm border border-zinc-200 dark:border-zinc-800 space-y-4">
          <h2 className="text-xl font-semibold text-zinc-900 dark:text-white">
            Reset Inventory
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This will delete all inventory snapshots. Use this to start fresh.
          </p>

          {message && (
            <p
              className={`text-sm ${
                message.includes("successfully")
                  ? "text-green-600 dark:text-green-400"
                  : "text-red-500"
              }`}
            >
              {message}
            </p>
          )}

          <button
            onClick={handleResetInventory}
            disabled={isResetting}
            className="bg-red-600 text-white font-medium py-2 px-4 rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isResetting ? "Resetting..." : "Reset Inventory"}
          </button>
        </section>

        <a
          href="/"
          className="inline-block text-sm text-zinc-500 dark:text-zinc-400 hover:underline"
        >
          Back to home
        </a>
      </main>
    </div>
  );
}

