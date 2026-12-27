'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { STICKER_CATALOG, STORY_BOOKS, StoryBook } from '@/lib/curriculum';
import { fetchStoriesFromApi } from '@/lib/storage';
import { sound } from '@/lib/audio';
import { useAppState } from '@/context/AppStateContext';
import { TutuExpression, TutuMascot } from '@/components/mascot/TutuMascot';
import { HomeButton } from '@/components/ui/HomeButton';
import { ProfileGuard } from '@/components/onboarding/ProfileGuard';

function StoryContent() {
  const router = useRouter();
  const { unlockSticker, showToast, burstConfetti } = useAppState();

  const [books, setBooks] = useState<StoryBook[]>(STORY_BOOKS);
  const [selectedBookIdx, setSelectedBookIdx] = useState(0);
  const [mode, setMode] = useState<'auto' | 'self'>('auto');
  const [pageIdx, setPageIdx] = useState(0);
  const [highlightedWordIdx, setHighlightedWordIdx] = useState<number | null>(null);
  const [bouncedSceneIdx, setBouncedSceneIdx] = useState<number | null>(null);
  const [quizDone, setQuizDone] = useState(false);
  const [wiggleOpt, setWiggleOpt] = useState<string | null>(null);
  const [tutuMood, setTutuMood] = useState<TutuExpression>('happy');

  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelledRef = useRef(false);

  // Sync multi-book story library from Rust API when online (falls back cleanly to bundled STORY_BOOKS)
  useEffect(() => {
    fetchStoriesFromApi().then((remoteBooks) => {
      if (remoteBooks && remoteBooks.length > 0) {
        setBooks(remoteBooks);
      }
    });
  }, []);

  const activeBook = books[selectedBookIdx] || books[0];
  const isQuiz = pageIdx >= activeBook.pages.length;
  const page = !isQuiz ? activeBook.pages[pageIdx] : null;
  const rewardInfo = STICKER_CATALOG[activeBook.rewardSticker] || STICKER_CATALOG.kue;

  const selectBook = (idx: number) => {
    if (idx === selectedBookIdx) return;
    sound.playTap();
    sound.stopSpeech();
    setSelectedBookIdx(idx);
    setPageIdx(0);
    setQuizDone(false);
    setHighlightedWordIdx(null);
    setWiggleOpt(null);
    setTutuMood('happy');
  };

  useEffect(() => {
    cancelledRef.current = false;
    if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    setHighlightedWordIdx(null);

    if (isQuiz) {
      setTutuMood(quizDone ? 'celebrate' : 'curious');
      if (!quizDone) {
        autoTimerRef.current = setTimeout(() => {
          if (cancelledRef.current) return;
          sound.speak(activeBook.quiz.spoken);
        }, 120);
      }
      return () => {
        cancelledRef.current = true;
        if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
        sound.stopSpeech();
      };
    }

    if (page) {
      page.words.forEach((w) => sound.prefetchText(w.text, 'id'));
    }

    if (mode === 'auto' && page) {
      const readNext = (idx: number) => {
        if (cancelledRef.current || idx >= page.words.length) return;
        setHighlightedWordIdx(idx);
        sound.speak(page.words[idx].text, {
          rate: 0.86,
          onEnd: () => {
            if (cancelledRef.current) return;
            autoTimerRef.current = setTimeout(() => readNext(idx + 1), 180);
          },
        });
      };
      autoTimerRef.current = setTimeout(() => readNext(0), 280);
    }

    return () => {
      cancelledRef.current = true;
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
      sound.stopSpeech();
    };
  }, [selectedBookIdx, pageIdx, mode, isQuiz, quizDone, page, activeBook.quiz.spoken]);

  return (
    <main className="tv-safe-area flex min-h-screen flex-col p-4 md:p-6">
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col rounded-[36px] border-4 border-white/90 bg-amber-50/95 p-4 shadow-2xl md:p-6">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-amber-200/70 pb-3">
          <HomeButton />

          <div className="text-center">
            <h1 className="font-display text-lg font-bold text-slate-800 md:text-2xl">
              📖 {activeBook.title}
            </h1>
            <p className="text-[11px] font-bold text-amber-800">{activeBook.subtitle}</p>
          </div>

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setMode('auto');
              }}
              className={`rounded-full px-3.5 py-2 text-xs font-extrabold transition md:text-sm ${
                mode === 'auto'
                  ? 'bg-violet-500 text-white shadow-[0_3px_0_#6d28d9]'
                  : 'border border-slate-200 bg-white text-slate-600'
              }`}
            >
              🔊 Bacakan Cerita
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                sound.stopSpeech();
                setMode('self');
              }}
              className={`rounded-full px-3.5 py-2 text-xs font-extrabold transition md:text-sm ${
                mode === 'self'
                  ? 'bg-violet-500 text-white shadow-[0_3px_0_#6d28d9]'
                  : 'border border-slate-200 bg-white text-slate-600'
              }`}
            >
              📖 Baca Sendiri
            </button>
          </div>
        </header>

        {/* Multi-Book Graded Story Shelf */}
        <nav
          aria-label="Pilih Buku Cerita"
          className="mt-3 flex gap-2 overflow-x-auto pb-1"
        >
          {books.map((book, idx) => {
            const selected = idx === selectedBookIdx;
            return (
              <button
                key={book.id}
                type="button"
                onClick={() => selectBook(idx)}
                className={`flex shrink-0 items-center gap-2 rounded-2xl border-2 px-3.5 py-2 text-left transition ${
                  selected
                    ? 'border-violet-500 bg-violet-50 shadow-sm'
                    : 'border-amber-200 bg-white/90 hover:border-violet-300'
                }`}
              >
                <span className="text-2xl">{book.coverEmoji || '📖'}</span>
                <div>
                  <div className="text-xs font-extrabold text-slate-800">{book.title}</div>
                  <div className="text-[10px] font-bold text-slate-500">
                    {book.islandNumber ? `Pulau ${book.islandNumber}` : 'Cerita'} • Hadiah{' '}
                    {(STICKER_CATALOG[book.rewardSticker] || STICKER_CATALOG.kue).emoji}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Story Page or Quiz */}
        {!isQuiz && page ? (
          <div className="mt-3 flex flex-1 flex-col gap-4">
            {/* Illustrated Interactive Scene */}
            <div
              className="relative min-h-[250px] flex-1 overflow-hidden rounded-[28px] border-4 border-white shadow-inner md:min-h-[300px]"
              style={{ background: page.bg }}
            >
              <span className="absolute top-3 right-4 rounded-full bg-white/85 px-3.5 py-1 text-xs font-extrabold text-slate-600 shadow-sm">
                Halaman {pageIdx + 1} / {activeBook.pages.length} • Ketuk gambarnya!
              </span>

              {page.sceneItems.map((item, idx) => (
                <button
                  key={`${activeBook.id}-${pageIdx}-${idx}`}
                  type="button"
                  onClick={() => {
                    sound.playPop();
                    setBouncedSceneIdx(idx);
                    showToast(`${item.emoji} ${item.label}`);
                    sound.speak(item.label);
                    setTimeout(() => setBouncedSceneIdx(null), 420);
                  }}
                  style={{
                    left: `${item.x}%`,
                    top: `${item.y}%`,
                    fontSize: `${item.size}px`,
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 leading-none transition-transform hover:scale-115 active:scale-95 ${
                    bouncedSceneIdx === idx ? 'scale-125' : ''
                  }`}
                >
                  {item.emoji}
                </button>
              ))}
            </div>

            {/* Interactive Text Strip */}
            <div className="flex items-center justify-between gap-3 rounded-[28px] border-3 border-amber-200 bg-white p-4 shadow-md">
              <button
                type="button"
                disabled={pageIdx === 0}
                onClick={() => {
                  sound.playTap();
                  setPageIdx((p) => Math.max(0, p - 1));
                }}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xl font-black text-slate-700 transition hover:bg-slate-200 disabled:opacity-35"
              >
                ◀
              </button>

              <div className="flex flex-wrap items-center justify-center gap-2 md:gap-3">
                {page.words.map((w, idx) => {
                  const isHighlighted = highlightedWordIdx === idx;
                  return (
                    <button
                      key={`${activeBook.id}-${pageIdx}-${idx}`}
                      type="button"
                      onClick={() => {
                        setHighlightedWordIdx(idx);
                        sound.playTap();
                        showToast(`Suku kata: ${w.syllables}`);
                        sound.speak(`${w.syllables.replace(/-/g, ', ')} ... ${w.text}`);
                      }}
                      title="Ketuk untuk mendengarkan suku kata"
                      className={`font-display rounded-2xl px-3.5 py-1.5 text-2xl font-bold transition-all md:text-3xl ${
                        isHighlighted
                          ? 'scale-110 bg-amber-300 text-slate-900 shadow-sm'
                          : 'bg-transparent text-slate-800 hover:bg-sky-50'
                      }`}
                    >
                      {w.text}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  setPageIdx((p) => p + 1);
                }}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-xl font-black text-white shadow-[0_4px_0_#15803d] active:translate-y-0.5"
              >
                ▶
              </button>
            </div>
          </div>
        ) : (
          /* Comprehension Quiz */
          <div className="pop-in flex flex-1 flex-col items-center justify-center gap-5 py-6 text-center">
            <TutuMascot size={112} expression={tutuMood} />
            <div className="rounded-3xl border-2 border-violet-200 bg-white px-6 py-3.5 text-lg font-extrabold text-slate-800 shadow-sm md:text-xl">
              {activeBook.quiz.question}
            </div>

            <div className="flex flex-wrap justify-center gap-4">
              {activeBook.quiz.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    if (opt.id === activeBook.quiz.correct) {
                      sound.playSuccess();
                      burstConfetti(36);
                      unlockSticker(activeBook.rewardSticker);
                      setQuizDone(true);
                      setTutuMood('celebrate');
                      sound.speak(
                        `Benar sekali! Kamu dapat stiker ${rewardInfo.word} untuk Pulaumu!`
                      );
                    } else {
                      sound.playGentleOops();
                      setTutuMood('encourage');
                      setWiggleOpt(opt.id);
                      sound.speak('Hampir benar! Yuk coba ingat lagi cerita tadi ya!');
                      setTimeout(() => setWiggleOpt(null), 400);
                    }
                  }}
                  className={`flex w-36 flex-col items-center rounded-3xl border-4 bg-white p-5 shadow-md transition hover:-translate-y-1 ${
                    quizDone && opt.id === activeBook.quiz.correct
                      ? 'border-emerald-400 bg-emerald-50'
                      : 'border-amber-200 hover:border-amber-400'
                  } ${wiggleOpt === opt.id ? 'wiggle' : ''}`}
                >
                  <span className="text-6xl">{opt.emoji}</span>
                  <span className="mt-2 text-lg font-extrabold text-slate-800">{opt.label}</span>
                </button>
              ))}
            </div>

            {quizDone && (
              <div className="mt-2 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    sound.stopSpeech();
                    sound.playTap();
                    router.push('/pulauku');
                  }}
                  className="pop-in rounded-full bg-emerald-500 px-7 py-3.5 text-base font-extrabold text-white shadow-[0_6px_0_#15803d] active:translate-y-0.5"
                >
                  Ambil Stiker {rewardInfo.word} &amp; Ke Pulauku {rewardInfo.emoji}
                </button>
                {selectedBookIdx + 1 < books.length && (
                  <button
                    type="button"
                    onClick={() => selectBook(selectedBookIdx + 1)}
                    className="pop-in rounded-full bg-violet-500 px-6 py-3.5 text-base font-extrabold text-white shadow-[0_6px_0_#6d28d9] active:translate-y-0.5"
                  >
                    Baca Buku Berikutnya ▶
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

export default function StoryPage() {
  return (
    <ProfileGuard>
      <StoryContent />
    </ProfileGuard>
  );
}
