"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { PromoPlan, UberMenuPatch, Dish, InventorySnapshot } from "@/lib/types";
import Link from "next/link";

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

export default function PromoPage() {
  const router = useRouter();
  const [promoPlan, setPromoPlan] = useState<PromoPlan | null>(null);
  const [uberPatch, setUberPatch] = useState<UberMenuPatch | null>(null);
  const [isPromoLoading, setIsPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoActivated, setPromoActivated] = useState(false);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [inventory, setInventory] = useState<InventorySnapshot | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/dishes").then(r => r.ok ? r.json() : { dishes: [] }),
      fetch("/api/inventory/latest").then(r => r.ok ? r.json() : { snapshot: null }),
    ]).then(([dishData, invData]) => {
      setDishes(dishData.dishes || []);
      setInventory(invData.snapshot);
      
      // Load cached promo
      const cachedPromo = sessionStorage.getItem("lastPromoPlan");
      const cachedPatch = sessionStorage.getItem("lastUberPatch");
      if (cachedPromo) setPromoPlan(JSON.parse(cachedPromo));
      if (cachedPatch) setUberPatch(JSON.parse(cachedPatch));
      
      // Check if already activated
      const activePromos = sessionStorage.getItem("activePromos");
      if (activePromos && cachedPromo) {
        const active = JSON.parse(activePromos) as PromoPlan[];
        const current = JSON.parse(cachedPromo) as PromoPlan;
        if (active.some(p => p.title === current.title)) {
          setPromoActivated(true);
        }
      }
      
      setLoading(false);
    });
  }, []);

  const handleRunStockAgent = async () => {
    setIsPromoLoading(true);
    setPromoError(null);
    setPromoPlan(null);
    setUberPatch(null);
    setUberSent(false);
    setPromoActivated(false);

    try {
      const res = await fetch("/api/plan-promo", { method: "POST" });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || "Failed to plan promo");
      }

      const data = await res.json();
      setPromoPlan(data.promoPlan);
      setUberPatch(data.uberPatch);
      sessionStorage.setItem("lastPromoPlan", JSON.stringify(data.promoPlan));
      sessionStorage.setItem("lastUberPatch", JSON.stringify(data.uberPatch));
    } catch (e) {
      setPromoError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setIsPromoLoading(false);
    }
  };

  const handleActivatePromo = () => {
    if (!promoPlan) return;
    
    // Save to active promos
    const existing = sessionStorage.getItem("activePromos");
    const activePromos: PromoPlan[] = existing ? JSON.parse(existing) : [];
    
    // Check if already active
    if (!activePromos.some(p => p.title === promoPlan.title)) {
      activePromos.push(promoPlan);
      sessionStorage.setItem("activePromos", JSON.stringify(activePromos));
    }
    
    setPromoActivated(true);
    setUberSent(true);
    
    // Redirect to dashboard
    router.push("/");
  };

  const canRunAgent = dishes.length > 0 && inventory !== null;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#0066ff]"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">Promo from your stock</h1>
        <p className="text-gray-600">
          We use your recipes and inventory to design a promo that prevents waste.
        </p>
      </section>

      {/* Prerequisites Check */}
      {!canRunAgent && (
        <Card className="p-6 border-l-4 border-l-amber-500 bg-gradient-to-r from-amber-50 to-white">
          <div className="space-y-3">
            <h3 className="font-semibold text-gray-900">Before you can plan a promo</h3>
            <ul className="space-y-2 text-sm text-gray-600">
              {dishes.length === 0 && (
                <li className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-gray-200 flex items-center justify-center text-xs">1</span>
                  <Link href="/dishes" className="text-[#0066ff] hover:underline">Add at least one dish</Link>
                </li>
              )}
              {!inventory && (
                <li className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-gray-200 flex items-center justify-center text-xs">2</span>
                  <Link href="/inventory" className="text-[#0066ff] hover:underline">Upload a receipt to create inventory</Link>
                </li>
              )}
            </ul>
          </div>
        </Card>
      )}

      {/* Run Agent Button */}
      <button
        onClick={handleRunStockAgent}
        disabled={isPromoLoading || !canRunAgent}
        className="bg-amber-500 hover:bg-amber-600 text-white font-medium py-3 px-6 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
      >
        {isPromoLoading ? (
          <>
            <Spinner />
            Analyzing stock...
          </>
        ) : (
          "Generate new promo"
        )}
      </button>

      {promoError && (
        <p className="text-red-500 text-sm">{promoError}</p>
      )}

      {/* Promo Results */}
      {promoPlan && uberPatch && (
        <div className="space-y-6">
          {/* Promo Card */}
          <Card className={`p-6 border-l-4 ${promoActivated ? 'border-l-emerald-500 bg-gradient-to-r from-emerald-50 to-white' : 'border-l-amber-500 bg-gradient-to-r from-amber-50 to-white'}`}>
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <h3 className="text-xl font-bold text-gray-900">{promoPlan.title}</h3>
                {promoActivated && (
                  <span className="bg-emerald-500 text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></span>
                    LIVE
                  </span>
                )}
              </div>
              <span className={`${promoActivated ? 'bg-emerald-500' : 'bg-amber-500'} text-white text-sm font-bold px-3 py-1 rounded-full`}>
                {promoPlan.discountPercent}% OFF
              </span>
            </div>
            <p className="text-gray-600 text-sm mb-4">Duration: {promoPlan.durationDays} days</p>
            <div className="space-y-2">
              {promoPlan.items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex justify-between items-center p-3 bg-white border border-gray-200 rounded-lg"
                >
                  <span className="font-medium text-gray-900">{item.dishName}</span>
                  <div className="text-right">
                    <span className="text-gray-400 line-through text-sm mr-2">
                      {item.oldPrice.toFixed(2)}
                    </span>
                    <span className={`${promoActivated ? 'text-emerald-600' : 'text-amber-600'} font-bold`}>
                      {item.newPrice.toFixed(2)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Activate Button */}
            {!promoActivated && (
              <button
                onClick={handleActivatePromo}
                className="mt-4 w-full bg-emerald-500 hover:bg-emerald-600 text-white font-medium py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Activate this promo
              </button>
            )}
            
            {promoActivated && (
              <div className="mt-4 flex items-center gap-2 text-emerald-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="font-medium">Promo is now live on Uber Eats!</span>
              </div>
            )}
          </Card>

          {/* AI Explanation */}
          <Card className="p-5 border-l-4 border-l-[#0066ff] bg-gradient-to-r from-blue-50 to-white">
            <div className="flex gap-4">
              <div className="shrink-0 w-10 h-10 bg-[#0066ff] rounded-full flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <p className="text-gray-700 leading-relaxed">{promoPlan.explanation}</p>
            </div>
          </Card>

          {/* Fake Uber Preview */}
          <div className="max-w-sm mx-auto">
            <p className="text-sm font-medium text-gray-500 mb-3 text-center">Uber Eats Preview</p>
            <Card className="overflow-hidden shadow-lg">
              <div className="bg-[#06C167] p-4">
                <Image
                  src="/ubereats-logo.png"
                  alt="Uber Eats"
                  width={120}
                  height={48}
                  className="h-12 w-auto"
                />
                <h4 className="font-bold text-black mt-3">Maria&apos;s Pizzeria</h4>
              </div>
              <div className={`${promoActivated ? 'bg-emerald-500' : 'bg-amber-500'} text-white text-center py-2.5 px-4`}>
                <span className="font-medium text-sm">
                  {promoPlan.title} - {promoPlan.discountPercent}% off selected items
                </span>
              </div>
              <div className="p-4 space-y-3">
                {uberPatch.changes.slice(0, 3).map((change, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0"
                  >
                    <div>
                      <p className="font-medium text-gray-900 text-sm">{change.menu_item_name}</p>
                      <span className={`text-xs ${promoActivated ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'} px-2 py-0.5 rounded`}>
                        {change.promo_tag}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-gray-400 line-through text-xs block">
                        {change.old_price.toFixed(2)}
                      </span>
                      <span className="text-emerald-600 font-bold">
                        {change.new_price.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
