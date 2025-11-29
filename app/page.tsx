"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Dish, InventorySnapshot, StoredPromo } from "@/lib/types";

function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`bg-white rounded-xl shadow-sm border border-gray-200 p-6 ${className}`}
    >
      {children}
    </div>
  );
}

function StatusPill({ status }: { status: "ok" | "warning" | "critical" }) {
  const styles = {
    ok: "bg-emerald-100 text-emerald-700",
    warning: "bg-amber-100 text-amber-700",
    critical: "bg-red-100 text-red-700",
  };
  const labels = { ok: "OK", warning: "At Risk", critical: "Critical" };
  return (
    <span
      className={`px-2.5 py-1 text-xs font-semibold rounded-full ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}

function Spinner() {
  return (
    <svg
      className="animate-spin h-5 w-5"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      ></circle>
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      ></path>
    </svg>
  );
}

export default function Dashboard() {
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [inventory, setInventory] = useState<InventorySnapshot | null>(null);
  const [suggestedPromo, setSuggestedPromo] = useState<StoredPromo | null>(
    null
  );
  const [activePromos, setActivePromos] = useState<StoredPromo[]>([]);
  const [loading, setLoading] = useState(true);
  const [promoLoading, setPromoLoading] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/dishes").then((r) => (r.ok ? r.json() : { dishes: [] })),
      fetch("/api/inventory/latest").then((r) =>
        r.ok ? r.json() : { snapshot: null }
      ),
      fetch("/api/promos?status=suggested").then((r) =>
        r.ok ? r.json() : { promos: [] }
      ),
      fetch("/api/promos?status=active").then((r) =>
        r.ok ? r.json() : { promos: [] }
      ),
    ]).then(([dishData, invData, suggestedData, activeData]) => {
      setDishes(dishData.dishes || []);
      setInventory(invData.snapshot);
      setSuggestedPromo(suggestedData.promos?.[0] || null);
      setActivePromos(activeData.promos || []);
      setLoading(false);
    });
  }, []);

  const getInventoryStatus = (): "ok" | "warning" | "critical" => {
    if (!inventory) return "ok";
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (const item of inventory.items) {
      if (!item.expiryDate) continue;
      const expiry = new Date(item.expiryDate);
      const daysLeft = Math.ceil(
        (expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (daysLeft <= 3) return "critical";
      if (daysLeft <= 7) return "warning";
    }
    return "ok";
  };

  const getExpiringItem = (): string | null => {
    if (!inventory) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let closest: { name: string; days: number } | null = null;
    for (const item of inventory.items) {
      if (!item.expiryDate) continue;
      const expiry = new Date(item.expiryDate);
      const daysLeft = Math.ceil(
        (expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (!closest || daysLeft < closest.days) {
        closest = { name: item.name, days: daysLeft };
      }
    }
    return closest ? `${closest.name} expiring in ${closest.days} days` : null;
  };

  const handleGeneratePromo = async () => {
    setPromoLoading(true);
    try {
      const res = await fetch("/api/plan-promo", { method: "POST" });
      if (res.ok) {
        // Refetch suggested promo from DB
        const promoRes = await fetch("/api/promos?status=suggested");
        if (promoRes.ok) {
          const promoData = await promoRes.json();
          setSuggestedPromo(promoData.promos?.[0] || null);
        }
      }
    } catch {
      console.error("Failed to generate promo");
    } finally {
      setPromoLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#0066ff]"></div>
      </div>
    );
  }

  const inventoryStatus = getInventoryStatus();
  const expiringItem = getExpiringItem();
  const canGeneratePromo = dishes.length > 0 && inventory !== null;

  return (
    <div className="space-y-10">
      {/* Hero Section */}
      <section className="text-center space-y-4 py-8">
        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 tracking-tight">
          Stop throwing food away.
        </h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          AngeBot turns your inventory into smart promos that sell stock before
          it expires.
        </p>
        <div className="pt-4">
          <Link
            href="/inventory"
            className="bg-[#0066ff] hover:bg-[#0052cc] text-white font-medium px-8 py-4 rounded-lg transition-colors inline-flex items-center gap-3 text-lg"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            Scan receipt
          </Link>
        </div>
      </section>

      {/* Summary Cards */}
      <section className="grid md:grid-cols-3 gap-6">
        <Card>
          <div className="space-y-3">
            <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">
              Menu
            </p>
            <p className="text-3xl font-bold text-gray-900">
              {dishes.length} {dishes.length === 1 ? "dish" : "dishes"}
            </p>
            {dishes.length > 0 && (
              <p className="text-sm text-gray-600">
                You&apos;ve taught us: {dishes.map((d) => d.name).join(", ")}
              </p>
            )}
            <Link
              href="/dishes"
              className="text-sm font-medium text-[#0066ff] hover:underline inline-block pt-2"
            >
              Manage dishes &rarr;
            </Link>
          </div>
        </Card>

        <Card>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">
                Inventory
              </p>
              {inventory && <StatusPill status={inventoryStatus} />}
            </div>
            <p className="text-3xl font-bold text-gray-900">
              {inventory ? `${inventory.items.length} items` : "No data"}
            </p>
            {expiringItem && (
              <p className="text-sm text-gray-600">{expiringItem}</p>
            )}
            <Link
              href="/inventory"
              className="text-sm font-medium text-[#0066ff] hover:underline inline-block pt-2"
            >
              View inventory &rarr;
            </Link>
          </div>
        </Card>

        <Card>
          <div className="space-y-3">
            <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">
              Promo
            </p>
            {promoLoading ? (
              <div className="flex items-center gap-2 text-gray-600">
                <Spinner />
                <span className="text-sm">Analyzing inventory...</span>
              </div>
            ) : suggestedPromo ? (
              <>
                <p className="text-2xl font-bold text-gray-900">
                  {suggestedPromo.title}
                </p>
                <p className="text-sm text-gray-600">
                  {suggestedPromo.discountPercent}% off for{" "}
                  {suggestedPromo.durationDays} days
                </p>
                <Link
                  href="/promo"
                  className="text-sm font-medium text-[#0066ff] hover:underline inline-block pt-2"
                >
                  See details &rarr;
                </Link>
              </>
            ) : canGeneratePromo ? (
              <button
                onClick={handleGeneratePromo}
                className="bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
                Generate promo
              </button>
            ) : (
              <p className="text-gray-600 text-sm">
                Add dishes and inventory first
              </p>
            )}
          </div>
        </Card>
      </section>

      {/* Promo Spotlight - only show if no active promos */}
      {suggestedPromo && activePromos.length === 0 && (
        <section>
          <Card className="border-l-4 border-l-amber-500 bg-gradient-to-r from-amber-50 to-white">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-3">
                  <h3 className="text-xl font-bold text-gray-900">
                    {suggestedPromo.title}
                  </h3>
                  <span className="bg-amber-500 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                    {suggestedPromo.discountPercent}% OFF
                  </span>
                </div>
                <p className="text-gray-600">
                  {suggestedPromo.items.map((i) => i.dishName).join(", ")} for{" "}
                  {suggestedPromo.durationDays} days
                </p>
                <p className="text-sm text-gray-500">
                  {suggestedPromo.explanation}
                </p>
              </div>
              <Link
                href="/promo"
                className="bg-amber-500 hover:bg-amber-600 text-white font-medium px-5 py-2.5 rounded-lg transition-colors whitespace-nowrap"
              >
                Review
              </Link>
            </div>
          </Card>
        </section>
      )}

      {/* Active Promos */}
      {activePromos.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-gray-900">Active Promos</h2>
          <div className="grid gap-4">
            {activePromos.map((promo) => (
              <Card key={promo.id} className="border-l-4 border-l-emerald-500">
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <Image
                        src="/ubereats-logo.png"
                        alt="Uber Eats"
                        width={120}
                        height={48}
                        className="h-12 w-auto rounded"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                          <h3 className="font-semibold text-gray-900">
                            {promo.title}
                          </h3>
                          <span className="bg-emerald-100 text-emerald-700 text-xs font-medium px-2 py-0.5 rounded">
                            LIVE
                          </span>
                        </div>
                        <p className="text-sm text-gray-600">
                          {promo.discountPercent}% off -{" "}
                          {promo.items.map((i) => i.dishName).join(", ")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        className="text-sm font-medium text-pink-600 hover:text-pink-700 flex items-center gap-1.5 border border-pink-200 px-3 py-1.5 rounded-lg hover:bg-pink-50 transition-colors"
                        onClick={() => alert("Share on Instagram - coming soon!")}
                      >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                        </svg>
                        Share on Insta
                      </button>
                      <Link
                        href="/promo"
                        className="text-sm font-medium text-[#0066ff] hover:underline"
                      >
                        View details
                      </Link>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
