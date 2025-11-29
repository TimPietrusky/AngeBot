"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Dish, InventorySnapshot, InventoryItem } from "@/lib/types";

function Spinner() {
  return (
    <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white rounded-xl shadow-sm border border-gray-200 ${className}`}>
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
  const labels = { ok: "OK", warning: "Expiring Soon", critical: "Expiring" };
  return (
    <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${styles[status]}`}>
      {labels[status]}
    </span>
  );
}

export default function InventoryPage() {
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [inventorySnapshot, setInventorySnapshot] = useState<InventorySnapshot | null>(null);
  const [isInventoryLoading, setIsInventoryLoading] = useState(false);
  const [isPromoLoading, setIsPromoLoading] = useState(false);
  const [inventoryError, setInventoryError] = useState<string | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [promoGenerated, setPromoGenerated] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchDishes();
    fetchInventory();
  }, []);

  const fetchDishes = async () => {
    try {
      const res = await fetch("/api/dishes");
      if (res.ok) {
        const data = await res.json();
        setDishes(data.dishes);
      }
    } catch (e) {
      console.error("Failed to fetch dishes");
    }
  };

  const fetchInventory = async () => {
    try {
      const res = await fetch("/api/inventory/latest");
      if (res.ok) {
        const data = await res.json();
        setInventorySnapshot(data.snapshot);
      }
    } catch (e) {
      console.error("Failed to fetch inventory");
    }
  };

  const runPromoAgent = async () => {
    setIsPromoLoading(true);
    try {
      const res = await fetch("/api/plan-promo", { method: "POST" });
      if (res.ok) {
        setPromoGenerated(true);
      }
    } catch {
      console.error("Failed to generate promo");
    } finally {
      setIsPromoLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    setReceiptPreview(previewUrl);

    setIsInventoryLoading(true);
    setInventoryError(null);
    setPromoGenerated(false);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/parse-receipt", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Failed to parse receipt");

      const data = await res.json();
      setInventorySnapshot(data.snapshot);
      
      // Auto-run promo agent if we have dishes
      if (dishes.length > 0) {
        await runPromoAgent();
      }
    } catch (e) {
      setInventoryError("Failed to process receipt. Please try again.");
    } finally {
      setIsInventoryLoading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const calculateMaxDishes = (item: InventoryItem) => {
    if (!dishes.length) return null;
    const matchingDish =
      dishes.find(d => d.name === "Salami Pizza" && d.ingredients.some(i => i.id === item.id)) ||
      dishes.find(d => d.ingredients.some(i => i.id === item.id));

    if (!matchingDish) return null;
    const ingredientUsage = matchingDish.ingredients.find(i => i.id === item.id);
    if (!ingredientUsage || ingredientUsage.amountPerDish <= 0) return null;

    if (item.unit !== ingredientUsage.unit) {
      if (item.unit === "kg" && ingredientUsage.unit === "g") {
        return Math.floor((item.quantity * 1000) / ingredientUsage.amountPerDish);
      }
      if (item.unit === "l" && ingredientUsage.unit === "ml") {
        return Math.floor((item.quantity * 1000) / ingredientUsage.amountPerDish);
      }
      return null;
    }
    return Math.floor(item.quantity / ingredientUsage.amountPerDish);
  };

  const getDishNameForCalculation = (item: InventoryItem) => {
    const matchingDish =
      dishes.find(d => d.name === "Salami Pizza" && d.ingredients.some(i => i.id === item.id)) ||
      dishes.find(d => d.ingredients.some(i => i.id === item.id));
    return matchingDish ? matchingDish.name : null;
  };

  const getDaysUntilExpiry = (expiryDate?: string): number | null => {
    if (!expiryDate) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expiry = new Date(expiryDate);
    expiry.setHours(0, 0, 0, 0);
    return Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  };

  const getExpiryStatus = (expiryDate?: string): "critical" | "warning" | "ok" | null => {
    const days = getDaysUntilExpiry(expiryDate);
    if (days === null) return null;
    if (days <= 3) return "critical";
    if (days <= 7) return "warning";
    return "ok";
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">Inventory from receipts</h1>
        <p className="text-gray-600">
          Upload your latest delivery receipt. We'll read the items and track your stock.
        </p>
      </section>

      {/* Upload Card */}
      <Card className="p-6">
        <div className="space-y-4">
          <div className="flex items-center justify-center w-full">
            <label
              htmlFor="dropzone-file"
              className="flex flex-col items-center justify-center w-full h-36 border-2 border-gray-300 border-dashed rounded-xl cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors"
            >
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <svg className="w-10 h-10 mb-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <p className="mb-2 text-sm text-gray-600">
                  <span className="font-semibold text-[#0066ff]">Click to upload</span> or drag and drop
                </p>
                <p className="text-xs text-gray-500">PNG or JPG receipt image</p>
              </div>
              <input
                id="dropzone-file"
                type="file"
                className="hidden"
                accept="image/png, image/jpeg, image/jpg"
                onChange={handleFileUpload}
                ref={fileInputRef}
              />
            </label>
          </div>

          {(isInventoryLoading || isPromoLoading) && (
            <div className="flex items-center justify-center gap-3 text-gray-600 py-4">
              <Spinner />
              <span>{isInventoryLoading ? "Reading your receipt..." : "Generating promo suggestions..."}</span>
            </div>
          )}

          {inventoryError && (
            <p className="text-red-500 text-sm text-center">{inventoryError}</p>
          )}

          {promoGenerated && !isPromoLoading && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center gap-2 text-emerald-700">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="font-medium">Promo suggestion created based on your inventory!</span>
              </div>
              <p className="text-sm text-gray-600">
                We analyzed your stock and created a promo to help sell items before they expire.
              </p>
              <div className="flex gap-3">
                <Link
                  href="/promo"
                  className="bg-emerald-500 hover:bg-emerald-600 text-white font-medium px-4 py-2 rounded-lg transition-colors text-sm"
                >
                  Review promo
                </Link>
                <Link
                  href="/"
                  className="bg-white hover:bg-gray-50 text-gray-700 font-medium px-4 py-2 rounded-lg border border-gray-200 transition-colors text-sm"
                >
                  Back to dashboard
                </Link>
              </div>
            </div>
          )}

          {receiptPreview && (
            <div className="mt-4">
              <p className="text-sm font-medium text-gray-500 mb-2">Uploaded receipt:</p>
              <div className="relative rounded-lg overflow-hidden border border-gray-200">
                <img
                  src={receiptPreview}
                  alt="Uploaded receipt"
                  className="w-full max-h-[500px] object-contain bg-gray-50"
                />
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Inventory Table */}
      {inventorySnapshot && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">Latest inventory snapshot</h2>
            <p className="text-sm text-gray-500">
              Last updated: {new Date(inventorySnapshot.createdAt).toLocaleString()}
            </p>
          </div>

          <Card className="overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ingredient
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Quantity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Expiry
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Max dishes
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {inventorySnapshot.items.map((item, idx) => {
                  const maxDishes = calculateMaxDishes(item);
                  const dishName = getDishNameForCalculation(item);
                  const expiryStatus = getExpiryStatus(item.expiryDate);
                  const daysLeft = getDaysUntilExpiry(item.expiryDate);

                  return (
                    <tr
                      key={idx}
                      className={
                        expiryStatus === "critical"
                          ? "bg-red-50"
                          : expiryStatus === "warning"
                          ? "bg-amber-50"
                          : "hover:bg-gray-50"
                      }
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        <div className="flex items-center gap-2">
                          {item.name}
                          {expiryStatus && expiryStatus !== "ok" && (
                            <StatusPill status={expiryStatus} />
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {item.quantity} {item.unit}
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm ${
                        expiryStatus === "critical"
                          ? "text-red-600 font-bold"
                          : expiryStatus === "warning"
                          ? "text-amber-600 font-medium"
                          : "text-gray-600"
                      }`}>
                        {item.expiryDate ? (
                          <span>
                            {item.expiryDate}
                            {daysLeft !== null && (
                              <span className="ml-2 text-xs opacity-75">
                                ({daysLeft <= 0 ? "expired" : `${daysLeft}d left`})
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {maxDishes !== null ? (
                          <span title={`Based on ${dishName}`}>
                            {maxDishes} {dishName ? "portions" : ""}
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        </section>
      )}
    </div>
  );
}
