'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ALL_LESSONS,
  ISLANDS,
  Lesson,
  UnlockOptions,
  getCurrentActiveLesson,
  getEffectiveStartingIslandNumber,
  getLessonIndex,
  getPrerequisiteLesson,
  isIslandUnlocked,
  isLessonUnlocked,
} from '@/lib/curriculum';
import { sound } from '@/lib/audio';
import { bi, primaryLang } from '@/lib/i18n';
import { useAppState } from '@/context/AppStateContext';
import { TutuMascot } from '../mascot/TutuMascot';
import { ProfileSetupModal } from '../onboarding/ProfileSetupModal';
import { ParentalGateModal } from '../parent/ParentalGateModal';
import { LanguageModeSwitch } from '../ui/LanguageModeSwitch';

export function IslandMap({ initialApiStatus }: { initialApiStatus?: string }) {
  const router = useRouter();
  const { state, hydrated, apiOnline, toggleSound, setActiveIsland, showToast, getAvatar } =
    useAppState();

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [pendingRoute, setPendingRoute] = useState<string | null>(null);
  const [gateOpen, setGateOpen] = useState(false);
  const [wiggleLessonId, setWiggleLessonId] = useState<string | null>(null);

  const totalStars = useMemo(
    () =>
      Object.values(state.completedLessons).reduce(
        (acc, item) => acc + (item?.stars || 0),
        0
      ),
    [state.completedLessons]
  );

  const unlockOptions: UnlockOptions = useMemo(
    () => ({
      ageRange: state.profileSet ? state.profile.ageRange : undefined,
      startingIslandId: state.profileSet ? state.startingIslandId : undefined,
    }),
    [state.profileSet, state.profile.ageRange, state.startingIslandId]
  );

  const effectiveStartIslandNum = useMemo(
    () => getEffectiveStartingIslandNumber(unlockOptions),
    [unlockOptions]
  );

  // Determine current step-by-step active lesson (adapted to child's age/starting island)
  const currentActiveLesson = useMemo(
    () => getCurrentActiveLesson(state.completedLessons, unlockOptions),
    [state.completedLessons, unlockOptions]
  );

  const firstActiveIndex = useMemo(() => {
    const idx = getLessonIndex(currentActiveLesson.id);
    return idx >= 0 ? idx : 0;
  }, [currentActiveLesson.id]);

  const [focusedIndex, setFocusedIndex] = useState(0);

  useEffect(() => {
    setFocusedIndex(firstActiveIndex);
    setActiveIsland(currentActiveLesson.islandId);
  }, [firstActiveIndex, currentActiveLesson.islandId, setActiveIsland]);

  const focusedLesson: Lesson = ALL_LESSONS[focusedIndex] || ALL_LESSONS[0];
  const focusedUnlocked = isLessonUnlocked(focusedLesson.id, state.completedLessons, unlockOptions);
  const focusedPrereq = getPrerequisiteLesson(focusedLesson.id);

  const notifyLockedLesson = (lesson: Lesson) => {
    const prereq = getPrerequisiteLesson(lesson.id);
    sound.playGentleOops();
    setWiggleLessonId(lesson.id);
    setTimeout(() => setWiggleLessonId(null), 420);
    const msg = prereq
      ? `🔒 Selesaikan Bab ${prereq.id} (${prereq.title}) dulu ya!`
      : '🔒 Selesaikan bab sebelumnya dulu ya!';
    showToast(msg);
    if (prereq) {
      sound.speak(`Pelan-pelan ya! Selesaikan Bab ${prereq.id} dulu supaya Bab ${lesson.id} terbuka!`);
    }
  };

  const requireProfileThen = (route: string) => {
    if (!state.profileSet) {
      sound.stopSpeech();
      sound.playTap();
      setPendingRoute(route);
      setProfileModalOpen(true);
      return;
    }
    sound.stopSpeech();
    sound.playPop();
    router.push(route);
  };

  const startLesson = (lesson: Lesson) => {
    if (!isLessonUnlocked(lesson.id, state.completedLessons, unlockOptions)) {
      notifyLockedLesson(lesson);
      return;
    }
    requireProfileThen(`/play/${lesson.id}`);
  };

  // Android TV & Desktop D-Pad Spatial Keyboard Navigation
  useEffect(() => {
    if (!hydrated || profileModalOpen || gateOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        sound.playTap();
        setFocusedIndex((prev) => {
          const next = (prev + 1) % ALL_LESSONS.length;
          setActiveIsland(ALL_LESSONS[next].islandId);
          return next;
        });
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        sound.playTap();
        setFocusedIndex((prev) => {
          const next = (prev - 1 + ALL_LESSONS.length) % ALL_LESSONS.length;
          setActiveIsland(ALL_LESSONS[next].islandId);
          return next;
        });
      } else if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'INPUT') return;
        e.preventDefault();
        startLesson(ALL_LESSONS[focusedIndex]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, profileModalOpen, gateOpen, focusedIndex, state.profileSet, state.completedLessons]);

  if (!hydrated) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-white">
        <TutuMascot size={110} expression="happy" />
        <p className="font-display text-xl font-bold drop-shadow">
          Menyiapkan Pulau Kata...
        </p>
      </main>
    );
  }

  const avatar = getAvatar();
  const mode = state.profile.audioMode || 'id';
  const statusBadge = apiOnline
    ? 'Rust API Online'
    : initialApiStatus === 'Rust Online'
    ? 'Rust API Online'
    : 'Offline-First';

  return (
    <main className="tv-safe-area relative flex min-h-screen flex-col justify-between overflow-hidden p-4 md:p-6">
      {/* Decorative Sky Elements */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-56 overflow-hidden">
        <div className="cloud-drift absolute top-24 left-[6%] text-4xl opacity-80">☁️</div>
        <div className="cloud-drift absolute top-28 right-[8%] text-5xl opacity-75" style={{ animationDelay: '2.2s' }}>
          ☁️
        </div>
        <div className="absolute top-20 right-[22%] text-4xl opacity-90 hidden sm:block">☀️</div>
      </div>

      {/* Top HUD Bar */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              sound.playTap();
              setPendingRoute(null);
              setProfileModalOpen(true);
            }}
            title={state.profileSet ? 'Ubah Profil Anak' : 'Buat Profil Anak'}
            className={`flex items-center gap-2.5 rounded-full border-2 py-1.5 pr-4 pl-2 shadow-md transition hover:scale-[1.02] ${
              state.profileSet
                ? 'border-sky-100 bg-white/95'
                : 'border-amber-300 bg-amber-50/95'
            }`}
          >
            <span
              className="flex h-10 w-10 items-center justify-center rounded-full text-xl shadow-inner"
              style={{ backgroundColor: state.profileSet ? avatar.bg : '#FEF3C7' }}
            >
              {state.profileSet ? avatar.emoji : '👤'}
            </span>
            <div className="text-left">
              <div className="text-sm font-extrabold leading-tight text-slate-800 md:text-base">
                {state.profileSet ? state.profile.name : 'Buat Profil Anak'}
              </div>
              <div className="text-xs font-bold text-amber-600">
                {state.profileSet
                  ? `⭐ ${totalStars} Bintang • ${state.profile.ageRange} Thn`
                  : 'Belum diatur • Ketuk di sini'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={toggleSound}
            title={state.soundEnabled ? 'Matikan suara' : 'Nyalakan suara'}
            className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-white bg-white/95 text-lg shadow-md transition active:scale-95"
          >
            {state.soundEnabled ? '🔊' : '🔇'}
          </button>

          <LanguageModeSwitch compact />
        </div>

        <div className="font-display hidden items-center gap-2 rounded-full border-2 border-amber-200 bg-white/95 px-6 py-2 text-lg font-bold text-slate-800 shadow md:flex">
          🏝️ IslandOfWord • Pulau Kata
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden rounded-full bg-white/85 px-3 py-1.5 text-xs font-extrabold text-sky-900 sm:inline-block">
            {statusBadge}
          </span>
          <button
            type="button"
            onClick={() => {
              sound.playTap();
              setGateOpen(true);
            }}
            className="rounded-full border-2 border-slate-200 bg-white/95 px-4 py-2 text-sm font-extrabold text-slate-700 shadow-sm transition hover:bg-white active:scale-95"
          >
            🔒 {primaryLang(mode, 'Area Orang Tua', 'Parent Zone')}
          </button>
        </div>
      </header>

      {/* 4-Island Selector Bar (Mobile, Tablet & Android TV) */}
      <nav
        aria-label="Pilih Pulau"
        className="relative z-10 mx-auto mt-3 flex w-full max-w-4xl flex-wrap justify-center gap-2"
      >
        {ISLANDS.map((isl) => {
          const active = state.activeIslandId === isl.id;
          const unlocked = isIslandUnlocked(isl.id, state.completedLessons, unlockOptions);
          const doneCount = isl.lessons.filter((l) => state.completedLessons[l.id]).length;
          return (
            <button
              key={isl.id}
              type="button"
              onClick={() => {
                sound.playTap();
                setActiveIsland(isl.id);
                const firstIdx = ALL_LESSONS.findIndex((l) => l.islandId === isl.id);
                if (firstIdx >= 0) setFocusedIndex(firstIdx);
                sound.speak(`Pulau ${isl.number}, ${isl.shortTitle}!`);
              }}
              className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition md:text-sm ${
                active
                  ? 'bg-amber-400 text-slate-900 shadow-[0_3px_0_#d97706]'
                  : unlocked
                  ? 'bg-white/90 text-slate-700 hover:bg-white'
                  : 'bg-white/65 text-slate-500 hover:bg-white/85'
              }`}
            >
              <span>{unlocked ? '🏝️' : '🔒'}</span>
              <span>
                Pulau {isl.number}: {isl.shortTitle}
              </span>
              <span className="rounded-full bg-slate-900/10 px-2 py-0.5 text-[11px] font-black">
                {doneCount}/{isl.lessons.length}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Focused Lesson Callout Banner (Super clear for Mobile & Android TV 10-foot UI) */}
      <section
        className={`relative z-10 mx-auto mt-3 flex w-full max-w-2xl items-center justify-between gap-4 rounded-[28px] border-4 bg-white/95 px-5 py-3 shadow-lg ${
          focusedUnlocked ? 'border-amber-300' : 'border-slate-300'
        }`}
      >
        <div className="flex items-center gap-3">
          <span
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl ${
              focusedUnlocked ? 'bg-amber-100' : 'bg-slate-200'
            }`}
          >
            {focusedUnlocked ? focusedLesson.icon : '🔒'}
          </span>
          <div>
            <h1 className="font-display text-lg font-bold leading-snug text-slate-800 md:text-2xl">
              Bab {focusedLesson.id}: {focusedLesson.title}
            </h1>
            <p className="text-xs font-bold text-slate-500 md:text-sm">
              {!focusedUnlocked ? (
                <span className="text-amber-700">
                  🔒 Selesaikan Bab {focusedPrereq?.id} ({focusedPrereq?.title}) dulu ya!
                </span>
              ) : (
                <>
                  Materi: <span className="text-sky-700">{focusedLesson.shortLabel}</span> •{' '}
                  {state.completedLessons[focusedLesson.id]
                    ? `Selesai (${'⭐'.repeat(state.completedLessons[focusedLesson.id].stars)})`
                    : focusedLesson.islandNumber < effectiveStartIslandNum
                    ? 'Review opsional • Siap dimainkan!'
                    : 'Siap dimainkan!'}
                </>
              )}
            </p>
          </div>
        </div>
        {focusedUnlocked ? (
          <button
            type="button"
            onClick={() => startLesson(focusedLesson)}
            className="shrink-0 rounded-full bg-orange-500 px-5 py-3 text-sm font-extrabold text-white shadow-[0_5px_0_#c2410c] transition hover:brightness-105 active:translate-y-0.5 md:px-6 md:text-base"
          >
            {primaryLang(mode, 'Ayo Main! ▶', 'Play! ▶')}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              sound.playTap();
              const activeIdx = getLessonIndex(currentActiveLesson.id);
              setFocusedIndex(activeIdx >= 0 ? activeIdx : 0);
              setActiveIsland(currentActiveLesson.islandId);
              showToast(`Yuk selesaikan Bab ${currentActiveLesson.id} dulu!`);
            }}
            className="shrink-0 rounded-full bg-slate-500 px-4 py-3 text-xs font-extrabold text-white shadow-[0_4px_0_#334155] transition hover:bg-slate-600 active:translate-y-0.5 md:px-5 md:text-sm"
          >
            🔒 Ke Bab {currentActiveLesson.id} ▶
          </button>
        )}
      </section>

      {/* Illustrated Tropical Archipelago Stage (Active Island Panorama for 4 Islands / 20 Lessons) */}
      {(() => {
        const island =
          ISLANDS.find((isl) => isl.id === state.activeIslandId) || ISLANDS[0];
        const islandGradient =
          island.number === 1
            ? 'bg-gradient-to-b from-emerald-400 via-emerald-500 to-green-600'
            : island.number === 2
            ? 'bg-gradient-to-b from-lime-400 via-emerald-500 to-teal-600'
            : island.number === 3
            ? 'bg-gradient-to-b from-cyan-400 via-sky-500 to-blue-600'
            : 'bg-gradient-to-b from-violet-400 via-purple-500 to-indigo-600';

        return (
          <section className="relative z-10 mx-auto my-4 flex w-full max-w-5xl flex-1 flex-col items-center justify-center">
            <div
              className={`relative flex w-full flex-col items-center rounded-[52px] border-8 border-amber-200 px-6 pt-16 pb-9 shadow-[0_16px_0_rgba(103,232,249,0.52)] transition-all md:px-10 ${islandGradient}`}
            >
              {/* Island Decor */}
              <span aria-hidden="true" className="pointer-events-none absolute top-4 left-7 text-3xl">
                🌴
              </span>
              <span aria-hidden="true" className="pointer-events-none absolute top-5 right-8 text-2xl">
                {island.number === 4 ? '✨' : island.number === 3 ? '🌈' : '🌺'}
              </span>

              {/* Lesson Path Nodes */}
              <div className="relative mb-6 flex w-full flex-wrap justify-center gap-x-4 gap-y-12 md:gap-x-6">
                {island.lessons.map((lesson) => {
                  const globalIdx = ALL_LESSONS.findIndex((l) => l.id === lesson.id);
                  const isFocused = globalIdx === focusedIndex;
                  const done = state.completedLessons[lesson.id];
                  const unlocked = isLessonUnlocked(lesson.id, state.completedLessons, unlockOptions);
                  const isCurrentStep = lesson.id === currentActiveLesson.id;
                  const stars = done ? done.stars : 0;
                  const isWiggling = wiggleLessonId === lesson.id;

                  const circleStyle = !unlocked
                    ? 'bg-slate-400/95 border-white/75 opacity-90'
                    : done
                    ? 'bg-emerald-500 border-white'
                    : isCurrentStep
                    ? 'bg-orange-500 border-white soft-pulse'
                    : 'bg-amber-500 border-white/90';

                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => {
                        if (!unlocked) {
                          setFocusedIndex(globalIdx);
                          setActiveIsland(lesson.islandId);
                          notifyLockedLesson(lesson);
                          return;
                        }
                        if (isFocused) {
                          startLesson(lesson);
                        } else {
                          sound.playTap();
                          setFocusedIndex(globalIdx);
                          setActiveIsland(lesson.islandId);
                          sound.speak(`Bab ${lesson.id}, ${lesson.title}! Ketuk lagi untuk mulai bermain!`);
                        }
                      }}
                      className={`group relative z-10 flex w-[44%] flex-col items-center gap-2 transition-transform sm:w-[29%] ${
                        unlocked ? 'hover:scale-105' : 'cursor-not-allowed'
                      } ${isWiggling ? 'wiggle' : ''}`}
                    >
                      {isFocused && unlocked && (
                        <div className="pointer-events-none absolute -top-20 z-20">
                          <TutuMascot
                            size={82}
                            expression={done ? 'happy' : 'celebrate'}
                          />
                        </div>
                      )}

                      <div
                        className={`flex h-22 w-22 flex-col items-center justify-center rounded-full border-4 text-white shadow-xl transition-all ${circleStyle} ${
                          isFocused ? 'tv-focus-ring' : ''
                        }`}
                      >
                        <span className="text-2xl leading-none">
                          {unlocked ? lesson.icon : '🔒'}
                        </span>
                        <span className="mt-0.5 text-sm font-black">{lesson.id}</span>
                      </div>

                      <div className="flex flex-col items-center">
                        <span
                          className={`rounded-full px-3 py-1 text-center text-xs font-extrabold shadow ${
                            unlocked
                              ? 'bg-white/95 text-slate-800'
                              : 'bg-slate-100/90 text-slate-500'
                          }`}
                        >
                          {lesson.title}
                        </span>
                        <span className="mt-1 text-sm tracking-widest drop-shadow">
                          {!unlocked
                            ? '🔒'
                            : stars > 0
                            ? '⭐'.repeat(stars) + '☆'.repeat(3 - stars)
                            : '☆☆☆'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Island Name Sign */}
              <div className="rounded-full border-2 border-amber-400 bg-amber-50 px-6 py-2 text-center shadow-md">
                <div className="font-display text-sm font-bold text-amber-900 md:text-base">
                  {island.title}
                </div>
                <div className="text-[11px] font-bold text-amber-700">{island.subtitle}</div>
              </div>
            </div>
          </section>
        );
      })()}

      {/* Bottom Dock + Android TV Remote Legend */}
      <footer className="relative z-10 mt-2 flex flex-col items-center justify-between gap-3 md:flex-row">
        <button
          type="button"
          onClick={() => requireProfileThen('/pulauku')}
          className="flex w-full items-center justify-center gap-2 rounded-full border-3 border-white bg-emerald-500 px-6 py-3 text-base font-extrabold text-white shadow-[0_5px_0_#15803d] transition hover:brightness-105 active:translate-y-0.5 md:w-auto"
        >
          <span>🏝️ {bi(mode, 'Pulauku', 'My Island', ' / ')}</span>
          <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-xs font-black">
            {state.unlockedStickers.length} {primaryLang(mode, 'Stiker', 'Stickers')}
          </span>
        </button>

        <div className="hidden rounded-full border border-white/40 bg-slate-900/75 px-6 py-2 text-sm font-bold text-slate-100 xl:block">
          ◀ ▶ Pindah Bab &nbsp;|&nbsp; OK / Enter Mulai Main &nbsp;|&nbsp; Klik Bab 2× Langsung Main
        </div>

        <button
          type="button"
          onClick={() => requireProfileThen('/story')}
          className="flex w-full items-center justify-center gap-2 rounded-full border-3 border-white bg-violet-500 px-6 py-3 text-base font-extrabold text-white shadow-[0_5px_0_#6d28d9] transition hover:brightness-105 active:translate-y-0.5 md:w-auto"
        >
          <span>📖 {bi(mode, 'Buku Cerita', 'Story Book', ' / ')}</span>
        </button>
      </footer>

      <ProfileSetupModal
        open={profileModalOpen}
        willNavigateOnSave={Boolean(pendingRoute)}
        title={state.profileSet ? 'Ubah Profil Anak' : 'Buat Profil Anak'}
        submitLabel={pendingRoute ? 'Simpan & Mulai Main ▶' : 'Simpan Profil ✓'}
        onClose={() => {
          setProfileModalOpen(false);
          setPendingRoute(null);
        }}
        onSaved={() => {
          const target = pendingRoute;
          setProfileModalOpen(false);
          setPendingRoute(null);
          if (target) {
            sound.stopSpeech();
            router.push(target);
          }
        }}
      />

      <ParentalGateModal
        open={gateOpen}
        onClose={() => setGateOpen(false)}
        onUnlock={() => {
          sound.stopSpeech();
          setGateOpen(false);
          router.push('/parent');
        }}
      />
    </main>
  );
}
