'use client';

// Hybrid SSR-safe Audio Engine for IslandOfWord (Pulau Kata):
// 1. Curated Indonesian phonics clips (/audio/id/*.m4a) for instant core letter & syllable sounds
// 2. Shared Neural TTS (/api/v1/tts?app=islandofword -> edtech-audio-service :8788) with:
//    - Persistent unlocked HTMLAudioElement (prevents mobile/Safari/WebView autoplay NotAllowedError)
//    - Decoupled in-flight fetch deduplication (rapid re-clicks never trigger silent AbortError)
//    - In-memory blob cache + background prefetch queue + 7.5s interactive wait timeout
// 3. Hardened browser Web Speech API fallback (post-cancel delay, anti-GC ref, keep-alive, safety timer)
// 4. Warm Web Audio Synth SFX (awaits AudioContext.resume before playing)

export interface SpeakOptions {
  rate?: number;
  pitch?: number;
  lang?: 'id' | 'en';
  /** Skip curated clip lookup and go straight to Neural TTS (with fallback). */
  preferTts?: boolean;
  onEnd?: () => void;
}

export interface VoiceProfileInput {
  gender?: 'boy' | 'girl';
  ageRange?: '3-4' | '4-5' | '5-6' | '6-7';
}

const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
const MIN_VALID_AUDIO_BYTES = 256;
const FETCH_NETWORK_TIMEOUT_MS = 12_000;
const INTERACTIVE_WAIT_TIMEOUT_MS = 7_500;
const MAX_BLOB_CACHE_ENTRIES = 120;
const MAX_CONCURRENT_PREFETCH = 2;
const TTS_APP_SLUG = 'islandofword';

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
  'sentuh setiap kotak untuk menggabungkan huruf s dengan vokal!': 'prompt_syllables_s',
  'sentuh setiap kotak untuk menggabungkan huruf b dengan vokal!': 'prompt_syllables_b',
  'huaam... tutu sudah ngantuk nih. hebat sekali belajarnya hari ini! kita main lagi besok ya!':
    'night_sleepy',
};

class SoundManager {
  private ctx: AudioContext | null = null;
  private selectedVoiceByLang: Record<'id' | 'en', SpeechSynthesisVoice | null> = {
    id: null,
    en: null,
  };
  private voicesInitialized = false;

  private player: HTMLAudioElement | null = null;
  private audioUnlocked = false;
  private sequenceToken = 0;
  private cancelActiveWait: (() => void) | null = null;
  private activePlaybackCleanup: (() => void) | null = null;
  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private speakTimer: ReturnType<typeof setTimeout> | null = null;
  private sequenceGapTimer: ReturnType<typeof setTimeout> | null = null;

  private voiceGender: 'boy' | 'girl' = 'girl';
  private voiceSpeed: 'slow' | 'normal' = 'slow';

  private blobCache = new Map<string, string>();
  private inFlight = new Map<string, Promise<string>>();
  private prefetchQueue: Array<{ key: string; text: string; lang: 'id' | 'en' }> = [];
  private queuedKeys = new Set<string>();
  private activePrefetches = 0;
  private muteListeners = new Set<(muted: boolean) => void>();

  public voiceEnabled = true;
  public sfxEnabled = true;

  constructor() {
    if (typeof window !== 'undefined') {
      this.initVoices();
      const handleFirstGesture = () => {
        this.unlockAudio();
        if (this.audioUnlocked) {
          window.removeEventListener('pointerdown', handleFirstGesture, true);
          window.removeEventListener('keydown', handleFirstGesture, true);
        }
      };
      window.addEventListener('pointerdown', handleFirstGesture, {
        capture: true,
        passive: true,
      });
      window.addEventListener('keydown', handleFirstGesture, {
        capture: true,
        passive: true,
      });
    }
  }

  public setVoiceProfile({ gender, ageRange }: VoiceProfileInput) {
    if (gender) {
      this.voiceGender = gender === 'boy' ? 'boy' : 'girl';
    }
    if (ageRange) {
      this.voiceSpeed = ageRange === '3-4' || ageRange === '4-5' ? 'slow' : 'normal';
    }
  }

