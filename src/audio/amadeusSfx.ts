// Pure Web Audio API procedural sound synthesizer for Amadeus [紅莉栖]
// Zero external audio dependencies; safe in Electron and headless/browser environments.

class AmadeusSfxEngine {
  private ctx: AudioContext | null = null;
  private volume = 0.65;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new Ctx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public configure(volume: number, muted: boolean): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.muted = muted;
  }

  private effectiveGain(scale = 1): number {
    if (this.muted || this.volume <= 0) return 0;
    return Math.min(0.85, this.volume * scale);
  }

  private playTone(
    freq: number,
    startOffsetSec: number,
    durationSec: number,
    type: OscillatorType,
    peakGain: number,
    endFreq?: number,
  ): void {
    const ctx = this.ensureContext();
    const gainLevel = this.effectiveGain(peakGain);
    if (!ctx || gainLevel <= 0) return;

    const now = ctx.currentTime + startOffsetSec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq > 0) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + Math.min(0.018, durationSec * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  /** Subtle tactile HUD micro-click */
  public playClick(): void {
    this.playTone(1320, 0, 0.032, 'sine', 0.14, 880);
  }

  /** Boot initialization neural swell */
  public playBootTone(): void {
    this.playTone(220, 0, 0.55, 'sine', 0.14, 330);
    this.playTone(440, 0.12, 0.65, 'triangle', 0.12, 659.25);
    this.playTone(880, 0.28, 0.72, 'sine', 0.1);
  }

  /** Golden harmonic login accepted chime */
  public playLoginAccepted(): void {
    const chord = [587.33, 739.99, 880.0, 1174.66]; // D5, F#5, A5, D6
    chord.forEach((freq, i) => {
      this.playTone(freq, i * 0.075, 0.52, 'sine', 0.22);
      this.playTone(freq * 2, i * 0.075, 0.36, 'triangle', 0.07);
    });
  }

  /** Crimson sharp access denied double buzz */
  public playLoginDenied(): void {
    this.playTone(152, 0, 0.16, 'sawtooth', 0.22, 138);
    this.playTone(160, 0, 0.16, 'square', 0.12, 144);
    this.playTone(142, 0.2, 0.24, 'sawtooth', 0.24, 118);
    this.playTone(148, 0.2, 0.24, 'square', 0.12, 122);
  }

  /** Call connected ascending handshake */
  public playConnect(): void {
    this.playTone(523.25, 0, 0.18, 'sine', 0.22);
    this.playTone(659.25, 0.09, 0.2, 'sine', 0.22);
    this.playTone(783.99, 0.18, 0.24, 'sine', 0.24);
    this.playTone(1046.5, 0.27, 0.45, 'triangle', 0.18);
  }

  /** Call hangup descending release */
  public playHangup(): void {
    this.playTone(659.25, 0, 0.16, 'sine', 0.2, 587.33);
    this.playTone(493.88, 0.14, 0.18, 'sine', 0.18, 440);
    this.playTone(329.63, 0.28, 0.32, 'triangle', 0.16, 261.63);
  }

  /**
   * Iconic Amadeus-inspired crystalline futuristic bell/marimba incoming ringtone.
   * Loops smoothly until the returned stop() handle is called.
   */
  public startRingtone(): () => void {
    let stopped = false;

    const triggerPhrase = () => {
      if (stopped) return;
      // Crystalline D-minor / A-minor futuristic motif (marimba + bell overtone)
      const notes: Array<[number, number, number]> = [
        [659.25, 0.0, 0.28], // E5
        [880.0, 0.17, 0.3], // A5
        [1046.5, 0.34, 0.32], // C6
        [1318.51, 0.52, 0.46], // E6
        [1174.66, 0.82, 0.32], // D6
        [880.0, 1.0, 0.44], // A5
        [987.77, 1.24, 0.48], // B5
      ];
      for (const [freq, offset, dur] of notes) {
        this.playTone(freq, offset, dur, 'sine', 0.22);
        this.playTone(freq * 2, offset, dur * 0.65, 'triangle', 0.065);
      }
    };

    triggerPhrase();
    const timer = window.setInterval(triggerPhrase, 2450);

    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }

  /**
   * Outgoing futuristic Amadeus dial pulse.
   * Loops until the returned stop() handle is called.
   */
  public startDialTone(): () => void {
    let stopped = false;

    const triggerPulse = () => {
      if (stopped) return;
      this.playTone(440, 0, 0.58, 'sine', 0.14);
      this.playTone(659.25, 0, 0.58, 'sine', 0.1);
      this.playTone(880, 0.05, 0.45, 'triangle', 0.045);
    };

    triggerPulse();
    const timer = window.setInterval(triggerPulse, 1850);

    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }
}

export const amadeusSfx = new AmadeusSfxEngine();
