'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sound } from '@/lib/audio';
import {
  GUIDE_LINES,
  Point,
  SampledStroke,
  TRACER_HEIGHT,
  TRACER_WIDTH,
  getSampledLetterStrokes,
} from '@/lib/letterStrokes';

const RAINBOW = ['#FF6B6B', '#FB923C', '#FBBF24', '#4ADE80', '#38BDF8', '#A78BFA'];

/** Generous hit tolerance for ages 3–5 while keeping sequential forward-only accuracy */
const START_SNAP_RADIUS = 38;
const PATH_FOLLOW_RADIUS = 38;
/** Max waypoints ahead allowed per pointer step (~42px along curve) so loops/curves cannot be skipped */
const MAX_FORWARD_STEP = 7;

interface LetterTracerCanvasProps {
  letter: string;
  onComplete: () => void;
  resetSignal?: number;
}

function drawPolyline(ctx: CanvasRenderingContext2D, pts: Point[], endIdx?: number) {
  const limit = endIdx !== undefined ? Math.min(pts.length - 1, endIdx) : pts.length - 1;
  if (limit < 1) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i <= limit; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.stroke();
}

function drawRainbowPath(ctx: CanvasRenderingContext2D, pts: Point[], endIdx: number) {
  const limit = Math.min(pts.length - 1, endIdx);
  if (limit < 1) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 22;
  for (let i = 1; i <= limit; i++) {
    const colorIdx = Math.floor((i - 1) / 5) % RAINBOW.length;
    ctx.strokeStyle = RAINBOW[colorIdx];
    ctx.beginPath();
    ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
    ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDirectionArrow(ctx: CanvasRenderingContext2D, pts: Point[], fromIdx: number) {
  if (pts.length < 3) return;
  const idx = Math.min(pts.length - 2, Math.max(0, fromIdx));
  const lookIdx = Math.min(pts.length - 1, idx + 4);
  const p1 = pts[idx];
  const p2 = pts[lookIdx];
  const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);

  const tipX = p1.x + Math.cos(angle) * 26;
  const tipY = p1.y + Math.sin(angle) * 26;
  const headLen = 11;

  ctx.save();
  ctx.strokeStyle = '#EA580C';
  ctx.fillStyle = '#EA580C';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Arrow head pointing in stroke direction
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(
    tipX - headLen * Math.cos(angle - Math.PI / 6),
    tipY - headLen * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    tipX - headLen * Math.cos(angle + Math.PI / 6),
    tipY - headLen * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawNumberedDot(
  ctx: CanvasRenderingContext2D,
  pt: Point,
  stepNumber: number,
  highlighted: boolean
) {
  ctx.save();
  // Outer pulsing halo
  ctx.beginPath();
  ctx.arc(pt.x, pt.y, highlighted ? 23 : 19, 0, Math.PI * 2);
  ctx.fillStyle = highlighted ? 'rgba(249, 115, 22, 0.38)' : 'rgba(251, 146, 60, 0.28)';
  ctx.fill();

  // Solid orange badge
  ctx.beginPath();
  ctx.arc(pt.x, pt.y, 14, 0, Math.PI * 2);
  ctx.fillStyle = '#F97316';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  // Step number
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 14px "Nunito", "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(stepNumber), pt.x, pt.y + 0.5);
  ctx.restore();
}

export function LetterTracerCanvas({
  letter,
  onComplete,
  resetSignal = 0,
}: LetterTracerCanvasProps) {
  const strokes: SampledStroke[] = useMemo(() => getSampledLetterStrokes(letter), [letter]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeStrokeIdx, setActiveStrokeIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [nudgeStart, setNudgeStart] = useState(false);

  const activeStrokeIdxRef = useRef(0);
  const waypointIdxRef = useRef(0);
  const drawingRef = useRef(false);
  const completedRef = useRef(false);
  const nudgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const renderCanvas = useCallback(
    (strokeIdx: number, wpIdx: number, isDone: boolean, pulseStart: boolean) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // 1. Primary-school ruled handwriting guide lines
      ctx.save();
      ctx.lineWidth = 1.75;
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.22)';
      ctx.setLineDash([7, 7]);
      [GUIDE_LINES.top, GUIDE_LINES.mid, GUIDE_LINES.desc].forEach((y) => {
        ctx.beginPath();
        ctx.moveTo(18, y);
        ctx.lineTo(w - 18, y);
        ctx.stroke();
      });
      // Solid baseline for clear visual anchoring
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.28)';
      ctx.beginPath();
      ctx.moveTo(18, GUIDE_LINES.base);
      ctx.lineTo(w - 18, GUIDE_LINES.base);
      ctx.stroke();
      ctx.restore();

      // 2. Draw base letter silhouette (all strokes as soft wide channel)
      strokes.forEach((st, idx) => {
        const isCurrent = !isDone && idx === strokeIdx;
        const isFuture = !isDone && idx > strokeIdx;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (st.isDot) {
          const p = st.points[0];
          ctx.beginPath();
          ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
          ctx.fillStyle = isCurrent
            ? 'rgba(251, 191, 36, 0.4)'
            : 'rgba(148, 163, 184, 0.24)';
          ctx.fill();
          if (isCurrent) {
            ctx.setLineDash([5, 5]);
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#EA580C';
            ctx.stroke();
          }
        } else {
          // Soft track channel
          ctx.lineWidth = 28;
          ctx.strokeStyle = isCurrent
            ? 'rgba(251, 191, 36, 0.34)'
            : isFuture
            ? 'rgba(148, 163, 184, 0.20)'
            : 'rgba(251, 191, 36, 0.16)';
          drawPolyline(ctx, st.points);

          // Center dashed guide line
          ctx.lineWidth = isCurrent ? 3.5 : 2.5;
          ctx.setLineDash([8, 8]);
          ctx.strokeStyle = isCurrent ? '#EA580C' : 'rgba(100, 116, 139, 0.35)';
          drawPolyline(ctx, st.points);
        }
        ctx.restore();
      });

      // 3. Draw completed strokes in full vibrant rainbow
      for (let i = 0; i < strokes.length; i++) {
        const st = strokes[i];
        const fullyDone = isDone || i < strokeIdx;
        if (!fullyDone) continue;
        if (st.isDot) {
          const p = st.points[0];
          ctx.save();
          ctx.beginPath();
          ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
          ctx.fillStyle = RAINBOW[i % RAINBOW.length];
          ctx.fill();
          ctx.restore();
        } else {
          drawRainbowPath(ctx, st.points, st.points.length - 1);
        }
      }

      // 4. Draw in-progress portion of the active stroke
      if (!isDone && strokeIdx < strokes.length) {
        const active = strokes[strokeIdx];
        if (!active.isDot && wpIdx > 0) {
          drawRainbowPath(ctx, active.points, wpIdx);
        }

        // 5. Draw directional arrow & numbered guide marker on the active stroke
        if (!active.isDot) {
          drawDirectionArrow(ctx, active.points, wpIdx);
          const anchor = active.points[Math.min(wpIdx, active.points.length - 1)];
          drawNumberedDot(ctx, anchor, strokeIdx + 1, pulseStart);
        } else {
          drawNumberedDot(ctx, active.points[0], strokeIdx + 1, pulseStart);
        }
      }
    },
    [strokes]
  );

  // Reset whenever letter or resetSignal changes
  useEffect(() => {
    completedRef.current = false;
    drawingRef.current = false;
    activeStrokeIdxRef.current = 0;
    waypointIdxRef.current = 0;
    setActiveStrokeIdx(0);
    setProgress(0);
    setNudgeStart(false);
    renderCanvas(0, 0, false, false);

    return () => {
      if (nudgeTimerRef.current) clearTimeout(nudgeTimerRef.current);
    };
  }, [letter, resetSignal, renderCanvas]);

  // Re-render when pulse state changes
  useEffect(() => {
    renderCanvas(activeStrokeIdxRef.current, waypointIdxRef.current, completedRef.current, nudgeStart);
  }, [nudgeStart, renderCanvas]);

  const computeOverallProgress = (strokeIdx: number, wpIdx: number): number => {
    const totalStrokes = Math.max(1, strokes.length);
    const current = strokes[strokeIdx];
    const currentFrac = !current
      ? 1
      : current.isDot
      ? 0
      : wpIdx / Math.max(1, current.points.length - 1);
    return Math.min(100, Math.round(((strokeIdx + currentFrac) / totalStrokes) * 100));
  };

  const completeCurrentStroke = () => {
    drawingRef.current = false;
    const nextIdx = activeStrokeIdxRef.current + 1;

    if (nextIdx >= strokes.length) {
      completedRef.current = true;
      activeStrokeIdxRef.current = strokes.length;
      waypointIdxRef.current = 0;
      setActiveStrokeIdx(strokes.length);
      setProgress(100);
      renderCanvas(strokes.length, 0, true, false);
      onCompleteRef.current();
    } else {
      sound.playPop();
      activeStrokeIdxRef.current = nextIdx;
      waypointIdxRef.current = 0;
      setActiveStrokeIdx(nextIdx);
      setProgress(computeOverallProgress(nextIdx, 0));
      renderCanvas(nextIdx, 0, false, false);
    }
  };

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const triggerStartNudge = () => {
    setNudgeStart(true);
    if (nudgeTimerRef.current) clearTimeout(nudgeTimerRef.current);
    nudgeTimerRef.current = setTimeout(() => setNudgeStart(false), 600);
  };

  const advanceAlongActiveStroke = (pos: Point) => {
    const sIdx = activeStrokeIdxRef.current;
    const active = strokes[sIdx];
    if (!active || completedRef.current) return;

    if (active.isDot) {
      const p = active.points[0];
      if (Math.hypot(pos.x - p.x, pos.y - p.y) <= START_SNAP_RADIUS + 4) {
        completeCurrentStroke();
      }
      return;
    }

    const currWp = waypointIdxRef.current;
    const maxLook = Math.min(active.points.length - 1, currWp + MAX_FORWARD_STEP);
    let bestWp = currWp;

    for (let i = currWp + 1; i <= maxLook; i++) {
      const pt = active.points[i];
      if (Math.hypot(pos.x - pt.x, pos.y - pt.y) <= PATH_FOLLOW_RADIUS) {
        bestWp = i;
      }
    }

    if (bestWp > currWp) {
      waypointIdxRef.current = bestWp;
      const reachedEnd = bestWp >= active.points.length - 2;
      if (reachedEnd) {
        completeCurrentStroke();
      } else {
        setProgress(computeOverallProgress(sIdx, bestWp));
        renderCanvas(sIdx, bestWp, false, false);
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (completedRef.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    const pos = getPos(e);
    const sIdx = activeStrokeIdxRef.current;
    const active = strokes[sIdx];
    if (!active) return;

    if (active.isDot) {
      const p = active.points[0];
      if (Math.hypot(pos.x - p.x, pos.y - p.y) <= START_SNAP_RADIUS + 6) {
        completeCurrentStroke();
      } else {
        triggerStartNudge();
      }
      return;
    }

    // Must start near the active numbered bead / current progress point
    const currWp = waypointIdxRef.current;
    const minCheck = Math.max(0, currWp - 3);
    const maxCheck = Math.min(active.points.length - 1, currWp + 4);
    let nearAnchor = false;
    for (let i = minCheck; i <= maxCheck; i++) {
      const pt = active.points[i];
      if (Math.hypot(pos.x - pt.x, pos.y - pt.y) <= START_SNAP_RADIUS) {
        nearAnchor = true;
        break;
      }
    }

    if (nearAnchor) {
      drawingRef.current = true;
      advanceAlongActiveStroke(pos);
    } else {
      triggerStartNudge();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || completedRef.current) return;
    e.preventDefault();
    advanceAlongActiveStroke(getPos(e));
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const isDone = activeStrokeIdx >= strokes.length;
  const activeStroke = !isDone ? strokes[activeStrokeIdx] : null;

  return (
    <div className="flex flex-col items-center gap-3">
      {/* Step-by-step stroke pill */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="rounded-full bg-orange-100 px-3.5 py-1 text-xs font-extrabold text-orange-800">
          {isDone
            ? `✨ Selesai (${strokes.length}/${strokes.length} Langkah)`
            : `Langkah ${activeStrokeIdx + 1} dari ${strokes.length}`}
        </span>
        {activeStroke && (
          <span className="text-xs font-bold text-slate-600">{activeStroke.hint}</span>
        )}
      </div>

      <div className="relative overflow-hidden rounded-[28px] border-4 border-amber-300 bg-amber-50/60 shadow-inner">
        <canvas
          ref={canvasRef}
          width={TRACER_WIDTH}
          height={TRACER_HEIGHT}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          data-active-stroke={isDone ? strokes.length : activeStrokeIdx + 1}
          data-total-strokes={strokes.length}
          data-progress={progress}
          className="block h-[240px] w-[296px] touch-none cursor-crosshair sm:h-[260px] sm:w-[320px]"
        />
        {nudgeStart && !isDone && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute right-3 bottom-2.5 left-3 rounded-full bg-orange-500/95 px-3 py-1 text-center text-xs font-extrabold text-white shadow"
          >
            Mulai dari angka {activeStrokeIdx + 1} ya!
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
        {progress >= 100
          ? '✨ Keren! Garis selesai!'
          : `Jejak Pelangi: ${progress}%`}
      </span>
    </div>
  );
}
