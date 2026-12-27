'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { approveDeviceCode } from '@/lib/storage';
import { TutuMascot } from '@/components/mascot/TutuMascot';
import { HomeButton } from '@/components/ui/HomeButton';

function PairForm() {
  const searchParams = useSearchParams();
  const fromParent = searchParams.get('from') === 'parent';
  const [code, setCode] = useState(searchParams.get('code') || '');
  const [email, setEmail] = useState('orangtua@edtech.studio');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('submitting');
    setMessage('');
    try {
      const res = await approveDeviceCode(code, email);
      setStatus('done');
      setMessage(`Berhasil menghubungkan ${res.device_name}! Cek layar TV kamu sekarang.`);
    } catch (err) {
      setStatus('error');
      setMessage((err as Error).message || 'Kode tidak valid atau sudah kedaluwarsa');
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-sky-200 via-sky-100 to-amber-50 p-6">
      <div className="w-full max-w-md rounded-[32px] border-4 border-white bg-white p-7 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <HomeButton
            href={fromParent ? '/parent' : '/'}
            icon={fromParent ? '←' : '🏠'}
            label={fromParent ? 'Kembali' : undefined}
            ariaLabel={fromParent ? 'Kembali ke Area Orang Tua' : 'Kembali ke Beranda'}
          />
          <span className="text-xs font-extrabold text-slate-400">Pairing TV</span>
        </div>

        <div className="mb-6 flex flex-col items-center text-center">
          <TutuMascot size={92} expression={status === 'done' ? 'celebrate' : 'happy'} />
          <h1 className="font-display mt-3 text-2xl font-bold text-slate-800 md:text-3xl">
            Hubungkan TV Pulau Kata
          </h1>
          <p className="mt-1 text-sm font-bold text-slate-500">
            Masukkan kode pairing yang tampil di layar TV (tersinkron ke EdTech Studio)
          </p>
        </div>

        {status === 'done' ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-6 text-center text-emerald-800">
            <span className="text-4xl">✅</span>
            <p className="text-base font-extrabold">{message}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {fromParent ? (
                <Link
                  href="/parent"
                  className="rounded-full bg-emerald-500 px-6 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_#15803d]"
                >
                  ← Kembali ke Area Orang Tua
                </Link>
              ) : (
                <Link
                  href="/"
                  className="rounded-full bg-emerald-500 px-6 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_#15803d]"
                >
                  🏠 Beranda
                </Link>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="pair-code"
                className="mb-1.5 block text-sm font-extrabold text-slate-600"
              >
                Kode Pairing TV
              </label>
              <input
                id="pair-code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="ABCD-1234"
                required
                className="font-display w-full rounded-2xl border-2 border-sky-200 bg-sky-50 px-4 py-3 text-center text-2xl font-bold tracking-widest text-sky-800 focus:border-sky-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="pair-email"
                className="mb-1.5 block text-sm font-extrabold text-slate-600"
              >
                Email Orang Tua
              </label>
              <input
                id="pair-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-2xl border-2 border-slate-200 px-4 py-3 text-base font-bold text-slate-800 focus:border-sky-500 focus:outline-none"
              />
            </div>

            {status === 'error' && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-extrabold text-rose-600">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={status === 'submitting'}
              className="font-display w-full rounded-full bg-emerald-500 py-3.5 text-lg font-bold text-white shadow-[0_5px_0_#15803d] transition hover:brightness-105 disabled:opacity-60"
            >
              {status === 'submitting' ? 'Menghubungkan...' : 'Setujui & Hubungkan TV ✓'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

export default function CompanionPairPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center font-bold text-white">Memuat...</div>}>
      <PairForm />
    </Suspense>
  );
}
