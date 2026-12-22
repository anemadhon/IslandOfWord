// Offline-first state persistence + full REST sync with Rust Axum API
// and federated shared child profiles / TV QR device pairing (edtech-identity-service :8786)
import { ISLANDS, StoryBook } from './curriculum';

export const STORAGE_KEY = 'island_of_word_state_v1';

export type ChildGender = 'boy' | 'girl';
export type UiLocale = 'id' | 'en';
export type AudioMode = 'id' | 'en' | 'bilingual';

export interface ChildProfile {
  remoteId?: string;
  name: string;
  avatarId: string;
  ageRange: '3-4' | '4-5' | '5-6' | '6-7';
  gender: ChildGender;
  uiLocale?: UiLocale;
  audioMode?: AudioMode;
}

export interface PlacedSticker {
  uid: string;
  id: string;
  x: number; // percentage 8..92
  y: number; // percentage 24..88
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

export interface ApiMasterySummary {
  mastered: string[];
  needs_practice: string[];
}

export interface ApiProfileResponse {
  id: string;
  name: string;
  avatar_id: string;
  age_range: ChildProfile['ageRange'];
  age_years?: number;
  gender?: ChildGender | string;
  ui_locale?: UiLocale | string;
  audio_mode?: AudioMode | string;
  profile_completed?: boolean;
  active_island: string;
  screen_time_limit_min: number;
  completed_lessons: Record<string, number>;
  unlocked_stickers: string[];
  placed_stickers: PlacedSticker[];
  last_offline_tip: string;
  mastery: ApiMasterySummary;
}

export interface ApiSubmitSessionResponse {
  lesson_id: string;
  stars: number;
  completed_lessons: Record<string, number>;
  unlocked_stickers: string[];
  mastery: ApiMasterySummary;
}

export interface ApiParentReportResponse {
  child_id: string;
  name: string;
  age_range: string;
  gender?: string;
  completed_count: number;
  total_stars: number;
  unlocked_stickers_count: number;
  screen_time_limit_min: number;
  mastery: ApiMasterySummary;
  offline_tip: string;
}

export interface DeviceCodeData {
  device_code: string;
  user_code: string;
  verification_uri: string;
  verification_uri_complete: string;
  expires_in: number;
  interval_seconds: number;
}

export interface DeviceApproveResponse {
  approved: boolean;
  device_name: string;
}

export interface DeviceTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  parent: {
    id: string;
    email: string;
    preferred_locale: string;
  };
}

export function normalizeGender(raw?: string): ChildGender {
  return raw?.toLowerCase() === 'boy' ? 'boy' : 'girl';
}

export function createDefaultState(): AppState {
  return {
    onboarded: false,
    profileSet: false,
    profile: {
      name: '',
      avatarId: 'turtle',
      ageRange: '4-5',
      gender: 'girl',
      uiLocale: 'id',
      audioMode: 'id',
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
        : Boolean(
            parsed.profile?.name &&
              parsed.profile.name.trim() &&
              parsed.profile.name !== 'Penjelajah'
          );
    return {
      ...base,
      ...parsed,
      profileSet: inferredProfileSet,
      profile: {
        ...base.profile,
        ...(parsed.profile || {}),
        gender: normalizeGender(parsed.profile?.gender),
      },
      mastery: {
        good: parsed.mastery?.good || [],
        practice: parsed.mastery?.practice || [],
      },
      completedLessons: parsed.completedLessons || {},
      unlockedStickers: parsed.unlockedStickers?.length
        ? parsed.unlockedStickers
        : base.unlockedStickers,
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

export function apiProfileToAppState(remote: ApiProfileResponse, current: AppState): AppState {
  const completedLessons: Record<string, { stars: number }> = {};
  for (const [lessonId, stars] of Object.entries(remote.completed_lessons || {})) {
    completedLessons[lessonId] = { stars };
  }
  const validRange = (['3-4', '4-5', '5-6', '6-7'] as const).includes(
    remote.age_range as ChildProfile['ageRange']
  )
    ? (remote.age_range as ChildProfile['ageRange'])
    : '4-5';

  return {
    ...current,
    onboarded: true,
    profileSet: true,
    profile: {
      remoteId: remote.id,
      name: remote.name,
      avatarId: remote.avatar_id || 'turtle',
      ageRange: validRange,
      gender: normalizeGender(remote.gender),
      uiLocale: remote.ui_locale === 'en' ? 'en' : 'id',
      audioMode:
        remote.audio_mode === 'en' || remote.audio_mode === 'bilingual'
          ? remote.audio_mode
          : 'id',
    },
    activeIslandId: remote.active_island || 'pulau-1',
    screenTimeLimit: remote.screen_time_limit_min || 15,
    completedLessons,
    unlockedStickers: remote.unlocked_stickers?.length ? remote.unlocked_stickers : ['apel'],
    placedStickers: remote.placed_stickers || [],
    mastery: {
      good: remote.mastery?.mastered || [],
      practice: remote.mastery?.needs_practice || [],
    },
    lastOfflineTip: remote.last_offline_tip || current.lastOfflineTip,
  };
}

// Relative origin by default so browser requests flow through Next.js rewrites
// (/api/v1/* -> BACKEND_INTERNAL_URL, /api/v1/auth/device/* -> IDENTITY_SERVICE_URL),
// keeping Mobile/Tablet/Android TV LAN access seamless.
const API_BASE = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');

export async function checkApiHealth(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1600);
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

export async function fetchStoriesFromApi(): Promise<StoryBook[] | null> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/curriculum/stories`, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data) && data.length > 0 ? (data as StoryBook[]) : null;
  } catch {
    return null;
  }
}

export async function fetchProfilesFromApi(): Promise<ApiProfileResponse[]> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/profiles`, { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? (data as ApiProfileResponse[]) : [];
  } catch {
    return [];
  }
}

export async function fetchProfileFromApi(childId: string): Promise<ApiProfileResponse | null> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/profiles/${childId}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as ApiProfileResponse;
  } catch {
    return null;
  }
}

export async function createProfileInApi(
  profile: ChildProfile
): Promise<ApiProfileResponse | null> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: profile.name || 'Penjelajah',
        avatar_id: profile.avatarId || 'turtle',
        age_range: profile.ageRange,
        gender: normalizeGender(profile.gender),
        ui_locale: profile.uiLocale || 'id',
        audio_mode: profile.audioMode || 'id',
      }),
    });
    if (!res.ok) return null;
    return (await res.json()) as ApiProfileResponse;
  } catch {
    return null;
  }
}

