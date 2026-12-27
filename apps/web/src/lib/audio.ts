'use client';

import { EdTechAudioClient, type SpeakOptions } from '@edtech/client-kit/audio';

export type { SpeakOptions };

export interface VoiceProfileInput {
  gender?: 'boy' | 'girl';
  ageRange?: '3-4' | '4-5' | '5-6' | '6-7';
}

/**
 * Unified Neural TTS audio client routed through `edtech-audio-service` (:8788).
 * Strictly uses 2 consistent teacher voices across every screen, card, sticker, and story:
 * - `girl` -> Bu Guru (female Neural TTS)
 * - `boy`  -> Pak Guru (male Neural TTS)
 */
export const sound = new EdTechAudioClient({
  appSlug: 'islandofword',
  ttsEndpoint: '/api/v1/tts',
  fetchTimeoutMs: 16_000,
  interactiveWaitTimeoutMs: 13_500,
});
