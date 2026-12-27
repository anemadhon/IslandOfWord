'use client';

import React from 'react';
import { useAppState } from '@/context/AppStateContext';
import { TutuMascot } from '../mascot/TutuMascot';
import { ProfileSetupModal } from './ProfileSetupModal';

/**
 * Ensures every learning & activity route (`/play/*`, `/pulauku`, `/story`) enforces
 * an active child profile consistently across Desktop, Tablet, Mobile, and Android TV.
 */
export function ProfileGuard({ children }: { children: React.ReactNode }) {
  const { state, hydrated } = useAppState();

  if (!hydrated) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-white">
        <TutuMascot size={110} expression="happy" />
        <p className="font-display text-xl font-bold drop-shadow">Menyiapkan profil anak...</p>
      </main>
    );
  }

  if (!state.profileSet) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-6">
        <ProfileSetupModal
          open={true}
          canClose={false}
          willNavigateOnSave={true}
          title="Buat Profil Anak"
          submitLabel="Simpan & Mulai Main ▶"
          onClose={() => {}}
        />
      </main>
    );
  }

  return <>{children}</>;
}
