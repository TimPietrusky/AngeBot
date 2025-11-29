'use client';

import { useState, useEffect } from 'react';
import { Dish } from '@/lib/types';

export default function Home() {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [generatedDish, setGeneratedDish] = useState<Dish | null>(null);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDishes();
  }, []);

  const fetchDishes = async () => {
    try {
      const res = await fetch('/api/dishes');
      if (res.ok) {
        const data = await res.json();
        setDishes(data.dishes);
      }
    } catch (e) {
      console.error('Failed to fetch dishes');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setGeneratedDish(null);

    try {
      const res = await fetch('/api/parse-recipe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description }),
      });

      if (!res.ok) throw new Error('Failed to parse recipe');

      const data = await res.json();
      setGeneratedDish(data.dish);
      fetchDishes(); // Refresh list
    } catch (e) {
      setError('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black p-8 font-sans">
      <main className="max-w-2xl mx-auto space-y-12">
        
        {/* Header */}
        <section className="space-y-4">
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Teach me your dish</h1>
          <p className="text-zinc-600 dark:text-zinc-400">
            Step 1 – Teach Stock2Sale what’s on your menu. Describe one dish and let AI understand the recipe.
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
                Dish description / recipe <span className="text-red-500">*</span>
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
              className="w-full bg-zinc-900 dark:bg-white text-white dark:text-black font-medium py-2.5 rounded-md hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
            >
              {isLoading ? 'Understanding...' : 'Understand this dish'}
            </button>
          </form>
        </section>

        {/* Generated Result */}
        {generatedDish && (
          <section className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 p-6 rounded-xl">
              <h3 className="text-xl font-semibold text-zinc-900 dark:text-white mb-4">{generatedDish.name}</h3>
              <div className="space-y-4 text-zinc-700 dark:text-zinc-300">
                <p>Base price: <span className="font-bold">€{generatedDish.basePrice.toFixed(2)}</span></p>
                
                <div>
                  <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mb-2">Ingredients per dish:</p>
                  <div className="grid grid-cols-1 gap-2">
                    {generatedDish.ingredients.map((ing) => (
                      <div key={ing.id} className="flex justify-between items-center p-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded text-sm">
                        <span className="font-medium">{ing.id}</span>
                        <span className="text-zinc-500 dark:text-zinc-400">{ing.amountPerDish} {ing.unit}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-4 pt-4 border-t border-green-200 dark:border-green-800">
                We’ll use this dish for future inventory and promo decisions.
              </p>
            </div>
          </section>
        )}

        {/* List */}
        <section className="space-y-4 pt-8 border-t border-zinc-200 dark:border-zinc-800">
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">Your dishes</h2>
          
          {dishes.length === 0 ? (
            <p className="text-zinc-500 dark:text-zinc-500 italic">No dishes saved yet.</p>
          ) : (
            <div className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
              <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800">
                <thead className="bg-zinc-50 dark:bg-zinc-900">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Price</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Ingredients</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-black divide-y divide-zinc-200 dark:divide-zinc-800">
                  {dishes.map((dish) => (
                    <tr key={dish.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-zinc-900 dark:text-white">{dish.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-500 dark:text-zinc-400">€{dish.basePrice.toFixed(2)}</td>
                      <td className="px-6 py-4 text-sm text-zinc-500 dark:text-zinc-400">
                        <div className="flex flex-col gap-1">
                          {dish.ingredients.slice(0, 3).map(ing => (
                             <span key={ing.id} className="text-xs">{ing.id}: {ing.amountPerDish}{ing.unit}</span>
                          ))}
                          {dish.ingredients.length > 3 && <span className="text-xs text-zinc-400">+{dish.ingredients.length - 3} more</span>}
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
