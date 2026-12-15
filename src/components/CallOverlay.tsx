import React, { useEffect, useState } from 'react';
import { Phone, PhoneOff } from 'lucide-react';
import type { CustomSpriteMap, SupportedLanguage } from '../types/amadeus';
import { getUiText } from '../i18n/uiText';
import { AMADEUS_CREST_URL, getSpriteUrl } from '../utils/assets';
import { amadeusSfx } from '../audio/amadeusSfx';

export interface CallOverlayState {
  mode: 'incoming' | 'outgoing' | 'alarm';
  alarmLabel?: string;
  customJpLine?: string;
  customDisplayLine?: string;
}

interface CallOverlayProps {
  callState: CallOverlayState;
  lang: SupportedLanguage;
  customSprites?: CustomSpriteMap;
  onAccept: () => void;
  onDecline: () => void;
}

export const CallOverlay: React.FC<CallOverlayProps> = ({
  callState,
  lang,
  customSprites,
  onAccept,
  onDecline,
}) => {
  const t = getUiText(lang).callOverlay;
  const [imgErr, setImgErr] = useState(false);

  useEffect(() => {
    let stopTone: () => void;
    let autoConnectTimer: number | null = null;

    if (callState.mode === 'outgoing') {
      stopTone = amadeusSfx.startDialTone();
      autoConnectTimer = window.setTimeout(() => {
        stopTone();
        amadeusSfx.playConnect();
        onAccept();
      }, 1450);
    } else {
      stopTone = amadeusSfx.startRingtone();
    }

    return () => {
      stopTone();
      if (autoConnectTimer !== null) {
        window.clearTimeout(autoConnectTimer);
      }
    };
  }, [callState.mode, onAccept]);

  const headerText =
    callState.mode === 'alarm'
      ? t.alarmHeader
      : callState.mode === 'incoming'
        ? t.incomingHeader
        : t.outgoingHeader;

  return (
    <div
      className="amadeus-hex-backdrop absolute inset-0 z-40 flex flex-col items-center justify-between overflow-hidden px-6 py-10 text-center"
      data-testid="call-overlay"
    >
      {/* Top call telemetry */}
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-2 rounded-full border border-[rgba(232,168,56,0.34)] bg-[rgba(20,14,12,0.85)] px-3.5 py-1 font-display text-[10px] tracking-[0.22em] text-[#F4CC7A]">
          <span className="h-2 w-2 rounded-full bg-[#E8A838] animate-pulse-led" />
          <span>{headerText}</span>
        </div>
        {callState.alarmLabel && (
          <div className="text-sm font-semibold tracking-wider text-[#F0EBE5]">
            {callState.alarmLabel}
          </div>
        )}
        <div className="font-mono text-[10px] tracking-[0.18em] text-[#9E9288]">
          {t.encryptedChannel}
        </div>
      </div>

      {/* Center pulsing Amadeus Crest + Kurisu ring */}
      <div className="relative flex h-60 w-60 items-center justify-center">
        <div className="absolute inset-4 rounded-full border border-[#E8A838]/55 animate-call-ripple" />
        <div
          className="absolute inset-4 rounded-full border border-[#B8292F]/60 animate-call-ripple"
          style={{ animationDelay: '0.7s' }}
        />
        <div
          className="absolute inset-4 rounded-full border border-[#E8A838]/40 animate-call-ripple"
          style={{ animationDelay: '1.4s' }}
        />

        <div className="relative z-10 flex h-40 w-40 items-center justify-center overflow-hidden rounded-full border-2 border-[#E8A838] bg-[#140e0c] shadow-[0_0_38px_rgba(232,168,56,0.34)]">
          {!imgErr ? (
            <img
              src={getSpriteUrl('neutral', customSprites)}
              alt="Makise Kurisu"
              onError={() => setImgErr(true)}
              className="h-full w-full scale-[1.55] origin-[48%_32%] object-cover object-[48%_0%]"
            />
          ) : (
            <img
              src={AMADEUS_CREST_URL}
              alt="Amadeus"
              className="h-28 w-28 object-contain"
            />
          )}
        </div>

        {/* Floating mini crest badge */}
        <div className="absolute -bottom-2 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-[#E8A838] bg-[#090707] p-1.5 shadow-[0_0_14px_rgba(232,168,56,0.5)]">
          <img src={AMADEUS_CREST_URL} alt="" className="h-full w-full object-contain" />
        </div>
      </div>

      {/* Caller name & action buttons */}
      <div className="w-full max-w-xs space-y-5">
        <div>
          <div className="font-dialogue text-2xl font-bold tracking-[0.16em] text-[#F0EBE5]">
            [紅莉栖]
          </div>
          <div className="mt-1 text-xs text-[#9E9288]">
            {callState.mode === 'outgoing' ? t.connecting : 'MAKISE KURISU · AMADEUS'}
          </div>
        </div>

        {callState.mode === 'outgoing' ? (
          <button
            type="button"
            data-testid="call-cancel"
            onClick={() => {
              amadeusSfx.playHangup();
              onDecline();
            }}
            className="mx-auto flex items-center justify-center gap-2 rounded-full border border-[#E03C42] bg-[#B8292F] px-7 py-3 font-display text-xs font-bold tracking-[0.2em] text-white shadow-[0_0_24px_rgba(184,41,47,0.55)] transition hover:brightness-115"
          >
            <PhoneOff size={16} />
            <span>{t.cancel}</span>
          </button>
        ) : (
          <div className="flex items-center justify-center gap-5">
            <button
              type="button"
              data-testid="call-decline"
              onClick={() => {
                amadeusSfx.playHangup();
                onDecline();
              }}
              className="flex flex-1 items-center justify-center gap-2 rounded-full border border-[#E03C42]/90 bg-[#B8292F] px-5 py-3.5 font-display text-xs font-bold tracking-[0.16em] text-white shadow-[0_0_22px_rgba(184,41,47,0.5)] transition hover:brightness-115"
            >
              <PhoneOff size={16} />
              <span>{t.decline}</span>
            </button>

            <button
              type="button"
              data-testid="call-connect"
              onClick={() => {
                amadeusSfx.playConnect();
                onAccept();
              }}
              className="flex flex-1 items-center justify-center gap-2 rounded-full border border-[#F4CC7A] bg-gradient-to-r from-[#24866a] to-[#36B38F] px-5 py-3.5 font-display text-xs font-bold tracking-[0.16em] text-[#051a14] shadow-[0_0_24px_rgba(54,179,143,0.45)] transition hover:brightness-110"
            >
              <Phone size={16} />
              <span>{t.connect}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