  public isMuted(): boolean {
    return !this.voiceEnabled;
  }

  public subscribeMute(listener: (muted: boolean) => void): () => void {
    this.muteListeners.add(listener);
    return () => {
      this.muteListeners.delete(listener);
    };
  }

  private ensurePlayer(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.player) {
      const audio = new Audio();
      audio.preload = 'auto';
      this.player = audio;
    }
    return this.player;
  }

  /**
   * Synchronously primes AudioContext + reusable HTMLAudioElement inside a user-gesture tick
   * so delayed async TTS playback is never blocked by mobile/Safari/WebView autoplay policies.
   */
  public unlockAudio() {
    this.ensureCtx();
    if (this.audioUnlocked) return;
    const player = this.ensurePlayer();
    if (!player || this.activePlaybackCleanup) return;

    try {
      player.muted = true;
      player.src = SILENT_WAV_DATA_URI;
      const playAttempt = player.play();
      if (playAttempt && typeof playAttempt.then === 'function') {
        playAttempt
          .then(() => {
            this.audioUnlocked = true;
            if (!this.activePlaybackCleanup && player.src === SILENT_WAV_DATA_URI) {
              player.pause();
              player.currentTime = 0;
              player.muted = false;
            }
          })
          .catch(() => {
            if (!this.activePlaybackCleanup) {
              player.muted = false;
            }
          });
      } else {
        this.audioUnlocked = true;
        player.muted = false;
      }
    } catch {
      player.muted = false;
    }
  }

  private resolveVoice(lang: 'id' | 'en' = 'id'): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return this.selectedVoiceByLang[lang];

    const matched =
      lang === 'en'
        ? voices.find((v) => v.lang?.toLowerCase().startsWith('en-us') && v.localService) ||
          voices.find((v) => v.lang?.toLowerCase().startsWith('en')) ||
          voices[0] ||
          null
        : voices.find((v) => v.lang?.toLowerCase().startsWith('id') && v.localService) ||
          voices.find((v) => v.lang?.toLowerCase().startsWith('id')) ||
          voices.find((v) => v.name?.toLowerCase().includes('damayanti')) ||
          voices.find((v) => v.lang?.toLowerCase().startsWith('ms')) ||
          voices.find((v) => v.localService) ||
          voices[0] ||
          null;

    this.selectedVoiceByLang[lang] = matched;
    return matched;
  }

  private initVoices() {
    if (typeof window === 'undefined' || this.voicesInitialized) return;
    if (!('speechSynthesis' in window)) return;
    this.voicesInitialized = true;
    this.resolveVoice('id');
    this.resolveVoice('en');
    window.speechSynthesis.addEventListener?.('voiceschanged', () => {
      this.resolveVoice('id');
      this.resolveVoice('en');
    });
  }

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  public setEnabled(enabled: boolean) {
    this.voiceEnabled = enabled;
    this.sfxEnabled = enabled;
    if (!enabled) this.stopSpeech();
    this.muteListeners.forEach((fn) => fn(!enabled));
  }

  public stopSpeech() {
    this.sequenceToken++;

    if (this.speakTimer) {
      clearTimeout(this.speakTimer);
      this.speakTimer = null;
    }

    if (this.sequenceGapTimer) {
      clearTimeout(this.sequenceGapTimer);
      this.sequenceGapTimer = null;
    }

    if (this.cancelActiveWait) {
      const cancel = this.cancelActiveWait;
      this.cancelActiveWait = null;
      cancel();
    }

    if (this.activePlaybackCleanup) {
      const cleanup = this.activePlaybackCleanup;
      this.activePlaybackCleanup = null;
      cleanup();
    } else if (this.player) {
      this.player.onended = null;
      this.player.onerror = null;
      try {
        this.player.pause();
        this.player.currentTime = 0;
      } catch {
        // ignore seek errors on unloaded media
      }
    }

    this.activeUtterance = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  private buildTtsCacheKey(text: string, lang: 'id' | 'en'): string {
    return `${lang}|${this.voiceGender}|${this.voiceSpeed}|${text}`;
  }

  /**
   * Fetches Neural TTS MP3 via Next.js rewrite (`/api/v1/tts` -> `edtech-audio-service`).
   * Each network request owns its own timeout AbortController and is NEVER aborted by
   * `stopSpeech()`, preventing double-tap AbortError races and warming `blobCache`.
   */
  private fetchTtsBlobUrl(text: string, lang: 'id' | 'en'): Promise<string> {
    const clean = text.trim();
    const cacheKey = this.buildTtsCacheKey(clean, lang);

    const cached = this.blobCache.get(cacheKey);
    if (cached) return Promise.resolve(cached);

    const existing = this.inFlight.get(cacheKey);
    if (existing) return existing;

    const params = new URLSearchParams({
      text: clean,
      lang,
      gender: this.voiceGender,
      speed: this.voiceSpeed,
      app: TTS_APP_SLUG,
    });

    const controller = new AbortController();
    const timeoutId =
      typeof window !== 'undefined'
        ? window.setTimeout(() => controller.abort(), FETCH_NETWORK_TIMEOUT_MS)
        : null;

    const promise = fetch(`/api/v1/tts?${params.toString()}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`TTS HTTP ${res.status}`);
        const blob = await res.blob();
        if (blob.size < MIN_VALID_AUDIO_BYTES) {
          throw new Error('Empty TTS audio payload');
        }
        const url = URL.createObjectURL(blob);
        if (this.blobCache.size >= MAX_BLOB_CACHE_ENTRIES) {
          const oldestKey = this.blobCache.keys().next().value;
          if (oldestKey) {
            const oldUrl = this.blobCache.get(oldestKey);
            if (oldUrl && this.player?.src !== oldUrl) {
              URL.revokeObjectURL(oldUrl);
            }
            this.blobCache.delete(oldestKey);
          }
        }
        this.blobCache.set(cacheKey, url);
        return url;
      })
      .finally(() => {
        if (timeoutId !== null) window.clearTimeout(timeoutId);
        this.inFlight.delete(cacheKey);
      });

    this.inFlight.set(cacheKey, promise);
    return promise;
  }

  private waitForTtsBlobUrl(
    text: string,
    lang: 'id' | 'en',
    token: number
  ): Promise<string | null> {
    return new Promise((resolve, reject) => {
      let settled = false;

      const cleanup = () => {
        if (this.cancelActiveWait === onCancel) {
          this.cancelActiveWait = null;
        }
        window.clearTimeout(waitTimer);
      };

      const onCancel = () => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(null);
      };

      this.cancelActiveWait = onCancel;

      const waitTimer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error('TTS wait timeout'));
      }, INTERACTIVE_WAIT_TIMEOUT_MS);

      this.fetchTtsBlobUrl(text, lang)
        .then((url) => {
          if (settled) return;
          settled = true;
          cleanup();
          if (!this.voiceEnabled || token !== this.sequenceToken) {
            resolve(null);
          } else {
            resolve(url);
          }
        })
        .catch((err) => {
          if (settled) return;
          settled = true;
          cleanup();
          if (!this.voiceEnabled || token !== this.sequenceToken) {
            resolve(null);
          } else {
            reject(err);
          }
        });
    });
  }

  private playUrlOnPersistentPlayer(src: string, token: number): Promise<void> {
    const player = this.ensurePlayer();
    if (!player) return Promise.reject(new Error('Audio element unavailable'));

    return new Promise<void>((resolve, reject) => {
      let settled = false;

      const detach = () => {
        player.onended = null;
        player.onerror = null;
        if (this.activePlaybackCleanup === cancelCleanup) {
          this.activePlaybackCleanup = null;
        }
      };

      const finishOk = () => {
        if (settled) return;
        settled = true;
        detach();
        resolve();
      };

      const finishErr = (err: unknown) => {
        if (settled) return;
        settled = true;
        detach();
        if (token !== this.sequenceToken || !this.voiceEnabled) {
          resolve();
        } else {
          reject(err);
        }
      };

      const cancelCleanup = () => {
        player.onended = null;
        player.onerror = null;
        try {
          player.pause();
          player.currentTime = 0;
        } catch {
          // ignore seek errors
        }
        finishOk();
      };

      this.activePlaybackCleanup = cancelCleanup;

      player.pause();
      player.muted = false;
      player.volume = 1;
      player.src = src;
      try {
        player.currentTime = 0;
      } catch {
        // ignore seek errors before metadata loads
      }

      player.onended = finishOk;
      player.onerror = () => finishErr(new Error(`Audio playback error for ${src}`));

      const playPromise = player.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            this.audioUnlocked = true;
          })
          .catch((err) => {
            finishErr(err);
          });
      }
    });
  }

  /**
   * Silently preloads Neural TTS MP3 into server cache + browser RAM so upcoming story words
   * or prompts play instantly (max 2 concurrent background fetches).
   */
  public prefetchText(text: string, lang: 'id' | 'en' = 'id') {
    if (typeof window === 'undefined') return;
    const clean = text.trim();
    if (!clean) return;
    const normalized = clean.toLowerCase();
    if (lang === 'id' && PHONICS_CLIP_BY_TEXT[normalized]) return;

    const key = this.buildTtsCacheKey(clean, lang);
    if (this.blobCache.has(key) || this.inFlight.has(key) || this.queuedKeys.has(key)) {
      return;
    }

    this.queuedKeys.add(key);
    this.prefetchQueue.push({ key, text: clean, lang });
    this.pumpPrefetchQueue();
  }

  private pumpPrefetchQueue() {
    while (this.activePrefetches < MAX_CONCURRENT_PREFETCH && this.prefetchQueue.length > 0) {
      const next = this.prefetchQueue.shift();
      if (!next) break;
      this.activePrefetches++;
      this.fetchTtsBlobUrl(next.text, next.lang)
        .catch(() => {
          // Best-effort background warmup
        })
        .finally(() => {
          this.queuedKeys.delete(next.key);
          this.activePrefetches--;
          this.pumpPrefetchQueue();
        });
    }
  }

  /**
   * Plays a curated local `.m4a` clip first (instant phonics/sticker audio).
   * If the clip is missing or blocked, cascades to Neural TTS (`edtech-audio-service`),
   * and finally to browser Web Speech API.
   */
  public playClip(clipKey: string, fallbackText?: string, opts: SpeakOptions = {}) {
    if (typeof window === 'undefined') return;
    if (!this.voiceEnabled) {
      if (opts.onEnd) setTimeout(opts.onEnd, 300);
      return;
    }

    this.stopSpeech();
    const token = this.sequenceToken;

    this.playUrlOnPersistentPlayer(`/audio/id/${clipKey}.m4a`, token)
      .then(() => {
        if (token === this.sequenceToken) {
          opts.onEnd?.();
        }
      })
      .catch(() => {
        if (token !== this.sequenceToken || !this.voiceEnabled) return;
        if (fallbackText) {
          void this.speakViaTtsThenFallback(fallbackText, opts, token);
        } else {
          opts.onEnd?.();
        }
      });
  }

  /**
   * Hybrid speech entrypoint:
   * - Core Indonesian phonics letters/syllables/cards -> instant curated `/audio/id/*.m4a`
   * - Guidance sentences, facts, child names, stories, bilingual -> shared Neural TTS
   *   (`edtech-audio-service`) with guaranteed fallback to local clip / Web Speech API.
   */
  public speak(text: string, opts: SpeakOptions = {}) {
    if (typeof window === 'undefined') return;
    const clean = text.trim();
    if (!clean || !this.voiceEnabled) {
      if (opts.onEnd) setTimeout(opts.onEnd, 300);
      return;
    }

    const lang = opts.lang || 'id';
    const normalized = clean.toLowerCase();

    if (!opts.preferTts && lang === 'id') {
      const phonicsClip = PHONICS_CLIP_BY_TEXT[normalized];
      if (phonicsClip) {
        this.playClip(phonicsClip, clean, opts);
        return;
      }
    }

    this.stopSpeech();
    const token = this.sequenceToken;
    void this.speakViaTtsThenFallback(clean, opts, token);
  }

  /**
   * Speaks content according to active language mode:
   * - `id`: Indonesian only (prefers local clip when `clipKey` is supplied)
   * - `en`: English Neural TTS (`lang=en`, `app=islandofword`)
   * - `bilingual`: Indonesian first, 450ms pause, then English (prefetched in background)
   */
  public speakBilingual(
    idText: string,
    enText: string,
    mode: 'id' | 'en' | 'bilingual',
    opts: SpeakOptions & { clipKey?: string } = {}
  ) {
    if (typeof window === 'undefined') return;
    if (!this.voiceEnabled) {
      if (opts.onEnd) setTimeout(opts.onEnd, 300);
      return;
    }

    const { clipKey, onEnd, ...rest } = opts;

    if (mode === 'en') {
      this.speak(enText, { ...rest, lang: 'en', preferTts: true, onEnd });
      return;
    }

    if (mode === 'id' || !enText.trim()) {
      if (clipKey) {
        this.playClip(clipKey, idText, { ...rest, lang: 'id', onEnd });
      } else {
        this.speak(idText, { ...rest, lang: 'id', onEnd });
      }
      return;
    }

    // Bilingual mode: prefetch English audio while Indonesian plays so the handoff is seamless
    this.prefetchText(enText, 'en');

    const playEnglishAfterGap = (parentToken: number) => {
      if (parentToken !== this.sequenceToken || !this.voiceEnabled) return;
      this.sequenceGapTimer = setTimeout(() => {
        this.sequenceGapTimer = null;
        if (parentToken !== this.sequenceToken || !this.voiceEnabled) return;
        void this.speakViaTtsThenFallback(
          enText.trim(),
          { ...rest, lang: 'en', preferTts: true, onEnd },
          parentToken
        );
      }, 450);
    };

    this.stopSpeech();
    const token = this.sequenceToken;

    if (clipKey) {
      this.playUrlOnPersistentPlayer(`/audio/id/${clipKey}.m4a`, token)
        .then(() => playEnglishAfterGap(token))
        .catch(() => {
          if (token !== this.sequenceToken || !this.voiceEnabled) return;
          void this.speakViaTtsThenFallback(
            idText.trim(),
            {
              ...rest,
              lang: 'id',
              onEnd: () => playEnglishAfterGap(token),
            },
            token
          );
        });
    } else {
      void this.speakViaTtsThenFallback(
        idText.trim(),
        {
          ...rest,
          lang: 'id',
          onEnd: () => playEnglishAfterGap(token),
        },
        token
      );
    }
  }

  private async speakViaTtsThenFallback(
    text: string,
    opts: SpeakOptions,
    token: number
  ): Promise<void> {
    const lang = opts.lang || 'id';
    try {
      const blobUrl = await this.waitForTtsBlobUrl(text, lang, token);
      if (!blobUrl || token !== this.sequenceToken || !this.voiceEnabled) {
        return;
      }
      await this.playUrlOnPersistentPlayer(blobUrl, token);
      if (token === this.sequenceToken) {
        opts.onEnd?.();
      }
      return;
    } catch {
      if (token !== this.sequenceToken || !this.voiceEnabled) return;
    }

    // If Neural TTS is offline, check if we have an offline canned `.m4a` clip first
    const offlineClip = lang === 'id' ? FALLBACK_CLIP_BY_TEXT[text.trim().toLowerCase()] : undefined;
    if (offlineClip) {
      try {
        await this.playUrlOnPersistentPlayer(`/audio/id/${offlineClip}.m4a`, token);
        if (token === this.sequenceToken) {
          opts.onEnd?.();
        }
        return;
      } catch {
        if (token !== this.sequenceToken || !this.voiceEnabled) return;
      }
    }

    this.speakViaWebSpeech(text, opts, token);
  }

  private speakViaWebSpeech(
    text: string,
    { rate, pitch = 1.06, lang = 'id', onEnd }: SpeakOptions = {},
    token: number
  ) {
    if (typeof window === 'undefined') return;
    this.initVoices();

    if (!this.voiceEnabled || token !== this.sequenceToken || !('speechSynthesis' in window)) {
      if (onEnd && token === this.sequenceToken) setTimeout(onEnd, 350);
      return;
    }

    try {
      const synth = window.speechSynthesis;
      if (this.speakTimer) {
        clearTimeout(this.speakTimer);
        this.speakTimer = null;
      }

      const needsCancelDelay = synth.speaking || synth.pending;
      if (needsCancelDelay) {
        synth.cancel();
      }

      const effectiveRate = rate ?? (this.voiceSpeed === 'slow' ? 0.86 : 0.94);

      const startSpeaking = () => {
        if (token !== this.sequenceToken || !this.voiceEnabled) return;
        try {
          if (synth.paused) synth.resume();

          const utter = new SpeechSynthesisUtterance(text);
          utter.lang = lang === 'en' ? 'en-US' : 'id-ID';
          utter.rate = effectiveRate;
          utter.pitch = pitch;
          utter.volume = 1;

          const voice = this.resolveVoice(lang);
          if (voice) utter.voice = voice;

          // Keep a strong reference so Chromium doesn't GC the utterance mid-speech
          this.activeUtterance = utter;

          let settled = false;
          let keepAliveTimer: number | null = null;
          let safetyTimer: number | null = null;

          const done = () => {
            if (settled) return;
            settled = true;
            if (keepAliveTimer !== null) window.clearInterval(keepAliveTimer);
            if (safetyTimer !== null) window.clearTimeout(safetyTimer);
            if (this.activeUtterance === utter) this.activeUtterance = null;
            if (this.activePlaybackCleanup === cancelCleanup) {
              this.activePlaybackCleanup = null;
            }
            if (token === this.sequenceToken) {
              onEnd?.();
            }
          };

          const cancelCleanup = () => {
            if (synth.speaking || synth.pending) {
              synth.cancel();
            }
            done();
          };

          this.activePlaybackCleanup = cancelCleanup;
          utter.onend = done;
          utter.onerror = done;

          // Guard against Chrome's ~15s speechSynthesis pause quirk on longer stories
          keepAliveTimer = window.setInterval(() => {
            if (!settled && synth.speaking) {
              synth.resume();
            }
          }, 8000);

          // Safety fallback if a browser fails to emit onend
          const estMs = Math.max(2500, Math.min(14_000, text.length * 140));
          safetyTimer = window.setTimeout(done, estMs);

          synth.speak(utter);
        } catch {
          if (onEnd && token === this.sequenceToken) setTimeout(onEnd, 300);
        }
      };

      if (needsCancelDelay) {
        // Chrome/macOS silently drops speak() called synchronously right after cancel()
        this.speakTimer = setTimeout(startSpeaking, 65);
      } else {
        startSpeaking();
      }
    } catch {
      if (onEnd && token === this.sequenceToken) setTimeout(onEnd, 300);
    }
  }

  private playTone(
    freq: number,
    duration = 0.16,
    type: OscillatorType = 'sine',
    volume = 0.18,
    delay = 0
  ) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const trigger = () => {
      try {
        const now = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
      } catch {
        // ignore audio errors
      }
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(trigger).catch(() => {});
    } else {
      trigger();
    }
  }

  public playTap() {
    this.playTone(540, 0.09, 'triangle', 0.15);
  }

  public playPop() {
    this.playTone(460, 0.08, 'sine', 0.17, 0);
    this.playTone(720, 0.12, 'sine', 0.17, 0.05);
  }

  public playSuccess() {
    // Cheerful warm C-E-G xylophone chime
    this.playTone(523.25, 0.16, 'triangle', 0.19, 0);
    this.playTone(659.25, 0.16, 'triangle', 0.19, 0.09);
    this.playTone(783.99, 0.28, 'triangle', 0.2, 0.18);
  }

  public playGentleOops() {
    // Soft, non-punishing warm woodblock nudge
    this.playTone(330, 0.14, 'sine', 0.13, 0);
    this.playTone(294, 0.18, 'sine', 0.12, 0.1);
  }

  public playFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.25, 'triangle', 0.2, idx * 0.11);
    });
  }

  public playLullaby() {
    const notes = [523.25, 440, 392, 329.63];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.45, 'sine', 0.13, idx * 0.28);
    });
  }
}

export const sound = new SoundManager();
