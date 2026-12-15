import type { SupportedLanguage } from '../types/amadeus';

export interface MicRecordingResult {
  audioBase64: string;
  mimeType: string;
  durationMs: number;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] ?? '' : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to encode microphone audio.'));
    reader.readAsDataURL(blob);
  });
}

export class AmadeusMicRecorder {
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private rafId: number | null = null;
  private startedAt = 0;
  private speechDetected = false;
  private lastSpeechAt = 0;
  private isRecording = false;
  private resolveStop: ((result: MicRecordingResult | null) => void) | null = null;

  public getIsRecording(): boolean {
    return this.isRecording;
  }

  public async startAudioCapture(options: {
    vadSilenceMs: number;
    onLevel: (level: number) => void;
    onAutoStop?: (result: MicRecordingResult) => void;
  }): Promise<void> {
    if (this.isRecording) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Microphone capture is unavailable in this environment.');
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    this.stream = stream;
    this.chunks = [];
    this.startedAt = Date.now();
    this.speechDetected = false;
    this.lastSpeechAt = Date.now();

    const preferredMimes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
    const mimeType = preferredMimes.find((m) => MediaRecorder.isTypeSupported(m)) || 'audio/webm';
    const recorder = new MediaRecorder(stream, { mimeType });
    this.recorder = recorder;
    this.isRecording = true;

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        this.chunks.push(ev.data);
      }
    };

    recorder.onstop = async () => {
      const durationMs = Date.now() - this.startedAt;
      const blob = new Blob(this.chunks, { type: mimeType });
      this.cleanupStream();
      let result: MicRecordingResult | null = null;
      if (blob.size > 0) {
        const audioBase64 = await blobToBase64(blob);
        result = { audioBase64, mimeType, durationMs };
      }
      const resolver = this.resolveStop;
      this.resolveStop = null;
      if (resolver) {
        resolver(result);
      } else if (result && options.onAutoStop) {
        options.onAutoStop(result);
      }
    };

    // Real-time input meter + Silence Auto-Stop (VAD)
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      this.audioCtx = new Ctx();
      const source = this.audioCtx.createMediaStreamSource(stream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      source.connect(this.analyser);
      const data = new Uint8Array(this.analyser.fftSize);

      const monitor = () => {
        if (!this.isRecording || !this.analyser) return;
        this.analyser.getByteTimeDomainData(data);
        let sumSq = 0;
        for (let i = 0; i < data.length; i += 1) {
          const v = (data[i] - 128) / 128;
          sumSq += v * v;
        }
        const rms = Math.sqrt(sumSq / data.length);
        const level = Math.min(1, rms * 5.2);
        options.onLevel(level);

        const now = Date.now();
        if (level > 0.09) {
          this.speechDetected = true;
          this.lastSpeechAt = now;
        }

        const elapsed = now - this.startedAt;
        const silenceDur = now - this.lastSpeechAt;
        if (
          (this.speechDetected && silenceDur >= Math.max(800, options.vadSilenceMs)) ||
          elapsed >= 28000
        ) {
          this.isRecording = false;
          options.onLevel(0);
          if (this.recorder && this.recorder.state !== 'inactive') {
            this.recorder.stop();
          }
          return;
        }

        this.rafId = window.requestAnimationFrame(monitor);
      };
      this.rafId = window.requestAnimationFrame(monitor);
    }

    recorder.start(180);
  }

  public stopAudioCapture(): Promise<MicRecordingResult | null> {
    if (!this.recorder || this.recorder.state === 'inactive') {
      this.cleanupStream();
      return Promise.resolve(null);
    }
    this.isRecording = false;
    return new Promise((resolve) => {
      this.resolveStop = resolve;
      try {
        this.recorder?.stop();
      } catch {
        this.cleanupStream();
        resolve(null);
      }
    });
  }

  private cleanupStream(): void {
    this.isRecording = false;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
      this.analyser = null;
    }
    this.recorder = null;
  }
}

export class BrowserSpeechRecognizer {
  private recognition: SpeechRecognitionLike | null = null;
  private active = false;

  public isSupported(): boolean {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }

  public start(options: {
    language: SupportedLanguage;
    onInterim: (text: string) => void;
    onFinal: (text: string) => void;
    onError: (msg: string) => void;
    onEnd: () => void;
  }): void {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      options.onError('Browser Web Speech API is unavailable; switch ASR to Whisper API or Gemini Audio in Settings.');
      options.onEnd();
      return;
    }

    this.stop();
    const rec = new Ctor();
    rec.lang = options.language;
    rec.continuous = false;
    rec.interimResults = true;

    let finalTranscript = '';

    rec.onresult = (ev) => {
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
        const res = ev.results[i];
        const piece = res[0]?.transcript ?? '';
        if (res.isFinal) {
          finalTranscript += piece;
        } else {
          interim += piece;
        }
      }
      options.onInterim((finalTranscript + interim).trim());
    };

    rec.onerror = (ev) => {
      options.onError(`Web Speech ASR error: ${ev.error}`);
    };

    rec.onend = () => {
      this.active = false;
      this.recognition = null;
      if (finalTranscript.trim()) {
        options.onFinal(finalTranscript.trim());
      }
      options.onEnd();
    };

    this.recognition = rec;
    this.active = true;
    rec.start();
  }

  public stop(): void {
    if (this.recognition && this.active) {
      try {
        this.recognition.stop();
      } catch {
        // Ignore
      }
    }
    this.active = false;
  }
}

export const micRecorder = new AmadeusMicRecorder();
export const browserSpeech = new BrowserSpeechRecognizer();
