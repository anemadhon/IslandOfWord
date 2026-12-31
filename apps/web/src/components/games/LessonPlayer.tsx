'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  BubbleRound,
  BuildWordItem,
  Lesson,
  MatchWordItem,
  STICKER_CATALOG,
  UnlockOptions,
  getCurrentActiveLesson,
  getNextLesson,
  getPrerequisiteLesson,
  isLessonUnlocked,
} from '@/lib/curriculum';
import { sound } from '@/lib/audio';
import { bi, getWordBilingual, primaryLang, secondaryLang } from '@/lib/i18n';
import { SymbolAttemptLog } from '@/lib/storage';
import { useAppState } from '@/context/AppStateContext';
import { TutuExpression, TutuMascot } from '../mascot/TutuMascot';
import { HomeButton } from '../ui/HomeButton';
import { LanguageModeSwitch } from '../ui/LanguageModeSwitch';
import { ProfileSetupModal } from '../onboarding/ProfileSetupModal';
import { LetterTracerCanvas } from './LetterTracerCanvas';

type LessonPhase =
  | 'intro'
  | 'learn'
  | 'trace'
  | 'bubble'
  | 'build'
  | 'discovery'
  | 'celebration';

interface DiscoveryPayload {
  emoji: string;
  displayWord: string;
  word: string;
  fact: string;
  isLast: boolean;
}

const MAX_MATCH_WORDS_PER_SESSION = 3;

function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Shuffles items and guarantees the order differs from the original sequence
 * whenever there are 2+ items (so rounds never feel like fixed `a -> i -> u -> e -> o`).
 */
function shuffleNonIdentical<T>(items: readonly T[]): T[] {
  if (items.length <= 1) return [...items];
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = shuffleArray(items);
    if (candidate.some((item, idx) => item !== items[idx])) {
      return candidate;
    }
  }
  const rotated = [...items.slice(1), items[0]];
  return rotated;
}

