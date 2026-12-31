'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import {
  ALL_LESSONS,
  AVATARS,
  ISLANDS,
  getDefaultIslandIdForAge,
  getEffectiveStartingIslandNumber,
  isIslandUnlocked,
} from '@/lib/curriculum';
import { sound } from '@/lib/audio';
import { primaryLang } from '@/lib/i18n';
import {
  ApiParentReportResponse,
  DeviceCodeData,
  fetchParentReportFromApi,
  pollDeviceToken,
  requestDeviceCode,
} from '@/lib/storage';
import { useAppState } from '@/context/AppStateContext';
import { HomeButton } from '@/components/ui/HomeButton';
import { LanguageModeSwitch } from '@/components/ui/LanguageModeSwitch';
import { ProfileSetupModal } from '@/components/onboarding/ProfileSetupModal';

const TIME_OPTIONS = [10, 15, 20, 30];

export default function ParentZonePage() {
  const router = useRouter();
  const {
    state,
    allProfiles,
    apiOnline,
    setScreenTimeLimit,
    setActiveIsland,
    setStartingIslandOverride,
    switchProfile,
    deleteChildProfile,
    resetAllData,
    showToast,
  } = useAppState();

  const [remoteReport, setRemoteReport] = useState<ApiParentReportResponse | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // TV QR Device Pairing state (edtech-identity-service :8786)
  const [deviceData, setDeviceData] = useState<DeviceCodeData | null>(null);
  const [pairLoading, setPairLoading] = useState(false);
  const [pairError, setPairError] = useState<string | null>(null);
  const [pairedEmail, setPairedEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!apiOnline || !state.profile.remoteId) return;
    fetchParentReportFromApi(state.profile.remoteId).then((rep) => {
      if (rep) setRemoteReport(rep);
    });
  }, [apiOnline, state.profile.remoteId, state.completedLessons, state.screenTimeLimit]);

  // Poll device pairing token every 5 seconds while QR code is active
  useEffect(() => {
    if (!deviceData || pairedEmail) return;
    const intervalMs = Math.max(3, deviceData.interval_seconds || 5) * 1000;
    const timer = window.setInterval(async () => {
      try {
        const res = await pollDeviceToken(deviceData.device_code);
        if (res.status === 'approved' && res.data) {
          setPairedEmail(res.data.parent.email);
          sound.playSuccess();
          showToast(`TV terhubung ke ${res.data.parent.email}!`);
        } else if (res.status === 'expired') {
          setDeviceData(null);
          setPairError('Kode QR kedaluwarsa. Klik buat kode baru.');
        }
      } catch {
        // Keep polling until expiry
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [deviceData, pairedEmail, showToast]);

  const handleGenerateQr = async () => {
    sound.playTap();
    setPairLoading(true);
    setPairError(null);
    setPairedEmail(null);
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const data = await requestDeviceCode(
        'IslandOfWord Android TV',
        origin ? `${origin}/pair` : undefined
      );
      setDeviceData(data);
    } catch (err) {
      setPairError(
        (err as Error).message ||
          'Shared Identity Service (:8786) belum menyala. Jalankan edtech-identity-service dulu.'
      );
    } finally {
      setPairLoading(false);
    }
  };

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
  const langMode = state.profile.audioMode || 'id';

  return (
    <main className="min-h-screen bg-slate-100 p-4 md:p-7">
      <div className="mx-auto max-w-5xl space-y-5">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
          <HomeButton />

          <div className="text-center">
            <h1 className="font-display text-xl font-bold text-slate-800 md:text-2xl">
              👨‍👩‍👧 {primaryLang(langMode, 'Area Orang Tua', 'Parent Zone')} — Pulau Kata
            </h1>
            <p className="text-xs font-bold text-slate-500">
              Profil: {state.profile.name || 'Penjelajah'} ({state.profile.ageRange} Thn •{' '}
              {state.profile.gender === 'boy' ? 'Pak Guru' : 'Bu Guru'} •{' '}
              {(state.profile.audioMode || 'id').toUpperCase()}) •{' '}
              {remoteReport
                ? '🦀 Terhubung ke Rust API + Shared Identity'
                : apiOnline
                ? '🦀 Rust API Online'
                : 'Mode Offline Lokal'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <LanguageModeSwitch compact />
            <button
              type="button"
              onClick={() => {
                resetAllData();
                sound.stopSpeech();
                showToast('Data profil lokal berhasil direset!');
                router.push('/');
              }}
              className="rounded-full border-2 border-rose-200 bg-rose-50 px-4 py-2 text-sm font-extrabold text-rose-700 hover:bg-rose-100"
            >
              🗑️ Reset Data
            </button>
          </div>
        </header>

        {/* Dashboard Cards */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Multi-Child Profile Manager */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-slate-800">
                👨‍👩‍👧‍👦 Profil Anak (Lintas App)
              </h2>
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  setProfileModalOpen(true);
                }}
                className="rounded-full bg-emerald-500 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-[0_3px_0_#15803d] hover:brightness-105"
              >
                + Tambah Profil
              </button>
            </div>
            <p className="mt-1 text-xs font-semibold text-slate-500">
              Profil anak tersinkron otomatis dengan AroundTheWorld lewat Shared Identity (:8786),
              sementara progres membaca &amp; stiker Pulauku terikat rapi per anak.
            </p>

            <div className="mt-4 space-y-2">
              {allProfiles.length > 0 ? (
                allProfiles.map((p) => {
                  const isActive = state.profile.remoteId === p.id;
                  const av = AVATARS.find((a) => a.id === p.avatar_id) || AVATARS[0];
                  const stars = Object.values(p.completed_lessons || {}).reduce(
                    (sum, s) => sum + (s || 0),
                    0
                  );
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between gap-2 rounded-2xl border-2 px-3.5 py-2.5 ${
                        isActive
                          ? 'border-emerald-400 bg-emerald-50/70'
                          : 'border-slate-200 bg-slate-50/60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={async () => {
                          sound.playTap();
                          await switchProfile(p.id);
                          showToast(`Berpindah ke profil ${p.name}`);
                        }}
                        className="flex flex-1 items-center gap-3 text-left"
                      >
                        <span
                          className="flex h-10 w-10 items-center justify-center rounded-full text-xl"
                          style={{ backgroundColor: av.bg }}
                        >
                          {av.emoji}
                        </span>
                        <div>
                          <div className="text-sm font-extrabold text-slate-800">
                            {p.name}{' '}
                            {isActive && (
                              <span className="ml-1 rounded-full bg-emerald-200 px-2 py-0.5 text-[10px] text-emerald-900">
                                Aktif
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-bold text-slate-500">
                            {p.age_range} Thn • {p.gender === 'boy' ? '👦 Laki-laki' : '👧 Perempuan'} • ⭐{' '}
                            {stars}
                          </div>
                        </div>
                      </button>

                      {confirmDeleteId === p.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              sound.playTap();
                              await deleteChildProfile(p.id);
                              setConfirmDeleteId(null);
                              showToast(`Profil ${p.name} dihapus`);
                            }}
                            className="rounded-full bg-rose-600 px-2.5 py-1 text-xs font-extrabold text-white"
                          >
                            Ya, Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-full bg-slate-200 px-2.5 py-1 text-xs font-extrabold text-slate-700"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playTap();
                            setConfirmDeleteId(p.id);
                          }}
                          title={`Hapus profil ${p.name}`}
                          className="rounded-full border border-rose-200 bg-white px-2.5 py-1 text-xs font-extrabold text-rose-600 hover:bg-rose-50"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="rounded-2xl bg-slate-50 p-4 text-sm font-semibold text-slate-500">
                  Belum ada profil tersimpan di server. Ketuk tombol{' '}
                  <strong>+ Tambah Profil</strong> untuk membuat profil anak.
                </div>
              )}
            </div>
          </section>

          {/* TV QR Device Pairing Card */}
          <section className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-slate-800">
                  📺 Pairing Android TV (QR Code)
                </h2>
                <Link
                  href="/pair?from=parent"
                  className="text-xs font-extrabold text-sky-700 underline hover:text-sky-900"
                >
                  Buka Pairing TV ↗
                </Link>
              </div>
              <p className="mt-1 text-xs font-semibold text-slate-500">
                Scan QR di TV menggunakan HP orang tua untuk menghubungkan akun tanpa mengetik di
                remote TV.
              </p>

              {pairedEmail ? (
                <div className="mt-4 rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-4 text-center">
                  <div className="text-3xl">✅</div>
                  <div className="mt-1 text-sm font-extrabold text-emerald-900">
                    TV Terhubung ke {pairedEmail}
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerateQr}
                    className="mt-3 rounded-full bg-white px-4 py-1.5 text-xs font-extrabold text-emerald-700 shadow-xs"
                  >
                    Buat Kode Baru
                  </button>
                </div>
              ) : deviceData ? (
                <div className="mt-4 flex flex-col items-center gap-3 rounded-2xl border-2 border-sky-100 bg-sky-50/70 p-4 sm:flex-row">
                  <div className="rounded-2xl bg-white p-2.5 shadow-xs">
                    <QRCodeSVG value={deviceData.verification_uri_complete} size={112} />
                  </div>
                  <div className="flex-1 text-center sm:text-left">
                    <div className="text-xs font-extrabold text-slate-500 uppercase">
                      Kode Pairing TV
                    </div>
                    <div className="font-display mt-0.5 text-2xl font-bold tracking-widest text-sky-800">
                      {deviceData.user_code}
                    </div>
                    <div className="mt-1 text-[11px] font-bold break-all text-slate-500">
                      {deviceData.verification_uri_complete}
                    </div>
                    <div className="mt-2 text-xs font-extrabold text-amber-700">
                      ⏳ Menunggu persetujuan dari HP orang tua...
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-4">
                  <button
                    type="button"
                    disabled={pairLoading}
                    onClick={handleGenerateQr}
                    className="rounded-full bg-sky-600 px-5 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_#0369a1] transition hover:brightness-110 disabled:opacity-60"
                  >
                    {pairLoading ? 'Membuat Kode QR...' : '📱 Tampilkan QR Pairing TV'}
                  </button>
                </div>
              )}

              {pairError && (
                <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-extrabold text-rose-600">
                  {pairError}
                </p>
              )}
            </div>
          </section>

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
                sound.stopSpeech();
                sound.playLullaby();
                router.push('/night?from=parent');
              }}
              className="mt-4 rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_#3730a3] transition hover:brightness-110"
            >
              🌙 Pratinjau Mode Tidur Tutu
            </button>
          </section>

          {/* Age-Adaptive Starting Island & Step-by-step Progression */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-slate-800">
                🧭 Pulau Awal &amp; Progres per Pulau
              </h2>
              {state.startingIslandId && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    setStartingIslandOverride(undefined);
                    showToast(
                      `Pulau awal dikembalikan ke otomatis usia (${state.profile.ageRange} Thn)`
                    );
                  }}
                  className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-extrabold text-sky-800 hover:bg-sky-100"
                >
                  ↺ Otomatis Usia
                </button>
              )}
            </div>
            <p className="mt-1 text-xs font-semibold text-slate-500 md:text-sm">
              {(() => {
                const unlockOpts = {
                  ageRange: state.profileSet ? state.profile.ageRange : undefined,
                  startingIslandId: state.profileSet ? state.startingIslandId : undefined,
                };
                const startNum = getEffectiveStartingIslandNumber(unlockOpts);
                const defaultIsland = getDefaultIslandIdForAge(state.profile.ageRange);
                const defaultNum =
                  ISLANDS.find((i) => i.id === defaultIsland)?.number || 1;
                return state.startingIslandId
                  ? `Diatur Orang Tua: mulai dari Pulau ${startNum} (pulau sebelumnya terbuka untuk review). Pilih pulau mana saja untuk mengubah titik mulai anak:`
                  : `Otomatis usia ${state.profile.ageRange} Thn: mulai dari Pulau ${defaultNum} (pulau sebelumnya terbuka untuk review). Orang tua bebas memilih pulau awal sesuai kemampuan riil anak:`;
              })()}
            </p>
            <div className="mt-4 flex flex-col gap-2.5">
              {ISLANDS.map((isl) => {
                const unlockOpts = {
                  ageRange: state.profileSet ? state.profile.ageRange : undefined,
                  startingIslandId: state.profileSet ? state.startingIslandId : undefined,
                };
                const startNum = getEffectiveStartingIslandNumber(unlockOpts);
                const unlocked = isIslandUnlocked(isl.id, state.completedLessons, unlockOpts);
                const isStartIsland = isl.number === startNum;
                const doneInIsland = isl.lessons.filter(
                  (l) => state.completedLessons[l.id]
                ).length;
                return (
                  <div
                    key={isl.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 transition ${
                      isStartIsland
                        ? 'border-emerald-400 bg-emerald-50'
                        : unlocked
                        ? 'border-slate-200 bg-white'
                        : 'border-slate-200 bg-slate-50/70'
                    }`}
                  >
                    <div>
                      <div className="font-extrabold text-slate-800">
                        {unlocked ? '🏝️' : '🔒'} {isl.title}
                        {isStartIsland && (
                          <span className="ml-2 rounded-full bg-emerald-200 px-2 py-0.5 text-[10px] font-extrabold text-emerald-900">
                            Pulau Awal
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold text-slate-500">
                        {doneInIsland} / {isl.lessons.length} Bab selesai • Rekomendasi {isl.ageRange} Thn
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {!isStartIsland && (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playTap();
                            setStartingIslandOverride(isl.id);
                            showToast(`Titik mulai anak diatur ke ${isl.title}`);
                          }}
                          className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-extrabold text-sky-800 hover:bg-sky-100"
                        >
                          Jadikan Pulau Awal
                        </button>
                      )}
                      {unlocked && (
                        <button
                          type="button"
                          onClick={() => {
                            sound.stopSpeech();
                            sound.playTap();
                            setActiveIsland(isl.id);
                            showToast(`Membuka ${isl.title}`);
                            router.push('/');
                          }}
                          className="rounded-full bg-emerald-500 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-[0_2px_0_#15803d] hover:brightness-105"
                        >
                          Lihat ▶
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      <ProfileSetupModal
        open={profileModalOpen}
        title="Ubah Profil Anak"
        submitLabel="Simpan Profil ✓"
        onClose={() => setProfileModalOpen(false)}
        onSaved={() => setProfileModalOpen(false)}
      />
    </main>
  );
}
