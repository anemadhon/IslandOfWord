'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ALL_LESSONS, ISLANDS, isIslandUnlocked } from '@/lib/curriculum';
import { sound } from '@/lib/audio';
import { ApiParentReportResponse, fetchParentReportFromApi } from '@/lib/storage';
import { useAppState } from '@/context/AppStateContext';
import { HomeButton } from '@/components/ui/HomeButton';

const TIME_OPTIONS = [10, 15, 20, 30];

export default function ParentZonePage() {
  const router = useRouter();
  const {
    state,
    apiOnline,
    setScreenTimeLimit,
    setActiveIsland,
    resetAllData,
    showToast,
  } = useAppState();

  const [remoteReport, setRemoteReport] = useState<ApiParentReportResponse | null>(null);

  useEffect(() => {
    if (!apiOnline || !state.profile.remoteId) return;
    fetchParentReportFromApi(state.profile.remoteId).then((rep) => {
      if (rep) setRemoteReport(rep);
    });
  }, [apiOnline, state.profile.remoteId, state.completedLessons, state.screenTimeLimit]);

  const completedCount = remoteReport?.completed_count ?? Object.keys(state.completedLessons).length;
  const totalLessons = ALL_LESSONS.length;
  const totalStars =
    remoteReport?.total_stars ??
    Object.values(state.completedLessons).reduce((sum, item) => sum + (item?.stars || 0), 0);
  const unlockedStickersCount =
    remoteReport?.unlocked_stickers_count ?? state.unlockedStickers.length;
  const goodSymbols = remoteReport?.mastery.mastered ?? state.mastery.good;
  const practiceSymbols = remoteReport?.mastery.needs_practice ?? state.mastery.practice;
  const offlineTip = remoteReport?.offline_tip ?? state.lastOfflineTip;

  return (
    <main className="min-h-screen bg-slate-100 p-4 md:p-7">
      <div className="mx-auto max-w-5xl space-y-5">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
          <HomeButton />

          <div className="text-center">
            <h1 className="font-display text-xl font-bold text-slate-800 md:text-2xl">
              👨‍👩‍👧 Parent Zone — Pulau Kata
            </h1>
            <p className="text-xs font-bold text-slate-500">
              Profil: {state.profile.name || 'Penjelajah'} ({state.profile.ageRange} Thn) •{' '}
              {remoteReport
                ? '🦀 Terhubung ke Rust API (JSON Store)'
                : apiOnline
                ? '🦀 Rust API Online'
                : 'Mode Offline Lokal'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              resetAllData();
              showToast('Data prototipe berhasil direset!');
              router.push('/');
            }}
            className="rounded-full border-2 border-rose-200 bg-rose-50 px-4 py-2 text-sm font-extrabold text-rose-700 hover:bg-rose-100"
          >
            🗑️ Reset Data
          </button>
        </header>

        {/* Dashboard Cards */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Adaptive Progress Card */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-display text-lg font-bold text-slate-800">
              📊 Ringkasan Progres ({state.profile.name || 'Anak'})
            </h2>
            <div className="mt-3 flex flex-wrap gap-3">
              <div className="rounded-2xl bg-emerald-50 px-4 py-2.5">
                <div className="text-xs font-bold text-emerald-700">Bab Selesai</div>
                <div className="font-display text-2xl font-bold text-emerald-900">
                  {completedCount} / {totalLessons}
                </div>
              </div>
              <div className="rounded-2xl bg-amber-50 px-4 py-2.5">
                <div className="text-xs font-bold text-amber-700">Total Bintang</div>
                <div className="font-display text-2xl font-bold text-amber-900">
                  ⭐ {totalStars}
                </div>
              </div>
              <div className="rounded-2xl bg-sky-50 px-4 py-2.5">
                <div className="text-xs font-bold text-sky-700">Stiker Terbuka</div>
                <div className="font-display text-2xl font-bold text-sky-900">
                  {unlockedStickersCount}
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              <div>
                <div className="text-xs font-extrabold tracking-wide text-slate-500 uppercase">
                  Sudah Lancar
                </div>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {goodSymbols.length > 0 ? (
                    goodSymbols.map((sym) => (
                      <span
                        key={sym}
                        className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-extrabold text-emerald-800"
                      >
                        ✓ {sym}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm font-semibold text-slate-400">
                      Belum ada data — mulai 1 sesi belajar dulu ya!
                    </span>
                  )}
                </div>
              </div>

              <div>
                <div className="text-xs font-extrabold tracking-wide text-slate-500 uppercase">
                  Perlu Latihan Lagi
                </div>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {practiceSymbols.length > 0 ? (
                    practiceSymbols.map((sym) => (
                      <span
                        key={sym}
                        className="rounded-full bg-amber-100 px-3 py-1 text-sm font-extrabold text-amber-800"
                      >
                        ↻ {sym}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm font-semibold text-slate-400">
                      Bagus! Belum ada pola huruf/suku kata yang sering tertukar.
                    </span>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Offline Home Activity Tip */}
          <section className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-800">
                🏡 Tips Aktivitas Offline di Rumah
              </h2>
              <p className="mt-3 rounded-2xl border-l-4 border-emerald-400 bg-emerald-50/70 p-4 text-base font-bold leading-relaxed text-slate-700">
                {offlineTip}
              </p>
            </div>
            <p className="mt-4 text-xs font-semibold text-slate-400">
              Tips otomatis menyesuaikan materi bab terakhir yang dimainkan anak.
            </p>
          </section>

          {/* Screen-Time Timer & Gentle Night Exit */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-display text-lg font-bold text-slate-800">
              ⏱️ Batas Waktu Layar (Screen-Time)
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {TIME_OPTIONS.map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    setScreenTimeLimit(min);
                    showToast(`Batas waktu harian diatur ke ${min} menit`);
                  }}
                  className={`rounded-full px-4 py-2 text-sm font-extrabold transition ${
                    state.screenTimeLimit === min
                      ? 'bg-sky-500 text-white shadow-[0_3px_0_#0369a1]'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {min} menit
                </button>
              ))}
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-500">
              Saat waktu habis, Tutu tidak memutus game secara tiba-tiba — melainkan menguap dan
              mengajak tidur dengan lembut agar anak berhenti tanpa tantrum.
            </p>
            <button
              type="button"
              onClick={() => {
                sound.playLullaby();
                router.push('/night');
              }}
              className="mt-4 rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_#3730a3] transition hover:brightness-110"
            >
              🌙 Pratinjau Mode Tidur Tutu
            </button>
          </section>

          {/* Step-by-step Island Progression Status */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-display text-lg font-bold text-slate-800">
              🧭 Progres Bertahap per Pulau
            </h2>
            <p className="mt-1 text-sm font-semibold text-slate-500">
              Level terbuka bertahap (step by step) setelah bab sebelumnya selesai:
            </p>
            <div className="mt-4 flex flex-col gap-2.5">
              {ISLANDS.map((isl) => {
                const unlocked = isIslandUnlocked(isl.id, state.completedLessons);
                const doneInIsland = isl.lessons.filter(
                  (l) => state.completedLessons[l.id]
                ).length;
                return (
                  <button
                    key={isl.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      if (!unlocked) return;
                      sound.playTap();
                      setActiveIsland(isl.id);
                      showToast(`Membuka ${isl.title}`);
                      router.push('/');
                    }}
                    className={`flex items-center justify-between rounded-2xl border-2 px-4 py-3 text-left transition ${
                      !unlocked
                        ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-70'
                        : state.activeIslandId === isl.id
                        ? 'border-emerald-400 bg-emerald-50'
                        : 'border-slate-200 bg-white hover:border-sky-300'
                    }`}
                  >
                    <div>
                      <div className="font-extrabold text-slate-800">
                        {unlocked ? '🏝️' : '🔒'} {isl.title}
                      </div>
                      <div className="text-xs font-bold text-slate-500">
                        {doneInIsland} / {isl.lessons.length} Bab selesai
                      </div>
                    </div>
                    <span
                      className={`text-sm font-extrabold ${
                        unlocked ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {!unlocked
                        ? 'Terkunci'
                        : state.activeIslandId === isl.id
                        ? '✓ Aktif'
                        : 'Lihat ▶'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
