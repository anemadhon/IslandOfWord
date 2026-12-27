'use client';

import React, { useEffect, useRef, useState } from 'react';
import { STICKER_CATALOG } from '@/lib/curriculum';
import { sound } from '@/lib/audio';
import { bi, getWordBilingual, primaryLang } from '@/lib/i18n';
import { useAppState } from '@/context/AppStateContext';
import { TutuMascot } from '@/components/mascot/TutuMascot';
import { HomeButton } from '@/components/ui/HomeButton';
import { LanguageModeSwitch } from '@/components/ui/LanguageModeSwitch';
import { ProfileGuard } from '@/components/onboarding/ProfileGuard';

function PulaukuContent() {
  const {
    state,
    placeSticker,
    movePlacedSticker,
    clearPlacedStickers,
    showToast,
  } = useAppState();

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [draggingUid, setDraggingUid] = useState<string | null>(null);
  const [bouncingUid, setBouncingUid] = useState<string | null>(null);
  const dragMovedRef = useRef(false);

  const allKeys = Object.keys(STICKER_CATALOG);
  const langMode = state.profile.audioMode || 'id';
  const langModeRef = useRef(langMode);
  langModeRef.current = langMode;

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      sound.speakBilingual(
        'Selamat datang di Pulauku! Ketuk stiker di bawah untuk menghias pulaumu!',
        'Welcome to My Island! Tap a sticker below to decorate your island!',
        langModeRef.current
      );
    }, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      sound.stopSpeech();
    };
  }, []);

  const speakSticker = (info: (typeof STICKER_CATALOG)[string]) => {
    const b = getWordBilingual(info.word);
    sound.speakBilingual(
      `${info.word}! ${info.soundText}`,
      b ? `${b.wordEn}! ${b.soundTextEn}` : `${info.word}! ${info.soundText}`,
      langMode,
      { clipKey: `word_${info.id}` }
    );
  };

  const handleStickerPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    uid: string
  ) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingUid(uid);
    dragMovedRef.current = false;
  };

  const handleStickerPointerMove = (
    e: React.PointerEvent<HTMLDivElement>,
    uid: string
  ) => {
    if (draggingUid !== uid || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    dragMovedRef.current = true;
    movePlacedSticker(uid, xPct, yPct);
  };

  const handleStickerPointerUp = (uid: string, stickerId: string) => {
    setDraggingUid(null);
    if (!dragMovedRef.current) {
      const info = STICKER_CATALOG[stickerId];
      if (!info) return;
      sound.playPop();
      setBouncingUid(uid);
      speakSticker(info);
      const b = getWordBilingual(info.word);
      const label = b ? bi(langMode, info.label, b.wordEn) : info.label;
      const desc = b ? primaryLang(langMode, info.soundText, b.soundTextEn) : info.soundText;
      showToast(`${info.emoji} ${label} — ${desc}`);
      setTimeout(() => setBouncingUid(null), 420);
    }
  };

  return (
    <main className="tv-safe-area flex min-h-screen flex-col p-4 md:p-6">
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 rounded-[36px] border-4 border-white/90 bg-white/95 p-4 shadow-2xl md:p-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <HomeButton />

          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-bold text-slate-800 md:text-3xl">
              🏝️ {bi(langMode, 'Pulauku', 'My Island', ' / ')}
            </h1>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
              {state.unlockedStickers.length}/{allKeys.length}{' '}
              {primaryLang(langMode, 'Stiker', 'Stickers')}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <LanguageModeSwitch compact />
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                clearPlacedStickers();
                showToast('Pulau sudah dirapikan! Yuk hias lagi!');
              }}
              className="rounded-full border-2 border-amber-200 bg-amber-50 px-4 py-2 text-sm font-extrabold text-amber-800 hover:bg-amber-100"
            >
              🧹 {primaryLang(langMode, 'Rapikan', 'Clear')}
            </button>
          </div>
        </header>

        {/* Interactive Island Sandbox Canvas */}
        <div
          ref={canvasRef}
          className="relative min-h-[340px] flex-1 overflow-hidden rounded-[28px] border-4 border-sky-200 bg-gradient-to-b from-sky-200 via-sky-100 to-sky-400 shadow-inner select-none md:min-h-[410px]"
        >
          {/* Sky Decor */}
          <span aria-hidden="true" className="pointer-events-none absolute top-5 left-[9%] text-5xl">
            ☀️
          </span>
          <span aria-hidden="true" className="cloud-drift pointer-events-none absolute top-7 left-[32%] text-4xl opacity-85">
            ☁️
          </span>
          <span aria-hidden="true" className="cloud-drift pointer-events-none absolute top-6 right-[16%] text-5xl opacity-80">
            ☁️
          </span>

          {/* Tropical Island Hill & Beach */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -bottom-24 -left-12 h-[62%] rounded-t-[50%] border-t-8 border-amber-200 bg-gradient-to-b from-emerald-400 via-green-500 to-emerald-600"
          />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-[34%] left-[7%] text-5xl">
            🌴
          </span>
          <span aria-hidden="true" className="pointer-events-none absolute right-[8%] bottom-[36%] text-6xl">
            🌴
          </span>

          {/* Tutu hanging out on the island */}
          <button
            type="button"
            onClick={() => {
              sound.playPop();
              sound.speak('Halo! Pulaumu bagus sekali! Ketuk stiker di bawah untuk menghias pulau ya!');
            }}
            className="absolute right-[16%] bottom-4 z-10 transition-transform hover:scale-105"
            title="Sapa Tutu"
          >
            <TutuMascot size={82} expression="happy" />
          </button>

          {/* Helper pill */}
          <div className="pointer-events-none absolute top-3 right-3 rounded-full bg-white/85 px-3.5 py-1 text-xs font-extrabold text-slate-600 shadow-sm">
            Ketuk stiker untuk mendengarkan kata • Seret untuk pindah
          </div>

          {/* Placed Stickers */}
          {state.placedStickers.map((ps) => {
            const info = STICKER_CATALOG[ps.id];
            if (!info) return null;
            const isDragging = draggingUid === ps.uid;
            const isBouncing = bouncingUid === ps.uid;
            return (
              <div
                key={ps.uid}
                role="button"
                tabIndex={0}
                onPointerDown={(e) => handleStickerPointerDown(e, ps.uid)}
                onPointerMove={(e) => handleStickerPointerMove(e, ps.uid)}
                onPointerUp={() => handleStickerPointerUp(ps.uid, ps.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleStickerPointerUp(ps.uid, ps.id);
                  }
                }}
                style={{ left: `${ps.x}%`, top: `${ps.y}%` }}
                className={`absolute z-20 flex -translate-x-1/2 -translate-y-1/2 touch-none cursor-grab flex-col items-center transition-transform ${
                  isDragging ? 'z-30 scale-125 cursor-grabbing' : 'hover:scale-110'
                } ${isBouncing ? 'scale-125' : ''}`}
              >
                <span className="text-5xl drop-shadow-md md:text-6xl">{info.emoji}</span>
                <span className="mt-0.5 rounded-full border border-amber-300 bg-white/95 px-2.5 py-0.5 text-[11px] font-black text-slate-800 shadow">
                  {getWordBilingual(info.word)
                    ? bi(langMode, info.label, getWordBilingual(info.word)!.wordEn, ' / ')
                    : info.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Sticker Tray */}
        <section aria-label="Koleksi Stiker">
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {allKeys.map((key) => {
              const s = STICKER_CATALOG[key];
              const unlocked = state.unlockedStickers.includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    if (!unlocked) return;
                    placeSticker(key);
                    sound.playPop();
                    speakSticker(s);
                  }}
                  className={`flex min-w-[92px] shrink-0 flex-col items-center gap-1 rounded-2xl border-3 px-3 py-2.5 transition ${
                    unlocked
                      ? 'border-amber-300 bg-amber-50 hover:-translate-y-0.5 hover:bg-amber-100 active:scale-95'
                      : 'cursor-not-allowed border-slate-200 bg-slate-100 opacity-60'
                  }`}
                >
                  <span className="text-3xl">{unlocked ? s.emoji : '🔒'}</span>
                  <span className="text-xs font-extrabold text-slate-700">
                    {unlocked ? s.label : 'Terkunci'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}

export default function PulaukuPage() {
  return (
    <ProfileGuard>
      <PulaukuContent />
    </ProfileGuard>
  );
}
