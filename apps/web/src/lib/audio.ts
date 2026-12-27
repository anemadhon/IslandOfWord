'use client';

import { EdTechAudioClient, type SpeakOptions } from '@edtech/client-kit/audio';

export type { SpeakOptions };

export interface VoiceProfileInput {
  gender?: 'boy' | 'girl';
  ageRange?: '3-4' | '4-5' | '5-6' | '6-7';
}

/**
 * Curated phonics & anchor-card clips kept local for 0ms exact phonetic playback.
 * Dynamic guidance sentences, child greetings, "Sekalian Belajar" facts, and Story Book
 * narrations are routed through shared Neural TTS (`edtech-audio-service`).
 */
const PHONICS_CLIP_BY_TEXT: Record<string, string> = {
  'a! apel!': 'card_a',
  'i! ikan!': 'card_i',
  'u! ular!': 'card_u',
  'e! ember!': 'card_e',
  'o! obat!': 'card_o',
  'em! mama!': 'card_m',
  'be! bola!': 'card_b',
  'pe! pisang!': 'card_p',
  'es! sapi!': 'card_s',
  'ka! kucing!': 'card_k',
  a: 'sym_a',
  i: 'sym_i',
  u: 'sym_u',
  e: 'sym_e',
  o: 'sym_o',
  m: 'sym_m',
  em: 'sym_m',
  b: 'sym_b',
  be: 'sym_b',
  p: 'sym_p',
  pe: 'sym_p',
  s: 'sym_s',
  es: 'sym_s',
  k: 'sym_k',
  ka: 'sym_k',
  sa: 'sym_sa',
  si: 'sym_si',
  su: 'sym_su',
  se: 'sym_se',
  so: 'sym_so',
  ba: 'sym_ba',
  bi: 'sym_bi',
  bu: 'sym_bu',
  bo: 'sym_bo',
  pi: 'sym_pi',
  ku: 'sym_ku',
  la: 'sym_la',
  da: 'sym_da',
  to: 'sym_to',
  ma: 'sym_ma',
  ko: 'sym_ko',
};

/** Optional local clip fallback if Neural TTS is unreachable for known canned prompts. */
const FALLBACK_CLIP_BY_TEXT: Record<string, string> = {
  'sentuh setiap huruf untuk mendengar bunyi dan benda temannya!': 'prompt_letters',
  'ketuk setiap huruf untuk mendengarkan bunyi dan benda temannya!': 'prompt_letters',
  'sentuh setiap kotak untuk menggabungkan huruf s dengan vokal!': 'prompt_syllables_s',
  'ketuk setiap kotak untuk menggabungkan huruf s dengan vokal!': 'prompt_syllables_s',
  'sentuh setiap kotak untuk menggabungkan huruf b dengan vokal!': 'prompt_syllables_b',
  'ketuk setiap kotak untuk menggabungkan huruf b dengan vokal!': 'prompt_syllables_b',
  'huaam... tutu sudah ngantuk nih. hebat sekali belajarnya hari ini! kita main lagi besok ya!':
    'night_sleepy',
};

export const sound = new EdTechAudioClient({
  appSlug: 'islandofword',
  ttsEndpoint: '/api/v1/tts',
  fetchTimeoutMs: 16_000,
  interactiveWaitTimeoutMs: 13_500,
  phonicsClips: PHONICS_CLIP_BY_TEXT,
  fallbackClips: FALLBACK_CLIP_BY_TEXT,
  clipBasePath: '/audio/id',
});
