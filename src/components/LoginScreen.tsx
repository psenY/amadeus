import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, EyeOff, Lock, ShieldAlert } from 'lucide-react';
import type { SupportedLanguage } from '../types/amadeus';
import { getUiText } from '../i18n/uiText';
import { AMADEUS_CREST_URL } from '../utils/assets';
import { amadeusSfx } from '../audio/amadeusSfx';
import api from '../utils/apiBridge';

interface LoginScreenProps {
  lang: SupportedLanguage;
  onChangeLang: (lang: SupportedLanguage) => void;
  onLoginSuccess: () => void;
}

const LANG_OPTIONS: Array<{ code: SupportedLanguage; label: string }> = [
  { code: 'zh-CN', label: '简中' },
  { code: 'ja-JP', label: '日本語' },
  { code: 'en-US', label: 'EN' },
];

export const LoginScreen: React.FC<LoginScreenProps> = ({
  lang,
  onChangeLang,
  onLoginSuccess,
}) => {
  const t = getUiText(lang).login;
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [glitchKey, setGlitchKey] = useState(0);
  const [crestError, setCrestError] = useState(false);

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (loading || accepted) return;

    setLoading(true);
    setErrorMsg(null);
    try {
      const result = await api.auth.login(userId, password);
      if (result.ok && result.authenticated) {
        setAccepted(true);
        amadeusSfx.playLoginAccepted();
        window.setTimeout(() => {
          onLoginSuccess();
        }, 540);
      } else {
        amadeusSfx.playLoginDenied();
        setGlitchKey((k) => k + 1);
        setErrorMsg(result.error || t.deniedBanner);
      }
    } catch {
      amadeusSfx.playLoginDenied();
      setGlitchKey((k) => k + 1);
      setErrorMsg(t.deniedBanner);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="amadeus-hex-backdrop relative flex h-full w-full flex-col items-center justify-center overflow-y-auto px-5 py-6"
      data-testid="login-screen"
    >
      {/* Language quick selector */}
      <div className="absolute top-3 right-3 flex items-center gap-1 rounded border border-[rgba(232,168,56,0.2)] bg-[#140e0c]/90 p-0.5">
        {LANG_OPTIONS.map((opt) => (
          <button
            key={opt.code}
            type="button"
            onClick={() => {
              amadeusSfx.playClick();
              onChangeLang(opt.code);
            }}
            className={`rounded px-2 py-0.5 text-[11px] font-semibold transition ${
              lang === opt.code
                ? 'bg-[rgba(232,168,56,0.22)] text-[#F4CC7A]'
                : 'text-[#9E9288] hover:text-[#F0EBE5]'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Main terminal container */}
      <div
        key={glitchKey}
        className={`w-full max-w-[368px] ${errorMsg ? 'animate-crimson-glitch' : ''}`}
      >
        {/* Crest & Title */}
        <div className="mb-5 flex flex-col items-center text-center">
          <div className="relative mb-3 flex h-24 w-24 items-center justify-center">
            <div className="absolute inset-0 rounded-full border border-[rgba(232,168,56,0.3)] animate-spin-slow-cw" />
            <div className="absolute inset-2 rounded-full border border-[rgba(184,41,47,0.45)] border-dashed animate-spin-slow-ccw" />
            {!crestError ? (
              <img
                src={AMADEUS_CREST_URL}
                alt="Amadeus System"
                onError={() => setCrestError(true)}
                className="relative z-10 h-16 w-16 object-contain drop-shadow-[0_0_16px_rgba(232,168,56,0.45)]"
              />
            ) : (
              <span className="font-display text-2xl font-bold text-[#F4CC7A]">A</span>
            )}
          </div>

          <h1 className="font-display text-xl font-bold tracking-[0.3em] text-[#F4CC7A]">
            AMADEUS SYSTEM
          </h1>
          <p className="mt-1 font-display text-[10px] tracking-[0.2em] text-[#9E9288]">
            VIKTOR CHONDRIA UNIVERSITY
          </p>
        </div>

        {/* Locked login panel */}
        <form
          onSubmit={handleSubmit}
          className={`amadeus-brackets rounded-sm p-5 transition-colors ${
            errorMsg ? 'amadeus-panel-crimson' : 'amadeus-panel'
          }`}
        >
          <div className="mb-4 flex items-center justify-between border-b border-[rgba(232,168,56,0.18)] pb-2.5">
            <span className="font-display text-[11px] font-bold tracking-[0.16em] text-[#F0EBE5]">
              {t.terminalTitle}
            </span>
            <span className="inline-flex items-center gap-1 rounded bg-[rgba(184,41,47,0.2)] px-1.5 py-0.5 font-display text-[9px] tracking-[0.14em] text-[#E8A838]">
              <Lock size={10} />
              LOCKED
            </span>
          </div>

          <div className="space-y-3.5">
            {/* USER ID */}
            <div>
              <label
                htmlFor="amadeus-user-id"
                className="mb-1.5 block font-display text-[10px] font-semibold tracking-[0.18em] text-[#F4CC7A]"
              >
                {t.userIdLabel}
              </label>
              <input
                id="amadeus-user-id"
                data-testid="login-userid"
                type="text"
                autoComplete="username"
                autoFocus
                value={userId}
                onChange={(e) => {
                  setUserId(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder={t.userIdPlaceholder}
                className="w-full rounded-sm border border-[rgba(232,168,56,0.28)] bg-[#0b0707]/90 px-3 py-2.5 font-mono text-sm tracking-wider text-[#F0EBE5] placeholder-[#6f645d] transition focus:border-[#E8A838] focus:outline-none"
              />
            </div>

            {/* PASSWORD */}
            <div>
              <label
                htmlFor="amadeus-password"
                className="mb-1.5 block font-display text-[10px] font-semibold tracking-[0.18em] text-[#F4CC7A]"
              >
                {t.passwordLabel}
              </label>
              <div className="relative">
                <input
                  id="amadeus-password"
                  data-testid="login-password"
                  type={showPwd ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder={t.passwordPlaceholder}
                  className="w-full rounded-sm border border-[rgba(232,168,56,0.28)] bg-[#0b0707]/90 py-2.5 pr-10 pl-3 font-mono text-sm tracking-widest text-[#F0EBE5] placeholder-[#6f645d] transition focus:border-[#E8A838] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#9E9288] transition hover:text-[#F4CC7A]"
                >
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Error or Accepted feedback */}
            {errorMsg && (
              <div
                role="alert"
                data-testid="login-error"
                className="flex items-start gap-2 rounded-sm border border-[#E03C42]/70 bg-[rgba(184,41,47,0.22)] px-3 py-2 text-xs text-[#ffd5d7]"
              >
                <AlertTriangle size={15} className="mt-0.5 shrink-0 text-[#E03C42]" />
                <span className="font-mono text-[11px] leading-snug tracking-wide">
                  {errorMsg}
                </span>
              </div>
            )}

            {accepted && (
              <div
                data-testid="login-accepted"
                className="flex items-center gap-2 rounded-sm border border-[#36B38F]/70 bg-[rgba(54,179,143,0.18)] px-3 py-2 text-xs text-[#c7ffec]"
              >
                <CheckCircle2 size={15} className="shrink-0 text-[#36B38F]" />
                <span className="font-mono text-[11px] tracking-wide">{t.acceptedBanner}</span>
              </div>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={loading || accepted}
              data-testid="login-submit"
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-sm border border-[#E8A838]/80 bg-gradient-to-r from-[#8f1d22] via-[#B8292F] to-[#8f1d22] py-2.5 font-display text-xs font-bold tracking-[0.26em] text-[#FFF4DE] shadow-[0_0_20px_rgba(184,41,47,0.35)] transition hover:brightness-115 disabled:opacity-60"
            >
              {loading ? t.authenticating : t.loginButton}
            </button>
          </div>

          {/* Immutable security protocol notice — intentionally NO register / reset / modify links */}
          <div className="mt-4 border-t border-[rgba(232,168,56,0.14)] pt-3 text-center">
            <div className="inline-flex items-center gap-1.5 font-display text-[9px] tracking-[0.16em] text-[#E8A838]/90">
              <ShieldAlert size={11} className="text-[#B8292F]" />
              <span>{t.immutableNotice}</span>
            </div>
            <p className="mt-1 text-[11px] text-[#9E9288]">{t.securityFooter}</p>
          </div>
        </form>
      </div>
    </div>
  );
};
