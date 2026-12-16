'use client';

import React, { useEffect, useState } from 'react';
import { AVATARS, PLACEMENT_QUESTIONS } from '@/lib/curriculum';
import { sound } from '@/lib/audio';
import { ChildProfile } from '@/lib/storage';
import { useAppState } from '@/context/AppStateContext';
import { TutuExpression, TutuMascot } from '../mascot/TutuMascot';

interface ProfileSetupModalProps {
  open: boolean;
  onClose: () => void;
  onSaved?: (recommendedIslandId: string) => void;
  title?: string;
  submitLabel?: string;
  canClose?: boolean;
}

const AGE_OPTIONS: { id: ChildProfile['ageRange']; label: string; rec: string }[] = [
  { id: '3-4', label: '3–4 Thn', rec: 'Pulau 1' },
  { id: '4-5', label: '4–5 Thn', rec: 'Pulau 2' },
  { id: '5-6', label: '5–6 Thn', rec: 'Pulau 2+' },
  { id: '6-7', label: '6–7 Thn', rec: 'Cerita' },
];

export function ProfileSetupModal({
  open,
  onClose,
  onSaved,
  title = 'Buat Profil Anak Dulu Yuk!',
  submitLabel = 'Simpan & Mulai Main ▶',
  canClose = true,
}: ProfileSetupModalProps) {
  const { state, completeOnboarding, showToast, burstConfetti } = useAppState();

  const [step, setStep] = useState<'form' | 'placement'>('form');
  const [name, setName] = useState('');
  const [avatarId, setAvatarId] = useState('turtle');
  const [ageRange, setAgeRange] = useState<ChildProfile['ageRange']>('4-5');
  const [nameError, setNameError] = useState(false);

  const [placementIdx, setPlacementIdx] = useState(0);
  const [placementScore, setPlacementScore] = useState(0);
  const [tutuMood, setTutuMood] = useState<TutuExpression>('happy');

  // Sync modal fields whenever opened
  useEffect(() => {
    if (!open) return;
    setStep('form');
    setName(state.profile.name === 'Penjelajah' ? '' : state.profile.name || '');
    setAvatarId(state.profile.avatarId || 'turtle');
    setAgeRange(state.profile.ageRange || '4-5');
    setNameError(false);
    setTutuMood('happy');
    if (!state.profileSet) {
      sound.speak('Halo! Sebelum mulai bermain, kenalan dulu yuk bersama Tutu! Isi nama anak dulu ya.');
    }
  }, [open, state.profile.name, state.profile.avatarId, state.profile.ageRange, state.profileSet]);

  const currentQuestion = PLACEMENT_QUESTIONS[placementIdx];

  useEffect(() => {
    if (open && step === 'placement' && currentQuestion) {
      setTutuMood('curious');
      sound.speak(currentQuestion.spoken);
    }
  }, [open, step, placementIdx, currentQuestion]);

  if (!open) return null;

  const validateAndGetName = () => {
    const clean = name.trim();
    if (!clean) {
      setNameError(true);
      setTutuMood('curious');
      sound.playGentleOops();
      sound.speak('Isi nama panggilan anak dulu ya supaya Tutu bisa menyapa!');
      return null;
    }
    return clean;
  };

  const handleSave = (islandId: string, speakText?: string) => {
    const clean = validateAndGetName();
    if (!clean) return;
    completeOnboarding({ name: clean, avatarId, ageRange }, islandId);
    if (speakText) {
      sound.speak(speakText.replace('{name}', clean));
    }
    onSaved?.(islandId);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Popup Profil Anak"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
    >
      <div className="pop-in relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-[32px] border-4 border-white bg-white p-6 shadow-2xl md:p-7">
        {canClose && (
          <button
            type="button"
            onClick={() => {
              sound.stopSpeech();
              sound.playTap();
              onClose();
            }}
            aria-label="Tutup popup profil"
            className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full border-2 border-slate-200 bg-slate-50 text-base font-black text-slate-500 transition hover:bg-slate-100"
          >
            ✕
          </button>
        )}

        {step === 'form' ? (
          <>
            <div className="flex items-center gap-3.5 pr-10">
              <TutuMascot size={76} expression={tutuMood} />
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-800 md:text-3xl">
                  {title}
                </h2>
                <p className="text-xs font-bold text-slate-500 md:text-sm">
                  Biar Tutu bisa menyapa dan menyimpan bintang serta stiker belajarmu!
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="popup-child-name"
                  className="mb-1.5 block text-sm font-extrabold text-slate-700"
                >
                  Nama Panggilan Anak <span className="text-rose-500">*</span>
                </label>
                <input
                  id="popup-child-name"
                  type="text"
                  autoFocus
                  value={name}
                  maxLength={18}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (nameError) setNameError(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const targetIsland = ageRange === '3-4' ? 'pulau-1' : 'pulau-2';
                      sound.playSuccess();
                      handleSave(targetIsland, 'Halo {name}! Yuk mulai petualangan bersama Tutu!');
                    }
                  }}
                  placeholder="Contoh: Rara atau Budi"
                  className={`w-full rounded-2xl border-2 px-4 py-3 text-base font-bold text-slate-800 outline-none transition ${
                    nameError
                      ? 'wiggle border-rose-400 bg-rose-50'
                      : 'border-sky-200 bg-sky-50/50 focus:border-sky-400 focus:bg-white'
                  }`}
                />
                {nameError && (
                  <p className="mt-1 text-xs font-extrabold text-rose-600">
                    Yuk isi nama panggilan anak dulu ya!
                  </p>
                )}
              </div>

              <div>
                <span className="mb-1.5 block text-sm font-extrabold text-slate-700">
                  Pilih Avatar Favorit
                </span>
                <div className="grid grid-cols-4 gap-2">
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
                        className={`flex flex-col items-center gap-1 rounded-2xl border-3 p-2.5 transition-all ${
                          selected
                            ? 'scale-105 border-orange-400 bg-amber-50 shadow-md'
                            : 'border-slate-200 bg-white hover:border-sky-300'
                        }`}
                      >
                        <span
                          className="flex h-11 w-11 items-center justify-center rounded-full text-2xl"
                          style={{ backgroundColor: av.bg }}
                        >
                          {av.emoji}
                        </span>
                        <span className="text-[11px] font-extrabold text-slate-700">{av.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-sm font-extrabold text-slate-700">
                  Rentang Usia Anak
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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
                        className={`flex flex-col items-center rounded-2xl border-3 px-2.5 py-2 transition-all ${
                          selected
                            ? 'scale-105 border-emerald-500 bg-emerald-50 shadow-md'
                            : 'border-slate-200 bg-white hover:border-sky-300'
                        }`}
                      >
                        <span className="text-sm font-extrabold text-slate-800">{ag.label}</span>
                        <span className="text-[11px] font-bold text-slate-500">{ag.rec}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:justify-between">
                <button
                  type="button"
                  onClick={() => {
                    const clean = validateAndGetName();
                    if (!clean) return;
                    sound.playTap();
                    setPlacementIdx(0);
                    setPlacementScore(0);
                    setStep('placement');
                  }}
                  className="rounded-full bg-sky-500 px-5 py-3 text-sm font-extrabold text-white shadow-[0_4px_0_#0369a1] transition hover:brightness-105 active:translate-y-0.5"
                >
                  🎯 Tebak Cepat 1 Menit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const targetIsland = ageRange === '3-4' ? 'pulau-1' : 'pulau-2';
                    sound.playSuccess();
                    handleSave(targetIsland, 'Halo {name}! Yuk mulai petualangan bersama Tutu!');
                  }}
                  className="rounded-full bg-emerald-500 px-6 py-3 text-sm font-extrabold text-white shadow-[0_4px_0_#15803d] transition hover:brightness-105 active:translate-y-0.5"
                >
                  {submitLabel}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center py-2 text-center">
            <div className="flex items-center gap-3 pr-8">
              <TutuMascot size={82} expression={tutuMood} />
              <div className="rounded-3xl border-2 border-sky-200 bg-sky-50 px-4 py-2.5 text-left text-base font-extrabold text-slate-800 md:text-lg">
                {currentQuestion.prompt}
              </div>
              <button
                type="button"
                onClick={() => sound.speak(currentQuestion.spoken)}
                title="Ulang suara"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-400 text-lg shadow-[0_3px_0_#d97706]"
              >
                🔊
              </button>
            </div>

            <p className="mt-3 text-xs font-extrabold text-slate-500">
              Tebak Cepat {placementIdx + 1} dari {PLACEMENT_QUESTIONS.length}
            </p>

            <div className="mt-5 flex flex-wrap justify-center gap-3.5">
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
                        handleSave(
                          targetIsland,
                          `Keren sekali {name}! Tutu ajak kamu mulai dari ${islandLabel} ya!`
                        );
                      }
                    }, 380);
                  }}
                  className="font-display min-w-[126px] rounded-3xl border-4 border-amber-300 bg-gradient-to-b from-white to-amber-50 px-6 py-4 text-2xl font-bold text-slate-800 shadow-[0_5px_0_#f59e0b] transition-transform hover:-translate-y-1 active:translate-y-1"
                >
                  {opt.display}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setStep('form');
              }}
              className="mt-5 text-xs font-extrabold text-slate-400 underline hover:text-slate-600"
            >
              ← Kembali ke Form Profil
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
