'use client';

import React, { useEffect, useState } from 'react';
import {
  AVATARS,
  ISLANDS,
  PLACEMENT_QUESTIONS,
  getDefaultIslandIdForAge,
} from '@/lib/curriculum';
import { sound } from '@/lib/audio';
import { ChildGender, ChildProfile, linkProfileAppInApi } from '@/lib/storage';
import { useAppState } from '@/context/AppStateContext';
import { TutuExpression, TutuMascot } from '../mascot/TutuMascot';

interface ProfileSetupModalProps {
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
  title?: string;
  submitLabel?: string;
  canClose?: boolean;
  willNavigateOnSave?: boolean;
}

const AGE_OPTIONS: { id: ChildProfile['ageRange']; label: string; rec: string }[] = [
  { id: '3-4', label: '3–4 Thn', rec: 'Pulau 1 (Huruf)' },
  { id: '4-5', label: '4–5 Thn', rec: 'Pulau 2 (Suku Kata)' },
  { id: '5-6', label: '5–6 Thn', rec: 'Pulau 3 (Kata)' },
  { id: '6-7', label: '6–7 Thn', rec: 'Pulau 4 (Kalimat)' },
];

const GENDER_OPTIONS: { id: ChildGender; emoji: string; label: string; voiceHint: string }[] = [
  { id: 'girl', emoji: '👧', label: 'Perempuan', voiceHint: 'Suara Bu Guru' },
  { id: 'boy', emoji: '👦', label: 'Laki-laki', voiceHint: 'Suara Pak Guru' },
];

