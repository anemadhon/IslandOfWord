'use client';

import React, { useMemo, useState } from 'react';
import { sound } from '@/lib/audio';

interface ParentalGateModalProps {
  open: boolean;
  onClose: () => void;
  onUnlock: () => void;
  subtitle?: string;
}

export function ParentalGateModal({
  open,
  onClose,
  onUnlock,
  subtitle = 'Jawab hitungan singkat berikut untuk masuk:',
}: ParentalGateModalProps) {
  const [seed, setSeed] = useState(0);
  const [wrongMsg, setWrongMsg] = useState<string | null>(null);

  const challenge = useMemo(() => {
    const pairs = [
      [4, 3],
      [5, 4],
      [6, 3],
      [7, 2],
      [3, 5],
    ];
    const [a, b] = pairs[seed % pairs.length];
    const answer = a + b;
    const choices = [answer, answer + 2, Math.max(1, answer - 1)].sort(
      (x, y) => ((x * 7 + seed) % 5) - ((y * 7 + seed) % 5)
    );
    return { a, b, answer, choices };
  }, [seed]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Parental Gate"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
    >
      <div className="pop-in w-full max-w-md rounded-[32px] border-4 border-white bg-white p-7 text-center shadow-2xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-3xl">
          🔒
        </div>
        <h2 className="font-display mt-3 text-2xl font-bold text-slate-800">
          Area Khusus Orang Tua
        </h2>
        <p className="mt-1 text-sm font-semibold text-slate-500">{subtitle}</p>

        <div className="font-display my-5 rounded-2xl bg-sky-50 py-3 text-4xl font-bold text-slate-800">
          {challenge.a} + {challenge.b} = ?
        </div>

        <div className="flex justify-center gap-3">
          {challenge.choices.map((choice) => (
            <button
              key={choice}
              type="button"
              onClick={() => {
                if (choice === challenge.answer) {
                  sound.playSuccess();
                  setWrongMsg(null);
                  onUnlock();
                } else {
                  sound.playGentleOops();
                  setWrongMsg('Belum tepat, coba soal baru ya!');
                  setSeed((s) => s + 1);
                }
              }}
              className="min-w-[78px] rounded-2xl bg-sky-500 px-5 py-3 text-xl font-extrabold text-white shadow-[0_5px_0_#0369a1] transition active:translate-y-0.5"
            >
              {choice}
            </button>
          ))}
        </div>

        {wrongMsg && (
          <p className="mt-3 text-sm font-bold text-rose-600">{wrongMsg}</p>
        )}

        <button
          type="button"
          onClick={() => {
            sound.playTap();
            setWrongMsg(null);
            onClose();
          }}
          className="mt-5 rounded-full border-2 border-slate-200 px-6 py-2 text-sm font-extrabold text-slate-600 hover:bg-slate-50"
        >
          Batal
        </button>
      </div>
    </div>
  );
}
