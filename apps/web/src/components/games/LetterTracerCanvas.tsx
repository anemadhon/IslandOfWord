'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

const RAINBOW = ['#FF6B6B', '#FB923C', '#FBBF24', '#4ADE80', '#38BDF8', '#A78BFA'];

interface LetterTracerCanvasProps {
  letter: string;
  onComplete: () => void;
  resetSignal?: number;
}

export function LetterTracerCanvas({
  letter,
  onComplete,
  resetSignal = 0,
}: LetterTracerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);

  const drawingRef = useRef(false);
  const completedRef = useRef(false);
  const colorIdxRef = useRef(0);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const hitMaskRef = useRef<Set<string>>(new Set());
  const targetCellsRef = useRef<Set<string>>(new Set());
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const gridStep = 14;

  const renderBaseAndMask = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    completedRef.current = false;
    drawingRef.current = false;
    colorIdxRef.current = 0;
    lastPointRef.current = null;
    hitMaskRef.current.clear();
    setProgress(0);
    setHasStarted(false);

    const w = canvas.width;
    const h = canvas.height;

    // 1. Build target mask on offscreen canvas
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');
    if (octx) {
      octx.clearRect(0, 0, w, h);
      octx.font = `800 ${Math.floor(h * 0.72)}px "Nunito", "Fredoka", sans-serif`;
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      octx.fillStyle = '#000';
      octx.fillText(letter, w / 2, h / 2 + 8);

      const img = octx.getImageData(0, 0, w, h).data;
      const cells = new Set<string>();
      for (let y = 0; y < h; y += gridStep) {
        for (let x = 0; x < w; x += gridStep) {
          const idx = (y * w + x) * 4 + 3;
          if (img[idx] > 100) {
            cells.add(`${Math.floor(x / gridStep)},${Math.floor(y / gridStep)}`);
          }
        }
      }
      targetCellsRef.current = cells;
    }

    // 2. Render ruled lines & dashed guide letter
    ctx.clearRect(0, 0, w, h);

    ctx.save();
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.22)';
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2;
    [h * 0.22, h * 0.5, h * 0.78].forEach((y) => {
      ctx.beginPath();
      ctx.moveTo(20, y);
      ctx.lineTo(w - 20, y);
      ctx.stroke();
    });
    ctx.restore();

    ctx.save();
    ctx.font = `800 ${Math.floor(h * 0.72)}px "Nunito", "Fredoka", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
    ctx.fillText(letter, w / 2, h / 2 + 8);

    ctx.strokeStyle = '#EA580C';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([9, 8]);
    ctx.strokeText(letter, w / 2, h / 2 + 8);
    ctx.restore();
  }, [letter]);

  useEffect(() => {
    renderBaseAndMask();
  }, [renderBaseAndMask, resetSignal]);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const markStroke = (p1: { x: number; y: number }, p2: { x: number; y: number }) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 26;
    ctx.strokeStyle = RAINBOW[Math.floor(colorIdxRef.current / 4) % RAINBOW.length];
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    ctx.restore();
    colorIdxRef.current += 1;

    const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const steps = Math.max(1, Math.ceil(dist / 6));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = p1.x + (p2.x - p1.x) * t;
      const cy = p1.y + (p2.y - p1.y) * t;
      const gx = Math.floor(cx / gridStep);
      const gy = Math.floor(cy / gridStep);

      // Generous hit radius for ages 3–5
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const key = `${gx + dx},${gy + dy}`;
          if (targetCellsRef.current.has(key)) {
            hitMaskRef.current.add(key);
          }
        }
      }
    }

    const total = Math.max(1, targetCellsRef.current.size);
    const pct = Math.min(100, Math.round((hitMaskRef.current.size / (total * 0.7)) * 100));
    setProgress(pct);

    if (pct >= 100 && !completedRef.current) {
      completedRef.current = true;
      drawingRef.current = false;
      onCompleteRef.current();
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (completedRef.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    setHasStarted(true);
    const p = getPos(e);
    lastPointRef.current = p;
    markStroke(p, p);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || completedRef.current || !lastPointRef.current) return;
    e.preventDefault();
    const p = getPos(e);
    markStroke(lastPointRef.current, p);
    lastPointRef.current = p;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPointRef.current = null;
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative overflow-hidden rounded-[28px] border-4 border-amber-300 bg-amber-50/60 shadow-inner">
        <canvas
          ref={canvasRef}
          width={320}
          height={260}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block h-[240px] w-[296px] touch-none cursor-crosshair sm:h-[260px] sm:w-[320px]"
        />
        {!hasStarted && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-bounce text-4xl opacity-85"
          >
            👆
          </div>
        )}
      </div>

      {/* Rainbow Progress Meter */}
      <div className="h-4 w-full max-w-[300px] overflow-hidden rounded-full bg-slate-200 p-0.5 shadow-inner">
        <div
          className="h-full rounded-full bg-gradient-to-r from-rose-400 via-amber-400 to-emerald-400 transition-[width] duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>
      <span className="text-xs font-extrabold text-slate-500">
        {progress >= 100 ? '✨ Keren! Garis selesai!' : `Jejak Pelangi: ${progress}%`}
      </span>
    </div>
  );
}
