import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'VeriBuild Africa — Escrow-Protected Remote Construction',
  description: 'No Video Proof = No Money. Build safely in Lagos, Uyo, Abuja, Ghana, Kenya & Rwanda.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased bg-slate-950 text-slate-100">{children}</body>
    </html>
  );
}