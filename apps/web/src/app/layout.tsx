import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AppStateProvider } from '@/context/AppStateContext';
import { ConfettiLayer } from '@/components/ui/ConfettiLayer';
import { ToastBanner } from '@/components/ui/ToastBanner';

export const metadata: Metadata = {
  title: 'IslandOfWord (Pulau Kata) — Belajar Membaca Anak 3–7 Tahun',
  description:
    'Aplikasi edukasi membaca anak usia 3–7 tahun bersama Tutu si kura-kura pulau. Mobile First, Tablet, dan Android TV.',
};

export const viewport: Viewport = {
  themeColor: '#38BDF8',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito:wght@600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased selection:bg-amber-200">
        <AppStateProvider>
          {children}
          <ConfettiLayer />
          <ToastBanner />
        </AppStateProvider>
      </body>
    </html>
  );
}
