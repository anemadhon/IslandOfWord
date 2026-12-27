'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { sound } from '@/lib/audio';
import { useAppState } from '@/context/AppStateContext';
import { TutuMascot } from '@/components/mascot/TutuMascot';
import { ParentalGateModal } from '@/components/parent/ParentalGateModal';
import { HomeButton } from '@/components/ui/HomeButton';

function NightExitContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fromParent = searchParams.get('from') === 'parent';
  const { state } = useAppState();
  const [gateOpen, setGateOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      sound.speak(
        'Huaam... Tutu sudah ngantuk nih. Hebat sekali belajarnya hari ini! Kita main lagi besok ya!'
      );
    }, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      sound.stopSpeech();
    };
  }, []);

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-900 p-6 text-center text-white">
      {fromParent && (
        <div className="absolute top-5 left-5">
          <HomeButton
            variant="dark"
            href="/parent"
            icon="←"
            label="Kembali ke Area Orang Tua"
            ariaLabel="Kembali ke Area Orang Tua"
          />
        </div>
      )}

      <div className="pop-in flex max-w-lg flex-col items-center gap-5">
        <div className="text-4xl tracking-[16px]">✨🌙✨</div>
        <TutuMascot size={150} expression="sleepy" />

        <h1 className="font-display text-3xl font-bold text-amber-100 md:text-4xl">
          Huaam... Tutu Sudah Ngantuk
        </h1>

        <p className="text-base font-semibold leading-relaxed text-indigo-100 md:text-lg">
          Terima kasih sudah bermain dan belajar hebat hari ini,{' '}
          <strong className="text-amber-200">{state.profile.name || 'Penjelajah'}</strong>! Yuk
          istirahat dulu, besok kita lanjutkan petualangan di Pulau Kata lagi ya!
        </p>

        <button
          type="button"
          onClick={() => {
            sound.playTap();
            setGateOpen(true);
          }}
          className="mt-4 rounded-full border-2 border-white/30 bg-white/10 px-6 py-3 text-sm font-extrabold text-white backdrop-blur-xs transition hover:bg-white/20"
        >
          🔒 Buka Kunci (Orang Tua)
        </button>
      </div>

      <ParentalGateModal
        open={gateOpen}
        subtitle="Jawab hitungan berikut untuk keluar dari Mode Tidur:"
        onClose={() => setGateOpen(false)}
        onUnlock={() => {
          sound.stopSpeech();
          setGateOpen(false);
          router.push(fromParent ? '/parent' : '/');
        }}
      />
    </main>
  );
}

export default function NightExitPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-white font-bold">
          Memuat...
        </main>
      }
    >
      <NightExitContent />
    </Suspense>
  );
}
