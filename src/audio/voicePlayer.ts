import type { TtsSynthesizeResponse } from '../types/amadeus';

export interface VoiceTelemetryFrame {
  isPlaying: boolean;
  amplitude: number; // 0..1 normalized RMS for lip-sync
  bars: number[]; // 24 frequency/energy bars (0..1) for HUD waveform
}

type TelemetryListener = (frame: VoiceTelemetryFrame) => void;

const BAR_COUNT = 24;
const IDLE_BARS = new Array<number>(BAR_COUNT).fill(0);

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const clean = base64.replace(/^data:[^;]+;base64,/, '');
  const binaryString = window.atob(clean);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

class AmadeusVoicePlayer {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private gainNode: GainNode | null = null;
  private currentSource: AudioBufferSourceNode | null = null;
  private rafId: number | null = null;
  private simTimerId: number | null = null;
  private isPlaying = false;
  private volume = 0.92;
  private listeners = new Set<TelemetryListener>();
  private lastResult: TtsSynthesizeResponse | null = null;
  private lastText = '';
  private playSeq = 0;

  public subscribe(listener: TelemetryListener): () => void {
    this.listeners.add(listener);
    listener({ isPlaying: this.isPlaying, amplitude: 0, bars: IDLE_BARS });
    return () => {
      this.listeners.delete(listener);
    };
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    }
  }

  public hasLastAudio(): boolean {
    return Boolean(this.lastResult || this.lastText);
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  private emit(frame: VoiceTelemetryFrame): void {
    this.listeners.forEach((cb) => cb(frame));
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!this.ctx) {
      this.ctx = new Ctx();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.72;
      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.value = this.volume;
      this.gainNode.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public stop(): void {
    this.playSeq += 1;
    if (this.currentSource) {
      try {
        this.currentSource.onended = null;
        this.currentSource.stop();
        this.currentSource.disconnect();
      } catch {
        // Ignore already-stopped source
      }
      this.currentSource = null;
    }
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.simTimerId !== null) {
      window.clearInterval(this.simTimerId);
      this.simTimerId = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore headless speechSynthesis issues
      }
    }
    this.isPlaying = false;
    this.emit({ isPlaying: false, amplitude: 0, bars: IDLE_BARS });
  }

  public async replayLast(): Promise<void> {
    if (this.lastResult) {
      await this.playSynthesized(this.lastResult, this.lastText);
    } else if (this.lastText) {
      await this.playWithWebSpeechFallback(this.lastText);
    }
  }

  public async playSynthesized(
    result: TtsSynthesizeResponse,
    fallbackText?: string,
  ): Promise<void> {
    this.stop();
    const token = this.playSeq;
    const jpText = (result.sanitizedText || fallbackText || '').trim();
    this.lastResult = result;
    this.lastText = jpText;

    if (result.audioBase64 && result.audioBase64.length > 32 && !result.fallbackToWebSpeech) {
      try {
        const ctx = this.ensureContext();
        if (!ctx || !this.gainNode || !this.analyser) {
          throw new Error('AudioContext unavailable');
        }
        const arrayBuffer = base64ToArrayBuffer(result.audioBase64);
        const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
        if (token !== this.playSeq) return;

        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(this.gainNode);
        this.gainNode.gain.setValueAtTime(this.volume, ctx.currentTime);
        this.currentSource = source;
        this.isPlaying = true;

        const timeData = new Uint8Array(this.analyser.fftSize);
        const freqData = new Uint8Array(this.analyser.frequencyBinCount);

        const tick = () => {
          if (token !== this.playSeq || !this.isPlaying || !this.analyser) return;
          this.analyser.getByteTimeDomainData(timeData);
          this.analyser.getByteFrequencyData(freqData);

          let sumSq = 0;
          for (let i = 0; i < timeData.length; i += 1) {
            const norm = (timeData[i] - 128) / 128;
            sumSq += norm * norm;
          }
          const rms = Math.sqrt(sumSq / timeData.length);
          const amplitude = Math.min(1, rms * 3.4);

          const bars: number[] = new Array<number>(BAR_COUNT);
          const step = Math.max(1, Math.floor((freqData.length * 0.72) / BAR_COUNT));
          for (let b = 0; b < BAR_COUNT; b += 1) {
            const raw = freqData[Math.min(freqData.length - 1, b * step)] ?? 0;
            bars[b] = Math.min(1, raw / 215);
          }

          this.emit({ isPlaying: true, amplitude, bars });
          this.rafId = window.requestAnimationFrame(tick);
        };

        await new Promise<void>((resolve) => {
          source.onended = () => {
            if (token === this.playSeq) {
              this.isPlaying = false;
              this.currentSource = null;
              if (this.rafId !== null) {
                window.cancelAnimationFrame(this.rafId);
                this.rafId = null;
              }
              this.emit({ isPlaying: false, amplitude: 0, bars: IDLE_BARS });
            }
            resolve();
          };
          source.start(0);
          this.rafId = window.requestAnimationFrame(tick);
        });
        return;
      } catch {
        // Decode error or offline audio — seamlessly drop into Japanese Web Speech fallback
      }
    }

    if (token === this.playSeq && jpText) {
      await this.playWithWebSpeechFallback(jpText);
    }
  }

  /**
   * Offline fallback locked strictly to Japanese (`ja-JP`) speechSynthesis with a
   * smooth rhythmic lip-sync envelope so Kurisu's mouth and waveform remain alive.
   */
  public async playWithWebSpeechFallback(japaneseText: string): Promise<void> {
    this.stop();
    const token = this.playSeq;
    const text = japaneseText.trim();
    if (!text) return;
    this.lastText = text;

    const startSimEnvelope = (durationCapMs: number) => {
      let elapsed = 0;
      this.isPlaying = true;
      this.simTimerId = window.setInterval(() => {
        if (token !== this.playSeq) return;
        elapsed += 45;
        // Natural Japanese syllable cadence wave
        const t = elapsed / 1000;
        const envelope =
          Math.max(
            0,
            0.35 + 0.42 * Math.sin(t * 16.5) * Math.cos(t * 5.2) + 0.18 * Math.sin(t * 27.0),
          ) * (Math.sin(t * 3.1) > -0.78 ? 1 : 0.12);
        const amplitude = Math.max(0, Math.min(0.95, envelope));
        const bars = Array.from({ length: BAR_COUNT }, (_, idx) => {
          const centerDist = Math.abs(idx - BAR_COUNT / 2) / (BAR_COUNT / 2);
          const wave = Math.abs(Math.sin(t * 11 + idx * 0.65));
          return Math.max(0.04, Math.min(1, amplitude * (1.15 - centerDist * 0.65) * (0.45 + wave * 0.65)));
        });
        this.emit({ isPlaying: true, amplitude, bars });
        if (elapsed >= durationCapMs) {
          this.stop();
        }
      }, 45);
    };

    const estimatedMs = Math.max(1500, Math.min(12000, text.length * 145));

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      startSimEnvelope(estimatedMs);
      return;
    }

    await new Promise<void>((resolve) => {
      try {
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'ja-JP';
        utter.rate = 1.04;
        utter.pitch = 1.08;
        utter.volume = this.volume;

        const voices = window.speechSynthesis.getVoices();
        const jaVoice =
          voices.find((v) => v.lang.toLowerCase().startsWith('ja') && /nanami|haruka|ayumi|kyoko|female|google/i.test(v.name)) ||
          voices.find((v) => v.lang.toLowerCase().startsWith('ja'));
        if (jaVoice) {
          utter.voice = jaVoice;
        }

        let finished = false;
        const done = () => {
          if (finished) return;
          finished = true;
          if (token === this.playSeq) {
            if (this.simTimerId !== null) {
              window.clearInterval(this.simTimerId);
              this.simTimerId = null;
            }
            this.isPlaying = false;
            this.emit({ isPlaying: false, amplitude: 0, bars: IDLE_BARS });
          }
          resolve();
        };

        utter.onstart = () => {
          if (token === this.playSeq && this.simTimerId === null) {
            startSimEnvelope(estimatedMs + 4000);
          }
        };
        utter.onend = done;
        utter.onerror = done;

        window.speechSynthesis.speak(utter);
        // Safety start in case browser doesn't fire onstart promptly
        window.setTimeout(() => {
          if (!finished && token === this.playSeq && this.simTimerId === null) {
            startSimEnvelope(estimatedMs);
          }
        }, 160);
      } catch {
        startSimEnvelope(estimatedMs);
        resolve();
      }
    });
  }
}

export const voicePlayer = new AmadeusVoicePlayer();
