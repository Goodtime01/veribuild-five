import type { Metadata, Viewport } from 'next';
import { PwaRegister } from '@/components/PwaRegister';
import './globals.css';

export const metadata: Metadata = {
  title: 'VeriBuild Africa — Escrow-Protected Remote Construction',
  description:
    'No Video Proof = No Money. Build safely across all 774 LGAs in Nigeria, Ghana, Kenya & Rwanda.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'VeriBuild',
  },
};

export const viewport: Viewport = {
  themeColor: '#059669',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased bg-slate-950 text-slate-100">
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}