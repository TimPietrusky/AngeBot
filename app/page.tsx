"use client";

import { useState, useEffect, useRef } from "react";
import { Dish, InventorySnapshot, InventoryItem } from "@/lib/types";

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

export default function Home() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [generatedDish, setGeneratedDish] = useState<Dish | null>(null);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Inventory state
  const [inventorySnapshot, setInventorySnapshot] =
    useState<InventorySnapshot | null>(null);
  const [isInventoryLoading, setIsInventoryLoading] = useState(false);
  const [inventoryError, setInventoryError] = useState<string | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setGeneratedDish(null);

    try {
      const res = await fetch("/api/parse-recipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });

      if (!res.ok) throw new Error("Failed to parse recipe");

      const data = await res.json();
      setGeneratedDish(data.dish);
      fetchDishes(); // Refresh list
    } catch (e) {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Create preview URL
    const previewUrl = URL.createObjectURL(file);
    setReceiptPreview(previewUrl);

    setIsInventoryLoading(true);
    setInventoryError(null);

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

    // Find Salami Pizza or any dish that uses this ingredient
    // Prioritize "Salami Pizza" as per requirement, otherwise just find the first match
    const matchingDish =
      dishes.find(
        (d) =>
          d.name === "Salami Pizza" &&
          d.ingredients.some((i) => i.id === item.id)
      ) || dishes.find((d) => d.ingredients.some((i) => i.id === item.id));

    if (!matchingDish) return null;

    const ingredientUsage = matchingDish.ingredients.find(
      (i) => i.id === item.id
    );
    if (!ingredientUsage || ingredientUsage.amountPerDish <= 0) return null;

    // Simple conversion handling (g/ml/pcs matches only for now)
    // In a real app, we'd need a unit conversion library
    if (item.unit !== ingredientUsage.unit) {
      // Basic fallback: if item is kg and usage is g
      if (item.unit === "kg" && ingredientUsage.unit === "g") {
        return Math.floor(
          (item.quantity * 1000) / ingredientUsage.amountPerDish
        );
      }
      // If item is l and usage is ml
      if (item.unit === "l" && ingredientUsage.unit === "ml") {
        return Math.floor(
          (item.quantity * 1000) / ingredientUsage.amountPerDish
        );
      }

      // If units don't match and no simple conversion, return null or try to render as is
      // For the hackathon, we assume the AI normalizes to base units (g, ml) mostly
      if (item.unit !== ingredientUsage.unit) return null;
    }

    return Math.floor(item.quantity / ingredientUsage.amountPerDish);
  };

  const getDishNameForCalculation = (item: InventoryItem) => {
    const matchingDish =
      dishes.find(
        (d) =>
          d.name === "Salami Pizza" &&
          d.ingredients.some((i) => i.id === item.id)
      ) || dishes.find((d) => d.ingredients.some((i) => i.id === item.id));
    return matchingDish ? matchingDish.name : null;
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black p-8 font-sans">
      <main className="max-w-2xl mx-auto space-y-12">
        {/* Header */}
        <section className="space-y-4">
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">
            Teach me your dish
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400">
            Step 1 – Teach Stock2Sale what's on your menu. Describe one dish and
            let AI understand the recipe.
          </p>
        </section>

        {/* Form */}
        <section className="bg-white dark:bg-zinc-900 p-6 rounded-xl shadow-sm border border-zinc-200 dark:border-zinc-800">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-zinc-900 dark:text-zinc-200 mb-2">
                Dish name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Salami Pizza"
                className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-md bg-transparent dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-900 dark:text-zinc-200 mb-2">
                Dish description / recipe{" "}
                <span className="text-red-500">*</span>
              </label>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Thin crust pizza with tomato sauce, mozzarella and lots of salami. Per pizza we use around 230 g dough..."
                className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-md bg-transparent dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            {error && <p className="text-red-500 text-sm">{error}</p>}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-zinc-900 dark:bg-white text-white dark:text-black font-medium py-2.5 rounded-md hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Spinner />
                  Understanding...
                </>
              ) : (
                "Understand this dish"
              )}
            </button>
          </form>
        </section>

        {/* Generated Result */}
        {generatedDish && (
          <section className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 p-6 rounded-xl">
              <h3 className="text-xl font-semibold text-zinc-900 dark:text-white mb-4">
                {generatedDish.name}
              </h3>
              <div className="space-y-4 text-zinc-700 dark:text-zinc-300">
                <p>
                  Base price:{" "}
                  <span className="font-bold">
                    €{generatedDish.basePrice.toFixed(2)}
                  </span>
                </p>

                <div>
                  <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mb-2">
                    Ingredients per dish:
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {generatedDish.ingredients.map((ing) => (
                      <div
                        key={ing.id}
                        className="flex justify-between items-center p-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded text-sm"
                      >
                        <span className="font-medium">{ing.id}</span>
                        <span className="text-zinc-500 dark:text-zinc-400">
                          {ing.amountPerDish} {ing.unit}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-4 pt-4 border-t border-green-200 dark:border-green-800">
                We'll use this dish for future inventory and promo decisions.
              </p>
            </div>
          </section>
        )}

        {/* Inventory Upload Section (Step 2) */}
        <section className="space-y-4 pt-8 border-t border-zinc-200 dark:border-zinc-800">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">
              Step 2 – Upload a delivery receipt
            </h2>
            <p className="text-zinc-600 dark:text-zinc-400">
              Upload a photo of your latest delivery receipt. Stock2Sale will
              read your ingredients and build today's inventory.
            </p>
          </div>

          <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl shadow-sm border border-zinc-200 dark:border-zinc-800">
            <div className="space-y-4">
              <div className="flex items-center justify-center w-full">
                <label
                  htmlFor="dropzone-file"
                  className="flex flex-col items-center justify-center w-full h-32 border-2 border-zinc-300 dark:border-zinc-700 border-dashed rounded-lg cursor-pointer bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
                >
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <svg
                      className="w-8 h-8 mb-4 text-zinc-500 dark:text-zinc-400"
                      aria-hidden="true"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 20 16"
                    >
                      <path
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L8 8m2-2 2 2"
                      />
                    </svg>
                    <p className="mb-2 text-sm text-zinc-500 dark:text-zinc-400">
                      <span className="font-semibold">Click to upload</span> or
                      drag and drop
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      PNG or JPG
                    </p>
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

              {isInventoryLoading && (
                <div className="flex items-center justify-center gap-3 text-zinc-600 dark:text-zinc-400">
                  <Spinner />
                  <span>Reading your receipt...</span>
                </div>
              )}

              {inventoryError && (
                <p className="text-red-500 text-sm text-center">
                  {inventoryError}
                </p>
              )}

              {/* Receipt Preview */}
              {receiptPreview && (
                <div className="mt-4">
                  <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mb-2">
                    Uploaded receipt:
                  </p>
                  <div className="relative rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-700">
                    <img
                      src={receiptPreview}
                      alt="Uploaded receipt"
                      className="w-full max-h-64 object-contain bg-zinc-100 dark:bg-zinc-800"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Inventory Table */}
        {inventorySnapshot && (
          <section className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-white">
              Current Inventory
            </h2>
            <div className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
              <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800">
                <thead className="bg-zinc-50 dark:bg-zinc-900">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      Ingredient
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      Quantity
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      Expiry
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      Max dishes
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-black divide-y divide-zinc-200 dark:divide-zinc-800">
                  {inventorySnapshot.items.map((item, idx) => {
                    const maxDishes = calculateMaxDishes(item);
                    const dishName = getDishNameForCalculation(item);

                    return (
                      <tr key={idx}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-zinc-900 dark:text-white">
                          {item.name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-500 dark:text-zinc-400">
                          {item.quantity} {item.unit}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-500 dark:text-zinc-400">
                          {item.expiryDate || "–"}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-500 dark:text-zinc-400">
                          {maxDishes !== null ? (
                            <span title={`Based on ${dishName}`}>
                              {maxDishes} {dishName ? "portions" : ""}
                            </span>
                          ) : (
                            "–"
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 text-center">
              We matched your stock to your recipes. Next step: use this to plan
              promos and avoid waste.
            </p>
          </section>
        )}

        {/* List */}
        <section className="space-y-4 pt-8 border-t border-zinc-200 dark:border-zinc-800">
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">
            Your dishes
          </h2>

          {dishes.length === 0 ? (
            <p className="text-zinc-500 dark:text-zinc-500 italic">
              No dishes saved yet.
            </p>
          ) : (
            <div className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
              <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800">
                <thead className="bg-zinc-50 dark:bg-zinc-900">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      Price
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      Ingredients
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-black divide-y divide-zinc-200 dark:divide-zinc-800">
                  {dishes.map((dish) => (
                    <tr key={dish.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-zinc-900 dark:text-white">
                        {dish.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-500 dark:text-zinc-400">
                        €{dish.basePrice.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-sm text-zinc-500 dark:text-zinc-400">
                        <div className="flex flex-col gap-1">
                          {dish.ingredients.map((ing) => (
                            <span key={ing.id} className="text-xs">
                              {ing.id}: {ing.amountPerDish}
                              {ing.unit}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
