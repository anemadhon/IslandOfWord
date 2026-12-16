'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AVATARS, STICKER_CATALOG } from '@/lib/curriculum';
import { sound } from '@/lib/audio';
import {
  AppState,
  ChildProfile,
  PlacedSticker,
  SymbolAttemptLog,
  checkApiHealth,
  clearLocalState,
  createDefaultState,
  loadLocalState,
  saveLocalState,
  syncProfileToApi,
  syncSessionToApi,
} from '@/lib/storage';

interface ConfettiBurst {
  id: number;
  count: number;
}

interface AppStateContextValue {
  state: AppState;
  hydrated: boolean;
  apiOnline: boolean;
  toastMessage: string | null;
  confettiBurst: ConfettiBurst | null;
  showToast: (msg: string) => void;
  burstConfetti: (count?: number) => void;
  toggleSound: () => void;
  completeOnboarding: (profile: ChildProfile, activeIslandId: string) => void;
  updateProfile: (patch: Partial<ChildProfile>) => void;
  setActiveIsland: (islandId: string) => void;
  recordMastery: (symbol: string, wasCorrect: boolean) => void;
  unlockSticker: (stickerId: string) => void;
  completeLesson: (params: {
    lessonId: string;
    stars: number;
    rewardSticker: string;
    offlineTip: string;
    attempts: SymbolAttemptLog[];
  }) => void;
  placeSticker: (stickerId: string, x?: number, y?: number) => void;
  movePlacedSticker: (uid: string, x: number, y: number) => void;
  clearPlacedStickers: () => void;
  setScreenTimeLimit: (minutes: number) => void;
  resetAllData: () => void;
  getAvatar: () => (typeof AVATARS)[number];
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(createDefaultState);
  const [hydrated, setHydrated] = useState(false);
  const [apiOnline, setApiOnline] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [confettiBurst, setConfettiBurst] = useState<ConfettiBurst | null>(null);

  useEffect(() => {
    const loaded = loadLocalState();
    setState(loaded);
    sound.setEnabled(loaded.soundEnabled);
    setHydrated(true);

    checkApiHealth().then((online) => setApiOnline(online));
  }, []);

