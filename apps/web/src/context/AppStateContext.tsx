'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AVATARS, STICKER_CATALOG, getDefaultIslandIdForAge } from '@/lib/curriculum';
import { sound } from '@/lib/audio';
import {
  ApiProfileResponse,
  AppState,
  AudioMode,
  ChildProfile,
  PlacedSticker,
  SymbolAttemptLog,
  UiLocale,
  apiProfileToAppState,
  checkApiHealth,
  clearLocalState,
  createDefaultState,
  createProfileInApi,
  deleteProfileInApi,
  fetchProfileFromApi,
  fetchProfilesFromApi,
  loadLocalState,
  normalizeGender,
  saveLocalState,
  savePulaukuToApi,
  submitSessionToApi,
  unlockStickerInApi,
  updateProfileInApi,
} from '@/lib/storage';

interface ConfettiBurst {
  id: number;
  count: number;
}

interface AppStateContextValue {
  state: AppState;
  allProfiles: ApiProfileResponse[];
  hydrated: boolean;
  apiOnline: boolean;
  toastMessage: string | null;
  confettiBurst: ConfettiBurst | null;
  showToast: (msg: string) => void;
  burstConfetti: (count?: number) => void;
  toggleSound: () => void;
  completeOnboarding: (
    profile: ChildProfile,
    activeIslandId?: string,
    options?: { createNew?: boolean; startingIslandId?: string }
  ) => void;
  switchProfile: (childId: string) => Promise<void>;
  deleteChildProfile: (childId: string) => Promise<void>;
  refreshProfiles: () => Promise<void>;
  updateProfile: (patch: Partial<ChildProfile>) => void;
  setLanguageMode: (mode: AudioMode) => void;
  setActiveIsland: (islandId: string) => void;
  setStartingIslandOverride: (islandId?: string) => void;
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
  const [allProfiles, setAllProfiles] = useState<ApiProfileResponse[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [apiOnline, setApiOnline] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [confettiBurst, setConfettiBurst] = useState<ConfettiBurst | null>(null);

  const stateRef = useRef<AppState>(state);
  stateRef.current = state;

  const pulaukuSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const updateState = useCallback((updater: (prev: AppState) => AppState) => {
    setState((prev) => {
      const next = updater(prev);
      stateRef.current = next;
      saveLocalState(next);
      return next;
    });
  }, []);

  const refreshProfiles = useCallback(async () => {
    const list = await fetchProfilesFromApi();
    setAllProfiles(list);
  }, []);

  // Hydrate from localStorage first, then sync with Rust API & federated shared profiles (:8786)
  useEffect(() => {
    const loaded = loadLocalState();
    stateRef.current = loaded;
    setState(loaded);
    sound.setEnabled(loaded.soundEnabled);
    sound.setVoiceProfile({
      gender: normalizeGender(loaded.profile.gender),
      ageRange: loaded.profile.ageRange,
    });
    setHydrated(true);

    checkApiHealth().then(async (online) => {
      setApiOnline(online);
      if (!online) return;

      const list = await fetchProfilesFromApi();
      setAllProfiles(list);

      if (!loaded.profileSet) return;

      if (loaded.profile.remoteId) {
        const remote = await fetchProfileFromApi(loaded.profile.remoteId);
        if (remote) {
          updateState((prev) => {
          const next = apiProfileToAppState(remote, prev);
          const childOverride = prev.startingIslandByChild?.[remote.id];
          return {
            ...next,
            startingIslandId: childOverride,
            startingIslandByChild: prev.startingIslandByChild,
          };
        });
          return;
        }
      }

      // Profile existed locally (offline) or server store.json was fresh -> create in API
      const created = await createProfileInApi(loaded.profile);
      if (created) {
        updateState((prev) => ({
          ...prev,
          profile: { ...prev.profile, remoteId: created.id },
        }));
        await updateProfileInApi(created.id, {
          active_island: loaded.activeIslandId,
          screen_time_limit_min: loaded.screenTimeLimit,
        });
        await savePulaukuToApi(created.id, loaded.placedStickers);
        const refreshed = await fetchProfilesFromApi();
        setAllProfiles(refreshed);
      }
    });
  }, [updateState]);

  useEffect(() => {
    sound.setVoiceProfile({
      gender: normalizeGender(state.profile.gender),
      ageRange: state.profile.ageRange,
    });
  }, [state.profile.gender, state.profile.ageRange]);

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

  const switchProfile = useCallback(
    async (childId: string) => {
      const remote = await fetchProfileFromApi(childId);
      if (remote) {
        setApiOnline(true);
        sound.setVoiceProfile({
          gender: normalizeGender(remote.gender),
          ageRange: remote.age_range,
        });
        updateState((prev) => {
          const next = apiProfileToAppState(remote, prev);
          const childOverride = prev.startingIslandByChild?.[remote.id];
          return {
            ...next,
            startingIslandId: childOverride,
            startingIslandByChild: prev.startingIslandByChild,
          };
        });
        setAllProfiles((prev) => {
          const exists = prev.some((p) => p.id === remote.id);
          return exists ? prev.map((p) => (p.id === remote.id ? remote : p)) : [...prev, remote];
        });
        return;
      }
      const fallback = allProfiles.find((p) => p.id === childId);
      if (fallback) {
        sound.setVoiceProfile({
          gender: normalizeGender(fallback.gender),
          ageRange: fallback.age_range,
        });
        updateState((prev) => {
          const next = apiProfileToAppState(fallback, prev);
          const childOverride = prev.startingIslandByChild?.[fallback.id];
          return {
            ...next,
            startingIslandId: childOverride,
            startingIslandByChild: prev.startingIslandByChild,
          };
        });
      }
    },
    [allProfiles, updateState]
  );

  const completeOnboarding = useCallback(
    (
      profile: ChildProfile,
      activeIslandId?: string,
      options?: { createNew?: boolean; startingIslandId?: string }
    ) => {
      const createNew = Boolean(options?.createNew);
      const existingRemoteId = createNew ? undefined : stateRef.current.profile.remoteId;
      const cleanProfile: ChildProfile = {
        ...profile,
        remoteId: existingRemoteId,
        name: profile.name.trim() || 'Penjelajah',
        gender: normalizeGender(profile.gender),
      };
      const resolvedStartIsland =
        options?.startingIslandId ||
        activeIslandId ||
        getDefaultIslandIdForAge(cleanProfile.ageRange);

      sound.setVoiceProfile({
        gender: cleanProfile.gender,
        ageRange: cleanProfile.ageRange,
      });

      updateState((prev) => {
        const base = createNew
          ? {
              ...createDefaultState(),
              soundEnabled: prev.soundEnabled,
              startingIslandByChild: prev.startingIslandByChild || {},
            }
          : prev;
        const overrides = { ...(base.startingIslandByChild || {}) };
        if (existingRemoteId) {
          if (options?.startingIslandId) {
            overrides[existingRemoteId] = options.startingIslandId;
          } else if (prev.profile.ageRange !== cleanProfile.ageRange) {
            delete overrides[existingRemoteId];
          }
        }
        const nextOverride = options?.startingIslandId
          ? options.startingIslandId
          : createNew || prev.profile.ageRange !== cleanProfile.ageRange
          ? undefined
          : prev.startingIslandId;
        return {
          ...base,
          onboarded: true,
          profileSet: true,
          profile: cleanProfile,
          activeIslandId: resolvedStartIsland,
          startingIslandId: nextOverride,
          startingIslandByChild: overrides,
        };
      });

      if (existingRemoteId) {
        updateProfileInApi(existingRemoteId, {
          name: cleanProfile.name,
          avatar_id: cleanProfile.avatarId,
          age_range: cleanProfile.ageRange,
          gender: cleanProfile.gender,
          active_island: resolvedStartIsland,
        }).then(async (updated) => {
          if (updated) {
            setApiOnline(true);
            await refreshProfiles();
          }
        });
      } else {
        createProfileInApi(cleanProfile).then(async (created) => {
          if (created) {
            setApiOnline(true);
            await updateProfileInApi(created.id, { active_island: resolvedStartIsland });
            updateState((prev) => {
              const next = apiProfileToAppState(
                { ...created, active_island: resolvedStartIsland },
                prev
              );
              const overrides = { ...(prev.startingIslandByChild || {}) };
              if (options?.startingIslandId) {
                overrides[created.id] = options.startingIslandId;
              }
              return {
                ...next,
                startingIslandId: options?.startingIslandId,
                startingIslandByChild: overrides,
              };
            });
            await refreshProfiles();
          }
        });
      }
    },
    [refreshProfiles, updateState]
  );

  const deleteChildProfile = useCallback(
    async (childId: string) => {
      await deleteProfileInApi(childId);
      const remaining = await fetchProfilesFromApi();
      setAllProfiles(remaining);

      if (stateRef.current.profile.remoteId === childId) {
        if (remaining.length > 0) {
          updateState((prev) => apiProfileToAppState(remaining[0], prev));
        } else {
          clearLocalState();
          const fresh = createDefaultState();
          fresh.soundEnabled = stateRef.current.soundEnabled;
          stateRef.current = fresh;
          setState(fresh);
        }
      }
    },
    [updateState]
  );

  const updateProfile = useCallback(
    (patch: Partial<ChildProfile>) => {
      if (patch.gender || patch.ageRange) {
        sound.setVoiceProfile({
          gender: patch.gender ? normalizeGender(patch.gender) : normalizeGender(stateRef.current.profile.gender),
          ageRange: patch.ageRange ?? stateRef.current.profile.ageRange,
        });
      }
      updateState((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch },
      }));
      const remoteId = stateRef.current.profile.remoteId;
      if (remoteId) {
        updateProfileInApi(remoteId, {
          name: patch.name,
          avatar_id: patch.avatarId,
          age_range: patch.ageRange,
          gender: patch.gender,
          ui_locale: patch.uiLocale,
          audio_mode: patch.audioMode,
        }).then((updated) => {
          if (updated) void refreshProfiles();
        });
      }
    },
    [refreshProfiles, updateState]
  );

  const setLanguageMode = useCallback(
    (mode: AudioMode) => {
      const uiLocale: UiLocale = mode === 'en' ? 'en' : 'id';
      updateProfile({ audioMode: mode, uiLocale });
    },
    [updateProfile]
  );

  const setActiveIsland = useCallback(
    (islandId: string) => {
      updateState((prev) => ({ ...prev, activeIslandId: islandId }));
      const remoteId = stateRef.current.profile.remoteId;
      if (remoteId) {
        updateProfileInApi(remoteId, { active_island: islandId });
      }
    },
    [updateState]
  );

  const setStartingIslandOverride = useCallback(
    (islandId?: string) => {
      const targetActive =
        islandId || getDefaultIslandIdForAge(stateRef.current.profile.ageRange);
      updateState((prev) => {
        const overrides = { ...(prev.startingIslandByChild || {}) };
        const childId = prev.profile.remoteId;
        if (childId) {
          if (islandId) overrides[childId] = islandId;
          else delete overrides[childId];
        }
        return {
          ...prev,
          startingIslandId: islandId,
          startingIslandByChild: overrides,
          activeIslandId: targetActive,
        };
      });
      const remoteId = stateRef.current.profile.remoteId;
      if (remoteId) {
        updateProfileInApi(remoteId, { active_island: targetActive });
      }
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
      unlockStickerInApi(stateRef.current.profile.remoteId, stickerId);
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
      const remoteId = stateRef.current.profile.remoteId;
      updateState((prev) => {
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

      submitSessionToApi(remoteId, {
        lesson_id: lessonId,
        reward_sticker: rewardSticker,
        offline_tip: offlineTip,
        attempts,
      }).then((res) => {
        if (!res) return;
        setApiOnline(true);
        updateState((prev) => {
          const syncedLessons: Record<string, { stars: number }> = { ...prev.completedLessons };
          for (const [id, st] of Object.entries(res.completed_lessons)) {
            syncedLessons[id] = { stars: st };
          }
          return {
            ...prev,
            completedLessons: syncedLessons,
            unlockedStickers: res.unlocked_stickers.length
              ? res.unlocked_stickers
              : prev.unlockedStickers,
            mastery: {
              good: res.mastery.mastered,
              practice: res.mastery.needs_practice,
            },
          };
        });
        void refreshProfiles();
      });
    },
    [refreshProfiles, updateState]
  );

  const schedulePulaukuSync = useCallback((stickers: PlacedSticker[]) => {
    const remoteId = stateRef.current.profile.remoteId;
    if (!remoteId) return;
    if (pulaukuSyncTimerRef.current) clearTimeout(pulaukuSyncTimerRef.current);
    pulaukuSyncTimerRef.current = setTimeout(() => {
      savePulaukuToApi(remoteId, stickers);
    }, 300);
  }, []);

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
      let nextList: PlacedSticker[] = [];
      updateState((prev) => {
        nextList = [...prev.placedStickers, item];
        return {
          ...prev,
          placedStickers: nextList,
        };
      });
      schedulePulaukuSync(nextList);
    },
    [updateState, schedulePulaukuSync]
  );

  const movePlacedSticker = useCallback(
    (uid: string, x: number, y: number) => {
      let nextList: PlacedSticker[] = [];
      updateState((prev) => {
        nextList = prev.placedStickers.map((ps) =>
          ps.uid === uid
            ? {
                ...ps,
                x: Math.max(8, Math.min(92, Math.round(x))),
                y: Math.max(24, Math.min(88, Math.round(y))),
              }
            : ps
        );
        return { ...prev, placedStickers: nextList };
      });
      schedulePulaukuSync(nextList);
    },
    [updateState, schedulePulaukuSync]
  );

  const clearPlacedStickers = useCallback(() => {
    updateState((prev) => ({ ...prev, placedStickers: [] }));
    savePulaukuToApi(stateRef.current.profile.remoteId, []);
  }, [updateState]);

  const setScreenTimeLimit = useCallback(
    (minutes: number) => {
      updateState((prev) => ({ ...prev, screenTimeLimit: minutes }));
      const remoteId = stateRef.current.profile.remoteId;
      if (remoteId) {
        updateProfileInApi(remoteId, { screen_time_limit_min: minutes });
      }
    },
    [updateState]
  );

  const resetAllData = useCallback(() => {
    const remoteId = stateRef.current.profile.remoteId;
    if (remoteId) {
      void deleteProfileInApi(remoteId).then(() => refreshProfiles());
    }
    clearLocalState();
    const fresh = createDefaultState();
    stateRef.current = fresh;
    setState(fresh);
    sound.setEnabled(true);
  }, [refreshProfiles]);

  const getAvatar = useCallback(() => {
    return AVATARS.find((a) => a.id === state.profile.avatarId) || AVATARS[0];
  }, [state.profile.avatarId]);

  return (
    <AppStateContext.Provider
      value={{
        state,
        allProfiles,
        hydrated,
        apiOnline,
        toastMessage,
        confettiBurst,
        showToast,
        burstConfetti,
        toggleSound,
        completeOnboarding,
        switchProfile,
        deleteChildProfile,
        refreshProfiles,
        updateProfile,
        setLanguageMode,
        setActiveIsland,
        setStartingIslandOverride,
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
