'use client';

/**
 * Lightweight zero-dependency Web Audio music-box / winter chimes synthesizer.
 * Starts muted until explicitly toggled by user gesture, fades gently in/out,
 * pauses automatically when the tab hides, and disposes cleanly on unmount.
 */

interface MelodyNote {
  /** MIDI note number (null = rest) */
  midi: number | null;
  /** Duration in eighth-note steps */
  steps: number;
  /** Optional soft bass accompaniment MIDI note */
  bass?: number;
}

// Gentle original 16-bar dreamy music-box winter lullaby in F major / D minor
const WINTER_CHIMES_MELODY: readonly MelodyNote[] = [
  { midi: 77, steps: 2, bass: 53 }, // F5 / F3
  { midi: 81, steps: 2 }, // A5
  { midi: 84, steps: 4 }, // C6
  { midi: 81, steps: 2, bass: 57 }, // A5 / A3
  { midi: 79, steps: 2 }, // G5
  { midi: 77, steps: 4 }, // F5

  { midi: 74, steps: 2, bass: 58 }, // D5 / Bb3
  { midi: 77, steps: 2 }, // F5
  { midi: 81, steps: 4 }, // A5
  { midi: 79, steps: 2, bass: 60 }, // G5 / C4
  { midi: 76, steps: 2 }, // E5
  { midi: 72, steps: 4 }, // C5

  { midi: 74, steps: 2, bass: 50 }, // D5 / D3
  { midi: 77, steps: 2 }, // F5
  { midi: 81, steps: 2 }, // A5
  { midi: 82, steps: 2 }, // Bb5
  { midi: 81, steps: 2, bass: 53 }, // A5 / F3
  { midi: 79, steps: 2 }, // G5
  { midi: 77, steps: 4 }, // F5

  { midi: 79, steps: 2, bass: 55 }, // G5 / G3
  { midi: 81, steps: 2 }, // A5
  { midi: 79, steps: 2, bass: 60 }, // G5 / C4
  { midi: 76, steps: 2 }, // E5
  { midi: 77, steps: 6, bass: 53 }, // F5 / F3
  { midi: null, steps: 2 },
];

const STEP_DURATION_MS = 380; // ~79 BPM gentle music-box tempo

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class AmbientMusicBoxPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private lowpass: BiquadFilterNode | null = null;
  private timerId: number | null = null;
  private noteIndex = 0;
  private playing = false;
  private pausedByVisibility = false;
  private visibilityHandler: (() => void) | null = null;

  private ensureContext(): boolean {
    if (typeof window === 'undefined') return false;
    if (this.ctx) return true;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      const ctx = new AudioCtx();
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 2600;
      lowpass.Q.value = 0.6;

      const master = ctx.createGain();
      master.gain.value = 0.0001;

      lowpass.connect(master);
      master.connect(ctx.destination);

      this.ctx = ctx;
      this.lowpass = lowpass;
      this.masterGain = master;

      this.visibilityHandler = () => {
        if (!this.ctx || !this.masterGain) return;
        if (document.hidden && this.playing) {
          this.pausedByVisibility = true;
          this.clearTimer();
          this.fadeMaster(0.0001, 0.12);
        } else if (!document.hidden && this.playing && this.pausedByVisibility) {
          this.pausedByVisibility = false;
          void this.ctx.resume().catch(() => undefined);
          this.fadeMaster(0.22, 0.28);
          this.scheduleNext(120);
        }
      };
      document.addEventListener('visibilitychange', this.visibilityHandler);
      return true;
    } catch {
      return false;
    }
  }

  private fadeMaster(target: number, seconds: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(
      Math.max(0.0001, this.masterGain.gain.value),
      now
    );
    this.masterGain.gain.linearRampToValueAtTime(target, now + seconds);
  }

  private clearTimer(): void {
    if (this.timerId !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  private triggerBell(midi: number, volume: number, decaySeconds: number): void {
    if (!this.ctx || !this.lowpass) return;
    const now = this.ctx.currentTime;
    const freq = midiToFreq(midi);

    // Pure warm fundamental sine + delicate celesta harmonic overtone
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const env1 = this.ctx.createGain();
    env1.gain.setValueAtTime(0.0001, now);
    env1.gain.linearRampToValueAtTime(volume, now + 0.016);
    env1.gain.exponentialRampToValueAtTime(0.0001, now + decaySeconds);

    const env2 = this.ctx.createGain();
    env2.gain.setValueAtTime(0.0001, now);
    env2.gain.linearRampToValueAtTime(volume * 0.16, now + 0.01);
    env2.gain.exponentialRampToValueAtTime(0.0001, now + decaySeconds * 0.45);

    osc1.connect(env1);
    env1.connect(this.lowpass);
    osc2.connect(env2);
    env2.connect(this.lowpass);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + decaySeconds + 0.05);
    osc2.stop(now + decaySeconds * 0.5 + 0.05);
  }

  private scheduleNext(delayMs: number): void {
    if (!this.playing || typeof window === 'undefined') return;
    this.clearTimer();
    this.timerId = window.setTimeout(() => {
      if (!this.playing || document.hidden) return;
      const item = WINTER_CHIMES_MELODY[this.noteIndex % WINTER_CHIMES_MELODY.length];
      this.noteIndex = (this.noteIndex + 1) % WINTER_CHIMES_MELODY.length;

      if (item.midi !== null) {
        this.triggerBell(item.midi, 0.24, Math.min(2.6, (item.steps * STEP_DURATION_MS) / 1000 + 0.95));
      }
      if (typeof item.bass === 'number') {
        this.triggerBell(item.bass, 0.13, 2.4);
      }

      this.scheduleNext(item.steps * STEP_DURATION_MS);
    }, delayMs);
  }

  public start(): boolean {
    if (!this.ensureContext() || !this.ctx) return false;
    this.playing = true;
    this.pausedByVisibility = false;
    void this.ctx.resume().catch(() => undefined);
    this.fadeMaster(0.22, 0.24);
    this.scheduleNext(40);
    return true;
  }

  public stop(): void {
    this.playing = false;
    this.pausedByVisibility = false;
    this.clearTimer();
    if (this.ctx && this.masterGain) {
      this.fadeMaster(0.0001, 0.22);
      const ctxRef = this.ctx;
      window.setTimeout(() => {
        if (!this.playing && ctxRef.state === 'running') {
          void ctxRef.suspend().catch(() => undefined);
        }
      }, 260);
    }
  }

  public dispose(): void {
    this.playing = false;
    this.clearTimer();
    if (this.visibilityHandler && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
      this.ctx = null;
      this.masterGain = null;
      this.lowpass = null;
    }
  }
}
