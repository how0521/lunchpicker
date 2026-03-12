import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '午餐決定器 🍱',
  description: '隨機幫你決定今天吃什麼！',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-TW">
      <body className="bg-orange-50 min-h-screen">{children}</body>
    </html>
  );
}
