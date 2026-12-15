import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Brain,
  Cpu,
  MessageSquareText,
  PhoneOff,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type {
  AppSettings,
  CallTranscriptEntry,
  KurisuEmotion,
  MemoryFragment,
  SupportedLanguage,
  WindowMode,
} from '../types/amadeus';
import type { VoiceTelemetryFrame } from '../audio/voicePlayer';
import { getUiText } from '../i18n/uiText';
import { DivergenceMeter } from './DivergenceMeter';
import { KurisuViewport } from './KurisuViewport';
import { SubtitlePanel } from './SubtitlePanel';
import { InputConsole } from './InputConsole';
import { amadeusSfx } from '../audio/amadeusSfx';

interface LiveCallStageProps {
  settings: AppSettings;
  windowMode: WindowMode;
  callDurationSec: number;
  emotion: KurisuEmotion;
  currentDisplayText: string;
  currentJpSpeech: string;
  divergenceTriggerKey: number;
  transcript: CallTranscriptEntry[];
  memories: MemoryFragment[];
  voiceFrame: VoiceTelemetryFrame;
  isThinking: boolean;
  isRecording: boolean;
  isTranscribing: boolean;
  micLevel: number;
  interimTranscript: string;
  micError: string | null;
  hasReplayableAudio: boolean;
  onEndCall: () => void;
  onSendMessage: (text: string) => void;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onChangeInputLang: (lang: SupportedLanguage) => void;
  onChangeOutputLang: (lang: SupportedLanguage) => void;
  onToggleDualSubtitles: () => void;
  onReplayVoice: (jpText?: string, emotion?: KurisuEmotion) => void;
  onStopVoice: () => void;
  onOpenSettings: (tab?: 'llm' | 'tts' | 'langAsr' | 'visuals' | 'account') => void;
  onAddMemory: (content: string) => void;
  onDeleteMemory: (id: string) => void;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const LiveCallStage: React.FC<LiveCallStageProps> = ({
  settings,
  windowMode,
  callDurationSec,
  emotion,
  currentDisplayText,
  currentJpSpeech,
  divergenceTriggerKey,
  transcript,
  memories,
  voiceFrame,
  isThinking,
  isRecording,
  isTranscribing,
  micLevel,
  interimTranscript,
  micError,
  hasReplayableAudio,
  onEndCall,
  onSendMessage,
  onStartRecording,
  onStopRecording,
  onChangeInputLang,
  onChangeOutputLang,
  onToggleDualSubtitles,
  onReplayVoice,
  onStopVoice,
  onOpenSettings,
  onAddMemory,
  onDeleteMemory,
}) => {
  const t = getUiText(settings.outputLang).liveCall;
  const [dockTab, setDockTab] = useState<'transcript' | 'memories' | 'diagnostics'>('transcript');
  const [newMem, setNewMem] = useState('');
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript.length]);

  // Live FFT Canvas for Neural Diagnostics tab in Desktop Mode
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || dockTab !== 'diagnostics') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle grid
    ctx.strokeStyle = 'rgba(232, 168, 56, 0.12)';
    ctx.lineWidth = 1;
    for (let y = 24; y < h; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const bars = voiceFrame.bars;
    const barW = Math.max(4, Math.floor((w - 16) / bars.length) - 3);
    bars.forEach((val, idx) => {
      const barH = Math.max(4, Math.round(val * (h - 18)));
      const x = 8 + idx * (barW + 3);
      const y = h - barH - 6;
      const grad = ctx.createLinearGradient(0, y, 0, h);
      grad.addColorStop(0, '#F4CC7A');
      grad.addColorStop(0.45, '#E8A838');
      grad.addColorStop(1, '#B8292F');
      ctx.fillStyle = voiceFrame.isPlaying ? grad : 'rgba(158, 146, 136, 0.25)';
      ctx.fillRect(x, y, barW, barH);
    });
  }, [voiceFrame, dockTab]);

  const showSideDock = windowMode === 'desktop';

  return (
    <div
      className="amadeus-hex-backdrop relative flex h-full w-full overflow-hidden"
      data-testid="live-call-stage"
    >
      {/* PRIMARY COLUMN: Kurisu Live Call Stage */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Call HUD Bar */}
        <div className="relative z-30 flex shrink-0 items-center justify-between gap-2 border-b border-[rgba(232,168,56,0.2)] bg-[#0d0808]/90 px-3 py-2">
          <div className="flex items-center gap-2 overflow-hidden">
            <span className="inline-flex items-center gap-1.5 rounded-sm bg-[rgba(54,179,143,0.16)] px-2 py-0.5 font-display text-[10px] font-bold tracking-[0.16em] text-[#36B38F]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#36B38F] animate-pulse-led" />
              {t.connected}
            </span>
            <span className="font-mono text-xs font-semibold tabular-nums text-[#F4CC7A]">
              {formatTimer(callDurationSec)}
            </span>

            <button
              type="button"
              onClick={() => {
                amadeusSfx.playClick();
                onOpenSettings('llm');
              }}
              className="hidden items-center gap-1 truncate rounded border border-[rgba(232,168,56,0.22)] bg-[rgba(232,168,56,0.06)] px-2 py-0.5 font-mono text-[10px] text-[#d6c9bc] transition hover:border-[#E8A838] sm:inline-flex"
            >
              <Cpu size={10} className="text-[#E8A838]" />
              <span className="max-w-[140px] truncate">{settings.llm.model}</span>
              <span className="text-[#9E9288]">·</span>
              <span className="text-[#F4CC7A]">{settings.tts.engine}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {settings.ui.showDivergenceMeter && (
              <div className="shrink-0">
                <DivergenceMeter
                  value="1.048596"
                  triggerKey={divergenceTriggerKey}
                  size="sm"
                />
              </div>
            )}

            <button
              type="button"
              data-testid="end-call-btn"
              onClick={() => {
                amadeusSfx.playHangup();
                onEndCall();
              }}
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#E03C42]/90 bg-[#B8292F] px-2.5 py-1 font-display text-[10px] font-bold tracking-[0.16em] text-white shadow-[0_0_14px_rgba(184,41,47,0.45)] transition hover:brightness-115"
            >
              <PhoneOff size={12} />
              <span>{t.endCall}</span>
            </button>
          </div>
        </div>

        {/* Kurisu Portrait Viewport */}
        <KurisuViewport
          emotion={emotion}
          voiceAmplitude={voiceFrame.amplitude}
          isSpeaking={voiceFrame.isPlaying}
          isThinking={isThinking}
          crtScanlines={settings.ui.crtScanlines}
          customSprites={settings.customSprites}
          visual={settings.visual}
        />

        {/* Visual-Novel Subtitle Panel */}
        <SubtitlePanel
          lang={settings.outputLang}
          emotion={emotion}
          displayText={currentDisplayText}
          jpSpeech={currentJpSpeech}
          dualSubtitles={settings.dualSubtitles}
          isThinking={isThinking}
          isSpeaking={voiceFrame.isPlaying}
          hasReplayableAudio={hasReplayableAudio}
          waveformBars={voiceFrame.bars}
          onToggleDualSubtitles={onToggleDualSubtitles}
          onReplayVoice={() => onReplayVoice()}
          onStopVoice={onStopVoice}
        />

        {/* Input Console */}
        <InputConsole
          inputLang={settings.inputLang}
          outputLang={settings.outputLang}
          disabled={isThinking}
          isRecording={isRecording}
          isTranscribing={isTranscribing}
          micLevel={micLevel}
          interimTranscript={interimTranscript}
          micError={micError}
          onChangeInputLang={onChangeInputLang}
          onChangeOutputLang={onChangeOutputLang}
          onSendMessage={onSendMessage}
          onStartRecording={onStartRecording}
          onStopRecording={onStopRecording}
          onOpenVoiceSettings={() => onOpenSettings('tts')}
        />
      </div>

      {/* EXPANDED DESKTOP TELEMETRY DOCK */}
      {showSideDock && (
        <aside
          className="hidden w-[395px] shrink-0 flex-col border-l border-[rgba(232,168,56,0.22)] bg-[#0c0808]/95 md:flex"
          data-testid="desktop-telemetry-dock"
        >
          {/* Dock Tabs */}
          <div className="flex border-b border-[rgba(232,168,56,0.2)] bg-[#110b0a]">
            <button
              type="button"
              onClick={() => {
                amadeusSfx.playClick();
                setDockTab('transcript');
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 py-2.5 font-display text-[10px] font-bold tracking-[0.14em] transition ${
                dockTab === 'transcript'
                  ? 'border-b-2 border-[#E8A838] bg-[rgba(232,168,56,0.08)] text-[#F4CC7A]'
                  : 'text-[#9E9288] hover:text-[#F0EBE5]'
              }`}
            >
              <MessageSquareText size={13} />
              <span>{t.tabTranscript}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                amadeusSfx.playClick();
                setDockTab('memories');
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 py-2.5 font-display text-[10px] font-bold tracking-[0.14em] transition ${
                dockTab === 'memories'
                  ? 'border-b-2 border-[#E8A838] bg-[rgba(232,168,56,0.08)] text-[#F4CC7A]'
                  : 'text-[#9E9288] hover:text-[#F0EBE5]'
              }`}
            >
              <Brain size={13} />
              <span>
                {t.tabMemories} ({memories.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                amadeusSfx.playClick();
                setDockTab('diagnostics');
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 py-2.5 font-display text-[10px] font-bold tracking-[0.14em] transition ${
                dockTab === 'diagnostics'
                  ? 'border-b-2 border-[#E8A838] bg-[rgba(232,168,56,0.08)] text-[#F4CC7A]'
                  : 'text-[#9E9288] hover:text-[#F0EBE5]'
              }`}
            >
              <Activity size={13} />
              <span>{t.tabDiagnostics}</span>
            </button>
          </div>

          {/* Tab Body */}
          <div className="flex-1 overflow-y-auto p-3">
            {dockTab === 'transcript' && (
              <div className="space-y-2.5">
                {transcript.length === 0 ? (
                  <p className="rounded border border-dashed border-[rgba(232,168,56,0.18)] p-4 text-xs leading-relaxed text-[#9E9288]">
                    {t.emptyTranscript}
                  </p>
                ) : (
                  transcript.map((entry) => (
                    <div
                      key={entry.id}
                      className={`rounded-sm border p-2.5 text-xs ${
                        entry.role === 'assistant'
                          ? 'border-[rgba(232,168,56,0.24)] bg-[rgba(24,16,14,0.88)]'
                          : 'border-[rgba(54,179,143,0.25)] bg-[rgba(15,24,22,0.72)]'
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between">
                        <span
                          className={`font-display text-[10px] font-bold tracking-wider ${
                            entry.role === 'assistant' ? 'text-[#F4CC7A]' : 'text-[#36B38F]'
                          }`}
                        >
                          {entry.role === 'assistant' ? '[紅莉栖]' : 'OKABE'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {entry.role === 'assistant' && entry.jpSpeech && (
                            <button
                              type="button"
                              onClick={() => onReplayVoice(entry.jpSpeech, entry.emotion)}
                              title={t.replayVoice}
                              className="rounded border border-[rgba(232,168,56,0.24)] p-0.5 text-[#F4CC7A] hover:border-[#E8A838]"
                            >
                              <RotateCcw size={10} />
                            </button>
                          )}
                          <span className="font-mono text-[9px] text-[#9E9288]">
                            {new Date(entry.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            })}
                          </span>
                        </div>
                      </div>
                      <p className="font-dialogue leading-relaxed text-[#F0EBE5]">
                        {entry.displayText}
                      </p>
                      {entry.role === 'assistant' &&
                        entry.jpSpeech &&
                        entry.jpSpeech !== entry.displayText && (
                          <p className="mt-1 border-t border-white/5 pt-1 font-dialogue text-[11px] text-[#F4CC7A]/80">
                            {entry.jpSpeech}
                          </p>
                        )}
                    </div>
                  ))
                )}
                <div ref={transcriptEndRef} />
              </div>
            )}

            {dockTab === 'memories' && (
              <div className="space-y-3">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newMem.trim()) return;
                    amadeusSfx.playClick();
                    onAddMemory(newMem.trim());
                    setNewMem('');
                  }}
                  className="flex gap-1.5"
                >
                  <input
                    type="text"
                    value={newMem}
                    onChange={(e) => setNewMem(e.target.value)}
                    placeholder={t.quickAddMemory}
                    className="min-w-0 flex-1 rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-1.5 text-xs text-[#F0EBE5] placeholder-[#726760] focus:border-[#E8A838] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-sm border border-[#E8A838]/70 bg-[rgba(232,168,56,0.16)] px-2.5 py-1.5 text-xs font-semibold text-[#F4CC7A] hover:bg-[rgba(232,168,56,0.26)]"
                  >
                    <Plus size={13} />
                    <span>{t.saveMemoryBtn}</span>
                  </button>
                </form>

                <div className="space-y-2">
                  {memories.map((mem) => (
                    <div
                      key={mem.id}
                      className="flex items-start justify-between gap-2 rounded-sm border border-[rgba(232,168,56,0.18)] bg-[#140e0c] p-2.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-dialogue leading-snug text-[#F0EBE5]">{mem.content}</p>
                        <span className="mt-1 inline-block font-mono text-[9px] text-[#9E9288]">
                          {mem.source.toUpperCase()} · {new Date(mem.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteMemory(mem.id)}
                        className="text-[#9E9288] transition hover:text-[#E03C42]"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {dockTab === 'diagnostics' && (
              <div className="space-y-3">
                <div className="rounded-sm border border-[rgba(232,168,56,0.22)] bg-[#110b0a] p-3">
                  <div className="mb-2 flex items-center justify-between font-display text-[10px] tracking-[0.16em] text-[#F4CC7A]">
                    <span>{t.diagnosticsFft}</span>
                    <span className="font-mono text-[#36B38F]">
                      RMS {(voiceFrame.amplitude * 100).toFixed(0)}%
                    </span>
                  </div>
                  <canvas
                    ref={canvasRef}
                    width={336}
                    height={96}
                    className="w-full rounded-sm border border-[rgba(232,168,56,0.16)] bg-[#070505]"
                  />
                </div>

                <div className="space-y-2 rounded-sm border border-[rgba(232,168,56,0.2)] bg-[#110b0a] p-3 font-mono text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#9E9288]">{t.diagnosticsEmotion}</span>
                    <span className="text-[#F4CC7A]">{t.emotions[emotion]}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9E9288]">{t.diagnosticsProvider}</span>
                    <span className="text-[#F0EBE5]">
                      {settings.llm.provider} / {settings.llm.model}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9E9288]">{t.diagnosticsTts}</span>
                    <span className="text-[#36B38F]">ja-JP 🔒 · {settings.tts.engine}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9E9288]">{t.diagnosticsAsr}</span>
                    <span className="text-[#F0EBE5]">
                      {settings.asr.provider} ({settings.inputLang})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9E9288]">{t.diagnosticsRig}</span>
                    <span className="text-[#F4CC7A]">
                      {settings.visual?.renderMode ?? 'live2d-lite'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
};
