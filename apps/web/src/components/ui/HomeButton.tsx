'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { sound } from '@/lib/audio';

interface HomeButtonProps {
  label?: string;
  variant?: 'light' | 'dark';
  onClick?: () => void;
  className?: string;
}

export function HomeButton({
  label = 'Home',
  variant = 'light',
  onClick,
  className = '',
}: HomeButtonProps) {
  const router = useRouter();

  const handleClick = () => {
    sound.stopSpeech();
    sound.playTap();
    if (onClick) {
      onClick();
    } else {
      router.push('/');
    }
  };

  const styleByVariant =
    variant === 'dark'
      ? 'border-white/30 bg-white/15 text-white hover:bg-white/25 backdrop-blur-xs'
      : 'border-sky-200 bg-white text-slate-800 hover:bg-sky-50 shadow-sm';

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Kembali ke Home"
      className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-extrabold transition active:scale-95 ${styleByVariant} ${className}`}
    >
      <span aria-hidden="true" className="text-base leading-none">
        🏠
      </span>
      <span>{label}</span>
    </button>
  );
}
