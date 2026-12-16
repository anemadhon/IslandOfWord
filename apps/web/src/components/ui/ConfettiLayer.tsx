'use client';

import React, { useEffect, useState } from 'react';
import { useAppState } from '@/context/AppStateContext';

interface Piece {
  id: string;
  left: number;
  delay: number;
  color: string;
  rotate: number;
  size: number;
}

const COLORS = ['#FF6B6B', '#FBBF24', '#4ADE80', '#38BDF8', '#A78BFA', '#FB923C'];

export function ConfettiLayer() {
  const { confettiBurst } = useAppState();
  const [pieces, setPieces] = useState<Piece[]>([]);

  useEffect(() => {
    if (!confettiBurst) return;
    const nextPieces: Piece[] = Array.from({ length: confettiBurst.count }, (_, i) => ({
      id: `${confettiBurst.id}-${i}`,
      left: Math.random() * 98 + 1,
      delay: Math.random() * 0.35,
      color: COLORS[i % COLORS.length],
      rotate: Math.floor(Math.random() * 360),
      size: 10 + Math.floor(Math.random() * 7),
    }));
    setPieces(nextPieces);
    const timer = setTimeout(() => setPieces([]), 2200);
    return () => clearTimeout(timer);
  }, [confettiBurst]);

  if (!pieces.length) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {pieces.map((p) => (
        <div
          key={p.id}
          className="confetti-piece absolute -top-4 rounded-sm"
          style={{
            left: `${p.left}%`,
            width: `${p.size}px`,
            height: `${p.size * 1.25}px`,
            backgroundColor: p.color,
            animationDelay: `${p.delay}s`,
            transform: `rotate(${p.rotate}deg)`,
          }}
        />
      ))}
    </div>
  );
}
