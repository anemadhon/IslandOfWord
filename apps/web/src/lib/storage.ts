// Offline-first state persistence + optional background sync with Rust API
import { ISLANDS } from './curriculum';

export const STORAGE_KEY = 'island_of_word_state_v1';

export interface ChildProfile {
  remoteId?: string;
  name: string;
  avatarId: string;
  ageRange: '3-4' | '4-5' | '5-6' | '6-7';
}

export interface PlacedSticker {
  uid: string;
  id: string;
  x: number; // percentage 8..92
  y: number; // percentage 38..86
}

export interface SymbolAttemptLog {
  symbol: string;
  correct: boolean;
}

export interface AppState {
  onboarded: boolean;
  profileSet: boolean;
  profile: ChildProfile;
  activeIslandId: string;
  completedLessons: Record<string, { stars: number }>;
  mastery: {
    good: string[];
    practice: string[];
  };
  unlockedStickers: string[];
  placedStickers: PlacedSticker[];
  screenTimeLimit: number;
  lastOfflineTip: string;
  soundEnabled: boolean;
}

export function createDefaultState(): AppState {
  return {
    onboarded: false,
    profileSet: false,
    profile: {
      name: '',
      avatarId: 'turtle',
      ageRange: '4-5',
    },
    activeIslandId: 'pulau-1',
    completedLessons: {},
    mastery: {
      good: [],
      practice: [],
    },
    unlockedStickers: ['apel'],
    placedStickers: [{ uid: 'init-apel', id: 'apel', x: 24, y: 66 }],
    screenTimeLimit: 15,
    lastOfflineTip: ISLANDS[0].lessons[0].offlineTip,
    soundEnabled: true,
  };
}

export function loadLocalState(): AppState {
  if (typeof window === 'undefined') return createDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const base = createDefaultState();
    const inferredProfileSet =
      typeof parsed.profileSet === 'boolean'
        ? parsed.profileSet
        : Boolean(parsed.profile?.name && parsed.profile.name.trim() && parsed.profile.name !== 'Penjelajah');
    return {
      ...base,
      ...parsed,
      profileSet: inferredProfileSet,
      profile: { ...base.profile, ...(parsed.profile || {}) },
      mastery: {
        good: parsed.mastery?.good || [],
        practice: parsed.mastery?.practice || [],
      },
      completedLessons: parsed.completedLessons || {},
      unlockedStickers: parsed.unlockedStickers?.length ? parsed.unlockedStickers : base.unlockedStickers,
      placedStickers: parsed.placedStickers || base.placedStickers,
    };
  } catch {
    return createDefaultState();
  }
}

export function saveLocalState(state: AppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function clearLocalState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000';

export async function checkApiHealth(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1400);
    const res = await fetch(`${API_BASE}/api/v1/health`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

export async function syncProfileToApi(profile: ChildProfile): Promise<string | undefined> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: profile.name || 'Penjelajah',
        age_range: profile.ageRange,
      }),
    });
    if (!res.ok) return undefined;
    const data = (await res.json()) as { id?: string };
    return data.id;
  } catch {
    return undefined;
  }
}

export async function syncSessionToApi(
  remoteId: string | undefined,
  payload: {
    lesson_id: string;
    reward_sticker?: string;
    offline_tip?: string;
    attempts: SymbolAttemptLog[];
  }
): Promise<void> {
  if (!remoteId) return;
  try {
    await fetch(`${API_BASE}/api/v1/profiles/${remoteId}/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Offline-first: local state already saved
  }
}
