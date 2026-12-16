'use client';

import React, { useEffect, useRef, useState } from 'react';
import { sound } from '@/lib/audio';

interface HoldBackButtonProps {
  onConfirm: () => void;
  onShortTap?: () => void;
  label?: string;
  durationMs?: number;
}

export function HoldBackButton({
  onConfirm,
  onShortTap,
  label = '← Tahan Keluar',
  durationMs = 1350,
}: HoldBackButtonProps) {
  const [progress, setProgress] = useState(0);
  const startRef = useRef<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const completedRef = useRef(false);

  const cancelHold = () => {
    startRef.current = null;
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setProgress(0);
  };

  useEffect(() => cancelHold, []);

  const handlePointerDown = () => {
    completedRef.current = false;
    startRef.current = Date.now();
    if (intervalRef.current) clearInterval(intervalRef.current);

    intervalRef.current = setInterval(() => {
      if (!startRef.current) return;
      const pct = Math.min(100, ((Date.now() - startRef.current) / durationMs) * 100);
      setProgress(pct);
      if (pct >= 100) {
        completedRef.current = true;
        cancelHold();
        sound.playTap();
        onConfirm();
      }
    }, 28);
  };

  const handlePointerUp = () => {
    if (!completedRef.current && startRef.current !== null) {
      const elapsed = Date.now() - startRef.current;
      if (elapsed < durationMs) {
        onShortTap?.();
      }
    }
    cancelHold();
  };

  return (
    <button
      type="button"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      title="Tahan 1,5 detik untuk kembali ke peta"
      className="relative overflow-hidden rounded-full border-2 border-slate-200 bg-white px-4 py-2.5 text-sm font-extrabold text-slate-700 shadow-sm select-none active:scale-95"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 bg-amber-300/80 transition-[width] duration-75"
        style={{ width: `${progress}%` }}
      />
      <span className="relative z-10">{label}</span>
    </button>
  );
}
