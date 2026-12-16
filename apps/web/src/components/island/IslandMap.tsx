'use client';

import React, { useEffect, useState } from 'react';
import { TutuMascot } from '../mascot/TutuMascot';

export interface IslandNodeItem {
  id: string;
  islandNumber: number;
  title: string;
  subtitle: string;
  state: 'done' | 'active' | 'locked';
  stars: number;
}

const DEMO_NODES: IslandNodeItem[] = [
  { id: '1.1', islandNumber: 1, title: 'Vokal Ajaib', subtitle: 'a i u e o', state: 'done', stars: 3 },
  { id: '1.2', islandNumber: 1, title: 'Konsonan Ramah', subtitle: 'm b p s k', state: 'done', stars: 3 },
  { id: '2.1', islandNumber: 2, title: 'Peternakan Susu', subtitle: 'sa-si-su & bu-ku', state: 'active', stars: 0 },
  { id: '2.2', islandNumber: 2, title: 'Taman Bola', subtitle: 'bo-la, ku-da, to-pi', state: 'locked', stars: 0 },
];

export function IslandMap({ apiStatus }: { apiStatus: string }) {
  const [focusedIndex, setFocusedIndex] = useState(2); // Default focus: Bab 2.1
  const [selectedNotice, setSelectedNotice] = useState<string | null>(null);

  // Android TV & Desktop D-Pad Spatial Keyboard Navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedIndex((prev) => (prev + 1) % DEMO_NODES.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIndex((prev) => (prev - 1 + DEMO_NODES.length) % DEMO_NODES.length);
      } else if (e.key === 'Enter' || e.key === ' ') {
        const node = DEMO_NODES[focusedIndex];
        setSelectedNotice(`Memulai Bab ${node.id}: ${node.title} bersama Tutu!`);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusedIndex]);

  const focusedNode = DEMO_NODES[focusedIndex];

  return (
    <main className="tv-safe-area flex min-h-screen flex-col justify-between p-4 md:p-7">
      {/* Top HUD Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 rounded-full border-2 border-sky-100 bg-white px-4 py-2 shadow-md">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-lg font-extrabold text-amber-800">
            R
          </div>
          <div>
            <div className="text-base font-extrabold leading-tight text-slate-800">Rara</div>
            <div className="text-xs font-semibold text-slate-500">6 Bintang • 4–5 Thn</div>
          </div>
        </div>

        <div className="hidden items-center gap-2 rounded-full border-2 border-amber-200 bg-white/95 px-6 py-2.5 text-lg font-extrabold text-slate-800 shadow md:flex">
          🏝️ Petualangan IslandOfWord (Pulau Kata)
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-white/85 px-3 py-1.5 text-xs font-bold text-sky-800">
            API: {apiStatus}
          </span>
          <button
            type="button"
            className="rounded-full border-2 border-slate-200 bg-white/95 px-4 py-2 text-sm font-bold text-slate-600 shadow-sm hover:bg-white"
          >
            🔒 Orang Tua
          </button>
        </div>
      </header>

      {/* Focused Callout Banner (Especially clear on Android TV 10-foot UI) */}
      <section className="mx-auto my-4 flex w-full max-w-xl items-center justify-between gap-4 rounded-3xl border-4 border-amber-300 bg-white/95 px-5 py-3 shadow-lg">
        <div>
          <h1 className="text-lg font-extrabold text-slate-800 md:text-2xl">
            Bab {focusedNode.id}: {focusedNode.title}
          </h1>
          <p className="text-sm font-semibold text-slate-500 md:text-base">
            Fokus materi: {focusedNode.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSelectedNotice(`Memulai Bab ${focusedNode.id}: ${focusedNode.title} bersama Tutu!`)}
          className="shrink-0 rounded-full bg-orange-500 px-5 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_#c2410c] active:translate-y-0.5 md:text-base"
        >
          OK MAIN ▶
        </button>
      </section>

      {selectedNotice && (
        <div className="mx-auto mb-3 rounded-full bg-emerald-600 px-5 py-2 text-sm font-bold text-white shadow">
          🐢 {selectedNotice}
        </div>
      )}

      {/* Illustrated Archipelago Stage */}
      <section className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-6 py-4 md:flex-row">
        {[1, 2].map((islandNum) => {
          const nodes = DEMO_NODES.filter((n) => n.islandNumber === islandNum);
          return (
            <div
              key={islandNum}
              className="relative flex w-full max-w-md flex-col items-center rounded-[52%] border-8 border-amber-200 bg-gradient-to-b from-emerald-400 to-green-500 px-6 py-10 shadow-[0_14px_0_rgba(103,232,249,0.5)] md:w-1/2"
            >
              <div className="mb-6 flex items-center justify-around gap-6">
                {nodes.map((node) => {
                  const globalIdx = DEMO_NODES.findIndex((n) => n.id === node.id);
                  const isFocused = globalIdx === focusedIndex;
                  const circleStyle =
                    node.state === 'done'
                      ? 'bg-emerald-500 border-white'
                      : node.state === 'active'
                      ? 'bg-orange-500 border-white'
                      : 'bg-slate-400 border-white/80';

                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => {
                        setFocusedIndex(globalIdx);
                        setSelectedNotice(`Bab ${node.id}: ${node.title} dipilih!`);
                      }}
                      className="relative flex flex-col items-center gap-2 transition-transform"
                    >
                      {isFocused && (
                        <div className="absolute -top-16 z-10">
                          <TutuMascot size={74} expression={node.state === 'active' ? 'celebrate' : 'happy'} />
                        </div>
                      )}
                      <div
                        className={`flex h-20 w-20 items-center justify-center rounded-full border-4 text-xl font-extrabold text-white shadow-lg transition-all ${circleStyle} ${
                          isFocused ? 'tv-focus-ring' : ''
                        }`}
                      >
                        {node.state === 'locked' ? '🔒' : node.id}
                      </div>
                      <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-extrabold text-slate-800 shadow">
                        {node.title}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-full border-2 border-amber-400 bg-amber-50 px-5 py-1.5 text-sm font-extrabold text-amber-800 shadow">
                {islandNum === 1 ? 'Pulau 1: Bunyi & Huruf' : 'Pulau 2: Suku Kata Terbuka'}
              </div>
            </div>
          );
        })}
      </section>

      {/* Bottom Dock + Android TV Remote Legend */}
      <footer className="mt-4 flex flex-col items-center justify-between gap-3 md:flex-row">
        <button
          type="button"
          className="w-full rounded-full border-2 border-white bg-emerald-500 px-6 py-3 text-base font-extrabold text-white shadow-[0_5px_0_#15803d] md:w-auto"
        >
          🏝️ Pulauku (3 Stiker)
        </button>

        <div className="hidden rounded-full border border-white/40 bg-slate-900/75 px-6 py-2 text-sm font-bold text-slate-100 xl:block">
          ◀ ▶ Pindah Bab &nbsp;|&nbsp; OK / Enter Mulai Main &nbsp;|&nbsp; Back Menu Atas
        </div>

        <button
          type="button"
          className="w-full rounded-full border-2 border-white bg-violet-500 px-6 py-3 text-base font-extrabold text-white shadow-[0_5px_0_#6d28d9] md:w-auto"
        >
          📖 Buku Cerita
        </button>
      </footer>
    </main>
  );
}
