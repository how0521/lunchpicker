'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { supabase, type Restaurant } from '@/lib/supabase';

const COLORS = [
  '#FF6B6B', '#FF9F43', '#FECA57', '#48DBFB',
  '#FF9FF3', '#54A0FF', '#1DD1A1', '#F368E0',
  '#00D2D3', '#5F27CD',
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function slicePath(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const s = polarToCartesian(cx, cy, r, startAngle);
  const e = polarToCartesian(cx, cy, r, endAngle);
  const large = endAngle - startAngle > 180 ? 1 : 0;
  return `M${cx},${cy} L${s.x},${s.y} A${r},${r},0,${large},1,${e.x},${e.y} Z`;
}

export default function Home() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const [animating, setAnimating] = useState(false);
  const currentRotationRef = useRef(0);

  useEffect(() => {
    fetchRestaurants();
    const channel = supabase
      .channel('restaurants-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'restaurants' }, () => fetchRestaurants())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const fetchRestaurants = async () => {
    const { data, error } = await supabase
      .from('restaurants')
      .select('*')
      .order('created_at', { ascending: true });
    if (!error && data) setRestaurants(data);
  };

  const spin = () => {
    if (spinning || restaurants.length === 0) return;
    setWinner(null);
    setSpinning(true);
    setAnimating(true);

    const extraSpins = 6 + Math.floor(Math.random() * 4);
    const extraDeg = Math.random() * 360;
    const totalAdd = extraSpins * 360 + extraDeg;
    const newRotation = currentRotationRef.current + totalAdd;
    currentRotationRef.current = newRotation;
    setRotation(newRotation);

    setTimeout(() => {
      const n = restaurants.length;
      const segAngle = 360 / n;
      const normalizedAngle = ((newRotation % 360) + 360) % 360;
      const pointerAngle = (360 - normalizedAngle + 360) % 360;
      const winnerIndex = Math.floor(pointerAngle / segAngle) % n;
      setWinner(restaurants[winnerIndex].name);
      setSpinning(false);
      setAnimating(false);
    }, 4500);
  };

  const size = 300;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 6;
  const n = restaurants.length;

  return (
    <main className="min-h-screen flex flex-col items-center justify-center py-10 px-4">
      {/* Header */}
      <div className="flex items-center justify-between w-full max-w-md mb-8">
        <div>
          <h1 className="text-3xl font-bold text-orange-500 tracking-wide">🍱 午餐決定器</h1>
          <p className="text-gray-400 text-sm">今天吃什麼，讓命運決定！</p>
        </div>
        <Link
          href="/manage"
          className="text-sm bg-white border border-orange-200 text-orange-500 px-4 py-2 rounded-xl shadow-sm hover:bg-orange-100 transition"
        >
          管理餐廳
        </Link>
      </div>

      {/* Wheel */}
      <div className="relative mb-8 flex items-center justify-center">
        {/* Pointer */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-2 z-10 drop-shadow-md">
          <div className="w-0 h-0 border-l-[12px] border-r-[12px] border-t-[28px] border-l-transparent border-r-transparent border-t-red-500" />
        </div>

        <svg
          width={size}
          height={size}
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: animating
              ? 'transform 4.5s cubic-bezier(0.17, 0.67, 0.12, 0.99)'
              : 'none',
          }}
        >
          {n === 0 ? (
            <>
              <circle cx={cx} cy={cy} r={r} fill="#FED7AA" />
              <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" fill="#F97316" fontSize={13}>
                尚無餐廳
              </text>
            </>
          ) : (
            restaurants.map((restaurant, i) => {
              const startAngle = i * (360 / n);
              const endAngle = (i + 1) * (360 / n);
              const midAngle = (startAngle + endAngle) / 2;
              const textPos = polarToCartesian(cx, cy, r * 0.62, midAngle);
              const label = restaurant.name.length > 6
                ? restaurant.name.slice(0, 5) + '…'
                : restaurant.name;
              return (
                <g key={restaurant.id}>
                  <path
                    d={slicePath(cx, cy, r, startAngle, endAngle)}
                    fill={COLORS[i % COLORS.length]}
                    stroke="white"
                    strokeWidth={2}
                  />
                  <text
                    x={textPos.x}
                    y={textPos.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="white"
                    fontSize={n > 7 ? 10 : 12}
                    fontWeight="bold"
                    transform={`rotate(${midAngle}, ${textPos.x}, ${textPos.y})`}
                    style={{ pointerEvents: 'none' }}
                  >
                    {label}
                  </text>
                </g>
              );
            })
          )}
          <circle cx={cx} cy={cy} r={18} fill="white" stroke="#FED7AA" strokeWidth={3} />
        </svg>
      </div>

      {/* Spin button */}
      <button
        onClick={spin}
        disabled={spinning || n === 0}
        className="w-full max-w-md bg-orange-500 hover:bg-orange-600 disabled:opacity-40 text-white text-xl font-bold py-5 rounded-2xl shadow-lg transition active:scale-95 mb-6"
      >
        {spinning ? '🎲 旋轉中…' : '🎲 旋轉！'}
      </button>

      {/* Result */}
      {winner && !spinning && (
        <div className="w-full max-w-md text-center rounded-2xl bg-white border-2 border-orange-300 shadow-md py-8 px-6 animate-bounce-once">
          <p className="text-gray-400 text-sm mb-2">今天就吃這個！</p>
          <p className="text-3xl font-extrabold text-orange-500">{winner}</p>
        </div>
      )}

      {n === 0 && (
        <p className="text-gray-400 text-sm mt-2">
          還沒有餐廳，
          <Link href="/manage" className="text-orange-400 underline">點此新增</Link>
        </p>
      )}
    </main>
  );
}
