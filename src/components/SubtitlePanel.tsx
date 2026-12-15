import React, { useEffect, useState } from 'react';
import { Languages, RotateCcw, Square } from 'lucide-react';
import type { KurisuEmotion, SupportedLanguage } from '../types/amadeus';
import { getUiText } from '../i18n/uiText';
import { amadeusSfx } from '../audio/amadeusSfx';

interface SubtitlePanelProps {
  lang: SupportedLanguage;
  emotion: KurisuEmotion;
  displayText: string;
  jpSpeech: string;
  dualSubtitles: boolean;
  isThinking: boolean;
  isSpeaking: boolean;
  hasReplayableAudio: boolean;
  waveformBars: number[];
  onToggleDualSubtitles: () => void;
  onReplayVoice: () => void;
  onStopVoice: () => void;
}

export const SubtitlePanel: React.FC<SubtitlePanelProps> = ({
  lang,
  emotion,
  displayText,
  jpSpeech,
  dualSubtitles,
  isThinking,
  isSpeaking,
  hasReplayableAudio,
  waveformBars,
  onToggleDualSubtitles,
  onReplayVoice,
  onStopVoice,
}) => {
  const t = getUiText(lang).liveCall;
  const [visibleChars, setVisibleChars] = useState(displayText.length);

  // Smooth visual-novel typewriter reveal whenever Kurisu speaks a new line
  useEffect(() => {
    if (!displayText) {
      setVisibleChars(0);
      return;
    }
    setVisibleChars(0);
    const total = displayText.length;
    const stepSize = total > 90 ? 3 : 2;
    const timer = window.setInterval(() => {
      setVisibleChars((prev) => {
        if (prev + stepSize >= total) {
          window.clearInterval(timer);
          return total;
        }
        return prev + stepSize;
      });
    }, 20);
    return () => window.clearInterval(timer);
  }, [displayText]);

  const revealedText = displayText.slice(0, visibleChars);
  const showDualLine =
    dualSubtitles &&
    Boolean(jpSpeech.trim()) &&
    (lang !== 'ja-JP' || jpSpeech.trim() !== displayText.trim());

  return (
    <section
      onClick={() => {
        if (visibleChars < displayText.length) {
          setVisibleChars(displayText.length);
        }
      }}
      className="amadeus-panel amadeus-brackets relative z-30 mx-2.5 mb-2 shrink-0 rounded-sm px-3.5 py-2.5"
      data-testid="subtitle-panel"
    >
      {/* Top nameplate + waveform + controls */}
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(232,168,56,0.16)] pb-1.5">
        <div className="flex items-center gap-2">
          <span className="rounded-sm border border-[#B8292F]/80 bg-[rgba(184,41,47,0.28)] px-2 py-0.5 font-dialogue text-xs font-bold tracking-wider text-[#FFF1DA]">
            [紅莉栖]
          </span>
          <span className="rounded-sm bg-[rgba(232,168,56,0.12)] px-1.5 py-0.5 font-display text-[9px] tracking-[0.14em] text-[#F4CC7A]">
            {t.emotions[emotion]}
          </span>
        </div>

        {/* Live Japanese voice waveform + quick buttons */}
        <div className="flex items-center gap-2">
          <div
            className="flex h-4 items-end gap-[2px]"
            aria-label="Audio waveform"
            data-testid="subtitle-waveform"
          >
            {waveformBars.slice(0, 14).map((val, idx) => {
              const heightPct = isSpeaking ? Math.max(16, Math.round(val * 100)) : 14;
              return (
                <span
                  key={idx}
                  className="w-[2px] rounded-full transition-[height] duration-75"
                  style={{
                    height: `${heightPct}%`,
                    backgroundColor: isSpeaking
                      ? idx % 3 === 0
                        ? '#E03C42'
                        : '#E8A838'
                      : 'rgba(158, 146, 136, 0.35)',
                  }}
                />
              );
            })}
          </div>

          <button
            type="button"
            data-testid="toggle-dual-subtitles"
            onClick={(e) => {
              e.stopPropagation();
              amadeusSfx.playClick();
              onToggleDualSubtitles();
            }}
            className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold transition ${
              dualSubtitles
                ? 'border-[#E8A838] bg-[rgba(232,168,56,0.2)] text-[#F4CC7A]'
                : 'border-[rgba(232,168,56,0.22)] text-[#9E9288] hover:text-[#F0EBE5]'
            }`}
          >
            <Languages size={11} />
            <span>{t.dualSubtitles}</span>
          </button>

          {isSpeaking ? (
            <button
              type="button"
              data-testid="stop-voice-btn"
              onClick={(e) => {
                e.stopPropagation();
                onStopVoice();
              }}
              title={t.stopVoice}
              className="inline-flex h-6 items-center gap-1 rounded border border-[#B8292F]/80 bg-[rgba(184,41,47,0.22)] px-1.5 text-[10px] font-semibold text-[#ffd8da] transition hover:bg-[#B8292F]"
            >
              <Square size={10} />
            </button>
          ) : (
            <button
              type="button"
              data-testid="replay-voice-btn"
              disabled={!hasReplayableAudio && !jpSpeech}
              onClick={(e) => {
                e.stopPropagation();
                amadeusSfx.playClick();
                onReplayVoice();
              }}
              title={t.replayVoice}
              className="inline-flex h-6 items-center gap-1 rounded border border-[rgba(232,168,56,0.26)] bg-[rgba(232,168,56,0.08)] px-1.5 text-[10px] font-semibold text-[#F4CC7A] transition hover:border-[#E8A838] disabled:opacity-35"
            >
              <RotateCcw size={11} />
            </button>
          )}
        </div>
      </div>

      {/* Primary dialogue text */}
      <div className="min-h-[54px] max-h-[116px] overflow-y-auto pr-1">
        {isThinking ? (
          <div className="flex items-center gap-2 py-2 font-mono text-xs text-[#E8A838]">
            <span className="inline-block h-2 w-2 rounded-full bg-[#E8A838] animate-ping" />
            <span>{t.thinking}</span>
          </div>
        ) : (
          <>
            <p
              data-testid="subtitle-primary-text"
              className="font-dialogue text-[14px] leading-[1.62] font-normal text-[#F0EBE5]"
            >
              {revealedText || t.emptyTranscript}
            </p>
            {showDualLine && (
              <p
                data-testid="subtitle-jp-speech"
                className="mt-1.5 border-t border-[rgba(232,168,56,0.12)] pt-1 font-dialogue text-[12px] leading-[1.5] text-[#F4CC7A]/88"
              >
                <span className="mr-1.5 inline-block rounded bg-[rgba(184,41,47,0.28)] px-1 py-[1px] font-display text-[8px] tracking-widest text-[#F4CC7A]">
                  JA
                </span>
                {jpSpeech}
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
};
