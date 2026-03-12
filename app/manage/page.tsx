'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { supabase, type Restaurant } from '@/lib/supabase';

export default function ManagePage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchRestaurants();
  }, []);

  const fetchRestaurants = async () => {
    const { data, error } = await supabase
      .from('restaurants')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) setRestaurants(data);
  };

  const addRestaurant = async () => {
    const name = input.trim();
    if (!name) return;
    setLoading(true);
    await supabase.from('restaurants').insert({ name });
    setInput('');
    await fetchRestaurants();
    setLoading(false);
    inputRef.current?.focus();
  };

  const deleteRestaurant = async (id: string) => {
    await supabase.from('restaurants').delete().eq('id', id);
    await fetchRestaurants();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') addRestaurant();
  };

  return (
    <main className="min-h-screen flex flex-col items-center py-10 px-4">
      {/* Header */}
      <div className="flex items-center w-full max-w-md mb-8 gap-3">
        <Link
          href="/"
          className="text-orange-400 hover:text-orange-500 transition text-2xl leading-none"
        >
          ←
        </Link>
        <h1 className="text-2xl font-bold text-orange-500">管理餐廳</h1>
        <span className="ml-auto text-sm text-gray-400">{restaurants.length} 間</span>
      </div>

      {/* Input */}
      <div className="w-full max-w-md flex gap-2 mb-6">
        <input
          ref={inputRef}
          type="text"
          placeholder="新增餐廳名稱…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          className="flex-1 rounded-xl border border-orange-200 bg-white px-4 py-3 text-gray-700 shadow-sm outline-none focus:ring-2 focus:ring-orange-300 transition"
        />
        <button
          onClick={addRestaurant}
          disabled={loading || !input.trim()}
          className="bg-orange-400 hover:bg-orange-500 disabled:opacity-40 text-white font-semibold px-5 py-3 rounded-xl shadow transition active:scale-95 min-w-[72px] flex items-center justify-center"
        >
          {loading ? (
            <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin inline-block" />
          ) : '新增'}
        </button>
      </div>

      {/* List */}
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-orange-100 overflow-hidden">
        {restaurants.length === 0 ? (
          <p className="text-center text-gray-300 py-10 text-sm">還沒有餐廳，快新增幾個吧！</p>
        ) : (
          <ul>
            {restaurants.map((r, i) => (
              <li
                key={r.id}
                className={`flex items-center justify-between px-5 py-3.5 ${
                  i !== restaurants.length - 1 ? 'border-b border-orange-50' : ''
                } hover:bg-orange-50 transition`}
              >
                <span className="text-gray-700">{r.name}</span>
                <button
                  onClick={() => deleteRestaurant(r.id)}
                  className="text-gray-300 hover:text-red-400 transition text-lg leading-none"
                  title="刪除"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
