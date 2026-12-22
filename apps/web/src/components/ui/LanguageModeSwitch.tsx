'use client';

import React from 'react';
import { sound } from '@/lib/audio';
import { AudioMode } from '@/lib/storage';
import { useAppState } from '@/context/AppStateContext';

const MODE_OPTIONS: { id: AudioMode; label: string; title: string }[] = [
  { id: 'id', label: 'ID', title: 'Bahasa Indonesia' },
  { id: 'bilingual', label: 'ID+EN', title: 'Bilingual (Indonesia + English)' },
  { id: 'en', label: 'EN', title: 'English' },
];

export function LanguageModeSwitch({ compact = false }: { compact?: boolean }) {
  const { state, setLanguageMode, showToast } = useAppState();
  const activeMode: AudioMode = state.profile.audioMode || 'id';

  const handleSelect = (mode: AudioMode) => {
    if (mode === activeMode) return;
    sound.playTap();
    setLanguageMode(mode);
    const label =
      mode === 'id'
        ? 'Mode Bahasa Indonesia (ID)'
        : mode === 'en'
        ? 'English Mode (EN)'
        : 'Mode Bilingual (ID + EN)';
    showToast(`🌐 ${label}`);
  };

  return (
    <div
      role="group"
      aria-label="Mode Bahasa"
      className="inline-flex items-center rounded-full border-2 border-white bg-white/95 p-0.5 shadow-md"
    >
      {MODE_OPTIONS.map((opt) => {
        const active = activeMode === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            title={opt.title}
            aria-pressed={active}
            onClick={() => handleSelect(opt.id)}
            className={`rounded-full font-extrabold transition ${
              compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
            } ${
              active
                ? 'bg-sky-500 text-white shadow-xs'
                : 'text-slate-600 hover:bg-sky-50 hover:text-slate-900'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
