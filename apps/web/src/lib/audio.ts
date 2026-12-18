// SSR-safe Audio Engine:
// 1. Pre-recorded Indonesian voice clips (/audio/id/*.m4a — instant & 100% reliable across browsers)
// 2. Fixed Indonesian Web Speech API fallback (handles Chrome/macOS cancel+speak & GC quirks)
// 3. Warm Web Audio Synth SFX (awaits AudioContext.resume before playing)

interface SpeakOptions {
  rate?: number;
  pitch?: number;
  onEnd?: () => void;
}

const CLIP_BY_NORMALIZED_TEXT: Record<string, string> = {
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
  'sentuh setiap huruf untuk mendengar bunyi dan benda temannya!': 'prompt_letters',
  'sentuh setiap kotak untuk menggabungkan huruf s dengan vokal!': 'prompt_syllables_s',
  'sentuh setiap kotak untuk menggabungkan huruf b dengan vokal!': 'prompt_syllables_b',
  'huaam... tutu sudah ngantuk nih. hebat sekali belajarnya hari ini! kita main lagi besok ya!':
    'night_sleepy',
};

class SoundManager {
  private ctx: AudioContext | null = null;
  private selectedVoice: SpeechSynthesisVoice | null = null;
  private voicesInitialized = false;
  private currentAudio: HTMLAudioElement | null = null;
  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private speakTimer: ReturnType<typeof setTimeout> | null = null;

  public voiceEnabled = true;
  public sfxEnabled = true;

  private resolveVoice(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return this.selectedVoice;

    this.selectedVoice =
      voices.find(
        (v) => v.lang && v.lang.toLowerCase().startsWith('id') && v.localService
      ) ||
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('id')) ||
      voices.find((v) => v.name && v.name.toLowerCase().includes('damayanti')) ||
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('ms')) ||
      voices.find((v) => v.localService) ||
      voices[0] ||
      null;

    return this.selectedVoice;
  }

  private initVoices() {
    if (typeof window === 'undefined' || this.voicesInitialized) return;
    if (!('speechSynthesis' in window)) return;
    this.voicesInitialized = true;
    this.resolveVoice();
    window.speechSynthesis.onvoiceschanged = () => {
      this.resolveVoice();
    };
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

  setEnabled(enabled: boolean) {
    this.voiceEnabled = enabled;
    this.sfxEnabled = enabled;
    if (!enabled) this.stopSpeech();
  }

  stopSpeech() {
    if (this.speakTimer) {
      clearTimeout(this.speakTimer);
      this.speakTimer = null;
    }
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch {
        // ignore
      }
      this.currentAudio = null;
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

  playClip(clipKey: string, fallbackText?: string, opts: SpeakOptions = {}) {
    if (typeof window === 'undefined') return;
    if (!this.voiceEnabled) {
      if (opts.onEnd) setTimeout(opts.onEnd, 300);
      return;
    }

    this.stopSpeech();

    const audio = new Audio(`/audio/id/${clipKey}.m4a`);
    audio.preload = 'auto';
    audio.volume = 1;
    this.currentAudio = audio;

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (this.currentAudio === audio) this.currentAudio = null;
      opts.onEnd?.();
    };

    const fallback = () => {
      if (settled) return;
      if (this.currentAudio === audio) this.currentAudio = null;
      if (fallbackText) {
        settled = true;
        this.speakViaWebSpeech(fallbackText, opts);
      } else {
        finish();
      }
    };

    audio.onended = finish;
    audio.onerror = fallback;

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        fallback();
      });
    }
  }

  speak(text: string, opts: SpeakOptions = {}) {
    if (typeof window === 'undefined') return;
    if (!this.voiceEnabled) {
      if (opts.onEnd) setTimeout(opts.onEnd, 300);
      return;
    }

    const normalized = text.trim().toLowerCase();
    const matchedClip = CLIP_BY_NORMALIZED_TEXT[normalized];
    if (matchedClip) {
      this.playClip(matchedClip, text, opts);
      return;
    }

    this.speakViaWebSpeech(text, opts);
  }

  private speakViaWebSpeech(text: string, { rate = 0.92, pitch = 1.08, onEnd }: SpeakOptions = {}) {
    if (typeof window === 'undefined') return;
    this.initVoices();

    if (!this.voiceEnabled || !('speechSynthesis' in window)) {
      if (onEnd) setTimeout(onEnd, 350);
      return;
    }

    try {
      const synth = window.speechSynthesis;
      if (this.speakTimer) {
        clearTimeout(this.speakTimer);
        this.speakTimer = null;
      }
      if (this.currentAudio) {
        this.currentAudio.pause();
        this.currentAudio = null;
      }

      const needsCancelDelay = synth.speaking || synth.pending;
      if (needsCancelDelay) {
        synth.cancel();
      }

      const startSpeaking = () => {
        try {
          if (synth.paused) synth.resume();

          const utter = new SpeechSynthesisUtterance(text);
          utter.lang = 'id-ID';
          utter.rate = rate;
          utter.pitch = pitch;
          utter.volume = 1;

          const voice = this.resolveVoice();
          if (voice) utter.voice = voice;

          // Keep a strong reference so Chromium doesn't GC the utterance mid-speech
          this.activeUtterance = utter;

          let settled = false;
          const done = () => {
            if (settled) return;
            settled = true;
            if (this.activeUtterance === utter) this.activeUtterance = null;
            onEnd?.();
          };

          utter.onend = done;
          utter.onerror = done;

          synth.speak(utter);

          // Safety fallback if a browser fails to emit onend
          if (onEnd) {
            const estMs = Math.max(2500, Math.min(12000, text.length * 120));
            setTimeout(done, estMs);
          }
        } catch {
          if (onEnd) setTimeout(onEnd, 300);
        }
      };

      if (needsCancelDelay) {
        // Chrome/macOS silently drops speak() called synchronously right after cancel()
        this.speakTimer = setTimeout(startSpeaking, 65);
      } else {
        startSpeaking();
      }
    } catch {
      if (onEnd) setTimeout(onEnd, 300);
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

  playTap() {
    this.playTone(540, 0.09, 'triangle', 0.15);
  }

  playPop() {
    this.playTone(460, 0.08, 'sine', 0.17, 0);
    this.playTone(720, 0.12, 'sine', 0.17, 0.05);
  }

  playSuccess() {
    // Cheerful warm C-E-G xylophone chime
    this.playTone(523.25, 0.16, 'triangle', 0.19, 0);
    this.playTone(659.25, 0.16, 'triangle', 0.19, 0.09);
    this.playTone(783.99, 0.28, 'triangle', 0.2, 0.18);
  }

  playGentleOops() {
    // Soft, non-punishing warm woodblock nudge
    this.playTone(330, 0.14, 'sine', 0.13, 0);
    this.playTone(294, 0.18, 'sine', 0.12, 0.1);
  }

  playFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.25, 'triangle', 0.2, idx * 0.11);
    });
  }

  playLullaby() {
    const notes = [523.25, 440, 392, 329.63];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.45, 'sine', 0.13, idx * 0.28);
    });
  }
}

export const sound = new SoundManager();
