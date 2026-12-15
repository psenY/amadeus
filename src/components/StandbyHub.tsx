import React, { useState } from 'react';
import {
  AlarmClock,
  Brain,
  Cpu,
  Lock,
  PhoneCall,
  PhoneIncoming,
  Settings,
  Volume2,
} from 'lucide-react';
import type { AppSettings, SupportedLanguage } from '../types/amadeus';
import { getUiText } from '../i18n/uiText';
import { AMADEUS_CREST_URL, getSpriteUrl } from '../utils/assets';
import { DivergenceMeter } from './DivergenceMeter';
import { amadeusSfx } from '../audio/amadeusSfx';

interface StandbyHubProps {
  settings: AppSettings;
  memoryCount: number;
  activeAlarmCount: number;
  onChangeLang: (lang: SupportedLanguage) => void;
  onStartOutgoingCall: () => void;
  onSimulateIncomingCall: () => void;
  onOpenAlarms: () => void;
  onOpenMemories: () => void;
  onOpenSettings: (tab?: 'llm' | 'tts' | 'langAsr' | 'visuals' | 'account') => void;
  onLogout: () => void;
}

const LANGS: Array<{ code: SupportedLanguage; label: string }> = [
  { code: 'zh-CN', label: '简中' },
  { code: 'ja-JP', label: '日本語' },
  { code: 'en-US', label: 'EN' },
];

