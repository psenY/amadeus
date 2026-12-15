import React, { useEffect, useRef, useState } from 'react';
import { Lock, Mic, MicOff, Send, Volume2 } from 'lucide-react';
import type { SupportedLanguage } from '../types/amadeus';
import { getUiText } from '../i18n/uiText';
import { amadeusSfx } from '../audio/amadeusSfx';

interface InputConsoleProps {
  inputLang: SupportedLanguage;
  outputLang: SupportedLanguage;
  disabled: boolean;
  isRecording: boolean;
  isTranscribing: boolean;
  micLevel: number; // 0..1
  interimTranscript: string;
  micError: string | null;
  onChangeInputLang: (lang: SupportedLanguage) => void;
  onChangeOutputLang: (lang: SupportedLanguage) => void;
  onSendMessage: (text: string) => void;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onOpenVoiceSettings: () => void;
}

const LANGS: Array<{ code: SupportedLanguage; short: string }> = [
  { code: 'zh-CN', short: '简中' },
  { code: 'ja-JP', short: '日本語' },
  { code: 'en-US', short: 'EN' },
];

export const InputConsole: React.FC<InputConsoleProps> = ({
  inputLang,
  outputLang,
  disabled,
  isRecording,
  isTranscribing,
  micLevel,
  interimTranscript,
  micError,
  onChangeInputLang,
  onChangeOutputLang,
  onSendMessage,
  onStartRecording,
  onStopRecording,
  onOpenVoiceSettings,
}) => {
  const t = getUiText(outputLang).liveCall;
  const [draft, setDraft] = useState('');
  const spaceHoldRef = useRef(false);

  // Hold-Space-to-talk when no text input is focused
  useEffect(() => {
    const isEditable = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.code !== 'Space' || ev.repeat || disabled || isEditable(ev.target)) return;
      ev.preventDefault();
      if (!spaceHoldRef.current && !isRecording) {
        spaceHoldRef.current = true;
        onStartRecording();
      }
    };

    const onKeyUp = (ev: KeyboardEvent) => {
      if (ev.code !== 'Space') return;
      if (spaceHoldRef.current) {
        ev.preventDefault();
        spaceHoldRef.current = false;
        onStopRecording();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [disabled, isRecording, onStartRecording, onStopRecording]);

  const submitDraft = () => {
    const text = draft.trim();
    if (!text || disabled) return;
    amadeusSfx.playClick();
    setDraft('');
    onSendMessage(text);
  };

  return (
    <div
      className="relative z-30 mx-2.5 mb-2.5 shrink-0 space-y-1.5 rounded-sm border border-[rgba(232,168,56,0.22)] bg-[#110b0a]/95 p-2.5"
      data-testid="input-console"
    >
      {/* Row 1: Inline Language Switchers + Locked Japanese Voice Badge */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
        <div className="flex flex-wrap items-center gap-2">
          {/* Input Lang */}
          <div className="flex items-center gap-1">
            <span className="font-display tracking-wider text-[#9E9288]">{t.inputLangLabel}</span>
            <div className="inline-flex rounded border border-[rgba(232,168,56,0.2)] bg-[#090707] p-[1px]">
              {LANGS.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  data-testid={`input-lang-${l.code}`}
                  onClick={() => {
                    amadeusSfx.playClick();
                    onChangeInputLang(l.code);
                  }}
                  className={`rounded-sm px-1.5 py-[1px] font-semibold transition ${
                    inputLang === l.code
                      ? 'bg-[rgba(232,168,56,0.25)] text-[#F4CC7A]'
                      : 'text-[#9E9288] hover:text-[#F0EBE5]'
                  }`}
                >
                  {l.short}
                </button>
              ))}
            </div>
          </div>

          {/* Output Subtitle Lang */}
          <div className="flex items-center gap-1">
            <span className="font-display tracking-wider text-[#9E9288]">{t.outputLangLabel}</span>
            <div className="inline-flex rounded border border-[rgba(232,168,56,0.2)] bg-[#090707] p-[1px]">
              {LANGS.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  data-testid={`output-lang-${l.code}`}
                  onClick={() => {
                    amadeusSfx.playClick();
                    onChangeOutputLang(l.code);
                  }}
                  className={`rounded-sm px-1.5 py-[1px] font-semibold transition ${
                    outputLang === l.code
                      ? 'bg-[rgba(54,179,143,0.26)] text-[#89f5d4]'
                      : 'text-[#9E9288] hover:text-[#F0EBE5]'
                  }`}
                >
                  {l.short}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Locked Japanese Voice Output Badge */}
        <button
          type="button"
          data-testid="voice-locked-pill"
          onClick={() => {
            amadeusSfx.playClick();
            onOpenVoiceSettings();
          }}
          className="inline-flex items-center gap-1 rounded border border-[rgba(184,41,47,0.5)] bg-[rgba(184,41,47,0.16)] px-2 py-0.5 font-semibold text-[#F4CC7A] transition hover:border-[#E8A838]"
        >
          <Volume2 size={11} className="text-[#E8A838]" />
          <span>日本語</span>
          <Lock size={9} className="text-[#E03C42]" />
        </button>
      </div>

      {/* Row 2: Quick Steins;Gate Prompt Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {t.quickPrompts.map((chip) => (
          <button
            key={chip.label}
            type="button"
            disabled={disabled}
            onClick={() => {
              amadeusSfx.playClick();
              onSendMessage(chip.text);
            }}
            className="shrink-0 rounded-sm border border-[rgba(232,168,56,0.2)] bg-[rgba(232,168,56,0.06)] px-2 py-0.5 font-mono text-[10px] text-[#d6c9bc] transition hover:border-[#E8A838] hover:bg-[rgba(232,168,56,0.18)] hover:text-[#FFF4DE] disabled:opacity-40"
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Live recording / ASR banner */}
      {(isRecording || isTranscribing || micError) && (
        <div
          className={`flex items-center justify-between rounded-sm px-2.5 py-1 text-[11px] ${
            micError
              ? 'border border-[#E03C42]/60 bg-[rgba(184,41,47,0.22)] text-[#ffd5d7]'
              : 'border border-[#36B38F]/50 bg-[rgba(54,179,143,0.14)] text-[#b8f9e4]'
          }`}
        >
          <span className="truncate">
            {micError
              ? micError
              : isTranscribing
                ? t.transcribing
                : interimTranscript || t.recordingHint}
          </span>
          {isRecording && (
            <div className="ml-2 h-1.5 w-16 overflow-hidden rounded-full bg-black/50">
              <div
                className="h-full bg-[#36B38F] transition-[width] duration-75"
                style={{ width: `${Math.max(12, Math.round(micLevel * 100))}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* Row 3: Text input + Mic button + Send */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          data-testid="mic-toggle-btn"
          disabled={disabled || isTranscribing}
          onClick={() => {
            amadeusSfx.playClick();
            if (isRecording) onStopRecording();
            else onStartRecording();
          }}
          title={isRecording ? t.recordingHint : t.holdSpaceHint}
          className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border transition ${
            isRecording
              ? 'border-[#E03C42] bg-[#B8292F] text-white shadow-[0_0_16px_rgba(224,60,66,0.6)]'
              : 'border-[rgba(232,168,56,0.3)] bg-[#1a1210] text-[#F4CC7A] hover:border-[#E8A838]'
          } disabled:opacity-45`}
        >
          {isRecording && (
            <span
              className="pointer-events-none absolute inset-0 rounded-sm border border-[#F4CC7A]"
              style={{
                transform: `scale(${1 + micLevel * 0.28})`,
                opacity: 0.4 + micLevel * 0.5,
              }}
            />
          )}
          {isRecording ? <MicOff size={16} /> : <Mic size={16} />}
        </button>

        <input
          type="text"
          data-testid="chat-input"
          value={draft}
          disabled={disabled}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              submitDraft();
            }
          }}
          placeholder={t.inputPlaceholder}
          className="h-9 min-w-0 flex-1 rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-3 font-dialogue text-xs text-[#F0EBE5] placeholder-[#726760] transition focus:border-[#E8A838] focus:outline-none disabled:opacity-50"
        />

        <button
          type="button"
          data-testid="chat-send-btn"
          disabled={disabled || !draft.trim()}
          onClick={submitDraft}
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-sm border border-[#E8A838]/75 bg-gradient-to-r from-[#8e1c21] to-[#B8292F] px-3 font-display text-[11px] font-bold tracking-widest text-[#FFF4DE] transition hover:brightness-115 disabled:opacity-40"
        >
          <Send size={13} />
          <span className="hidden sm:inline">{t.send}</span>
        </button>
      </div>
    </div>
  );
};
