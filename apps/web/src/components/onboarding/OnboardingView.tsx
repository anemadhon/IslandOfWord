'use client';

import React, { useEffect, useState } from 'react';
import { AVATARS, PLACEMENT_QUESTIONS } from '@/lib/curriculum';
import { sound } from '@/lib/audio';
import { ChildProfile } from '@/lib/storage';
import { useAppState } from '@/context/AppStateContext';
import { TutuMascot, TutuExpression } from '../mascot/TutuMascot';
import { HomeButton } from '../ui/HomeButton';

interface OnboardingViewProps {
  initialStep?: 'welcome' | 'setup';
  onDone?: () => void;
}

const AGE_OPTIONS: { id: ChildProfile['ageRange']; label: string; rec: string }[] = [
  { id: '3-4', label: '3–4 Thn', rec: 'Pulau 1' },
  { id: '4-5', label: '4–5 Thn', rec: 'Pulau 2' },
  { id: '5-6', label: '5–6 Thn', rec: 'Pulau 2+' },
  { id: '6-7', label: '6–7 Thn', rec: 'Cerita' },
];

export function OnboardingView({ initialStep = 'welcome', onDone }: OnboardingViewProps) {
  const { state, completeOnboarding, showToast, burstConfetti } = useAppState();
  const [step, setStep] = useState<'welcome' | 'setup' | 'placement'>(initialStep);
  const [name, setName] = useState(state.profile.name);
  const [avatarId, setAvatarId] = useState(state.profile.avatarId || 'turtle');
  const [ageRange, setAgeRange] = useState<ChildProfile['ageRange']>(state.profile.ageRange || '4-5');

  const [placementIdx, setPlacementIdx] = useState(0);
  const [placementScore, setPlacementScore] = useState(0);
  const [tutuMood, setTutuMood] = useState<TutuExpression>('happy');

  const currentQuestion = PLACEMENT_QUESTIONS[placementIdx];

  useEffect(() => {
    if (step === 'placement' && currentQuestion) {
      setTutuMood('curious');
      sound.speak(currentQuestion.spoken);
    }
  }, [step, placementIdx, currentQuestion]);

  const finishWithIsland = (islandId: string, speakLine: string) => {
    const cleanName = name.trim() || 'Penjelajah';
    completeOnboarding({ name: cleanName, avatarId, ageRange, gender: 'girl' }, islandId);
    sound.speak(speakLine.replace('{name}', cleanName));
    onDone?.();
  };

  if (step === 'welcome') {
    return (
      <main className="tv-safe-area flex min-h-screen flex-col items-center justify-center p-5">
        <div className="pop-in flex w-full max-w-2xl flex-col items-center rounded-[36px] border-4 border-white/90 bg-white/95 p-7 text-center shadow-2xl md:p-10">
          <TutuMascot size={140} expression="happy" />
          <span className="mt-2 rounded-full bg-emerald-100 px-4 py-1 text-xs font-extrabold tracking-wide text-emerald-800 uppercase">
            🐢 Sahabat Belajar Resmi: Tutu
          </span>
          <h1 className="font-display mt-3 text-3xl font-bold text-slate-800 md:text-4xl">
            Selamat Datang di Pulau Kata!
          </h1>
          <p className="mt-3 max-w-lg text-base font-semibold leading-relaxed text-slate-600 md:text-lg">
            Petualangan belajar membaca untuk anak usia <strong className="text-slate-800">3–7 tahun</strong>.
            Panduan suara Bahasa Indonesia, metode fonik + suku kata, dan 100% aman tanpa iklan.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                sound.speak(
                  'Halo penjelajah cilik! Aku Tutu. Yuk buat profil dulu bersama ayah atau bunda!'
                );
                setStep('setup');
              }}
              className="rounded-full bg-orange-500 px-8 py-4 text-lg font-extrabold text-white shadow-[0_6px_0_#c2410c] transition-transform hover:brightness-105 active:translate-y-1"
            >
              Mulai Petualangan ▶
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playPop();
                finishWithIsland(
                  'pulau-1',
                  'Halo Rara! Selamat datang di Pulau Kata bersama Tutu! Pilih bab yang bersinar untuk mulai bermain!'
                );
              }}
              className="rounded-full border-2 border-sky-200 bg-sky-50 px-6 py-3.5 text-sm font-extrabold text-sky-800 transition hover:bg-sky-100"
            >
              ⚡ Langsung Coba Demo
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (step === 'setup') {
    return (
      <main className="tv-safe-area flex min-h-screen flex-col items-center justify-center p-4 md:p-6">
        <div className="pop-in w-full max-w-xl rounded-[34px] border-4 border-white/90 bg-white/95 p-6 shadow-2xl md:p-8">
          <div className="mb-4 flex items-center justify-between">
            <HomeButton
              onClick={() => {
                if (state.onboarded && onDone) {
                  onDone();
                } else {
                  finishWithIsland(
                    ageRange === '3-4' ? 'pulau-1' : 'pulau-2',
                    'Halo {name}! Selamat datang di Pulau Kata bersama Tutu!'
                  );
                }
              }}
            />
            <span className="text-xs font-extrabold text-slate-400">Profil Penjelajah</span>
          </div>
          <div className="flex items-center gap-4">
            <TutuMascot size={78} expression="happy" />
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-800 md:text-3xl">
                Buat Profil Anak
              </h2>
              <p className="text-sm font-semibold text-slate-500">
                Biar Tutu bisa menyapa dengan hangat!
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-5">
            <div>
              <label htmlFor="child-name" className="mb-1.5 block text-sm font-extrabold text-slate-700">
                Nama Panggilan Anak (opsional)
              </label>
              <input
                id="child-name"
                type="text"
                value={name}
                maxLength={18}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Rara atau Budi"
                className="w-full rounded-2xl border-2 border-sky-200 bg-sky-50/50 px-4 py-3 text-base font-bold text-slate-800 outline-none focus:border-sky-400 focus:bg-white"
              />
            </div>

            <div>
              <span className="mb-2 block text-sm font-extrabold text-slate-700">
                Pilih Avatar Favorit
              </span>
              <div className="grid grid-cols-4 gap-2.5">
                {AVATARS.map((av) => {
                  const selected = avatarId === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => {
                        sound.playTap();
                        setAvatarId(av.id);
                      }}
                      className={`flex flex-col items-center gap-1 rounded-2xl border-3 p-3 transition-all ${
                        selected
                          ? 'scale-105 border-orange-400 bg-amber-50 shadow-md'
                          : 'border-slate-200 bg-white hover:border-sky-300'
                      }`}
                    >
                      <span
                        className="flex h-12 w-12 items-center justify-center rounded-full text-2xl"
                        style={{ backgroundColor: av.bg }}
                      >
                        {av.emoji}
                      </span>
                      <span className="text-xs font-extrabold text-slate-700">{av.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="mb-2 block text-sm font-extrabold text-slate-700">
                Rentang Usia Anak
              </span>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {AGE_OPTIONS.map((ag) => {
                  const selected = ageRange === ag.id;
                  return (
                    <button
                      key={ag.id}
                      type="button"
                      onClick={() => {
                        sound.playTap();
                        setAgeRange(ag.id);
                      }}
                      className={`flex flex-col items-center rounded-2xl border-3 px-3 py-2.5 transition-all ${
                        selected
                          ? 'scale-105 border-emerald-500 bg-emerald-50 shadow-md'
                          : 'border-slate-200 bg-white hover:border-sky-300'
                      }`}
                    >
                      <span className="text-base font-extrabold text-slate-800">{ag.label}</span>
                      <span className="text-xs font-bold text-slate-500">{ag.rec}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-between">
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  setPlacementIdx(0);
                  setPlacementScore(0);
                  setStep('placement');
                }}
                className="rounded-full bg-sky-500 px-5 py-3.5 text-sm font-extrabold text-white shadow-[0_5px_0_#0369a1] transition hover:brightness-105 active:translate-y-0.5 md:text-base"
              >
                🎯 Tebak Cepat 1 Menit
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playSuccess();
                  const targetIsland = ageRange === '3-4' ? 'pulau-1' : 'pulau-2';
                  finishWithIsland(
                    targetIsland,
                    'Halo {name}! Selamat datang di Pulau Kata! Ketuk bab yang bersinar untuk mulai bermain bersama Tutu!'
                  );
                }}
                className="rounded-full bg-emerald-500 px-6 py-3.5 text-sm font-extrabold text-white shadow-[0_5px_0_#15803d] transition hover:brightness-105 active:translate-y-0.5 md:text-base"
              >
                Langsung ke Pulau ▶
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // Step 3: Tebak Cepat 1 Menit (Placement)
  return (
    <main className="tv-safe-area flex min-h-screen flex-col items-center justify-center p-5">
      <div className="pop-in flex w-full max-w-2xl flex-col items-center rounded-[34px] border-4 border-white/90 bg-white/95 p-6 text-center shadow-2xl md:p-9">
        <div className="mb-4 flex w-full items-center justify-between">
          <HomeButton
            onClick={() =>
              finishWithIsland(
                ageRange === '3-4' ? 'pulau-1' : 'pulau-2',
                'Halo {name}! Selamat datang di Pulau Kata bersama Tutu!'
              )
            }
          />
          <span className="text-xs font-extrabold text-slate-400">
            Tebak Cepat {placementIdx + 1} / {PLACEMENT_QUESTIONS.length}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <TutuMascot size={92} expression={tutuMood} />
          <div className="rounded-3xl border-2 border-sky-200 bg-sky-50 px-5 py-3 text-left text-lg font-extrabold text-slate-800 md:text-xl">
            {currentQuestion.prompt}
          </div>
          <button
            type="button"
            onClick={() => sound.speak(currentQuestion.spoken)}
            title="Ulangi Suara"
            aria-label="Ulangi Suara"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xl shadow-[0_4px_0_#d97706] active:translate-y-0.5"
          >
            🔊
          </button>
        </div>

        <p className="mt-4 text-sm font-extrabold text-slate-500">
          Tebak Cepat {placementIdx + 1} dari {PLACEMENT_QUESTIONS.length}
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-4">
          {currentQuestion.options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                const isCorrect = opt.value === currentQuestion.target;
                const nextScore = placementScore + (isCorrect ? 1 : 0);
                if (isCorrect) {
                  setTutuMood('celebrate');
                  sound.playSuccess();
                } else {
                  setTutuMood('encourage');
                  sound.playTap();
                }

                setTimeout(() => {
                  if (placementIdx + 1 < PLACEMENT_QUESTIONS.length) {
                    setPlacementScore(nextScore);
                    setPlacementIdx((i) => i + 1);
                  } else {
                    const targetIsland = nextScore >= 2 ? 'pulau-2' : 'pulau-1';
                    const islandLabel =
                      targetIsland === 'pulau-2'
                        ? 'Pulau 2: Suku Kata Terbuka'
                        : 'Pulau 1: Bunyi dan Huruf';
                    sound.playFanfare();
                    burstConfetti(32);
                    showToast(`Rekomendasi Tutu: ${islandLabel}`);
                    finishWithIsland(
                      targetIsland,
                      `Keren sekali {name}! Tutu ajak kamu mulai petualangan dari ${islandLabel} ya!`
                    );
                  }
                }, 420);
              }}
              className="font-display min-w-[140px] rounded-3xl border-4 border-amber-300 bg-gradient-to-b from-white to-amber-50 px-7 py-5 text-3xl font-bold text-slate-800 shadow-[0_6px_0_#f59e0b] transition-transform hover:-translate-y-1 active:translate-y-1"
            >
              {opt.display}
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}