export async function updateProfileInApi(
  childId: string,
  patch: {
    name?: string;
    avatar_id?: string;
    age_range?: string;
    gender?: ChildGender;
    ui_locale?: UiLocale;
    audio_mode?: AudioMode;
    active_island?: string;
    screen_time_limit_min?: number;
  }
): Promise<ApiProfileResponse | null> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/profiles/${childId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (!res.ok) return null;
    return (await res.json()) as ApiProfileResponse;
  } catch {
    return null;
  }
}

export async function submitSessionToApi(
  remoteId: string | undefined,
  payload: {
    lesson_id: string;
    reward_sticker?: string;
    offline_tip?: string;
    attempts: SymbolAttemptLog[];
  }
): Promise<ApiSubmitSessionResponse | null> {
  if (!remoteId) return null;
  try {
    const res = await fetch(`${API_BASE}/api/v1/profiles/${remoteId}/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    return (await res.json()) as ApiSubmitSessionResponse;
  } catch {
    return null;
  }
}

export async function unlockStickerInApi(
  remoteId: string | undefined,
  stickerId: string
): Promise<void> {
  if (!remoteId) return;
  try {
    await fetch(`${API_BASE}/api/v1/profiles/${remoteId}/stickers/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sticker_id: stickerId }),
    });
  } catch {
    // Offline-first fallback
  }
}

export async function savePulaukuToApi(
  remoteId: string | undefined,
  placedStickers: PlacedSticker[]
): Promise<void> {
  if (!remoteId) return;
  try {
    await fetch(`${API_BASE}/api/v1/profiles/${remoteId}/pulauku`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ placed_stickers: placedStickers }),
    });
  } catch {
    // Offline-first fallback
  }
}

export async function fetchParentReportFromApi(
  remoteId: string | undefined
): Promise<ApiParentReportResponse | null> {
  if (!remoteId) return null;
  try {
    const res = await fetch(`${API_BASE}/api/v1/profiles/${remoteId}/parent-report`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return (await res.json()) as ApiParentReportResponse;
  } catch {
    return null;
  }
}

export async function deleteProfileInApi(remoteId: string | undefined): Promise<boolean> {
  if (!remoteId) return false;
  try {
    const res = await fetch(`${API_BASE}/api/v1/profiles/${remoteId}`, { method: 'DELETE' });
    return res.ok;
  } catch {
    return false;
  }
}

/* -------------------- TV QR Device Pairing (edtech-identity-service :8786) -------------------- */

export async function requestDeviceCode(
  deviceName = 'IslandOfWord TV / Tablet',
  pairBaseUrl?: string
): Promise<DeviceCodeData> {
  const res = await fetch(`${API_BASE}/api/v1/auth/device/code`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      device_name: deviceName,
      ...(pairBaseUrl ? { pair_base_url: pairBaseUrl } : {}),
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.error?.message || `Gagal membuat kode QR TV (HTTP ${res.status})`);
  }
  return json.data as DeviceCodeData;
}

export async function approveDeviceCode(
  userCode: string,
  email: string
): Promise<DeviceApproveResponse> {
  const res = await fetch(`${API_BASE}/api/v1/auth/device/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_code: userCode, email }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.error?.message || 'Kode pairing tidak valid atau sudah kedaluwarsa');
  }
  return json.data as DeviceApproveResponse;
}

export async function pollDeviceToken(
  deviceCode: string
): Promise<{ status: 'pending' | 'approved' | 'expired'; data?: DeviceTokenResponse }> {
  const res = await fetch(`${API_BASE}/api/v1/auth/device/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ device_code: deviceCode }),
  });
  const json = await res.json().catch(() => ({}));
  if (res.ok) {
    return { status: 'approved', data: json.data as DeviceTokenResponse };
  }
  const code = json?.error?.code;
  if (code === 'AUTHORIZATION_PENDING') {
    return { status: 'pending' };
  }
  return { status: 'expired' };
}
