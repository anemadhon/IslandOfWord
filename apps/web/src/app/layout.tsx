import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'IslandOfWord (Pulau Kata) — Belajar Membaca Anak 3–7 Tahun',
  description:
    'Aplikasi edukasi membaca anak usia 3–7 tahun bersama Tutu si kura-kura pulau. Mobile First, Tablet, dan Android TV.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="antialiased selection:bg-amber-200">{children}</body>
    </html>
  );
}