export function ProfileSetupModal({
  open,
  onClose,
  onSaved,
  title = 'Buat Profil Anak',
  submitLabel = 'Simpan & Mulai Main ▶',
  canClose = true,
  willNavigateOnSave = false,
}: ProfileSetupModalProps) {
  const { state, allProfiles, completeOnboarding, switchProfile, showToast, burstConfetti } =
    useAppState();

  const [mode, setMode] = useState<'edit' | 'create'>('edit');
  const [step, setStep] = useState<'form' | 'placement'>('form');
  const [placementIdx, setPlacementIdx] = useState(0);
  const [placementScore, setPlacementScore] = useState(0);
  const [name, setName] = useState('');
  const [avatarId, setAvatarId] = useState('turtle');
  const [ageRange, setAgeRange] = useState<ChildProfile['ageRange']>('4-5');
  const [gender, setGender] = useState<ChildGender>('girl');
  const [nameError, setNameError] = useState(false);
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [tutuMood, setTutuMood] = useState<TutuExpression>('happy');

  // Sync modal fields whenever opened
  useEffect(() => {
    if (!open) return;
    const isEditingExisting = state.profileSet;
    setMode(isEditingExisting ? 'edit' : 'create');
    setStep('form');
    setPlacementIdx(0);
    setPlacementScore(0);
    setName(state.profile.name === 'Penjelajah' ? '' : state.profile.name || '');
    setAvatarId(state.profile.avatarId || 'turtle');
    setAgeRange(state.profile.ageRange || '4-5');
    setGender(state.profile.gender || 'girl');
    setNameError(false);
    setSwitchingId(null);
    setTutuMood('happy');
    if (!state.profileSet) {
      let cancelled = false;
      const timer = window.setTimeout(() => {
        if (cancelled) return;
        sound.speak(
          allProfiles.length > 0
            ? 'Halo! Pilih nama anak atau buat profil baru dulu yuk bersama Tutu!'
            : 'Halo! Sebelum mulai bermain, kenalan dulu yuk bersama Tutu! Isi nama anak dulu ya.'
        );
      }, 120);
      return () => {
        cancelled = true;
        window.clearTimeout(timer);
        sound.stopSpeech();
      };
    }
  }, [
    open,
    state.profile.name,
    state.profile.avatarId,
    state.profile.ageRange,
    state.profile.gender,
    state.profileSet,
    allProfiles.length,
  ]);

  // StrictMode-safe voice prompt during optional 3-question placement quiz
  useEffect(() => {
    if (!open || step !== 'placement') return;
    const q = PLACEMENT_QUESTIONS[placementIdx];
    if (!q) return;
    setTutuMood('curious');
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      sound.speak(q.spoken);
    }, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      sound.stopSpeech();
    };
  }, [open, step, placementIdx]);

  if (!open) return null;

  const handleSelectExisting = async (childId: string, childName: string) => {
    setSwitchingId(childId);
    sound.stopSpeech();
    sound.playSuccess();
    await linkProfileAppInApi(childId).catch(() => null);
    await switchProfile(childId);
    if (!willNavigateOnSave) {
      sound.speak(`Halo ${childName}! Yuk lanjutkan petualangan bersama Tutu!`);
    }
    setSwitchingId(null);
    onSaved?.();
  };

  const unlinkedFromOtherApps = allProfiles.filter(
    (p) =>
      p.linked_to_current_app === false &&
      ((p.linked_apps && p.linked_apps.length > 0) ||
        (p.created_by_app &&
          p.created_by_app !== 'islandofword' &&
          p.created_by_app !== 'system' &&
          p.created_by_app !== 'unknown'))
  );
  const discoveredSourceApp =
    unlinkedFromOtherApps[0]?.linked_apps?.[0]?.app_display_name ||
    (unlinkedFromOtherApps[0]?.created_by_app === 'aroundtheworld'
      ? 'AroundTheWorld'
      : unlinkedFromOtherApps[0]?.created_by_app) ||
    'EdTech Studio';

  const handleStartCreateNew = () => {
    sound.playTap();
    setMode('create');
    setName('');
    setAvatarId('turtle');
    setAgeRange('4-5');
    setGender('girl');
    setNameError(false);
  };

  const handleSave = (overrideStartingIslandId?: string) => {
    const clean = name.trim();
    if (!clean) {
      setNameError(true);
      setTutuMood('curious');
      sound.playGentleOops();
      sound.speak('Isi nama panggilan anak dulu ya supaya Tutu bisa menyapa!');
      return;
    }
    const targetIsland = overrideStartingIslandId || getDefaultIslandIdForAge(ageRange);
    sound.stopSpeech();
    sound.playSuccess();
    sound.setVoiceProfile({ gender, ageRange });
    completeOnboarding(
      { name: clean, avatarId, ageRange, gender },
      targetIsland,
      { createNew: mode === 'create', startingIslandId: overrideStartingIslandId }
    );
    if (!willNavigateOnSave) {
      sound.speak(`Halo ${clean}! Yuk kita mulai petualangan selangkah demi selangkah bersama Tutu!`);
    }
    onSaved?.();
  };

  const handleStartPlacement = () => {
    const clean = name.trim();
    if (!clean) {
      setNameError(true);
      setTutuMood('curious');
      sound.playGentleOops();
      sound.speak('Isi nama panggilan anak dulu ya sebelum mulai tes cepat!');
      return;
    }
    sound.stopSpeech();
    sound.playTap();
    sound.setVoiceProfile({ gender, ageRange });
    setPlacementIdx(0);
    setPlacementScore(0);
    setStep('placement');
  };

  const handleAnswerPlacement = (value: string) => {
    const q = PLACEMENT_QUESTIONS[placementIdx];
    if (!q) return;
    const isCorrect = value === q.target;
    const nextScore = placementScore + (isCorrect ? 1 : 0);
    if (isCorrect) {
      setTutuMood('celebrate');
      sound.playSuccess();
    } else {
      setTutuMood('encourage');
      sound.playTap();
    }

    window.setTimeout(() => {
      if (placementIdx + 1 < PLACEMENT_QUESTIONS.length) {
        setPlacementScore(nextScore);
        setPlacementIdx((i) => i + 1);
      } else {
        const recIslandId =
          nextScore >= 3
            ? 'pulau-4'
            : nextScore === 2
            ? 'pulau-3'
            : nextScore === 1
            ? 'pulau-2'
            : 'pulau-1';
        const isl = ISLANDS.find((i) => i.id === recIslandId) || ISLANDS[0];
        sound.playFanfare();
        burstConfetti(28);
        showToast(`Rekomendasi Tutu: ${isl.title}`);
        handleSave(recIslandId);
      }
    }, 360);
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

        <div className="flex items-center gap-3.5 pr-10">
          <TutuMascot size={76} expression={tutuMood} />
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-800 md:text-3xl">
              {mode === 'create' && state.profileSet ? 'Tambah Profil Anak Baru' : title}
            </h2>
            <p className="text-xs font-bold text-slate-500 md:text-sm">
              Profil anak tersinkron lintas aplikasi EdTech Studio (Pulau Kata &amp; AroundTheWorld).
            </p>
          </div>
        </div>

        {/* Cross-App Profile Discovery Notification */}
        {step === 'form' && unlinkedFromOtherApps.length > 0 && (
          <div className="mt-4 rounded-2xl border-3 border-amber-300 bg-amber-50 p-4 shadow-xs">
            <div className="text-sm font-extrabold text-amber-900">
              ✨ Data anak ditemukan dari {discoveredSourceApp}!
            </div>
            <p className="mt-1 text-xs font-bold leading-relaxed text-amber-800 md:text-sm">
              Profil <strong>{unlinkedFromOtherApps.map((p) => p.name).join(', ')}</strong> ditemukan
              karena kamu pernah bermain <strong>{discoveredSourceApp}</strong> sebelumnya. Mau pakai data ini?
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={switchingId === unlinkedFromOtherApps[0].id}
                onClick={() =>
                  handleSelectExisting(unlinkedFromOtherApps[0].id, unlinkedFromOtherApps[0].name)
                }
                className="rounded-full bg-emerald-500 px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:brightness-105 md:text-sm"
              >
                Ya, Pakai Data Ini ✓
              </button>
              <button
                type="button"
                onClick={handleStartCreateNew}
                className="rounded-full border-2 border-amber-400 bg-white px-4 py-2 text-xs font-extrabold text-amber-900 transition hover:bg-amber-100 md:text-sm"
              >
                + Tambah Profil
              </button>
            </div>
          </div>
        )}

        {/* Multi-Child Switcher (synced via edtech-identity-service :8786) */}
        {step === 'form' && allProfiles.length > 0 && (
          <div className="mt-4 rounded-2xl border-2 border-sky-100 bg-sky-50/70 p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold tracking-wide text-sky-900 uppercase">
                👨‍👩‍👧‍👦 Pilih Profil Anak ({allProfiles.length})
              </span>
              {mode !== 'create' && (
                <button
                  type="button"
                  onClick={handleStartCreateNew}
                  className="rounded-full bg-white px-3 py-1 text-xs font-extrabold text-emerald-700 shadow-xs transition hover:bg-emerald-50"
                >
                  + Tambah Profil
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {allProfiles.map((p) => {
                const isActive = state.profileSet && state.profile.remoteId === p.id;
                const av = AVATARS.find((a) => a.id === p.avatar_id) || AVATARS[0];
                const stars = Object.values(p.completed_lessons || {}).reduce(
                  (sum, s) => sum + (s || 0),
                  0
                );
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={switchingId === p.id}
                    onClick={() => handleSelectExisting(p.id, p.name)}
                    className={`flex items-center gap-2 rounded-2xl border-2 px-3 py-2 text-left transition ${
                      isActive
                        ? 'border-emerald-500 bg-emerald-50 shadow-sm'
                        : 'border-white bg-white hover:border-sky-300'
                    }`}
                  >
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-full text-lg"
                      style={{ backgroundColor: av.bg }}
                    >
                      {av.emoji}
                    </span>
                    <div>
                      <div className="text-xs font-extrabold text-slate-800">
                        {p.name} {isActive ? '✓' : ''}
                      </div>
                      <div className="text-[11px] font-bold text-slate-500">
                        {p.age_range} Thn • ⭐ {stars}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 'placement' ? (() => {
          const q = PLACEMENT_QUESTIONS[placementIdx];
          return (
            <div className="mt-5 flex flex-col items-center gap-4 text-center">
              <span className="rounded-full bg-sky-100 px-3.5 py-1 text-xs font-extrabold text-sky-800">
                🎯 Tes Cepat {placementIdx + 1} / {PLACEMENT_QUESTIONS.length}
              </span>
              <div className="flex items-center gap-3">
                <div className="rounded-3xl border-2 border-sky-200 bg-sky-50 px-5 py-3 text-base font-extrabold text-slate-800 md:text-lg">
                  {q.prompt}
                </div>
                <button
                  type="button"
                  onClick={() => sound.speak(q.spoken)}
                  title="Ulangi Suara"
                  aria-label="Ulangi Suara"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-400 text-lg shadow-[0_3px_0_#d97706] active:translate-y-0.5"
                >
                  🔊
                </button>
              </div>
              <div className="mt-1 flex flex-wrap justify-center gap-3">
                {q.options.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleAnswerPlacement(opt.value)}
                    className="font-display min-w-[118px] rounded-3xl border-4 border-amber-300 bg-gradient-to-b from-white to-amber-50 px-5 py-4 text-2xl font-bold text-slate-800 shadow-[0_5px_0_#f59e0b] transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
                  >
                    {opt.display}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.stopSpeech();
                  sound.playTap();
                  setStep('form');
                }}
                className="mt-2 rounded-full border-2 border-slate-200 bg-white px-4 py-2 text-xs font-extrabold text-slate-600 hover:bg-slate-50"
              >
                ← Kembali ke Form Profil
              </button>
            </div>
          );
        })() : (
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
                  handleSave();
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
              Jenis Kelamin &amp; Suara Guru
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              {GENDER_OPTIONS.map((g) => {
                const selected = gender === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      setGender(g.id);
                    }}
                    className={`flex items-center gap-2.5 rounded-2xl border-3 px-3.5 py-2.5 text-left transition-all ${
                      selected
                        ? 'scale-[1.02] border-sky-500 bg-sky-50 shadow-md'
                        : 'border-slate-200 bg-white hover:border-sky-300'
                    }`}
                  >
                    <span className="text-2xl">{g.emoji}</span>
                    <div>
                      <div className="text-sm font-extrabold text-slate-800">{g.label}</div>
                      <div className="text-[11px] font-bold text-slate-500">{g.voiceHint}</div>
                    </div>
                  </button>
                );
              })}
            </div>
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
                    className={`flex flex-col items-center justify-center rounded-2xl border-3 px-2 py-2.5 text-center transition-all ${
                      selected
                        ? 'scale-105 border-emerald-500 bg-emerald-50 shadow-md'
                        : 'border-slate-200 bg-white hover:border-sky-300'
                    }`}
                  >
                    <span className="text-sm font-extrabold text-slate-800">{ag.label}</span>
                    <span className="text-[10px] font-bold text-slate-500">{ag.rec}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={handleStartPlacement}
              className="rounded-full border-2 border-sky-200 bg-sky-50 px-4 py-3 text-xs font-extrabold text-sky-800 transition hover:bg-sky-100 md:text-sm"
            >
              🎯 Tes Cepat 3 Soal
            </button>

            <div className="flex flex-wrap items-center justify-end gap-2">
              {mode === 'create' && state.profileSet && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    setMode('edit');
                    setName(state.profile.name || '');
                    setAvatarId(state.profile.avatarId || 'turtle');
                    setAgeRange(state.profile.ageRange || '4-5');
                    setGender(state.profile.gender || 'girl');
                  }}
                  className="rounded-full border-2 border-slate-200 bg-white px-4 py-3 text-sm font-extrabold text-slate-600 hover:bg-slate-50"
                >
                  Batal Tambah
                </button>
              )}
              <button
                type="button"
                onClick={() => handleSave()}
                className="w-full rounded-full bg-emerald-500 px-6 py-3.5 text-base font-extrabold text-white shadow-[0_5px_0_#15803d] transition hover:brightness-105 active:translate-y-0.5 sm:w-auto"
              >
                {mode === 'create' && state.profileSet ? 'Simpan Anak Baru ✓' : submitLabel}
              </button>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
