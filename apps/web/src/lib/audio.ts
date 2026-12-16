// SSR-safe Audio Engine: Indonesian Web Speech Narration + Warm Web Audio Synth SFX

interface SpeakOptions {
  rate?: number;
  pitch?: number;
  onEnd?: () => void;
}

class SoundManager {
  private ctx: AudioContext | null = null;
  private selectedVoice: SpeechSynthesisVoice | null = null;
  private voicesInitialized = false;
  public voiceEnabled = true;
  public sfxEnabled = true;

  private initVoices() {
    if (typeof window === 'undefined' || this.voicesInitialized) return;
    if (!('speechSynthesis' in window)) return;
    this.voicesInitialized = true;

    const load = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      this.selectedVoice =
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('id')) ||
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('ms')) ||
        voices[0] ||
        null;
    };
    load();
    window.speechSynthesis.onvoiceschanged = load;
  }

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(enabled: boolean) {
    this.voiceEnabled = enabled;
    this.sfxEnabled = enabled;
    if (!enabled) this.stopSpeech();
  }

  speak(text: string, { rate = 0.9, pitch = 1.12, onEnd }: SpeakOptions = {}) {
    if (typeof window === 'undefined') return;
    this.initVoices();

    if (!this.voiceEnabled || !('speechSynthesis' in window)) {
      if (onEnd) setTimeout(onEnd, 350);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'id-ID';
      utter.rate = rate;
      utter.pitch = pitch;
      if (this.selectedVoice) utter.voice = this.selectedVoice;

      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        onEnd?.();
      };

      if (onEnd) {
        utter.onend = done;
        utter.onerror = done;
      }
      window.speechSynthesis.speak(utter);
    } catch {
      if (onEnd) setTimeout(onEnd, 300);
    }
  }

  stopSpeech() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  private playTone(
    freq: number,
    duration = 0.16,
    type: OscillatorType = 'sine',
    volume = 0.16,
    delay = 0
  ) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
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
  }

  playTap() {
    this.playTone(540, 0.09, 'triangle', 0.13);
  }

  playPop() {
    this.playTone(460, 0.08, 'sine', 0.15, 0);
    this.playTone(720, 0.12, 'sine', 0.15, 0.05);
  }

  playSuccess() {
    // Cheerful warm C-E-G xylophone chime
    this.playTone(523.25, 0.16, 'triangle', 0.17, 0);
    this.playTone(659.25, 0.16, 'triangle', 0.17, 0.09);
    this.playTone(783.99, 0.28, 'triangle', 0.18, 0.18);
  }

  playGentleOops() {
    // Soft, non-punishing warm woodblock nudge
    this.playTone(330, 0.14, 'sine', 0.11, 0);
    this.playTone(294, 0.18, 'sine', 0.1, 0.1);
  }

  playFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.25, 'triangle', 0.18, idx * 0.11);
    });
  }

  playLullaby() {
    const notes = [523.25, 440, 392, 329.63];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.45, 'sine', 0.11, idx * 0.28);
    });
  }
}

export const sound = new SoundManager();