export function LessonPlayer({ lesson }: { lesson: Lesson }) {
  const router = useRouter();
  const {
    state,
    hydrated,
    recordMastery,
    unlockSticker,
    completeLesson,
    burstConfetti,
  } = useAppState();

  const steps: LessonPhase[] = useMemo(
    () =>
      lesson.type === 'letters'
        ? ['intro', 'learn', 'trace', 'bubble', 'build', 'celebration']
        : ['intro', 'learn', 'bubble', 'build', 'celebration'],
    [lesson.type]
  );

  const [phase, setPhase] = useState<LessonPhase>('intro');
  const [tutuMood, setTutuMood] = useState<TutuExpression>('happy');
  const [letterCase, setLetterCase] = useState<'lower' | 'upper'>('lower');

  const isCapitalPairs = lesson.type === 'letters' && Boolean(lesson.isCapitalPairs);
  const isUpperMode = lesson.type === 'letters' && !isCapitalPairs && letterCase === 'upper';
  const formatLetter = useCallback(
    (ch: string) => (isUpperMode ? ch.toUpperCase() : ch),
    [isUpperMode]
  );

  // Learn phase
  const [visitedLearn, setVisitedLearn] = useState<string[]>([]);
  const [activeLearnBounce, setActiveLearnBounce] = useState<string | null>(null);

  // Trace phase (Pulau 1)
  const [traceIdx, setTraceIdx] = useState(0);
  const [traceResetSignal, setTraceResetSignal] = useState(0);
  const [traceCompleted, setTraceCompleted] = useState(false);

  // Randomized per-session rounds (client-initialized so SSR stays deterministic)
  const [sessionBubbleRounds, setSessionBubbleRounds] = useState<BubbleRound[]>(() =>
    lesson.bubbleRounds
  );
  const [sessionMatchWords, setSessionMatchWords] = useState<MatchWordItem[]>(() =>
    lesson.type === 'letters' ? lesson.matchWords.slice(0, MAX_MATCH_WORDS_PER_SESSION) : []
  );
  const [sessionBuildWords, setSessionBuildWords] = useState<BuildWordItem[]>(() =>
    lesson.type === 'syllables' ? lesson.buildWords : []
  );

  useEffect(() => {
    setLetterCase('lower');
    setSessionBubbleRounds(
      shuffleNonIdentical(lesson.bubbleRounds).map((round) => ({
        ...round,
        choices: shuffleArray(round.choices),
      }))
    );
    if (lesson.type === 'letters') {
      setSessionMatchWords(
        shuffleNonIdentical(lesson.matchWords)
          .slice(0, MAX_MATCH_WORDS_PER_SESSION)
          .map((item) => ({
            ...item,
            choices: shuffleArray(item.choices),
          }))
      );
      setSessionBuildWords([]);
    } else {
      setSessionMatchWords([]);
      setSessionBuildWords(shuffleNonIdentical(lesson.buildWords));
    }
  }, [lesson]);

  // Bubble phase
  const [bubbleIdx, setBubbleIdx] = useState(0);
  const [bubbleWrongCount, setBubbleWrongCount] = useState(0);
  const [wiggleBubble, setWiggleBubble] = useState<string | null>(null);
  const [poppedBubble, setPoppedBubble] = useState<string | null>(null);

  // Build phase
  const [buildIdx, setBuildIdx] = useState(0);
  const [buildSlots, setBuildSlots] = useState<(string | null)[]>([]);
  const [buildWrongCount, setBuildWrongCount] = useState(0);
  const [wiggleTile, setWiggleTile] = useState<string | null>(null);
  const [draggedToken, setDraggedToken] = useState<string | null>(null);
  const [dragOverSlot, setDragOverSlot] = useState<number | null>(null);

  // Discovery & Celebration
  const [discovery, setDiscovery] = useState<DiscoveryPayload | null>(null);
  const [earnedStars, setEarnedStars] = useState(3);
  const [giftOpened, setGiftOpened] = useState(false);

  // Session telemetry for Adaptive Engine
  const mistakesRef = useRef(0);
  const attemptsRef = useRef<SymbolAttemptLog[]>([]);
  const lastSpokenRef = useRef<string>('');

  const speakPrompt = useCallback((text: string) => {
    lastSpokenRef.current = text;
    sound.speak(text);
  }, []);

  useEffect(() => {
    return () => {
      sound.stopSpeech();
    };
  }, []);

  const initBuildForIndex = useCallback(
    (idx: number) => {
      setBuildIdx(idx);
      setBuildWrongCount(0);
      setWiggleTile(null);
      if (lesson.type === 'letters') {
        const item = sessionMatchWords[idx] || lesson.matchWords[idx];
        setBuildSlots(item.parts.map((p, i) => (i === item.missingIndex ? null : p)));
      } else {
        const item = sessionBuildWords[idx] || lesson.buildWords[idx];
        setBuildSlots(item.syllables.map(() => null));
      }
    },
    [lesson, sessionMatchWords, sessionBuildWords]
  );

  const unlockOptions: UnlockOptions = useMemo(
    () => ({
      ageRange: state.profileSet ? state.profile.ageRange : undefined,
      startingIslandId: state.profileSet ? state.startingIslandId : undefined,
    }),
    [state.profileSet, state.profile.ageRange, state.startingIslandId]
  );

  const unlocked = isLessonUnlocked(lesson.id, state.completedLessons, unlockOptions);
  const prereqLesson = getPrerequisiteLesson(lesson.id);
  const nextLesson = getNextLesson(lesson.id);
  const currentActive = getCurrentActiveLesson(state.completedLessons, unlockOptions);
  const langMode = state.profile.audioMode || 'id';

  // Trigger voice narration when entering each phase/round (wait until child profile is set & lesson is unlocked)
  useEffect(() => {
    if (!hydrated || !state.profileSet || !unlocked) return;
    let cancelled = false;

    if (phase === 'intro') {
      setTutuMood('happy');
    } else if (phase === 'learn') {
      setTutuMood('happy');
      if (lesson.type === 'letters') {
        lesson.items.forEach((it) => {
          const base = it.symbol.toLowerCase();
          const line = isCapitalPairs
            ? `Huruf ${base} besar, temannya ${base} kecil, untuk ${it.anchorWord}.`
            : isUpperMode
            ? `Huruf ${base} besar untuk ${it.anchorWord}.`
            : `Huruf ${base} untuk ${it.anchorWord}.`;
          sound.prefetchText(line, 'id');
        });
      } else {
        lesson.syllableFamily.combos.forEach((c) => {
          sound.prefetchText(c.spoken, 'id');
        });
      }
    } else if (phase === 'trace' && lesson.type === 'letters') {
      setTutuMood('curious');
      setTraceCompleted(false);
    } else if (phase === 'bubble') {
      setTutuMood('curious');
      setPoppedBubble(null);
    } else if (phase === 'build') {
      setTutuMood('curious');
    } else if (phase === 'discovery' && discovery) {
      setTutuMood('celebrate');
      burstConfetti(24);
    } else if (phase === 'celebration') {
      setTutuMood('celebrate');
      if (!giftOpened) {
        sound.playFanfare();
        burstConfetti(42);
      }
    }

    const timer = window.setTimeout(() => {
      if (cancelled) return;
      if (phase === 'intro') {
        speakPrompt(lesson.introText);
      } else if (phase === 'learn') {
        const prompt =
          lesson.type === 'letters'
            ? isCapitalPairs
              ? 'Ketuk setiap pasangan huruf besar dan kecil untuk mendengarkan bunyinya!'
              : 'Ketuk setiap huruf untuk mendengarkan bunyi dan benda temannya!'
            : lesson.syllableFamily.prompt ||
              `Ketuk setiap kotak untuk menggabungkan huruf ${lesson.syllableFamily.consonant} dengan vokal!`;
        speakPrompt(prompt);
      } else if (phase === 'trace' && lesson.type === 'letters') {
        const rawLetter = lesson.traceTargets[traceIdx];
        const activeLetter = formatLetter(rawLetter);
        const isCap =
          activeLetter === activeLetter.toUpperCase() &&
          activeLetter !== activeLetter.toLowerCase();
        const spokenTarget = isCap
          ? `${activeLetter.toLowerCase()} besar`
          : activeLetter.toLowerCase();
        speakPrompt(`Ayo ikuti garis huruf ${spokenTarget} dengan jarimu!`);
      } else if (phase === 'bubble') {
        const round = sessionBubbleRounds[bubbleIdx] || lesson.bubbleRounds[bubbleIdx];
        if (isUpperMode) {
          speakPrompt(`Cari gelembung huruf ${round.target.toLowerCase()} besar.`);
        } else {
          speakPrompt(`Cari gelembung ${round.spoken}.`);
        }
      } else if (phase === 'build') {
        if (lesson.type === 'letters') {
          const item = sessionMatchWords[buildIdx] || lesson.matchWords[buildIdx];
          speakPrompt(
            isCapitalPairs || isUpperMode
              ? `Huruf besar apa di awal kata ${item.word}?`
              : `Huruf apa di awal kata ${item.word}?`
          );
        } else {
          const item = sessionBuildWords[buildIdx] || lesson.buildWords[buildIdx];
          speakPrompt(`Yuk kita rakit kata ${item.word}! ${item.syllables.join(' ... ')}!`);
        }
      } else if (phase === 'discovery' && discovery) {
        const b = getWordBilingual(discovery.word);
        const idLine = `Hore! ${discovery.word}! ${discovery.fact}`;
        const enLine = b ? `Hooray! ${b.wordEn}! ${b.factEn}` : idLine;
        lastSpokenRef.current = idLine;
        sound.speakBilingual(idLine, enLine, langMode);
      } else if (phase === 'celebration') {
        if (!giftOpened) {
          speakPrompt(
            `Hebat sekali! Kamu mendapat ${earnedStars} bintang! Ketuk kotak hadiah untuk membuka stiker barumu!`
          );
        } else {
          const reward = STICKER_CATALOG[lesson.rewardSticker] || STICKER_CATALOG.apel;
          const b = getWordBilingual(reward.word);
          const idLine = `Hore! Kamu mendapat stiker ${reward.word}! ${reward.soundText}`;
          const enLine = b ? `Hooray! You unlocked the ${b.wordEn} sticker! ${b.soundTextEn}` : idLine;
          lastSpokenRef.current = idLine;
          sound.speakBilingual(idLine, enLine, langMode);
        }
      }
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      sound.stopSpeech();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, state.profileSet, unlocked, phase, traceIdx, bubbleIdx, buildIdx, giftOpened, letterCase]);

  const currentStepIdx = steps.indexOf(phase === 'discovery' ? 'build' : phase);

  const logAttempt = (symbol: string, correct: boolean) => {
    attemptsRef.current.push({ symbol, correct });
    recordMastery(symbol, correct);
    if (!correct) mistakesRef.current += 1;
  };

  /* -------------------- PHASE HANDLERS -------------------- */
  const getSpokenSymbol = (sym: string): string => {
    if (lesson.type === 'letters') {
      const display = formatLetter(sym);
      const isCap = display === display.toUpperCase() && display !== display.toLowerCase();
      if (isCap) return `huruf ${display.toLowerCase()} besar`;
      const found = lesson.items.find((it) => it.symbol === sym);
      if (found) {
        return found.symbol === 'y' || found.symbol === 'z' || found.symbol === 'q' || found.symbol === 'x'
          ? `huruf ${found.symbol}`
          : found.spoken;
      }
    } else {
      const found = lesson.syllableFamily.combos.find((c) => c.text === sym);
      if (found) return found.spoken;
    }
    return sym;
  };

  const advanceTrace = () => {
    if (lesson.type !== 'letters') return;
    sound.stopSpeech();
    setTraceCompleted(false);
    if (traceIdx + 1 < lesson.traceTargets.length) {
      setTraceIdx((i) => i + 1);
    } else {
      setBubbleIdx(0);
      setBubbleWrongCount(0);
      setPhase('bubble');
    }
  };

  const handleTraceComplete = () => {
    if (lesson.type !== 'letters') return;
    const rawLetter = lesson.traceTargets[traceIdx];
    const activeLetter = formatLetter(rawLetter);
    const isCap =
      activeLetter === activeLetter.toUpperCase() &&
      activeLetter !== activeLetter.toLowerCase();
    const spokenTarget = isCap
      ? `${activeLetter.toLowerCase()} besar`
      : activeLetter.toLowerCase();
    sound.playSuccess();
    setTutuMood('celebrate');
    setTraceCompleted(true);
    logAttempt(rawLetter, true);
    burstConfetti(20);
    speakPrompt(`Wah hebat! Kamu berhasil menulis huruf ${spokenTarget}.`);
  };

  const handleBubbleClick = (choice: string) => {
    if (poppedBubble) return;
    const round = sessionBubbleRounds[bubbleIdx] || lesson.bubbleRounds[bubbleIdx];
    if (choice === round.target) {
      setPoppedBubble(choice);
      setTutuMood('celebrate');
      sound.playPop();
      sound.playSuccess();
      logAttempt(round.target, bubbleWrongCount === 0);
      burstConfetti(16);
      sound.speak(`Hebat! Itu ${getSpokenSymbol(round.target)}.`);
      setTimeout(() => {
        if (bubbleIdx + 1 < sessionBubbleRounds.length) {
          setBubbleIdx((i) => i + 1);
          setBubbleWrongCount(0);
        } else {
          initBuildForIndex(0);
          setPhase('build');
        }
      }, 780);
    } else {
      setBubbleWrongCount((c) => c + 1);
      setWiggleBubble(choice);
      setTutuMood('encourage');
      logAttempt(round.target, false);
      sound.playGentleOops();
      sound.speak(
        isUpperMode
          ? `Hampir benar! Itu ${getSpokenSymbol(choice)}. Yuk coba cari huruf ${round.target.toLowerCase()} besar.`
          : `Hampir benar! Itu ${getSpokenSymbol(choice)}. Yuk coba cari yang bunyinya ${round.spoken}.`
      );
      setTimeout(() => setWiggleBubble(null), 420);
    }
  };

  const handleBuildPlace = (token: string) => {
    const isLetterMode = lesson.type === 'letters';
    const item = isLetterMode
      ? sessionMatchWords[buildIdx] || lesson.matchWords[buildIdx]
      : sessionBuildWords[buildIdx] || lesson.buildWords[buildIdx];
    const listLength = isLetterMode ? sessionMatchWords.length : sessionBuildWords.length;
    const expectedParts = isLetterMode
      ? (item as MatchWordItem).parts
      : (item as BuildWordItem).syllables;
    const nextSlotIdx = buildSlots.findIndex((s) => s === null);
    if (nextSlotIdx === -1) return;
    const expectedToken = expectedParts[nextSlotIdx];

    if (token === expectedToken) {
      sound.playPop();
      const nextSlots = [...buildSlots];
      nextSlots[nextSlotIdx] = token;
      setBuildSlots(nextSlots);
      setBuildWrongCount(0);
      logAttempt(token, true);

      if (nextSlots.every((s) => s !== null)) {
        sound.playSuccess();
        unlockSticker(item.stickerId);
        setDiscovery({
          emoji: item.emoji,
          displayWord: expectedParts.join(' - ').toUpperCase(),
          word: item.word,
          fact: item.fact,
          isLast: buildIdx + 1 >= listLength,
        });
        setPhase('discovery');
      } else {
        setTutuMood('happy');
        sound.speak(getSpokenSymbol(token));
      }
    } else {
      setBuildWrongCount((c) => c + 1);
      setWiggleTile(token);
      setTutuMood('encourage');
      logAttempt(expectedToken, false);
      sound.playGentleOops();
      sound.speak(
        `Itu ${getSpokenSymbol(token)}. Coba dengar lagi: ${getSpokenSymbol(expectedToken)}.`
      );
      setTimeout(() => setWiggleTile(null), 420);
    }
  };

  const handleNextAfterDiscovery = () => {
    sound.playTap();
    if (discovery?.isLast) {
      const m = mistakesRef.current;
      const stars = m <= 1 ? 3 : m <= 4 ? 2 : 1;
      setEarnedStars(stars);
      completeLesson({
        lessonId: lesson.id,
        stars,
        rewardSticker: lesson.rewardSticker,
        offlineTip: lesson.offlineTip,
        attempts: attemptsRef.current,
      });
      setGiftOpened(false);
      setPhase('celebration');
    } else {
      initBuildForIndex(buildIdx + 1);
      setPhase('build');
    }
  };

  /* -------------------- RENDER -------------------- */
  if (hydrated && !unlocked) {
    return (
      <main className="tv-safe-area flex min-h-screen flex-col items-center justify-center p-4 md:p-6">
        <div className="pop-in flex w-full max-w-lg flex-col items-center gap-4 rounded-[36px] border-4 border-white/90 bg-white/95 p-7 text-center shadow-2xl">
          <div className="self-start">
            <HomeButton />
          </div>
          <TutuMascot size={120} expression="encourage" />
          <span className="rounded-full bg-amber-100 px-4 py-1 text-xs font-extrabold text-amber-800 uppercase">
            🔒 Bab Masih Terkunci
          </span>
          <h1 className="font-display text-2xl font-bold text-slate-800 md:text-3xl">
            Bab {lesson.id}: {lesson.title}
          </h1>
          <p className="text-sm font-bold leading-relaxed text-slate-600 md:text-base">
            Kita belajar selangkah demi selangkah ya! Selesaikan{' '}
            <strong className="text-slate-800">
              Bab {prereqLesson?.id || currentActive.id}:{' '}
              {prereqLesson?.title || currentActive.title}
            </strong>{' '}
            dulu untuk membuka bab ini.
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                sound.stopSpeech();
                sound.playPop();
                router.push(`/play/${currentActive.id}`);
              }}
              className="rounded-full bg-orange-500 px-7 py-3.5 text-base font-extrabold text-white shadow-[0_5px_0_#c2410c] active:translate-y-0.5"
            >
              Main Bab {currentActive.id} ▶
            </button>
          </div>
        </div>
      </main>
    );
  }

  const rewardStickerInfo = STICKER_CATALOG[lesson.rewardSticker] || STICKER_CATALOG.apel;

  return (
    <main className="tv-safe-area flex min-h-screen flex-col p-4 md:p-6">
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col rounded-[36px] border-4 border-white/90 bg-white/95 p-4 shadow-2xl md:p-7">
        {/* Top Session HUD */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-100 pb-4">
          <HomeButton />

          {/* Visual Progress Dots */}
          <div className="flex items-center gap-2" aria-label="Progres sesi">
            {steps.map((st, idx) => {
              const isDone = idx < currentStepIdx;
              const isCurrent = idx === currentStepIdx;
              return (
                <div
                  key={st}
                  className={`h-3.5 rounded-full transition-all ${
                    isCurrent
                      ? 'w-9 bg-orange-500 shadow-sm'
                      : isDone
                      ? 'w-3.5 bg-emerald-400'
                      : 'w-3.5 bg-slate-200'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {lesson.type === 'letters' && !isCapitalPairs && (
              <div
                role="group"
                aria-label="Mode Huruf"
                className="inline-flex items-center rounded-full border-2 border-amber-200 bg-amber-50/90 p-0.5 shadow-xs"
              >
                <button
                  type="button"
                  title="Mode Huruf Kecil (abc)"
                  aria-pressed={letterCase === 'lower'}
                  onClick={() => {
                    if (letterCase === 'lower') return;
                    sound.playTap();
                    setLetterCase('lower');
                    setTraceCompleted(false);
                  }}
                  className={`rounded-full px-2.5 py-1 text-xs font-extrabold transition ${
                    letterCase === 'lower'
                      ? 'bg-orange-500 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-amber-100 hover:text-slate-900'
                  }`}
                >
                  abc
                </button>
                <button
                  type="button"
                  title="Mode Huruf Besar (ABC)"
                  aria-pressed={letterCase === 'upper'}
                  onClick={() => {
                    if (letterCase === 'upper') return;
                    sound.playTap();
                    setLetterCase('upper');
                    setTraceCompleted(false);
                  }}
                  className={`rounded-full px-2.5 py-1 text-xs font-extrabold transition ${
                    letterCase === 'upper'
                      ? 'bg-orange-500 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-amber-100 hover:text-slate-900'
                  }`}
                >
                  ABC
                </button>
              </div>
            )}
            <LanguageModeSwitch compact />
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                if (phase === 'discovery' && discovery) {
                  const b = getWordBilingual(discovery.word);
                  sound.speakBilingual(
                    `${discovery.word}! ${discovery.fact}`,
                    b ? `${b.wordEn}! ${b.factEn}` : `${discovery.word}! ${discovery.fact}`,
                    langMode
                  );
                } else if (lastSpokenRef.current) {
                  sound.speak(lastSpokenRef.current);
                }
              }}
              title="Ulangi Suara"
              aria-label="Ulangi Suara"
              className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-400 text-xl shadow-[0_4px_0_#d97706] transition active:translate-y-0.5"
            >
              🔊
            </button>
          </div>
        </header>

        {/* Stage Content */}
        <section className="flex flex-1 flex-col items-center justify-center gap-5 py-6 text-center">
          {/* 1. INTRO */}
          {phase === 'intro' && (
            <div className="pop-in flex max-w-xl flex-col items-center gap-4">
              <TutuMascot size={136} expression="happy" />
              <span className="rounded-full bg-sky-100 px-4 py-1 text-xs font-extrabold text-sky-800 uppercase">
                Pulau {lesson.islandNumber} • Bab {lesson.id}
              </span>
              <h1 className="font-display text-3xl font-bold text-slate-800 md:text-4xl">
                {lesson.icon} {lesson.title}
              </h1>
              <div className="rounded-3xl border-2 border-amber-200 bg-amber-50 px-6 py-4 text-base font-bold leading-relaxed text-slate-700 md:text-lg">
                &ldquo;{lesson.introText}&rdquo;
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playPop();
                  setVisitedLearn([]);
                  setPhase('learn');
                }}
                className="mt-2 rounded-full bg-emerald-500 px-9 py-4 text-xl font-extrabold text-white shadow-[0_6px_0_#15803d] transition hover:brightness-105 active:translate-y-1"
              >
                Ayo Main! ▶
              </button>
            </div>
          )}

          {/* 2. KENALAN BUNYI (LETTERS OR SYLLABLE COMBINER) */}
          {phase === 'learn' && lesson.type === 'letters' && (
            <div className="pop-in flex w-full flex-col items-center gap-5">
              <div className="flex items-center gap-3">
                <TutuMascot size={76} expression={tutuMood} />
                <div className="rounded-3xl border-2 border-sky-200 bg-sky-50 px-5 py-3 text-left text-base font-extrabold text-slate-800 md:text-lg">
                  {isCapitalPairs
                    ? 'Ketuk setiap pasangan huruf besar dan kecil untuk mendengarkan bunyinya!'
                    : 'Ketuk setiap huruf untuk mendengarkan bunyi dan benda temannya!'}
                </div>
              </div>

              <div className="flex w-full max-w-3xl flex-wrap justify-center gap-3">
                {lesson.items.map((item) => {
                  const visited = visitedLearn.includes(item.symbol);
                  const bouncing = activeLearnBounce === item.symbol;
                  const displaySymbol = formatLetter(item.symbol);
                  const partnerSymbol = isUpperMode
                    ? item.symbol.toLowerCase()
                    : item.symbol.toUpperCase();
                  return (
                    <button
                      key={item.symbol}
                      type="button"
                      onClick={() => {
                        sound.playPop();
                        setTutuMood('celebrate');
                        setActiveLearnBounce(item.symbol);
                        setVisitedLearn((prev) =>
                          prev.includes(item.symbol) ? prev : [...prev, item.symbol]
                        );
                        const b = getWordBilingual(item.anchorWord);
                        const base = item.symbol.toLowerCase();
                        const idSpeech = isCapitalPairs
                          ? `Huruf ${base} besar, temannya ${base} kecil, untuk ${item.anchorWord}.`
                          : isUpperMode
                          ? `Huruf ${base} besar untuk ${item.anchorWord}.`
                          : `Huruf ${base} untuk ${item.anchorWord}.`;
                        const enSpeech = b
                          ? isCapitalPairs || isUpperMode
                            ? `Capital letter ${item.symbol.toUpperCase()} for ${b.wordEn}.`
                            : `Letter ${item.symbol} for ${b.wordEn}.`
                          : idSpeech;
                        if (langMode === 'id' || !b) {
                          sound.speak(idSpeech);
                        } else {
                          sound.speakBilingual(idSpeech, enSpeech, langMode);
                        }
                        setTimeout(() => {
                          setActiveLearnBounce(null);
                          setTutuMood('happy');
                        }, 550);
                      }}
                      className={`relative flex w-[calc(50%-0.375rem)] flex-col items-center justify-center rounded-3xl border-4 p-4 transition-all sm:w-[144px] md:w-[138px] ${
                        visited
                          ? 'border-emerald-400 bg-emerald-50 shadow-md'
                          : 'border-amber-200 bg-white hover:-translate-y-1 hover:border-amber-400 shadow-sm'
                      } ${bouncing ? 'scale-105' : ''}`}
                    >
                      {!isCapitalPairs && (
                        <span
                          aria-hidden="true"
                          className="absolute top-2 right-2.5 rounded-full bg-sky-100 px-2 py-0.5 text-xs font-extrabold text-sky-700"
                        >
                          {partnerSymbol}
                        </span>
                      )}
                      {isCapitalPairs ? (
                        <span className="font-display text-5xl font-bold tracking-tight">
                          <span className="text-orange-500">{item.symbol.toUpperCase()}</span>
                          <span className="text-sky-600">{item.symbol.toLowerCase()}</span>
                        </span>
                      ) : (
                        <span className="font-display text-5xl font-bold text-orange-500">
                          {displaySymbol}
                        </span>
                      )}
                      <span className="mt-2 text-3xl">{item.emoji}</span>
                      <span className="mt-1 text-sm font-extrabold text-slate-700">
                        {item.anchorWord}
                      </span>
                      {langMode !== 'id' && getWordBilingual(item.anchorWord) && (
                        <span className="text-[11px] font-bold text-sky-700">
                          {getWordBilingual(item.anchorWord)?.wordEn}
                        </span>
                      )}
                      {visited && (
                        <span className="mt-1 text-xs font-extrabold text-emerald-600">✓ Sudah</span>
                      )}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  setTraceIdx(0);
                  setPhase('trace');
                }}
                className={`mt-2 rounded-full px-8 py-4 text-lg font-extrabold text-white transition active:translate-y-0.5 ${
                  visitedLearn.length >= lesson.items.length
                    ? 'bg-emerald-500 shadow-[0_6px_0_#15803d]'
                    : 'bg-amber-500 shadow-[0_6px_0_#d97706]'
                }`}
              >
                {visitedLearn.length >= lesson.items.length
                  ? 'Lanjut Jejak Huruf! ✏️'
                  : `Ketuk Huruf (${visitedLearn.length}/${lesson.items.length}) • Lanjut ▶`}
              </button>
            </div>
          )}

          {phase === 'learn' && lesson.type === 'syllables' && (
            <div className="pop-in flex w-full flex-col items-center gap-5">
              <div className="flex items-center gap-3">
                <TutuMascot size={76} expression={tutuMood} />
                <div className="rounded-3xl border-2 border-sky-200 bg-sky-50 px-5 py-3 text-left text-base font-extrabold text-slate-800 md:text-lg">
                  {lesson.syllableFamily.prompt ? (
                    lesson.syllableFamily.prompt
                  ) : (
                    <>
                      Ketuk setiap kotak untuk menggabungkan huruf{' '}
                      <span className="text-orange-600">
                        &ldquo;{lesson.syllableFamily.consonant}&rdquo;
                      </span>{' '}
                      dengan vokal!
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-center gap-4 md:flex-row">
                <div className="font-display flex h-24 min-w-[96px] items-center justify-center rounded-3xl border-4 border-orange-400 bg-orange-500 px-3 text-3xl font-bold text-white shadow-lg md:text-4xl">
                  {lesson.syllableFamily.consonant}
                </div>
                <span className="text-4xl font-black text-amber-500">+</span>
                <div className="flex flex-wrap justify-center gap-3">
                  {lesson.syllableFamily.combos.map((c) => {
                    const visited = visitedLearn.includes(c.text);
                    const bouncing = activeLearnBounce === c.text;
                    return (
                      <button
                        key={c.text}
                        type="button"
                        onClick={() => {
                          sound.playPop();
                          setTutuMood('celebrate');
                          setActiveLearnBounce(c.text);
                          setVisitedLearn((prev) =>
                            prev.includes(c.text) ? prev : [...prev, c.text]
                          );
                          sound.speak(c.spoken);
                          setTimeout(() => {
                            setActiveLearnBounce(null);
                            setTutuMood('happy');
                          }, 480);
                        }}
                        className={`flex min-w-[92px] flex-col items-center rounded-3xl border-4 px-5 py-3 transition-all ${
                          visited
                            ? 'border-emerald-400 bg-emerald-50 shadow-md'
                            : 'border-sky-200 bg-white hover:-translate-y-1 hover:border-sky-400 shadow-sm'
                        } ${bouncing ? 'scale-110' : ''}`}
                      >
                        <span className="text-xs font-extrabold text-slate-400">
                          {c.label ?? `${lesson.syllableFamily.consonant} + ${c.text[1] ?? ''}`}
                        </span>
                        <span className="font-display text-2xl font-bold text-slate-800 md:text-3xl">
                          {c.text}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  setBubbleIdx(0);
                  setBubbleWrongCount(0);
                  setPhase('bubble');
                }}
                className={`mt-2 rounded-full px-8 py-4 text-lg font-extrabold text-white transition active:translate-y-0.5 ${
                  visitedLearn.length >= lesson.syllableFamily.combos.length
                    ? 'bg-emerald-500 shadow-[0_6px_0_#15803d]'
                    : 'bg-amber-500 shadow-[0_6px_0_#d97706]'
                }`}
              >
                {visitedLearn.length >= lesson.syllableFamily.combos.length
                  ? 'Main Tangkap Gelembung! 🫧'
                  : `Coba Semua Bunyi (${visitedLearn.length}/${lesson.syllableFamily.combos.length}) • Lanjut ▶`}
              </button>
            </div>
          )}

          {/* 3. JEJAK AJAIB (RAINBOW TRACING — PULAU 1) */}
          {phase === 'trace' && lesson.type === 'letters' && (() => {
            const rawLetter = lesson.traceTargets[traceIdx];
            const activeLetter = formatLetter(rawLetter);
            const item = lesson.items.find((i) => i.symbol === rawLetter);
            return (
              <div className="pop-in flex w-full flex-col items-center gap-4">
                <div className="flex items-center gap-3">
                  <TutuMascot size={74} expression={tutuMood} />
                  <div className="rounded-3xl border-2 border-amber-200 bg-amber-50 px-5 py-3 text-left text-base font-extrabold text-slate-800 md:text-lg">
                    ✏️ Jejak Ajaib ({traceIdx + 1}/{lesson.traceTargets.length}): Ikuti bentuk huruf{' '}
                    <span className="text-orange-600">&ldquo;{activeLetter}&rdquo;</span>!
                  </div>
                </div>

                <div className="flex flex-col items-center gap-6 md:flex-row md:items-center">
                  <LetterTracerCanvas
                    letter={activeLetter}
                    resetSignal={traceResetSignal}
                    onComplete={handleTraceComplete}
                  />

                  <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-slate-100 bg-slate-50 p-5">
                    <span className="text-6xl">{item?.emoji || '✨'}</span>
                    <span className="font-display text-2xl font-bold text-slate-800">
                      {item?.anchorWord || activeLetter}
                    </span>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          sound.playTap();
                          setTraceCompleted(false);
                          setTutuMood('curious');
                          setTraceResetSignal((s) => s + 1);
                        }}
                        className="rounded-full border-2 border-slate-200 bg-white px-4 py-2 text-sm font-extrabold text-slate-700 hover:bg-slate-100"
                      >
                        🔄 Ulangi
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playTap();
                          advanceTrace();
                        }}
                        className={`rounded-full px-5 py-2 text-sm font-extrabold text-white transition active:translate-y-0.5 ${
                          traceCompleted
                            ? 'bg-emerald-500 shadow-[0_4px_0_#15803d] soft-pulse'
                            : 'bg-sky-500 shadow-[0_4px_0_#0369a1]'
                        }`}
                      >
                        Lanjut ▶
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 4. TANGKAP GELEMBUNG (BUBBLE POP) */}
          {phase === 'bubble' && (() => {
            const round = sessionBubbleRounds[bubbleIdx] || lesson.bubbleRounds[bubbleIdx];
            return (
              <div className="pop-in flex w-full flex-col items-center gap-5">
                <div className="flex items-center gap-3">
                  <TutuMascot size={82} expression={tutuMood} />
                  <div className="rounded-3xl border-2 border-sky-200 bg-sky-50 px-5 py-3 text-left text-base font-extrabold text-slate-800 md:text-xl">
                    {isCapitalPairs ? (
                      <>
                        Cari huruf besar pasangan dari{' '}
                        <span className="text-sky-700">&ldquo;{round.target.toLowerCase()}&rdquo;</span>!
                      </>
                    ) : (
                      <>
                        Cari dan pecahkan gelembung{' '}
                        <span className="text-orange-600">
                          &ldquo;{lesson.type === 'letters' ? formatLetter(round.target) : round.target.toUpperCase()}&rdquo;
                        </span>
                        !
                      </>
                    )}
                  </div>
                </div>

                <span className="rounded-full bg-slate-100 px-4 py-1 text-xs font-extrabold text-slate-500">
                  🫧 Tangkap Gelembung {bubbleIdx + 1} / {sessionBubbleRounds.length}
                </span>

                <div className="flex flex-wrap items-center justify-center gap-5 py-4 md:gap-8">
                  {round.choices.map((ch, idx) => {
                    const isHint = bubbleWrongCount >= 2 && ch === round.target;
                    const isWiggle = wiggleBubble === ch;
                    const isPopped = poppedBubble === ch;
                    return (
                      <button
                        key={`${bubbleIdx}-${ch}`}
                        type="button"
                        onClick={() => handleBubbleClick(ch)}
                        style={{ animationDelay: `${idx * 0.45}s` }}
                        className={`font-display bubble-drift relative flex h-28 w-28 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-sky-200 via-sky-400 to-blue-500 text-4xl font-bold text-white shadow-[0_10px_25px_rgba(14,165,233,0.45)] transition-all hover:scale-110 active:scale-95 md:h-32 md:w-32 md:text-5xl ${
                          isHint ? 'hint-glow' : ''
                        } ${isWiggle ? 'wiggle' : ''} ${
                          isPopped ? 'scale-150 opacity-0 duration-300' : ''
                        }`}
                      >
                        {/* Glossy highlight */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute top-3 left-5 h-5 w-8 -rotate-25 rounded-full bg-white/55"
                        />
                        {lesson.type === 'letters' ? formatLetter(ch) : ch}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* 5. RAKIT KATA / LENGKAPI HURUF (TAP + DRAG-AND-DROP) */}
          {phase === 'build' && (() => {
            const isLetterMode = lesson.type === 'letters';
            const item = isLetterMode
              ? sessionMatchWords[buildIdx] || lesson.matchWords[buildIdx]
              : sessionBuildWords[buildIdx] || lesson.buildWords[buildIdx];
            const totalBuildCount = isLetterMode
              ? sessionMatchWords.length
              : sessionBuildWords.length;
            const expectedParts = isLetterMode
              ? (item as MatchWordItem).parts
              : (item as BuildWordItem).syllables;
            const nextSlotIdx = buildSlots.findIndex((s) => s === null);
            const expectedToken = nextSlotIdx >= 0 ? expectedParts[nextSlotIdx] : '';
            const rawChoices = isLetterMode
              ? (item as MatchWordItem).choices
              : Array.from(
                  new Set([
                    ...(item as BuildWordItem).syllables,
                    ...(item as BuildWordItem).distractors,
                  ])
                );

            return (
              <div className="pop-in flex w-full flex-col items-center gap-5">
                <div className="flex items-center gap-3">
                  <TutuMascot size={82} expression={tutuMood} />
                  <div className="rounded-3xl border-2 border-amber-200 bg-amber-50 px-5 py-3 text-left text-base font-extrabold text-slate-800 md:text-lg">
                    {isLetterMode
                      ? isCapitalPairs || isUpperMode
                        ? `Lengkapi huruf besar di awal kata "${item.word.charAt(0).toUpperCase() + item.word.slice(1)}"!`
                        : `Lengkapi huruf awal untuk kata "${item.word.toUpperCase()}"!`
                      : `Rakit suku kata untuk membuat "${item.word.toUpperCase()}"!`}
                    <span className="block text-xs font-bold text-slate-500">
                      Bisa diketuk langsung atau diseret ke kotak kosong
                    </span>
                  </div>
                </div>

                <span className="rounded-full bg-slate-100 px-4 py-1 text-xs font-extrabold text-slate-500">
                  🧩 {isLetterMode ? 'Lengkapi Huruf' : 'Rakit Kata'} {buildIdx + 1} / {totalBuildCount}
                </span>

                {/* Silhouette visual */}
                <div className="flex h-28 w-28 items-center justify-center rounded-3xl border-4 border-dashed border-sky-200 bg-sky-50/70 text-7xl shadow-inner">
                  {item.emoji}
                </div>

                {/* Target Slots */}
                <div className="flex flex-wrap items-center justify-center gap-3">
                  {buildSlots.map((val, idx) => {
                    const filled = val !== null;
                    const active = idx === nextSlotIdx;
                    const isOver = dragOverSlot === idx;
                    return (
                      <React.Fragment key={idx}>
                        {idx > 0 && (
                          <span className="text-3xl font-black text-slate-400">+</span>
                        )}
                        <div
                          onDragOver={(e) => {
                            e.preventDefault();
                            setDragOverSlot(idx);
                          }}
                          onDragLeave={() => setDragOverSlot(null)}
                          onDrop={(e) => {
                            e.preventDefault();
                            setDragOverSlot(null);
                            if (draggedToken) {
                              handleBuildPlace(draggedToken);
                              setDraggedToken(null);
                            }
                          }}
                          className={`font-display flex h-20 min-w-[96px] items-center justify-center rounded-3xl border-4 px-5 text-4xl font-bold transition-all ${
                            filled
                              ? 'border-emerald-400 bg-emerald-100 text-emerald-900 shadow-sm'
                              : isOver
                              ? 'scale-110 border-orange-500 bg-orange-100 text-orange-600'
                              : active
                              ? 'border-dashed border-orange-400 bg-amber-50 text-orange-400 soft-pulse'
                              : 'border-dashed border-slate-300 bg-slate-50 text-slate-300'
                          }`}
                        >
                          {filled
                            ? isLetterMode && idx === (item as MatchWordItem).missingIndex
                              ? formatLetter(val)
                              : val
                            : '?'}
                        </div>
                      </React.Fragment>
                    );
                  })}
                </div>

                {/* Choice Tiles */}
                <div className="mt-2 flex flex-wrap justify-center gap-3.5">
                  {rawChoices.map((choice) => {
                    const isHint = buildWrongCount >= 2 && choice === expectedToken;
                    const isWiggle = wiggleTile === choice;
                    return (
                      <button
                        key={choice}
                        type="button"
                        draggable
                        onDragStart={() => setDraggedToken(choice)}
                        onClick={() => handleBuildPlace(choice)}
                        className={`font-display min-w-[96px] cursor-grab rounded-3xl border-4 border-amber-300 bg-gradient-to-b from-white to-amber-100 px-6 py-4 text-3xl font-bold text-slate-800 shadow-[0_6px_0_#f59e0b] transition-transform hover:-translate-y-1 active:translate-y-1 ${
                          isHint ? 'hint-glow' : ''
                        } ${isWiggle ? 'wiggle' : ''}`}
                      >
                        {isLetterMode ? formatLetter(choice) : choice}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* 6. KARTU "SEKALIAN BELAJAR" (DISCOVERY CARD — BILINGUAL ID / EN / ID+EN) */}
          {phase === 'discovery' && discovery && (() => {
            const b = getWordBilingual(discovery.word);
            const enWord = b?.wordEn || discovery.word;
            const enFact = b?.factEn || discovery.fact;
            const secondaryFact = secondaryLang(langMode, discovery.fact, enFact);
            return (
              <div className="pop-in flex w-full max-w-lg flex-col items-center gap-4 rounded-[32px] border-4 border-emerald-300 bg-gradient-to-b from-emerald-50 to-white p-7 shadow-xl">
                <div className="flex items-center gap-2">
                  <TutuMascot size={74} expression="celebrate" />
                  <span className="rounded-full bg-amber-300 px-4 py-1.5 text-sm font-extrabold text-amber-950">
                    ✨ {bi(langMode, 'Sekalian Belajar!', 'Fun Fact!')}
                  </span>
                </div>
                <div className="text-8xl leading-none">{discovery.emoji}</div>
                <div className="flex flex-col items-center gap-1">
                  <div className="font-display text-4xl font-bold tracking-wider text-emerald-700">
                    {discovery.displayWord}
                  </div>
                  {langMode !== 'id' && b && (
                    <span className="rounded-full bg-sky-100 px-3.5 py-1 text-sm font-extrabold text-sky-800">
                      🇬🇧 {enWord}
                    </span>
                  )}
                </div>
                <div className="space-y-1.5">
                  <p className="text-base font-bold leading-relaxed text-slate-700 md:text-lg">
                    {primaryLang(langMode, discovery.fact, enFact)}
                  </p>
                  {secondaryFact && (
                    <p className="text-sm font-bold leading-relaxed text-sky-700">
                      {secondaryFact}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleNextAfterDiscovery}
                  className="mt-2 rounded-full bg-emerald-500 px-8 py-4 text-lg font-extrabold text-white shadow-[0_6px_0_#15803d] transition hover:brightness-105 active:translate-y-0.5"
                >
                  {discovery.isLast
                    ? primaryLang(langMode, 'Buka Hadiah! 🎁', 'Open Gift! 🎁')
                    : primaryLang(langMode, 'Kata Berikutnya ▶', 'Next Word ▶')}
                </button>
              </div>
            );
          })()}

          {/* 7. PERAYAAN & KOTAK HADIAH */}
          {phase === 'celebration' && !giftOpened && (
            <div className="pop-in flex max-w-lg flex-col items-center gap-4">
              <div className="text-5xl tracking-widest">
                {'⭐'.repeat(earnedStars)}
              </div>
              <TutuMascot size={120} expression="celebrate" />
              <h2 className="font-display text-3xl font-bold text-slate-800">
                Hebat Sekali, {state.profile.name || 'Penjelajah'}!
              </h2>
              <div className="rounded-3xl border-2 border-amber-200 bg-amber-50 px-5 py-3 text-base font-bold text-slate-700">
                Kamu menyelesaikan Bab {lesson.id}: {lesson.title}! Ketuk kotak hadiah untuk membuka
                stiker barumu!
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playPop();
                  sound.playFanfare();
                  burstConfetti(48);
                  setGiftOpened(true);
                }}
                aria-label="Buka Kotak Hadiah"
                className="gift-shake mt-2 flex h-32 w-32 items-center justify-center rounded-[32px] border-4 border-amber-300 bg-gradient-to-b from-amber-100 to-orange-200 text-7xl shadow-xl transition hover:scale-110"
              >
                🎁
              </button>
            </div>
          )}

          {phase === 'celebration' && giftOpened && (
            <div className="pop-in flex w-full max-w-lg flex-col items-center gap-4 rounded-[32px] border-4 border-amber-300 bg-gradient-to-b from-amber-50 to-white p-7 shadow-xl">
              <span className="rounded-full bg-orange-500 px-4 py-1 text-sm font-extrabold text-white">
                🎉 Stiker Baru Terbuka!
              </span>
              <div className="text-8xl leading-none">{rewardStickerInfo.emoji}</div>
              <div className="font-display text-4xl font-bold text-slate-800">
                {rewardStickerInfo.label}
              </div>
              {langMode !== 'id' && getWordBilingual(rewardStickerInfo.word) && (
                <span className="rounded-full bg-sky-100 px-3.5 py-1 text-sm font-extrabold text-sky-800">
                  🇬🇧 {getWordBilingual(rewardStickerInfo.word)?.wordEn}
                </span>
              )}
              <p className="text-base font-bold text-slate-600">
                {primaryLang(
                  langMode,
                  rewardStickerInfo.soundText,
                  getWordBilingual(rewardStickerInfo.word)?.soundTextEn ||
                    rewardStickerInfo.soundText
                )}
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-3">
                {nextLesson && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.stopSpeech();
                      sound.playPop();
                      router.push(`/play/${nextLesson.id}`);
                    }}
                    className="rounded-full bg-orange-500 px-6 py-3.5 text-base font-extrabold text-white shadow-[0_5px_0_#c2410c] active:translate-y-0.5"
                  >
                    Lanjut Bab {nextLesson.id} ▶
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    sound.stopSpeech();
                    sound.playTap();
                    router.push('/pulauku');
                  }}
                  className="rounded-full bg-emerald-500 px-6 py-3.5 text-base font-extrabold text-white shadow-[0_5px_0_#15803d] active:translate-y-0.5"
                >
                  🏝️ Tempel di Pulauku
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.stopSpeech();
                    sound.playTap();
                    router.push('/');
                  }}
                  className="rounded-full bg-sky-500 px-6 py-3.5 text-base font-extrabold text-white shadow-[0_5px_0_#0369a1] active:translate-y-0.5"
                >
                  🏠 {primaryLang(langMode, 'Beranda', 'Home')}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      <ProfileSetupModal
        open={hydrated && !state.profileSet}
        willNavigateOnSave={true}
        title="Buat Profil Anak"
        submitLabel="Simpan & Mulai Main ▶"
        onClose={() => router.push('/')}
      />
    </main>
  );
}
