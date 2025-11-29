"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { StoredPromo, UberMenuPatch, Dish, InventorySnapshot, PromoPlanItem } from "@/lib/types";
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

function TransmitModal({ 
  isOpen, 
  status, 
  onClose 
}: { 
  isOpen: boolean; 
  status: 'transmitting' | 'done'; 
  onClose: () => void;
}) {
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" />
      <div className="relative bg-white rounded-2xl shadow-xl p-8 max-w-sm w-full mx-4 text-center">
        <div className="mb-6">
          <Image
            src="/ubereats-logo.png"
            alt="Uber Eats"
            width={160}
            height={64}
            className="h-16 w-auto mx-auto"
          />
        </div>
        
        {status === 'transmitting' ? (
          <div className="space-y-4">
            <div className="flex justify-center">
              <svg className="animate-spin h-10 w-10 text-[#06C167]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
            <p className="text-lg font-medium text-gray-900">Transmitting to Uber Eats...</p>
            <p className="text-sm text-gray-500">Sending your promo to the platform</p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex justify-center">
              <div className="w-16 h-16 bg-emerald-500 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">Done!</p>
              <p className="text-sm text-gray-500 mt-1">Your promo is now live</p>
            </div>
            <Link
              href="/"
              onClick={onClose}
              className="inline-block w-full bg-[#0066ff] hover:bg-[#0052cc] text-white font-medium py-3 px-6 rounded-lg transition-colors"
            >
              Back to dashboard
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

type EditableItem = PromoPlanItem & {
  selected: boolean;
};

export default function PromoPage() {
  const [promo, setPromo] = useState<StoredPromo | null>(null);
  const [editableItems, setEditableItems] = useState<EditableItem[]>([]);
  const [uberPatch, setUberPatch] = useState<UberMenuPatch | null>(null);
  const [isPromoLoading, setIsPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [inventory, setInventory] = useState<InventorySnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [showTransmitModal, setShowTransmitModal] = useState(false);
  const [transmitStatus, setTransmitStatus] = useState<'transmitting' | 'done'>('transmitting');

  const loadPromos = async () => {
    // Try to load suggested promo first, then active
    const suggestedRes = await fetch("/api/promos?status=suggested");
    if (suggestedRes.ok) {
      const data = await suggestedRes.json();
      if (data.promos?.length > 0) {
        const loadedPromo = data.promos[0];
        setPromo(loadedPromo);
        setEditableItems(loadedPromo.items.map((item: PromoPlanItem) => ({ ...item, selected: true })));
        return;
      }
    }
    
    // If no suggested, load most recent active
    const activeRes = await fetch("/api/promos?status=active");
    if (activeRes.ok) {
      const data = await activeRes.json();
      if (data.promos?.length > 0) {
        const loadedPromo = data.promos[0];
        setPromo(loadedPromo);
        setEditableItems(loadedPromo.items.map((item: PromoPlanItem) => ({ ...item, selected: true })));
      }
    }
  };

  useEffect(() => {
    Promise.all([
      fetch("/api/dishes").then(r => r.ok ? r.json() : { dishes: [] }),
      fetch("/api/inventory/latest").then(r => r.ok ? r.json() : { snapshot: null }),
    ]).then(async ([dishData, invData]) => {
      setDishes(dishData.dishes || []);
      setInventory(invData.snapshot);
      await loadPromos();
      setLoading(false);
    });
  }, []);

  const handleRunStockAgent = async () => {
    setIsPromoLoading(true);
    setPromoError(null);
    setPromo(null);
    setEditableItems([]);
    setUberPatch(null);

    try {
      const res = await fetch("/api/plan-promo", { method: "POST" });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || "Failed to plan promo");
      }

      const data = await res.json();
      setUberPatch(data.uberPatch);
      
      // Refetch promo from DB
      await loadPromos();
    } catch (e) {
      setPromoError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setIsPromoLoading(false);
    }
  };

  const toggleItemSelection = (idx: number) => {
    setEditableItems(items => 
      items.map((item, i) => i === idx ? { ...item, selected: !item.selected } : item)
    );
  };

  const updateItemPrice = (idx: number, newPrice: number) => {
    setEditableItems(items =>
      items.map((item, i) => i === idx ? { ...item, newPrice } : item)
    );
  };

  const selectedItems = editableItems.filter(item => item.selected);

  const handleActivatePromo = async () => {
    if (!promo || selectedItems.length === 0) return;
    
    // Show modal with transmitting state
    setTransmitStatus('transmitting');
    setShowTransmitModal(true);
    
    try {
      // Update promo with selected items and their edited prices
      const res = await fetch("/api/promos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          id: promo.id, 
          status: "active",
          items: selectedItems.map(({ selected, ...item }) => item)
        }),
      });
      
      if (!res.ok) throw new Error("Failed to activate promo");
      
      // Wait 2 seconds to simulate transmission
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Show done state
      setTransmitStatus('done');
    } catch {
      setShowTransmitModal(false);
      setPromoError("Failed to activate promo. Please try again.");
    }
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
      {promo && (
        <div className="space-y-6">
          {/* Promo Card */}
          <Card className={`p-6 border-l-4 ${promo.status === 'active' ? 'border-l-emerald-500 bg-gradient-to-r from-emerald-50 to-white' : 'border-l-amber-500 bg-gradient-to-r from-amber-50 to-white'}`}>
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <h3 className="text-xl font-bold text-gray-900">{promo.title}</h3>
                {promo.status === 'active' && (
                  <span className="bg-emerald-500 text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></span>
                    LIVE
                  </span>
                )}
              </div>
              <span className={`${promo.status === 'active' ? 'bg-emerald-500' : 'bg-amber-500'} text-white text-sm font-bold px-3 py-1 rounded-full`}>
                {promo.discountPercent}% OFF
              </span>
            </div>
            <p className="text-gray-600 text-sm mb-4">Duration: {promo.durationDays} days</p>
            
            {promo.status === 'suggested' && (
              <p className="text-sm text-gray-500 mb-3">Select dishes and adjust prices as needed:</p>
            )}
            
            <div className="space-y-2">
              {editableItems.map((item, idx) => (
                <div
                  key={idx}
                  className={`flex items-center gap-3 p-3 bg-white border rounded-lg transition-colors ${
                    item.selected ? 'border-gray-200' : 'border-gray-100 opacity-50'
                  }`}
                >
                  {promo.status === 'suggested' && (
                    <button
                      onClick={() => toggleItemSelection(idx)}
                      className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                        item.selected 
                          ? 'bg-amber-500 border-amber-500 text-white' 
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      {item.selected && (
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </button>
                  )}
                  <span className="font-medium text-gray-900 flex-1">{item.dishName}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-gray-400 line-through text-sm">
                      €{item.oldPrice.toFixed(2)}
                    </span>
                    {promo.status === 'suggested' ? (
                      <div className="flex items-center">
                        <span className="text-gray-500 mr-1">€</span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max={item.oldPrice}
                          value={item.newPrice}
                          onChange={(e) => updateItemPrice(idx, parseFloat(e.target.value) || 0)}
                          disabled={!item.selected}
                          className="w-20 px-2 py-1 text-right font-bold text-amber-600 border border-gray-200 rounded focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent disabled:opacity-50"
                        />
                      </div>
                    ) : (
                      <span className="text-emerald-600 font-bold">
                        €{item.newPrice.toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
            
            {promo.status === 'suggested' && selectedItems.length === 0 && (
              <p className="text-amber-600 text-sm mt-3">Select at least one dish to activate the promo.</p>
            )}
            
            {/* Activate Button */}
            {promo.status === 'suggested' && (
              <button
                onClick={handleActivatePromo}
                disabled={selectedItems.length === 0}
                className="mt-4 w-full bg-emerald-500 hover:bg-emerald-600 text-white font-medium py-3 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Activate promo ({selectedItems.length} {selectedItems.length === 1 ? 'dish' : 'dishes'})
              </button>
            )}
            
            {promo.status === 'active' && (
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
              <p className="text-gray-700 leading-relaxed">{promo.explanation}</p>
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
              <div className={`${promo.status === 'active' ? 'bg-emerald-500' : 'bg-amber-500'} text-white text-center py-2.5 px-4`}>
                <span className="font-medium text-sm">
                  {promo.title} - {promo.discountPercent}% off selected items
                </span>
              </div>
              <div className="p-4 space-y-3">
                {(promo.status === 'suggested' ? selectedItems : editableItems).slice(0, 3).map((item, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0"
                  >
                    <div>
                      <p className="font-medium text-gray-900 text-sm">{item.dishName}</p>
                      <span className={`text-xs ${promo.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'} px-2 py-0.5 rounded`}>
                        {Math.round((1 - item.newPrice / item.oldPrice) * 100)}% off
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-gray-400 line-through text-xs block">
                        €{item.oldPrice.toFixed(2)}
                      </span>
                      <span className="text-emerald-600 font-bold">
                        €{item.newPrice.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
                {(promo.status === 'suggested' ? selectedItems : editableItems).length === 0 && (
                  <p className="text-gray-400 text-sm text-center py-2">No dishes selected</p>
                )}
              </div>
            </Card>
          </div>

        </div>
      )}

      {/* Transmit Modal */}
      <TransmitModal 
        isOpen={showTransmitModal} 
        status={transmitStatus} 
        onClose={() => setShowTransmitModal(false)} 
      />
    </div>
  );
}