  const updateState = useCallback((updater: (prev: AppState) => AppState) => {
    setState((prev) => {
      const next = updater(prev);
      saveLocalState(next);
      return next;
    });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2400);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const burstConfetti = useCallback((count = 32) => {
    setConfettiBurst({ id: Date.now() + Math.random(), count });
  }, []);

  const toggleSound = useCallback(() => {
    updateState((prev) => {
      const nextEnabled = !prev.soundEnabled;
      sound.setEnabled(nextEnabled);
      if (nextEnabled) sound.playTap();
      return { ...prev, soundEnabled: nextEnabled };
    });
  }, [updateState]);

  const completeOnboarding = useCallback(
    (profile: ChildProfile, activeIslandId: string) => {
      const cleanProfile: ChildProfile = {
        ...profile,
        name: profile.name.trim() || 'Penjelajah',
      };
      updateState((prev) => ({
        ...prev,
        onboarded: true,
        profileSet: true,
        profile: cleanProfile,
        activeIslandId,
      }));
      // Best-effort sync to Rust API if running
      syncProfileToApi(cleanProfile).then((remoteId) => {
        if (remoteId) {
          updateState((prev) => ({
            ...prev,
            profile: { ...prev.profile, remoteId },
          }));
        }
      });
    },
    [updateState]
  );

  const updateProfile = useCallback(
    (patch: Partial<ChildProfile>) => {
      updateState((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch },
      }));
    },
    [updateState]
  );

  const setActiveIsland = useCallback(
    (islandId: string) => {
      updateState((prev) => ({ ...prev, activeIslandId: islandId }));
    },
    [updateState]
  );

  const recordMastery = useCallback(
    (symbol: string, wasCorrect: boolean) => {
      updateState((prev) => {
        const good = [...prev.mastery.good];
        const practice = [...prev.mastery.practice];
        if (wasCorrect) {
          if (!good.includes(symbol)) good.push(symbol);
          const idx = practice.indexOf(symbol);
          if (idx >= 0) practice.splice(idx, 1);
        } else {
          if (!practice.includes(symbol)) practice.push(symbol);
        }
        return { ...prev, mastery: { good, practice } };
      });
    },
    [updateState]
  );

  const unlockSticker = useCallback(
    (stickerId: string) => {
      if (!stickerId || !STICKER_CATALOG[stickerId]) return;
      updateState((prev) => {
        if (prev.unlockedStickers.includes(stickerId)) return prev;
        return {
          ...prev,
          unlockedStickers: [...prev.unlockedStickers, stickerId],
        };
      });
    },
    [updateState]
  );

  const completeLesson = useCallback(
    ({
      lessonId,
      stars,
      rewardSticker,
      offlineTip,
      attempts,
    }: {
      lessonId: string;
      stars: number;
      rewardSticker: string;
      offlineTip: string;
      attempts: SymbolAttemptLog[];
    }) => {
      let remoteId: string | undefined;
      updateState((prev) => {
        remoteId = prev.profile.remoteId;
        const prevStars = prev.completedLessons[lessonId]?.stars || 0;
        const nextStickers =
          rewardSticker &&
          STICKER_CATALOG[rewardSticker] &&
          !prev.unlockedStickers.includes(rewardSticker)
            ? [...prev.unlockedStickers, rewardSticker]
            : prev.unlockedStickers;

        return {
          ...prev,
          completedLessons: {
            ...prev.completedLessons,
            [lessonId]: { stars: Math.max(prevStars, stars) },
          },
          unlockedStickers: nextStickers,
          lastOfflineTip: offlineTip,
        };
      });

      syncSessionToApi(remoteId, {
        lesson_id: lessonId,
        reward_sticker: rewardSticker,
        offline_tip: offlineTip,
        attempts,
      });
    },
    [updateState]
  );

  const placeSticker = useCallback(
    (stickerId: string, x?: number, y?: number) => {
      const px = x ?? 18 + Math.round(Math.random() * 64);
      const py = y ?? 50 + Math.round(Math.random() * 34);
      const item: PlacedSticker = {
        uid: `${stickerId}-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        id: stickerId,
        x: px,
        y: py,
      };
      updateState((prev) => ({
        ...prev,
        placedStickers: [...prev.placedStickers, item],
      }));
    },
    [updateState]
  );

  const movePlacedSticker = useCallback(
    (uid: string, x: number, y: number) => {
      updateState((prev) => ({
        ...prev,
        placedStickers: prev.placedStickers.map((ps) =>
          ps.uid === uid
            ? {
                ...ps,
                x: Math.max(8, Math.min(92, Math.round(x))),
                y: Math.max(24, Math.min(88, Math.round(y))),
              }
            : ps
        ),
      }));
    },
    [updateState]
  );

  const clearPlacedStickers = useCallback(() => {
    updateState((prev) => ({ ...prev, placedStickers: [] }));
  }, [updateState]);

  const setScreenTimeLimit = useCallback(
    (minutes: number) => {
      updateState((prev) => ({ ...prev, screenTimeLimit: minutes }));
    },
    [updateState]
  );

  const resetAllData = useCallback(() => {
    clearLocalState();
    const fresh = createDefaultState();
    setState(fresh);
    sound.setEnabled(true);
  }, []);

  const getAvatar = useCallback(() => {
    return AVATARS.find((a) => a.id === state.profile.avatarId) || AVATARS[0];
  }, [state.profile.avatarId]);

  return (
    <AppStateContext.Provider
      value={{
        state,
        hydrated,
        apiOnline,
        toastMessage,
        confettiBurst,
        showToast,
        burstConfetti,
        toggleSound,
        completeOnboarding,
        updateProfile,
        setActiveIsland,
        recordMastery,
        unlockSticker,
        completeLesson,
        placeSticker,
        movePlacedSticker,
        clearPlacedStickers,
        setScreenTimeLimit,
        resetAllData,
        getAvatar,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used inside AppStateProvider');
  }
  return ctx;
}
