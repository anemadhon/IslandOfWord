'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { sound } from '@/lib/audio';
import { primaryLang } from '@/lib/i18n';
import { useAppState } from '@/context/AppStateContext';

interface HomeButtonProps {
  label?: string;
  href?: string;
  icon?: string;
  ariaLabel?: string;
  variant?: 'light' | 'dark';
  onClick?: () => void;
  className?: string;
}

export function HomeButton({
  label,
  href = '/',
  icon = '🏠',
  ariaLabel,
  variant = 'light',
  onClick,
  className = '',
}: HomeButtonProps) {
  const router = useRouter();
  const { state } = useAppState();
  const langMode = state.profile.audioMode || 'id';
  const resolvedLabel = label ?? primaryLang(langMode, 'Beranda', 'Home');
  const resolvedAriaLabel = ariaLabel ?? `Kembali ke ${resolvedLabel}`;

  const handleClick = () => {
    sound.stopSpeech();
    sound.playTap();
    if (onClick) {
      onClick();
    } else {
      router.push(href);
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
      aria-label={resolvedAriaLabel}
      className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-extrabold transition active:scale-95 ${styleByVariant} ${className}`}
    >
      <span aria-hidden="true" className="text-base leading-none">
        {icon}
      </span>
      <span>{resolvedLabel}</span>
    </button>
  );
}
