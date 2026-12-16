'use client';

import React from 'react';
import { useAppState } from '@/context/AppStateContext';

export function ToastBanner() {
  const { toastMessage } = useAppState();
  if (!toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 px-4"
    >
      <div className="pop-in rounded-full border-2 border-white/80 bg-slate-900/90 px-6 py-2.5 text-center text-sm font-extrabold text-white shadow-xl md:text-base">
        {toastMessage}
      </div>
    </div>
  );
}
