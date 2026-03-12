'use client';

import { useState, useEffect, useRef } from 'react';
import { supabase, type Restaurant } from '@/lib/supabase';

export default function Home() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [animKey, setAnimKey] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // 初次載入 + 即時訂閱
  useEffect(() => {
    fetchRestaurants();

    const channel = supabase
      .channel('restaurants-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'restaurants' },
        () => fetchRestaurants()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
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

  const pickRandom = () => {
    if (restaurants.length === 0) return;
    setResult(null);
    setSpinning(true);

    // 快速輪轉動畫：每 120ms 換一個名字，持續 1.8s 後定格
    let count = 0;
    const total = 15;
    const interval = setInterval(() => {
      const rand = restaurants[Math.floor(Math.random() * restaurants.length)];
      setResult(rand.name);
      count++;
      if (count >= total) {
        clearInterval(interval);
        setSpinning(false);
        setAnimKey((k) => k + 1); // 觸發彈出動畫
      }
    }, 120);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') addRestaurant();
  };

  return (
    <main className="min-h-screen flex flex-col items-center py-10 px-4">
      {/* 標題 */}
      <h1 className="text-3xl font-bold text-orange-500 mb-1 tracking-wide">🍱 午餐決定器</h1>
      <p className="text-gray-400 text-sm mb-8">今天吃什麼，讓命運決定！</p>

      {/* 輸入區 */}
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
          className="bg-orange-400 hover:bg-orange-500 disabled:opacity-40 text-white font-semibold px-5 py-3 rounded-xl shadow transition active:scale-95"
        >
          新增
        </button>
      </div>

      {/* 餐廳清單 */}
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-orange-100 mb-8 overflow-y-auto max-h-64">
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

      {/* 隨機抽選按鈕 */}
      <button
        onClick={pickRandom}
        disabled={restaurants.length === 0 || spinning}
        className="w-full max-w-md bg-orange-500 hover:bg-orange-600 disabled:opacity-40 text-white text-xl font-bold py-5 rounded-2xl shadow-lg transition active:scale-95 mb-8"
      >
        {spinning ? '🎲 抽選中…' : '🎲 吃什麼？'}
      </button>

      {/* 結果顯示 */}
      {result && (
        <div
          key={animKey}
          className={`w-full max-w-md text-center rounded-2xl bg-white border-2 border-orange-300 shadow-md py-8 px-6 ${
            !spinning ? 'animate-spin_once' : ''
          }`}
        >
          {spinning ? (
            <p className="text-2xl font-bold text-orange-400 animate-pulse">{result}</p>
          ) : (
            <>
              <p className="text-gray-400 text-sm mb-2">今天就吃這個！</p>
              <p className="text-3xl font-extrabold text-orange-500 animate-fade_in">{result}</p>
            </>
          )}
        </div>
      )}
    </main>
  );
}
