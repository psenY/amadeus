import React from 'react';
import { Monitor, Minus, Pin, PinOff, Smartphone, X } from 'lucide-react';
import type { SupportedLanguage, WindowMode } from '../types/amadeus';
import { getUiText } from '../i18n/uiText';
import { amadeusSfx } from '../audio/amadeusSfx';

interface TitleBarProps {
  lang: SupportedLanguage;
  windowMode: WindowMode;
  alwaysOnTop: boolean;
  statusTone: 'locked' | 'standby' | 'calling' | 'connected';
  onToggleMode: () => void;
  onToggleAlwaysOnTop: () => void;
  onMinimizeToTray: () => void;
  onClose: () => void;
}

export const TitleBar: React.FC<TitleBarProps> = ({
  lang,
  windowMode,
  alwaysOnTop,
  statusTone,
  onToggleMode,
  onToggleAlwaysOnTop,
  onMinimizeToTray,
  onClose,
}) => {
  const t = getUiText(lang).titleBar;

  const ledColor =
    statusTone === 'connected'
      ? 'text-[#36B38F] bg-[#36B38F]'
      : statusTone === 'calling'
        ? 'text-[#E8A838] bg-[#E8A838]'
        : statusTone === 'standby'
          ? 'text-[#E8A838] bg-[#E8A838]'
          : 'text-[#B8292F] bg-[#B8292F]';

  return (
    <header
      className="amadeus-drag relative z-50 flex h-9 shrink-0 items-center justify-between border-b border-[rgba(232,168,56,0.22)] bg-[#0c0808]/95 px-3"
      data-testid="amadeus-titlebar"
    >
      {/* Left identity + live LED */}
      <div className="flex items-center gap-2 overflow-hidden">
        <span className={`h-2 w-2 shrink-0 rounded-full animate-pulse-led ${ledColor}`} />
        <span className="font-display text-[11px] font-bold tracking-[0.18em] text-[#E8A838]">
          AMADEUS
        </span>
        <span className="text-[11px] text-[#9E9288]">//</span>
        <span className="font-dialogue truncate text-xs font-medium tracking-wider text-[#F0EBE5]">
          [紅莉栖]
        </span>
      </div>

      {/* Right window controls */}
      <div className="amadeus-no-drag flex items-center gap-1">
        <button
          type="button"
          onClick={() => {
            amadeusSfx.playClick();
            onToggleMode();
          }}
          title={windowMode === 'phone' ? t.desktopMode : t.phoneMode}
          aria-label={windowMode === 'phone' ? t.desktopMode : t.phoneMode}
          data-testid="toggle-window-mode"
          className="flex h-6 items-center gap-1 rounded border border-[rgba(232,168,56,0.22)] bg-[rgba(232,168,56,0.06)] px-1.5 text-[10px] font-semibold tracking-wider text-[#F4CC7A] transition hover:border-[#E8A838] hover:bg-[rgba(232,168,56,0.16)]"
        >
          {windowMode === 'phone' ? <Monitor size={12} /> : <Smartphone size={12} />}
          <span className="hidden sm:inline font-display">
            {windowMode === 'phone' ? 'DESK' : 'PHONE'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            amadeusSfx.playClick();
            onToggleAlwaysOnTop();
          }}
          title={alwaysOnTop ? t.unpinTop : t.pinTop}
          aria-label={alwaysOnTop ? t.unpinTop : t.pinTop}
          className={`flex h-6 w-6 items-center justify-center rounded border transition ${
            alwaysOnTop
              ? 'border-[#E8A838] bg-[rgba(232,168,56,0.2)] text-[#F4CC7A]'
              : 'border-transparent text-[#9E9288] hover:border-[rgba(232,168,56,0.25)] hover:text-[#F0EBE5]'
          }`}
        >
          {alwaysOnTop ? <Pin size={12} /> : <PinOff size={12} />}
        </button>

        <button
          type="button"
          onClick={() => {
            amadeusSfx.playClick();
            onMinimizeToTray();
          }}
          title={t.minimizeTray}
          aria-label={t.minimizeTray}
          className="flex h-6 w-6 items-center justify-center rounded text-[#9E9288] transition hover:bg-white/5 hover:text-[#F0EBE5]"
        >
          <Minus size={13} />
        </button>

        <button
          type="button"
          onClick={() => {
            amadeusSfx.playClick();
            onClose();
          }}
          title={t.closeApp}
          aria-label={t.closeApp}
          className="flex h-6 w-6 items-center justify-center rounded text-[#9E9288] transition hover:bg-[#B8292F] hover:text-white"
        >
          <X size={13} />
        </button>
      </div>
    </header>
  );
};