export const StandbyHub: React.FC<StandbyHubProps> = ({
  settings,
  memoryCount,
  activeAlarmCount,
  onChangeLang,
  onStartOutgoingCall,
  onSimulateIncomingCall,
  onOpenAlarms,
  onOpenMemories,
  onOpenSettings,
  onLogout,
}) => {
  const t = getUiText(settings.outputLang).hub;
  const [avatarFallback, setAvatarFallback] = useState(false);
  const avatarSrc = getSpriteUrl('neutral', settings.customSprites);

  return (
    <div
      className="amadeus-hex-backdrop relative flex h-full w-full flex-col overflow-y-auto px-5 py-4"
      data-testid="standby-hub"
    >
      {/* Top hub header */}
      <div className="mx-auto flex w-full max-w-2xl items-center justify-between">
        <div>
          <div className="font-display text-[10px] tracking-[0.22em] text-[#E8A838]">
            VIKTOR CHONDRIA UNIVERSITY
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#9E9288]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#36B38F] animate-pulse-led" />
            <span>{t.statusReady}</span>
          </div>
        </div>

        <div className="flex items-center gap-1 rounded border border-[rgba(232,168,56,0.2)] bg-[#140e0c]/90 p-0.5">
          {LANGS.map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => {
                amadeusSfx.playClick();
                onChangeLang(opt.code);
              }}
              className={`rounded px-2 py-0.5 text-[11px] font-semibold transition ${
                settings.outputLang === opt.code
                  ? 'bg-[rgba(232,168,56,0.22)] text-[#F4CC7A]'
                  : 'text-[#9E9288] hover:text-[#F0EBE5]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main center stage (adapts cleanly for 460x840 phone and 1160x800 desktop) */}
      <div className="mx-auto my-auto flex w-full max-w-[420px] flex-col items-center py-4 lg:max-w-[920px] lg:flex-row lg:items-center lg:justify-center lg:gap-10">
        {/* Left/Top: Kurisu Avatar Core & Divergence Meter */}
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-3 flex h-48 w-48 items-center justify-center">
            {/* Rotating neural rings */}
            <div className="absolute inset-0 rounded-full border border-[rgba(232,168,56,0.34)] border-dashed animate-spin-slow-cw" />
            <div className="absolute inset-2.5 rounded-full border-2 border-[rgba(184,41,47,0.52)] border-t-[#E8A838] border-b-[#E8A838]/40 animate-spin-slow-ccw" />
            <div className="absolute inset-5 overflow-hidden rounded-full border border-[rgba(244,204,122,0.45)] bg-[radial-gradient(circle_at_50%_25%,rgba(232,168,56,0.18),rgba(14,9,9,0.96)_76%)] shadow-[0_0_28px_rgba(184,41,47,0.32)]">
              {!avatarFallback ? (
                <img
                  src={avatarSrc}
                  alt="Makise Kurisu"
                  onError={() => setAvatarFallback(true)}
                  className="h-full w-full scale-[1.55] origin-[48%_32%] object-cover object-[48%_0%]"
                />
              ) : (
                <img
                  src={AMADEUS_CREST_URL}
                  alt="Amadeus Crest"
                  className="h-full w-full object-contain p-5"
                />
              )}
            </div>
            {/* Online neural node badge */}
            <span className="absolute right-6 bottom-5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#090707] bg-[#36B38F] shadow-[0_0_10px_#36B38F]" />
          </div>

          <h2 className="font-dialogue text-2xl font-bold tracking-[0.14em] text-[#F0EBE5]">
            [紅莉栖]
          </h2>
          <p className="mb-3 font-display text-[10px] tracking-[0.26em] text-[#E8A838]">
            MAKISE KURISU // AMADEUS NODE 01
          </p>

          {settings.ui.showDivergenceMeter && (
            <DivergenceMeter value="1.048596" size="md" label={t.worldlineLabel} />
          )}
        </div>

        {/* Right/Bottom: Telemetry Badges + Action Console */}
        <div className="mt-5 w-full max-w-[390px] space-y-3 lg:mt-0">
          {/* Active LLM & Japanese Voice telemetry pills */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                amadeusSfx.playClick();
                onOpenSettings('llm');
              }}
              className="amadeus-panel flex flex-col items-start rounded-sm px-3 py-2 text-left transition hover:border-[#E8A838]"
            >
              <span className="flex items-center gap-1 font-display text-[9px] tracking-[0.16em] text-[#9E9288]">
                <Cpu size={11} className="text-[#E8A838]" />
                {t.activeBrain}
              </span>
              <span className="mt-0.5 w-full truncate font-mono text-xs font-semibold text-[#F0EBE5]">
                {settings.llm.provider.toUpperCase()} · {settings.llm.model}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                amadeusSfx.playClick();
                onOpenSettings('tts');
              }}
              className="amadeus-panel flex flex-col items-start rounded-sm px-3 py-2 text-left transition hover:border-[#E8A838]"
            >
              <span className="flex items-center gap-1 font-display text-[9px] tracking-[0.16em] text-[#9E9288]">
                <Volume2 size={11} className="text-[#36B38F]" />
                {t.voiceEngine}
              </span>
              <span className="mt-0.5 w-full truncate font-mono text-xs font-semibold text-[#F4CC7A]">
                JA 🔒 · {settings.tts.engine}
              </span>
            </button>
          </div>

          {/* Primary Call Action */}
          <button
            type="button"
            data-testid="hub-call-kurisu"
            onClick={() => {
              amadeusSfx.playClick();
              onStartOutgoingCall();
            }}
            className="group relative flex w-full items-center justify-center gap-3 overflow-hidden rounded-sm border border-[#E8A838]/85 bg-gradient-to-r from-[#88191e] via-[#B8292F] to-[#88191e] px-5 py-3.5 font-display text-sm font-bold tracking-[0.22em] text-[#FFF4DE] shadow-[0_0_26px_rgba(184,41,47,0.45)] transition hover:brightness-115 active:scale-[0.99]"
          >
            <PhoneCall size={18} className="text-[#F4CC7A] transition group-hover:scale-110" />
            <span>{t.callKurisu}</span>
          </button>

          {/* Secondary 2x2 Command Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              data-testid="hub-simulate-incoming"
              onClick={() => {
                amadeusSfx.playClick();
                onSimulateIncomingCall();
              }}
              className="amadeus-panel flex flex-col items-start gap-1 rounded-sm px-3.5 py-3 text-left transition hover:border-[#36B38F] hover:bg-[rgba(54,179,143,0.1)]"
            >
              <PhoneIncoming size={16} className="text-[#36B38F]" />
              <span className="text-xs font-bold tracking-wider text-[#F0EBE5]">
                {t.simulateIncoming}
              </span>
            </button>

            <button
              type="button"
              data-testid="hub-open-alarms"
              onClick={() => {
                amadeusSfx.playClick();
                onOpenAlarms();
              }}
              className="amadeus-panel flex flex-col items-start gap-1 rounded-sm px-3.5 py-3 text-left transition hover:border-[#E8A838] hover:bg-[rgba(232,168,56,0.08)]"
            >
              <div className="flex w-full items-center justify-between">
                <AlarmClock size={16} className="text-[#E8A838]" />
                <span className="rounded bg-[rgba(232,168,56,0.16)] px-1.5 py-0.5 font-mono text-[10px] text-[#F4CC7A]">
                  {activeAlarmCount}
                </span>
              </div>
              <span className="text-xs font-bold tracking-wider text-[#F0EBE5]">
                {t.alarmCalls}
              </span>
            </button>

            <button
              type="button"
              data-testid="hub-open-memories"
              onClick={() => {
                amadeusSfx.playClick();
                onOpenMemories();
              }}
              className="amadeus-panel flex flex-col items-start gap-1 rounded-sm px-3.5 py-3 text-left transition hover:border-[#E8A838] hover:bg-[rgba(232,168,56,0.08)]"
            >
              <div className="flex w-full items-center justify-between">
                <Brain size={16} className="text-[#F4CC7A]" />
                <span className="rounded bg-[rgba(232,168,56,0.16)] px-1.5 py-0.5 font-mono text-[10px] text-[#F4CC7A]">
                  {memoryCount}
                </span>
              </div>
              <span className="text-xs font-bold tracking-wider text-[#F0EBE5]">
                {t.memoryBank}
              </span>
            </button>

            <button
              type="button"
              data-testid="hub-open-settings"
              onClick={() => {
                amadeusSfx.playClick();
                onOpenSettings('llm');
              }}
              className="amadeus-panel flex flex-col items-start gap-1 rounded-sm px-3.5 py-3 text-left transition hover:border-[#E8A838] hover:bg-[rgba(232,168,56,0.08)]"
            >
              <Settings size={16} className="text-[#E8A838]" />
              <span className="text-xs font-bold tracking-wider text-[#F0EBE5]">
                {t.systemConfig}
              </span>
            </button>
          </div>

          {/* Footer Lock / Logout */}
          <div className="flex items-center justify-between pt-1">
            <span className="font-mono text-[10px] tracking-wider text-[#9E9288]">
              AUTH: <strong className="text-[#F4CC7A]">Okabe</strong> · {t.voiceLockedBadge}
            </span>
            <button
              type="button"
              data-testid="hub-logout"
              onClick={() => {
                amadeusSfx.playClick();
                onLogout();
              }}
              className="inline-flex items-center gap-1.5 rounded border border-[rgba(184,41,47,0.45)] bg-[rgba(184,41,47,0.12)] px-2.5 py-1 text-[11px] font-semibold text-[#f3b6b9] transition hover:border-[#E03C42] hover:bg-[#B8292F] hover:text-white"
            >
              <Lock size={12} />
              <span>{t.lockLogout}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
