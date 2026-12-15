import React, { useEffect, useState } from 'react';
import type { SupportedLanguage } from '../types/amadeus';
import { getUiText } from '../i18n/uiText';
import { AMADEUS_CREST_URL } from '../utils/assets';
import { DivergenceMeter } from './DivergenceMeter';
import { amadeusSfx } from '../audio/amadeusSfx';

interface BootSplashProps {
  lang: SupportedLanguage;
  onComplete: () => void;
}

export const BootSplash: React.FC<BootSplashProps> = ({ lang, onComplete }) => {
  const t = getUiText(lang).boot;
  const [stage, setStage] = useState(0);
  const [crestError, setCrestError] = useState(false);

  useEffect(() => {
    amadeusSfx.playBootTone();
    const t1 = window.setTimeout(() => setStage(1), 420);
    const t2 = window.setTimeout(() => setStage(2), 980);
    const t3 = window.setTimeout(() => onComplete(), 1850);

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' || ev.key === 'Enter' || ev.key === ' ') {
        onComplete();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onComplete]);

  return (
    <div
      onClick={onComplete}
      className="amadeus-hex-backdrop relative flex h-full w-full cursor-pointer flex-col items-center justify-center overflow-hidden px-6 text-center"
      data-testid="boot-splash"
    >
      {/* Animated horizontal scan beam */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-[rgba(232,168,56,0.09)] to-transparent animate-boot-sweep" />

      {/* Concentric crest core */}
      <div className="relative mb-6 flex h-44 w-44 items-center justify-center">
        <div className="absolute inset-0 rounded-full border border-[rgba(232,168,56,0.28)] border-dashed animate-spin-slow-cw" />
        <div className="absolute inset-3 rounded-full border border-[rgba(184,41,47,0.45)] animate-spin-slow-ccw" />
        <div className="absolute inset-6 rounded-full bg-[radial-gradient(circle,rgba(232,168,56,0.16),rgba(184,41,47,0.08)_60%,transparent_80%)]" />
        {!crestError ? (
          <img
            src={AMADEUS_CREST_URL}
            alt="Amadeus Crest"
            onError={() => setCrestError(true)}
            className="relative z-10 h-28 w-28 object-contain drop-shadow-[0_0_22px_rgba(232,168,56,0.55)]"
          />
        ) : (
          <div className="relative z-10 flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#E8A838] bg-[#140e0c] font-display text-3xl font-bold text-[#F4CC7A]">
            A
          </div>
        )}
      </div>

      {/* Title block */}
      <div className="mb-1 font-display text-2xl font-bold tracking-[0.34em] text-[#F4CC7A] drop-shadow-[0_0_16px_rgba(232,168,56,0.4)]">
        AMADEUS
      </div>
      <div className="mb-6 font-display text-[10px] tracking-[0.22em] text-[#9E9288]">
        {t.subtitle}
      </div>

      <DivergenceMeter value="1.048596" triggerKey={stage >= 2 ? 1 : 0} size="sm" />

      {/* Telemetry log */}
      <div className="mt-6 w-full max-w-xs space-y-1.5 text-left font-mono text-[11px]">
        <p className="text-[#E8A838] opacity-90">&gt; {t.initNeural}</p>
        <p className={`transition-opacity duration-300 ${stage >= 1 ? 'text-[#F0EBE5] opacity-90' : 'opacity-20'}`}>
          &gt; {t.loadMemory}
        </p>
        <p className={`transition-opacity duration-300 ${stage >= 2 ? 'text-[#36B38F] opacity-100' : 'opacity-20'}`}>
          &gt; {t.worldlineLock}
        </p>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onComplete();
        }}
        className="mt-8 rounded border border-[rgba(232,168,56,0.28)] px-3 py-1 font-display text-[10px] tracking-[0.2em] text-[#9E9288] transition hover:border-[#E8A838] hover:text-[#F4CC7A]"
      >
        {t.skip}
      </button>
    </div>
  );
};
