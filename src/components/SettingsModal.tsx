import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  FolderOpen,
  Globe,
  Image as ImageIcon,
  Lock,
  Play,
  RefreshCw,
  RotateCcw,
  Save,
  Shield,
  Sparkles,
  Volume2,
  X,
  AlertTriangle,
} from 'lucide-react';
import {
  KURISU_EDGE_VOICE_PRESETS,
  KURISU_EMOTIONS,
  type AppSettings,
  type AsrProviderId,
  type KurisuSpriteSlot,
  type Live2DExternalModelResult,
  type Live2DRenderMode,
  type LlmModelInfo,
  type LlmProviderId,
  type LlmProviderPreset,
  type LlmTestResult,
  type SupportedLanguage,
  type TtsEngineId,
  type VoicevoxSpeaker,
} from '../types/amadeus';
import { getUiText } from '../i18n/uiText';
import { getSpriteUrl } from '../utils/assets';
import api, { createDefaultSettings, FALLBACK_LLM_PRESETS } from '../utils/apiBridge';
import { amadeusSfx } from '../audio/amadeusSfx';
import { voicePlayer } from '../audio/voicePlayer';

export type SettingsTabId = 'llm' | 'tts' | 'langAsr' | 'visuals' | 'account';

interface SettingsModalProps {
  open: boolean;
  initialTab: SettingsTabId;
  settings: AppSettings;
  onClose: () => void;
  onSave: (next: AppSettings) => Promise<void>;
  onLogout: () => void;
}

const TTS_ENGINES: Array<{ id: TtsEngineId; name: string; desc: string }> = [
  { id: 'edge-neural', name: 'Edge Neural TTS (Default)', desc: 'Zero-config online Japanese neural voice' },
  { id: 'voicevox', name: 'VOICEVOX (Local)', desc: 'http://127.0.0.1:50021 anime Japanese voices' },
  { id: 'gpt-sovits', name: 'GPT-SoVITS (Local Clone)', desc: 'Custom Makise Kurisu reference .wav cloning' },
  { id: 'fish-audio', name: 'Fish Audio API', desc: 'Cloud voice cloning via reference_id' },
  { id: 'elevenlabs', name: 'ElevenLabs API', desc: 'Multilingual v2 / Flash v2.5 neural TTS' },
  { id: 'openai-tts', name: 'OpenAI TTS / Compatible', desc: '/v1/audio/speech (gpt-4o-mini-tts / tts-1)' },
];

function normalizeDraftSettings(settings: AppSettings): AppSettings {
  const defaults = createDefaultSettings();
  const cloned = structuredClone(settings);
  return {
    ...defaults,
    ...cloned,
    ui: { ...defaults.ui, ...(cloned.ui ?? {}) },
    visual: { ...defaults.visual, ...(cloned.visual ?? {}) },
    customSprites: { ...(cloned.customSprites ?? {}) },
  };
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  initialTab,
  settings,
  onClose,
  onSave,
  onLogout,
}) => {
  const [tab, setTab] = useState<SettingsTabId>(initialTab);
  const [draft, setDraft] = useState<AppSettings>(() => normalizeDraftSettings(settings));
  const [presets, setPresets] = useState<LlmProviderPreset[]>(FALLBACK_LLM_PRESETS);
  const [models, setModels] = useState<LlmModelInfo[]>([]);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [testingLlm, setTestingLlm] = useState(false);
  const [testResult, setTestResult] = useState<LlmTestResult | null>(null);
  const [showLlmKey, setShowLlmKey] = useState(false);
  const [showTtsKey, setShowTtsKey] = useState(false);
  const [testingVoice, setTestingVoice] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const [voicevoxSpeakers, setVoicevoxSpeakers] = useState<VoicevoxSpeaker[]>([]);
  const [loadingSpeakers, setLoadingSpeakers] = useState(false);
  const [spriteStatus, setSpriteStatus] = useState<string | null>(null);
  const [externalModelMeta, setExternalModelMeta] = useState<Live2DExternalModelResult | null>(null);
  const [pickingLive2d, setPickingLive2d] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const t = getUiText(draft.outputLang).settings;

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setDraft(normalizeDraftSettings(settings));
    setTestResult(null);
    setVoiceFeedback(null);
    setSpriteStatus(null);
    setExternalModelMeta(null);
    setSavedNotice(false);

    void api.llm
      .getPresets()
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) setPresets(list);
      })
      .catch(() => {});
  }, [open, initialTab, settings]);

  useEffect(() => {
    const activePreset = presets.find((p) => p.id === draft.llm.provider);
    if (activePreset) {
      setModels(
        activePreset.presetModels.map((id) => ({ id, name: id, isPreset: true })),
      );
    }
  }, [draft.llm.provider, presets]);

  if (!open) return null;

  const activePreset =
    presets.find((p) => p.id === draft.llm.provider) ?? FALLBACK_LLM_PRESETS[0];

  const handleSelectProvider = (providerId: LlmProviderId) => {
    amadeusSfx.playClick();
    const targetPreset = presets.find((p) => p.id === providerId) ?? FALLBACK_LLM_PRESETS[0];
    setTestResult(null);

    setDraft((prev) => {
      const updatedProfiles = {
        ...prev.llmProfiles,
        [prev.llm.provider]: {
          baseUrl: prev.llm.baseUrl,
          apiKey: prev.llm.apiKey,
          model: prev.llm.model,
        },
      };
      const savedTarget = updatedProfiles[providerId];
      return {
        ...prev,
        llmProfiles: updatedProfiles,
        llm: {
          ...prev.llm,
          provider: providerId,
          baseUrl: savedTarget?.baseUrl || targetPreset.defaultBaseUrl,
          apiKey: savedTarget?.apiKey ?? '',
          model: savedTarget?.model || targetPreset.defaultModel,
        },
      };
    });
  };

  const handleFetchModels = async () => {
    setFetchingModels(true);
    setTestResult(null);
    try {
      const res = await api.llm.listModels(draft.llm);
      if (res.models.length > 0) {
        setModels(res.models);
      }
      if (!res.ok && res.error) {
        setTestResult({ ok: false, latencyMs: 0, message: res.error });
      }
    } catch (err) {
      setTestResult({
        ok: false,
        latencyMs: 0,
        message: err instanceof Error ? err.message : 'Failed to fetch models',
      });
    } finally {
      setFetchingModels(false);
    }
  };

  const handleTestConnection = async () => {
    setTestingLlm(true);
    setTestResult(null);
    try {
      const res = await api.llm.testConnection(draft.llm);
      setTestResult(res);
    } catch (err) {
      setTestResult({
        ok: false,
        latencyMs: 0,
        message: err instanceof Error ? err.message : 'Connection failed',
      });
    } finally {
      setTestingLlm(false);
    }
  };

  const handleTestVoice = async () => {
    setTestingVoice(true);
    setVoiceFeedback(null);
    try {
      voicePlayer.setVolume(draft.tts.volume);
      const res = await api.tts.synthesize({
        text: t.tts.testSampleLine,
        emotion: 'tsundere',
        configOverride: draft.tts,
      });
      await voicePlayer.playSynthesized(res, t.tts.testSampleLine);
      setVoiceFeedback(
        res.fallbackToWebSpeech
          ? `Web Speech ja-JP fallback (${res.error || 'offline'})`
          : `OK · ${res.engine} (ja-JP)`,
      );
    } catch (err) {
      setVoiceFeedback(err instanceof Error ? err.message : 'TTS preview failed');
    } finally {
      setTestingVoice(false);
    }
  };

  const handleFetchVoicevoxSpeakers = async () => {
    setLoadingSpeakers(true);
    setVoiceFeedback(null);
    try {
      const res = await api.tts.getVoicevoxSpeakers(draft.tts.voicevox.baseUrl);
      if (res.ok) {
        setVoicevoxSpeakers(res.speakers);
        setVoiceFeedback(`Loaded ${res.speakers.length} VOICEVOX speakers`);
      } else {
        setVoiceFeedback(res.error || 'Failed to connect to VOICEVOX');
      }
    } catch (err) {
      setVoiceFeedback(err instanceof Error ? err.message : 'VOICEVOX error');
    } finally {
      setLoadingSpeakers(false);
    }
  };

  const handlePickWav = async () => {
    try {
      const res = await api.assets.pickRefAudioWav();
      if (res.ok && res.filePath) {
        setDraft((prev) => ({
          ...prev,
          tts: {
            ...prev.tts,
            gptSovits: { ...prev.tts.gptSovits, refAudioPath: res.filePath! },
          },
        }));
      }
    } catch {
      // Ignore canceled dialog
    }
  };

  const handleImportSpriteFolder = async () => {
    try {
      const res = await api.assets.pickSpriteFolder();
      if (res.ok && !res.canceled) {
        setDraft((prev) => ({
          ...prev,
          customSprites: { ...prev.customSprites, ...res.imported },
        }));
        setSpriteStatus(`Imported ${res.count} sprite files.`);
      } else if (res.error) {
        setSpriteStatus(res.error);
      }
    } catch (err) {
      setSpriteStatus(err instanceof Error ? err.message : 'Import failed');
    }
  };

  const handlePickSingleSprite = async (slot: KurisuSpriteSlot) => {
    try {
      const res = await api.assets.pickSingleSprite(slot);
      if (res.ok && !res.canceled) {
        setDraft((prev) => ({
          ...prev,
          customSprites: { ...prev.customSprites, ...res.imported },
        }));
        setSpriteStatus(`Updated sprite: ${slot}`);
      }
    } catch {
      // Ignore
    }
  };

  const handleResetSprites = async () => {
    try {
      const updated = await api.assets.resetCustomSprites();
      setDraft((prev) => ({ ...prev, customSprites: updated.customSprites }));
      setSpriteStatus('Reset to default Makise Kurisu sprites.');
    } catch {
      setDraft((prev) => ({ ...prev, customSprites: {} }));
    }
  };

  const handlePickLive2DModel = async () => {
    setPickingLive2d(true);
    setSpriteStatus(null);
    try {
      const res = await api.assets.pickLive2DModel();
      if (res.canceled) return;
      setExternalModelMeta(res);
      if (res.ok && res.modelPath) {
        setDraft((prev) => ({
          ...prev,
          visual: {
            ...prev.visual,
            renderMode: 'live2d-external',
            live2dExternalModelPath: res.modelPath!,
            live2dExternalModelName: res.modelName || 'Live2D Model',
          },
        }));
        setSpriteStatus(`Validated Live2D model: ${res.modelName || res.modelPath}`);
      } else if (res.error) {
        setSpriteStatus(res.error);
      }
    } catch (err) {
      setSpriteStatus(err instanceof Error ? err.message : 'Failed to load .model3.json');
    } finally {
      setPickingLive2d(false);
    }
  };

  const handleClearLive2DModel = () => {
    amadeusSfx.playClick();
    setExternalModelMeta(null);
    setDraft((prev) => ({
      ...prev,
      visual: {
        ...prev.visual,
        live2dExternalModelPath: '',
        live2dExternalModelName: '',
      },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const normalized: AppSettings = {
        ...draft,
        voiceLang: 'ja-JP',
        tts: { ...draft.tts, voiceLang: 'ja-JP' },
        llmProfiles: {
          ...draft.llmProfiles,
          [draft.llm.provider]: {
            baseUrl: draft.llm.baseUrl,
            apiKey: draft.llm.apiKey,
            model: draft.llm.model,
          },
        },
      };
      await onSave(normalized);
      amadeusSfx.configure(normalized.ui.sfxVolume, normalized.ui.sfxMuted);
      voicePlayer.setVolume(normalized.tts.volume);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 1800);
    } finally {
      setSaving(false);
    }
  };

  const tabs: Array<{ id: SettingsTabId; label: string; icon: React.ReactNode }> = [
    { id: 'llm', label: t.tabs.llm, icon: <Cpu size={13} /> },
    { id: 'tts', label: t.tabs.tts, icon: <Volume2 size={13} /> },
    { id: 'langAsr', label: t.tabs.langAsr, icon: <Globe size={13} /> },
    { id: 'visuals', label: t.tabs.visuals, icon: <ImageIcon size={13} /> },
    { id: 'account', label: t.tabs.account, icon: <Shield size={13} /> },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-2.5 backdrop-blur-sm sm:p-4"
      data-testid="settings-modal"
    >
      <div className="amadeus-panel amadeus-brackets flex max-h-[90vh] w-full max-w-[740px] flex-col overflow-hidden rounded-sm">
        {/* Modal Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[rgba(232,168,56,0.22)] bg-[#140d0c] px-4 py-3">
          <div className="font-display text-xs font-bold tracking-[0.2em] text-[#F4CC7A]">
            {t.title}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            data-testid="settings-close-btn"
            className="rounded p-1 text-[#9E9288] transition hover:bg-white/5 hover:text-[#F0EBE5]"
          >
            <X size={16} />
          </button>
        </div>

        {/* Tab Strip */}
        <div className="flex shrink-0 overflow-x-auto border-b border-[rgba(232,168,56,0.18)] bg-[#0f0908] px-2">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              data-testid={`settings-tab-${item.id}`}
              onClick={() => {
                amadeusSfx.playClick();
                setTab(item.id);
              }}
              className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-[11px] font-bold tracking-wider transition ${
                tab === item.id
                  ? 'border-[#E8A838] bg-[rgba(232,168,56,0.1)] text-[#F4CC7A]'
                  : 'border-transparent text-[#9E9288] hover:text-[#F0EBE5]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {/* TAB 1: LLM API & MODELS */}
          {tab === 'llm' && (
            <div className="space-y-3.5" data-testid="settings-panel-llm">
              <div>
                <label className="mb-1.5 block font-display text-[10px] tracking-[0.16em] text-[#F4CC7A]">
                  {t.llm.providerLabel}
                </label>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {presets.map((p) => {
                    const active = draft.llm.provider === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        data-testid={`llm-provider-${p.id}`}
                        onClick={() => handleSelectProvider(p.id)}
                        className={`rounded-sm border px-2.5 py-2 text-left transition ${
                          active
                            ? 'border-[#E8A838] bg-[rgba(232,168,56,0.16)] text-[#FFF4DE]'
                            : 'border-[rgba(232,168,56,0.18)] bg-[#0b0707] text-[#c7bbb1] hover:border-[rgba(232,168,56,0.45)]'
                        }`}
                      >
                        <div className="truncate font-semibold text-[11px]">{p.name}</div>
                        <div className="mt-0.5 truncate font-mono text-[9px] text-[#9E9288]">
                          {p.id === 'demo' ? t.llm.demoBadge : p.defaultModel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-display text-[10px] tracking-[0.14em] text-[#9E9288]">
                    {t.llm.baseUrlLabel}
                  </label>
                  <input
                    type="text"
                    value={draft.llm.baseUrl}
                    disabled={draft.llm.provider === 'demo'}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        llm: { ...prev.llm, baseUrl: e.target.value },
                      }))
                    }
                    className="w-full rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-2 font-mono text-xs text-[#F0EBE5] focus:border-[#E8A838] focus:outline-none disabled:opacity-50"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-display text-[10px] tracking-[0.14em] text-[#9E9288]">
                    {t.llm.apiKeyLabel}
                  </label>
                  <div className="relative">
                    <input
                      type={showLlmKey ? 'text' : 'password'}
                      value={draft.llm.apiKey}
                      disabled={draft.llm.provider === 'demo'}
                      placeholder={t.llm.apiKeyPlaceholder}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          llm: { ...prev.llm, apiKey: e.target.value },
                        }))
                      }
                      className="w-full rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] py-2 pr-9 pl-2.5 font-mono text-xs text-[#F0EBE5] placeholder-[#6f645d] focus:border-[#E8A838] focus:outline-none disabled:opacity-50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLlmKey((v) => !v)}
                      className="absolute top-1/2 right-2 -translate-y-1/2 text-[#9E9288] hover:text-[#F4CC7A]"
                    >
                      {showLlmKey ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Model selection + custom Model ID + Fetch Models */}
              <div className="space-y-2 rounded-sm border border-[rgba(232,168,56,0.18)] bg-[#0e0908] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-display text-[10px] tracking-[0.14em] text-[#F4CC7A]">
                    {t.llm.modelLabel}
                  </label>
                  {activePreset.supportsDynamicModels && (
                    <button
                      type="button"
                      disabled={fetchingModels}
                      onClick={handleFetchModels}
                      className="inline-flex items-center gap-1 rounded border border-[rgba(232,168,56,0.34)] bg-[rgba(232,168,56,0.1)] px-2 py-1 text-[10px] font-semibold text-[#F4CC7A] hover:bg-[rgba(232,168,56,0.2)] disabled:opacity-50"
                    >
                      <RefreshCw size={11} className={fetchingModels ? 'animate-spin' : ''} />
                      <span>{fetchingModels ? t.llm.fetching : t.llm.fetchModels}</span>
                    </button>
                  )}
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <select
                    value={models.some((m) => m.id === draft.llm.model) ? draft.llm.model : '__custom__'}
                    onChange={(e) => {
                      if (e.target.value !== '__custom__') {
                        setDraft((prev) => ({
                          ...prev,
                          llm: { ...prev.llm, model: e.target.value },
                        }));
                      }
                    }}
                    className="rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-2 font-mono text-xs text-[#F0EBE5] focus:border-[#E8A838] focus:outline-none"
                  >
                    {models.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                    <option value="__custom__">-- Custom Model ID --</option>
                  </select>

                  <input
                    type="text"
                    value={draft.llm.model}
                    placeholder={t.llm.customModelPlaceholder}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        llm: { ...prev.llm, model: e.target.value },
                      }))
                    }
                    className="rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-2 font-mono text-xs text-[#F0EBE5] placeholder-[#6f645d] focus:border-[#E8A838] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <label className="flex items-center gap-2 text-[11px] text-[#9E9288]">
                    <span>{t.llm.temperatureLabel}:</span>
                    <input
                      type="range"
                      min={0}
                      max={1.4}
                      step={0.05}
                      value={draft.llm.temperature ?? 0.78}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          llm: { ...prev.llm, temperature: Number(e.target.value) },
                        }))
                      }
                      className="w-24 accent-[#E8A838]"
                    />
                    <span className="font-mono text-[#F4CC7A]">
                      {(draft.llm.temperature ?? 0.78).toFixed(2)}
                    </span>
                  </label>

                  <button
                    type="button"
                    data-testid="llm-test-connection"
                    disabled={testingLlm}
                    onClick={handleTestConnection}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-[#36B38F]/70 bg-[rgba(54,179,143,0.14)] px-3 py-1.5 text-[11px] font-bold text-[#9cf7da] transition hover:bg-[rgba(54,179,143,0.24)] disabled:opacity-50"
                  >
                    <span>{testingLlm ? t.llm.testing : t.llm.testConn}</span>
                  </button>
                </div>

                {testResult && (
                  <div
                    className={`flex items-start gap-2 rounded-sm border px-3 py-2 text-[11px] ${
                      testResult.ok
                        ? 'border-[#36B38F]/60 bg-[rgba(54,179,143,0.14)] text-[#c5ffeb]'
                        : 'border-[#E03C42]/60 bg-[rgba(184,41,47,0.2)] text-[#ffd5d7]'
                    }`}
                  >
                    {testResult.ok ? (
                      <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-[#36B38F]" />
                    ) : (
                      <AlertTriangle size={14} className="mt-0.5 shrink-0 text-[#E03C42]" />
                    )}
                    <span className="font-mono">
                      {testResult.message}
                      {testResult.latencyMs > 0 ? ` (${testResult.latencyMs}ms)` : ''}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: JAPANESE TTS & TIMBRE */}
          {tab === 'tts' && (
            <div className="space-y-3.5" data-testid="settings-panel-tts">
              <div className="flex items-center gap-2 rounded-sm border border-[rgba(184,41,47,0.5)] bg-[rgba(184,41,47,0.16)] px-3 py-2 text-[11px] text-[#F4CC7A]">
                <Lock size={14} className="shrink-0 text-[#E03C42]" />
                <span>{t.tts.lockedBanner}</span>
              </div>

              {/* 6 Engine Selector */}
              <div>
                <label className="mb-1.5 block font-display text-[10px] tracking-[0.16em] text-[#F4CC7A]">
                  {t.tts.engineLabel}
                </label>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {TTS_ENGINES.map((eng) => (
                    <button
                      key={eng.id}
                      type="button"
                      data-testid={`tts-engine-${eng.id}`}
                      onClick={() => {
                        amadeusSfx.playClick();
                        setDraft((prev) => ({
                          ...prev,
                          tts: { ...prev.tts, engine: eng.id, voiceLang: 'ja-JP' },
                        }));
                      }}
                      className={`rounded-sm border px-3 py-2 text-left transition ${
                        draft.tts.engine === eng.id
                          ? 'border-[#E8A838] bg-[rgba(232,168,56,0.16)] text-[#FFF4DE]'
                          : 'border-[rgba(232,168,56,0.18)] bg-[#0b0707] text-[#c7bbb1] hover:border-[rgba(232,168,56,0.45)]'
                      }`}
                    >
                      <div className="font-semibold text-[11px]">{eng.name}</div>
                      <div className="text-[10px] text-[#9E9288]">{eng.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Engine-specific controls */}
              <div className="space-y-3 rounded-sm border border-[rgba(232,168,56,0.2)] bg-[#0e0908] p-3">
                {draft.tts.engine === 'edge-neural' && (
                  <>
                    <div>
                      <label className="mb-1 block text-[11px] text-[#F4CC7A]">
                        {t.tts.voicePresetLabel}
                      </label>
                      <select
                        value={draft.tts.edge.voice}
                        onChange={(e) => {
                          const found = KURISU_EDGE_VOICE_PRESETS.find(
                            (v) => v.id === e.target.value,
                          );
                          setDraft((prev) => ({
                            ...prev,
                            tts: {
                              ...prev.tts,
                              edge: {
                                voice: e.target.value,
                                rate: found?.defaultRate ?? prev.tts.edge.rate,
                                pitchHz: found?.defaultPitchHz ?? prev.tts.edge.pitchHz,
                              },
                            },
                          }));
                        }}
                        className="w-full rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-2 text-xs text-[#F0EBE5]"
                      >
                        {KURISU_EDGE_VOICE_PRESETS.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name} — {v.id}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="space-y-1">
                        <div className="flex justify-between text-[11px] text-[#9E9288]">
                          <span>{t.tts.speedLabel}</span>
                          <span className="font-mono text-[#F4CC7A]">{draft.tts.edge.rate.toFixed(2)}x</span>
                        </div>
                        <input
                          type="range"
                          min={0.75}
                          max={1.35}
                          step={0.02}
                          value={draft.tts.edge.rate}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              tts: {
                                ...prev.tts,
                                edge: { ...prev.tts.edge, rate: Number(e.target.value) },
                              },
                            }))
                          }
                          className="w-full accent-[#E8A838]"
                        />
                      </label>
                      <label className="space-y-1">
                        <div className="flex justify-between text-[11px] text-[#9E9288]">
                          <span>{t.tts.pitchLabel}</span>
                          <span className="font-mono text-[#F4CC7A]">
                            {draft.tts.edge.pitchHz >= 0 ? `+${draft.tts.edge.pitchHz}` : draft.tts.edge.pitchHz}Hz
                          </span>
                        </div>
                        <input
                          type="range"
                          min={-15}
                          max={15}
                          step={1}
                          value={draft.tts.edge.pitchHz}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              tts: {
                                ...prev.tts,
                                edge: { ...prev.tts.edge, pitchHz: Number(e.target.value) },
                              },
                            }))
                          }
                          className="w-full accent-[#E8A838]"
                        />
                      </label>
                    </div>
                  </>
                )}

                {draft.tts.engine === 'voicevox' && (
                  <div className="space-y-2.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={draft.tts.voicevox.baseUrl}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            tts: {
                              ...prev.tts,
                              voicevox: { ...prev.tts.voicevox, baseUrl: e.target.value },
                            },
                          }))
                        }
                        className="flex-1 rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-1.5 font-mono text-xs text-[#F0EBE5]"
                      />
                      <button
                        type="button"
                        disabled={loadingSpeakers}
                        onClick={handleFetchVoicevoxSpeakers}
                        className="rounded border border-[#E8A838]/60 bg-[rgba(232,168,56,0.14)] px-2.5 py-1.5 text-[11px] font-semibold text-[#F4CC7A]"
                      >
                        {t.tts.voicevoxFetchSpeakers}
                      </button>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[10px] text-[#9E9288]">
                          {t.tts.voicevoxSpeakerLabel}
                        </label>
                        {voicevoxSpeakers.length > 0 ? (
                          <select
                            value={draft.tts.voicevox.speakerId}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                tts: {
                                  ...prev.tts,
                                  voicevox: { ...prev.tts.voicevox, speakerId: Number(e.target.value) },
                                },
                              }))
                            }
                            className="w-full rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-1.5 text-xs text-[#F0EBE5]"
                          >
                            {voicevoxSpeakers.flatMap((sp) =>
                              sp.styles.map((st) => (
                                <option key={st.id} value={st.id}>
                                  {sp.name} ({st.name}) #{st.id}
                                </option>
                              )),
                            )}
                          </select>
                        ) : (
                          <input
                            type="number"
                            value={draft.tts.voicevox.speakerId}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                tts: {
                                  ...prev.tts,
                                  voicevox: { ...prev.tts.voicevox, speakerId: Number(e.target.value) },
                                },
                              }))
                            }
                            className="w-full rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-1.5 font-mono text-xs text-[#F0EBE5]"
                          />
                        )}
                      </div>
                      <label className="space-y-1">
                        <div className="flex justify-between text-[10px] text-[#9E9288]">
                          <span>{t.tts.speedLabel}</span>
                          <span className="font-mono text-[#F4CC7A]">
                            {draft.tts.voicevox.speedScale.toFixed(2)}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.6}
                          max={1.5}
                          step={0.02}
                          value={draft.tts.voicevox.speedScale}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              tts: {
                                ...prev.tts,
                                voicevox: { ...prev.tts.voicevox, speedScale: Number(e.target.value) },
                              },
                            }))
                          }
                          className="w-full accent-[#E8A838]"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {draft.tts.engine === 'gpt-sovits' && (
                  <div className="space-y-2.5">
                    <input
                      type="text"
                      value={draft.tts.gptSovits.baseUrl}
                      placeholder="http://127.0.0.1:9880"
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          tts: {
                            ...prev.tts,
                            gptSovits: { ...prev.tts.gptSovits, baseUrl: e.target.value },
                          },
                        }))
                      }
                      className="w-full rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-1.5 font-mono text-xs text-[#F0EBE5]"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={draft.tts.gptSovits.refAudioPath}
                        placeholder={t.tts.gptSovitsRefWav}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            tts: {
                              ...prev.tts,
                              gptSovits: { ...prev.tts.gptSovits, refAudioPath: e.target.value },
                            },
                          }))
                        }
                        className="flex-1 rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-1.5 font-mono text-xs text-[#F0EBE5]"
                      />
                      <button
                        type="button"
                        onClick={handlePickWav}
                        className="inline-flex items-center gap-1 rounded border border-[#E8A838]/60 bg-[rgba(232,168,56,0.14)] px-2.5 py-1.5 text-[11px] font-semibold text-[#F4CC7A]"
                      >
                        <FolderOpen size={12} />
                        <span>{t.tts.pickWavFile}</span>
                      </button>
                    </div>
                    <input
                      type="text"
                      value={draft.tts.gptSovits.promptText}
                      placeholder={t.tts.gptSovitsPromptText}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          tts: {
                            ...prev.tts,
                            gptSovits: { ...prev.tts.gptSovits, promptText: e.target.value },
                          },
                        }))
                      }
                      className="w-full rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-1.5 font-dialogue text-xs text-[#F0EBE5]"
                    />
                  </div>
                )}

                {draft.tts.engine === 'fish-audio' && (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <input
                      type={showTtsKey ? 'text' : 'password'}
                      value={draft.tts.fishAudio.apiKey}
                      placeholder="Fish Audio API Key"
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          tts: {
                            ...prev.tts,
                            fishAudio: { ...prev.tts.fishAudio, apiKey: e.target.value },
                          },
                        }))
                      }
                      className="rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-1.5 font-mono text-xs text-[#F0EBE5]"
                    />
                    <input
                      type="text"
                      value={draft.tts.fishAudio.referenceId}
                      placeholder={t.tts.fishRefId}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          tts: {
                            ...prev.tts,
                            fishAudio: { ...prev.tts.fishAudio, referenceId: e.target.value },
                          },
                        }))
                      }
                      className="rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-1.5 font-mono text-xs text-[#F0EBE5]"
                    />
                  </div>
                )}

                {draft.tts.engine === 'elevenlabs' && (
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <input
                      type={showTtsKey ? 'text' : 'password'}
                      value={draft.tts.elevenlabs.apiKey}
                      placeholder="ElevenLabs API Key"
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          tts: {
                            ...prev.tts,
                            elevenlabs: { ...prev.tts.elevenlabs, apiKey: e.target.value },
                          },
                        }))
                      }
                      className="rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-1.5 font-mono text-xs text-[#F0EBE5]"
                    />
                    <input
                      type="text"
                      value={draft.tts.elevenlabs.voiceId}
                      placeholder={t.tts.elevenVoiceId}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          tts: {
                            ...prev.tts,
                            elevenlabs: { ...prev.tts.elevenlabs, voiceId: e.target.value },
                          },
                        }))
                      }
                      className="rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-1.5 font-mono text-xs text-[#F0EBE5]"
                    />
                    <input
                      type="text"
                      value={draft.tts.elevenlabs.modelId}
                      placeholder={t.tts.elevenModelId}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          tts: {
                            ...prev.tts,
                            elevenlabs: { ...prev.tts.elevenlabs, modelId: e.target.value },
                          },
                        }))
                      }
                      className="rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-1.5 font-mono text-xs text-[#F0EBE5]"
                    />
                  </div>
                )}

                {draft.tts.engine === 'openai-tts' && (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      value={draft.tts.openaiTts.baseUrl}
                      placeholder="https://api.openai.com/v1"
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          tts: {
                            ...prev.tts,
                            openaiTts: { ...prev.tts.openaiTts, baseUrl: e.target.value },
                          },
                        }))
                      }
                      className="rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-1.5 font-mono text-xs text-[#F0EBE5]"
                    />
                    <input
                      type={showTtsKey ? 'text' : 'password'}
                      value={draft.tts.openaiTts.apiKey}
                      placeholder="OpenAI API Key"
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          tts: {
                            ...prev.tts,
                            openaiTts: { ...prev.tts.openaiTts, apiKey: e.target.value },
                          },
                        }))
                      }
                      className="rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-1.5 font-mono text-xs text-[#F0EBE5]"
                    />
                    <input
                      type="text"
                      value={draft.tts.openaiTts.model}
                      placeholder={t.tts.openaiModel}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          tts: {
                            ...prev.tts,
                            openaiTts: { ...prev.tts.openaiTts, model: e.target.value },
                          },
                        }))
                      }
                      className="rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-1.5 font-mono text-xs text-[#F0EBE5]"
                    />
                    <input
                      type="text"
                      value={draft.tts.openaiTts.voice}
                      placeholder={t.tts.openaiVoice}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          tts: {
                            ...prev.tts,
                            openaiTts: { ...prev.tts.openaiTts, voice: e.target.value },
                          },
                        }))
                      }
                      className="rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-1.5 font-mono text-xs text-[#F0EBE5]"
                    />
                  </div>
                )}

                {(draft.tts.engine === 'fish-audio' ||
                  draft.tts.engine === 'elevenlabs' ||
                  draft.tts.engine === 'openai-tts') && (
                  <button
                    type="button"
                    onClick={() => setShowTtsKey((v) => !v)}
                    className="text-[10px] text-[#9E9288] underline hover:text-[#F4CC7A]"
                  >
                    {showTtsKey ? 'Hide API Keys' : 'Reveal API Keys'}
                  </button>
                )}

                {/* Shared Emotion Prosody & Volume */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[rgba(232,168,56,0.14)] pt-2.5">
                  <label className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      checked={draft.tts.emotionAdaptive}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          tts: { ...prev.tts, emotionAdaptive: e.target.checked },
                        }))
                      }
                      className="mt-0.5 accent-[#E8A838]"
                    />
                    <div>
                      <div className="font-semibold text-[#F0EBE5]">
                        {t.tts.emotionAdaptiveLabel}
                      </div>
                      <div className="text-[10px] text-[#9E9288]">
                        {t.tts.emotionAdaptiveDesc}
                      </div>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 text-[11px] text-[#9E9288]">
                    <span>{t.tts.volumeLabel}</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={draft.tts.volume}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          tts: { ...prev.tts, volume: Number(e.target.value) },
                        }))
                      }
                      className="w-24 accent-[#E8A838]"
                    />
                    <span className="font-mono text-[#F4CC7A]">
                      {Math.round(draft.tts.volume * 100)}%
                    </span>
                  </label>
                </div>

                {/* Live Kurisu Voice Preview Button */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    data-testid="tts-test-voice-btn"
                    disabled={testingVoice}
                    onClick={handleTestVoice}
                    className="inline-flex items-center gap-2 rounded-sm border border-[#E8A838]/80 bg-gradient-to-r from-[#8f1d22] to-[#B8292F] px-3.5 py-2 font-semibold text-[#FFF4DE] transition hover:brightness-115 disabled:opacity-50"
                  >
                    <Play size={13} />
                    <span>{testingVoice ? t.tts.testingVoice : t.tts.testVoiceBtn}</span>
                  </button>
                  {voiceFeedback && (
                    <span className="font-mono text-[11px] text-[#36B38F]">{voiceFeedback}</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: LANGUAGE & ASR */}
          {tab === 'langAsr' && (
            <div className="space-y-3.5" data-testid="settings-panel-langAsr">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-display text-[10px] tracking-[0.14em] text-[#F4CC7A]">
                    {t.langAsr.inputLang}
                  </label>
                  <select
                    value={draft.inputLang}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        inputLang: e.target.value as SupportedLanguage,
                      }))
                    }
                    className="w-full rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-2 text-xs text-[#F0EBE5]"
                  >
                    <option value="zh-CN">简体中文 (zh-CN)</option>
                    <option value="ja-JP">日本語 (ja-JP)</option>
                    <option value="en-US">English (en-US)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-display text-[10px] tracking-[0.14em] text-[#F4CC7A]">
                    {t.langAsr.outputLang}
                  </label>
                  <select
                    value={draft.outputLang}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        outputLang: e.target.value as SupportedLanguage,
                      }))
                    }
                    className="w-full rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-2 text-xs text-[#F0EBE5]"
                  >
                    <option value="zh-CN">简体中文 (zh-CN)</option>
                    <option value="ja-JP">日本語 (ja-JP)</option>
                    <option value="en-US">English (en-US)</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 rounded-sm border border-[rgba(232,168,56,0.18)] bg-[#0e0908] px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={draft.dualSubtitles}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, dualSubtitles: e.target.checked }))
                  }
                  className="accent-[#E8A838]"
                />
                <span>{t.langAsr.dualSubDefault}</span>
              </label>

              <div className="space-y-3 rounded-sm border border-[rgba(232,168,56,0.2)] bg-[#0e0908] p-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] text-[#F4CC7A]">
                      {t.langAsr.asrProvider}
                    </label>
                    <select
                      value={draft.asr.provider}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          asr: { ...prev.asr, provider: e.target.value as AsrProviderId },
                        }))
                      }
                      className="w-full rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-2 text-xs text-[#F0EBE5]"
                    >
                      <option value="browser">Browser Web Speech API (Zero-Key)</option>
                      <option value="whisper-api">Whisper API (OpenAI / Groq / Local)</option>
                      <option value="gemini-audio">Gemini Audio Transcription</option>
                    </select>
                  </div>

                  <label className="space-y-1">
                    <div className="flex justify-between text-[11px] text-[#9E9288]">
                      <span>{t.langAsr.vadSilence}</span>
                      <span className="font-mono text-[#F4CC7A]">{draft.asr.vadSilenceMs}ms</span>
                    </div>
                    <input
                      type="range"
                      min={800}
                      max={4000}
                      step={100}
                      value={draft.asr.vadSilenceMs}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          asr: { ...prev.asr, vadSilenceMs: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#E8A838]"
                    />
                  </label>
                </div>

                {draft.asr.provider === 'browser' && (
                  <p className="text-[11px] leading-relaxed text-[#9E9288]">
                    {t.langAsr.browserNote}
                  </p>
                )}

                {draft.asr.provider === 'whisper-api' && (
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <input
                      type="text"
                      value={draft.asr.whisperBaseUrl}
                      placeholder={t.langAsr.whisperEndpoint}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          asr: { ...prev.asr, whisperBaseUrl: e.target.value },
                        }))
                      }
                      className="rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-1.5 font-mono text-xs text-[#F0EBE5]"
                    />
                    <input
                      type="password"
                      value={draft.asr.whisperApiKey}
                      placeholder={t.langAsr.whisperKey}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          asr: { ...prev.asr, whisperApiKey: e.target.value },
                        }))
                      }
                      className="rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-1.5 font-mono text-xs text-[#F0EBE5]"
                    />
                    <input
                      type="text"
                      value={draft.asr.whisperModel}
                      placeholder={t.langAsr.whisperModel}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          asr: { ...prev.asr, whisperModel: e.target.value },
                        }))
                      }
                      className="rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-1.5 font-mono text-xs text-[#F0EBE5]"
                    />
                  </div>
                )}

                {draft.asr.provider === 'gemini-audio' && (
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <input
                      type="text"
                      value={draft.asr.geminiBaseUrl}
                      placeholder={t.langAsr.geminiEndpoint}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          asr: { ...prev.asr, geminiBaseUrl: e.target.value },
                        }))
                      }
                      className="rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-1.5 font-mono text-xs text-[#F0EBE5]"
                    />
                    <input
                      type="password"
                      value={draft.asr.geminiApiKey}
                      placeholder={t.langAsr.geminiKey}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          asr: { ...prev.asr, geminiApiKey: e.target.value },
                        }))
                      }
                      className="rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-1.5 font-mono text-xs text-[#F0EBE5]"
                    />
                    <input
                      type="text"
                      value={draft.asr.geminiModel}
                      placeholder={t.langAsr.geminiModel}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          asr: { ...prev.asr, geminiModel: e.target.value },
                        }))
                      }
                      className="rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-1.5 font-mono text-xs text-[#F0EBE5]"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: KURISU SPRITES & LIVE2D VISUALS */}
          {tab === 'visuals' && (
            <div className="space-y-4" data-testid="settings-panel-visuals">
              {/* Render Mode Selector */}
              <div>
                <label className="mb-1.5 block font-display text-[10px] tracking-[0.16em] text-[#F4CC7A]">
                  {t.visuals.renderModeLabel}
                </label>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  {(
                    [
                      {
                        id: 'live2d-lite' as Live2DRenderMode,
                        title: t.visuals.modeLiteTitle,
                        desc: t.visuals.modeLiteDesc,
                      },
                      {
                        id: 'static-sprite' as Live2DRenderMode,
                        title: t.visuals.modeStaticTitle,
                        desc: t.visuals.modeStaticDesc,
                      },
                      {
                        id: 'live2d-external' as Live2DRenderMode,
                        title: t.visuals.modeExternalTitle,
                        desc: t.visuals.modeExternalDesc,
                      },
                    ] as const
                  ).map((mode) => {
                    const active = draft.visual.renderMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        data-testid={`visual-mode-${mode.id}`}
                        onClick={() => {
                          amadeusSfx.playClick();
                          setDraft((prev) => ({
                            ...prev,
                            visual: { ...prev.visual, renderMode: mode.id },
                          }));
                        }}
                        className={`rounded-sm border px-2.5 py-2 text-left transition ${
                          active
                            ? 'border-[#E8A838] bg-[rgba(232,168,56,0.16)] text-[#FFF4DE]'
                            : 'border-[rgba(232,168,56,0.18)] bg-[#0b0707] text-[#c7bbb1] hover:border-[rgba(232,168,56,0.45)]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-semibold text-[11px]">
                          <Sparkles
                            size={11}
                            className={active ? 'shrink-0 text-[#F4CC7A]' : 'shrink-0 text-[#9E9288]'}
                          />
                          <span className="leading-tight">{mode.title}</span>
                        </div>
                        <div className="mt-1 text-[10px] leading-snug text-[#9E9288]">
                          {mode.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2.5D Live2D Physics, Gaze & Lip-Sync Controls */}
              <div className="space-y-3 rounded-sm border border-[rgba(232,168,56,0.22)] bg-[#0e0908] p-3">
                <div className="font-display text-[10px] tracking-[0.16em] text-[#F4CC7A]">
                  {t.visuals.rigSectionTitle}
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <label className="flex items-start gap-2 rounded-sm border border-[rgba(232,168,56,0.14)] bg-[#090707] p-2">
                    <input
                      type="checkbox"
                      data-testid="live2d-gaze-toggle"
                      checked={draft.visual.live2dGazeTracking}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          visual: { ...prev.visual, live2dGazeTracking: e.target.checked },
                        }))
                      }
                      className="mt-0.5 accent-[#E8A838]"
                    />
                    <div>
                      <div className="font-semibold text-[11px] text-[#F0EBE5]">
                        {t.visuals.gazeTrackingLabel}
                      </div>
                      <div className="text-[10px] text-[#9E9288]">
                        {t.visuals.gazeTrackingDesc}
                      </div>
                    </div>
                  </label>

                  <label className="flex items-start gap-2 rounded-sm border border-[rgba(232,168,56,0.14)] bg-[#090707] p-2">
                    <input
                      type="checkbox"
                      data-testid="live2d-acting-toggle"
                      checked={draft.visual.live2dMotionActing}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          visual: { ...prev.visual, live2dMotionActing: e.target.checked },
                        }))
                      }
                      className="mt-0.5 accent-[#E8A838]"
                    />
                    <div>
                      <div className="font-semibold text-[11px] text-[#F0EBE5]">
                        {t.visuals.motionActingLabel}
                      </div>
                      <div className="text-[10px] text-[#9E9288]">
                        {t.visuals.motionActingDesc}
                      </div>
                    </div>
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1">
                    <div className="flex justify-between text-[11px] text-[#9E9288]">
                      <span>{t.visuals.physicsIntensityLabel}</span>
                      <span className="font-mono text-[#F4CC7A]">
                        {Math.round(draft.visual.live2dPhysicsIntensity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      data-testid="live2d-physics-slider"
                      min={0}
                      max={1.5}
                      step={0.05}
                      value={draft.visual.live2dPhysicsIntensity}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          visual: {
                            ...prev.visual,
                            live2dPhysicsIntensity: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-full accent-[#E8A838]"
                    />
                  </label>

                  <label className="space-y-1">
                    <div className="flex justify-between text-[11px] text-[#9E9288]">
                      <span>{t.visuals.lipSyncSensitivityLabel}</span>
                      <span className="font-mono text-[#F4CC7A]">
                        {draft.visual.live2dLipSyncSensitivity.toFixed(2)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      data-testid="live2d-lipsync-slider"
                      min={0.5}
                      max={2.0}
                      step={0.05}
                      value={draft.visual.live2dLipSyncSensitivity}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          visual: {
                            ...prev.visual,
                            live2dLipSyncSensitivity: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-full accent-[#E8A838]"
                    />
                  </label>
                </div>
              </div>

              {/* External Live2D (.model3.json) Model Picker & Validated Summary */}
              <div
                className="space-y-2.5 rounded-sm border border-[rgba(232,168,56,0.22)] bg-[#0e0908] p-3"
                data-testid="external-live2d-section"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-display text-[10px] tracking-[0.16em] text-[#F4CC7A]">
                    {t.visuals.externalSectionTitle}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="pick-live2d-model-btn"
                      disabled={pickingLive2d}
                      onClick={handlePickLive2DModel}
                      className="inline-flex items-center gap-1.5 rounded-sm border border-[#E8A838]/70 bg-[rgba(232,168,56,0.14)] px-2.5 py-1 text-[11px] font-semibold text-[#F4CC7A] transition hover:bg-[rgba(232,168,56,0.24)] disabled:opacity-50"
                    >
                      <FolderOpen size={12} />
                      <span>{t.visuals.pickModelBtn}</span>
                    </button>
                    {draft.visual.live2dExternalModelPath && (
                      <button
                        type="button"
                        onClick={handleClearLive2DModel}
                        className="rounded-sm border border-[rgba(184,41,47,0.45)] bg-[rgba(184,41,47,0.12)] px-2 py-1 text-[10px] text-[#f3b6b9] hover:bg-[#B8292F] hover:text-white"
                      >
                        {t.visuals.clearModelBtn}
                      </button>
                    )}
                  </div>
                </div>

                {draft.visual.live2dExternalModelPath ? (
                  <div className="space-y-1.5 rounded-sm border border-[rgba(54,179,143,0.34)] bg-[#090707] p-2.5 font-mono text-[10px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold text-[#F4CC7A]">
                        {draft.visual.live2dExternalModelName || 'Live2D Model'}
                      </span>
                      {externalModelMeta?.version !== undefined && (
                        <span className="shrink-0 rounded bg-[rgba(54,179,143,0.18)] px-1.5 py-0.5 text-[9px] text-[#36B38F]">
                          CUBISM v{externalModelMeta.version}
                        </span>
                      )}
                    </div>
                    <div className="truncate text-[#9E9288]" title={draft.visual.live2dExternalModelPath}>
                      {draft.visual.live2dExternalModelPath}
                    </div>
                    {externalModelMeta?.ok && (
                      <div className="flex flex-wrap gap-3 pt-1 text-[10px] text-[#d6c9bc]">
                        {externalModelMeta.mocFile && (
                          <span>
                            {t.visuals.modelMetaMoc}:{' '}
                            <strong className="text-[#F0EBE5]">{externalModelMeta.mocFile}</strong>
                          </span>
                        )}
                        {externalModelMeta.textureCount !== undefined && (
                          <span>
                            {t.visuals.modelMetaTextures}:{' '}
                            <strong className="text-[#36B38F]">{externalModelMeta.textureCount}</strong>
                          </span>
                        )}
                        {externalModelMeta.expressionCount !== undefined && (
                          <span>
                            {t.visuals.modelMetaExpressions}:{' '}
                            <strong className="text-[#F4CC7A]">{externalModelMeta.expressionCount}</strong>
                          </span>
                        )}
                        {externalModelMeta.motionGroupCount !== undefined && (
                          <span>
                            {t.visuals.modelMetaMotions}:{' '}
                            <strong className="text-[#F0EBE5]">{externalModelMeta.motionGroupCount}</strong>
                          </span>
                        )}
                      </div>
                    )}
                    <p className="pt-1 font-ui text-[10px] leading-snug text-[#9E9288]">
                      {t.visuals.externalProxyNote}
                    </p>
                  </div>
                ) : (
                  <p className="text-[11px] text-[#9E9288]">{t.visuals.noModelSelected}</p>
                )}

                {externalModelMeta && !externalModelMeta.ok && externalModelMeta.error && (
                  <div className="flex items-start gap-1.5 rounded-sm border border-[#E03C42]/60 bg-[rgba(184,41,47,0.18)] px-2.5 py-1.5 font-mono text-[10px] text-[#ffd5d7]">
                    <AlertTriangle size={12} className="mt-0.5 shrink-0 text-[#E03C42]" />
                    <span>{externalModelMeta.error}</span>
                  </div>
                )}
              </div>

              {/* 8 Kurisu Expression Sprites + Folder / Slot Replacement */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-display text-[10px] tracking-[0.16em] text-[#F4CC7A]">
                    {t.visuals.spritesSectionTitle}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleImportSpriteFolder}
                      className="inline-flex items-center gap-1.5 rounded-sm border border-[#E8A838]/70 bg-[rgba(232,168,56,0.14)] px-3 py-1.5 text-[11px] font-semibold text-[#F4CC7A] hover:bg-[rgba(232,168,56,0.24)]"
                    >
                      <FolderOpen size={13} />
                      <span>{t.visuals.importFolder}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetSprites}
                      className="inline-flex items-center gap-1.5 rounded-sm border border-[rgba(184,41,47,0.5)] bg-[rgba(184,41,47,0.14)] px-3 py-1.5 text-[11px] font-semibold text-[#ffd5d7] hover:bg-[#B8292F]"
                    >
                      <RotateCcw size={13} />
                      <span>{t.visuals.resetDefault}</span>
                    </button>
                  </div>
                </div>

                {spriteStatus && (
                  <div className="font-mono text-[11px] text-[#36B38F]">{spriteStatus}</div>
                )}

                <p className="text-[11px] text-[#9E9288]">{t.visuals.replaceSlotHint}</p>

                {/* 8 Kurisu Expression Preview Grid */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {KURISU_EMOTIONS.map((emo) => {
                    const hasCustom = Boolean(draft.customSprites[emo]);
                    return (
                      <button
                        key={emo}
                        type="button"
                        onClick={() => handlePickSingleSprite(emo)}
                        className="group relative flex flex-col items-center overflow-hidden rounded-sm border border-[rgba(232,168,56,0.22)] bg-[#0b0707] p-2 transition hover:border-[#E8A838]"
                      >
                        <div className="relative h-28 w-full overflow-hidden rounded-sm bg-[radial-gradient(circle_at_50%_30%,rgba(232,168,56,0.12),#090707_75%)]">
                          <img
                            src={getSpriteUrl(emo, draft.customSprites)}
                            alt={emo}
                            className="h-full w-full scale-[1.35] origin-[48%_25%] object-contain object-top transition group-hover:scale-[1.42]"
                          />
                          <span
                            className={`absolute top-1 right-1 rounded px-1 py-0.5 font-mono text-[8px] ${
                              hasCustom
                                ? 'bg-[#36B38F]/85 text-[#041913]'
                                : 'bg-black/70 text-[#9E9288]'
                            }`}
                          >
                            {hasCustom ? t.visuals.customBadge : t.visuals.defaultBadge}
                          </span>
                        </div>
                        <span className="mt-1.5 font-display text-[10px] tracking-wider text-[#F4CC7A] uppercase">
                          {emo}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* HUD & SFX Controls */}
              <div className="grid gap-3 rounded-sm border border-[rgba(232,168,56,0.18)] bg-[#0e0908] p-3 sm:grid-cols-2">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={draft.ui.crtScanlines}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        ui: { ...prev.ui, crtScanlines: e.target.checked },
                      }))
                    }
                    className="accent-[#E8A838]"
                  />
                  <span>{t.visuals.crtScanlines}</span>
                </label>

                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={draft.ui.showDivergenceMeter}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        ui: { ...prev.ui, showDivergenceMeter: e.target.checked },
                      }))
                    }
                    className="accent-[#E8A838]"
                  />
                  <span>{t.visuals.showDivergence}</span>
                </label>

                <label className="space-y-1">
                  <div className="flex justify-between text-[11px] text-[#9E9288]">
                    <span>{t.visuals.sfxVolume}</span>
                    <span className="font-mono text-[#F4CC7A]">
                      {Math.round(draft.ui.sfxVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={draft.ui.sfxVolume}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        ui: { ...prev.ui, sfxVolume: Number(e.target.value) },
                      }))
                    }
                    className="w-full accent-[#E8A838]"
                  />
                </label>

                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={draft.ui.sfxMuted}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        ui: { ...prev.ui, sfxMuted: e.target.checked },
                      }))
                    }
                    className="accent-[#E8A838]"
                  />
                  <span>{t.visuals.sfxMute}</span>
                </label>
              </div>
            </div>
          )}

          {/* TAB 5: LOCKED READ-ONLY CREDENTIALS */}
          {tab === 'account' && (
            <div className="space-y-4" data-testid="settings-panel-account">
              <div className="rounded-sm border border-[rgba(184,41,47,0.5)] bg-[rgba(26,12,12,0.88)] p-4">
                <div className="mb-1 flex items-center gap-2 font-display text-xs font-bold tracking-[0.16em] text-[#F4CC7A]">
                  <Lock size={14} className="text-[#E03C42]" />
                  <span>{t.account.title}</span>
                </div>
                <p className="mb-4 text-[11px] leading-relaxed text-[#9E9288]">
                  {t.account.subtitle}
                </p>

                <div className="space-y-3">
                  <div className="rounded-sm border border-[rgba(232,168,56,0.2)] bg-[#090707] px-3 py-2.5">
                    <div className="font-display text-[9px] tracking-[0.18em] text-[#9E9288]">
                      {t.account.userId}
                    </div>
                    <div
                      data-testid="readonly-account-userid"
                      className="mt-1 flex items-center justify-between font-mono text-sm font-bold text-[#F0EBE5]"
                    >
                      <span>Okabe</span>
                      <span className="rounded bg-[rgba(232,168,56,0.16)] px-1.5 py-0.5 font-display text-[9px] text-[#F4CC7A]">
                        READ-ONLY
                      </span>
                    </div>
                  </div>

                  <div className="rounded-sm border border-[rgba(232,168,56,0.2)] bg-[#090707] px-3 py-2.5">
                    <div className="font-display text-[9px] tracking-[0.18em] text-[#9E9288]">
                      {t.account.password}
                    </div>
                    <div
                      data-testid="readonly-account-password"
                      className="mt-1 flex items-center justify-between font-mono text-sm text-[#c7bbb1]"
                    >
                      <span>{t.account.lockedValue}</span>
                      <Lock size={13} className="text-[#B8292F]" />
                    </div>
                  </div>
                </div>

                <div className="mt-4 font-mono text-[10px] tracking-wider text-[#E8A838]/80">
                  {t.account.immutableNote}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                className="inline-flex items-center gap-2 rounded-sm border border-[#E03C42]/80 bg-[rgba(184,41,47,0.22)] px-4 py-2 font-display text-[11px] font-bold tracking-wider text-[#ffd8da] transition hover:bg-[#B8292F] hover:text-white"
              >
                <Lock size={13} />
                <span>{t.account.lockNow}</span>
              </button>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex shrink-0 items-center justify-between border-t border-[rgba(232,168,56,0.2)] bg-[#140d0c] px-4 py-3">
          <div className="text-[11px] text-[#36B38F]">
            {savedNotice ? `✓ ${t.savedToast}` : ''}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-sm border border-[rgba(232,168,56,0.24)] px-3.5 py-1.5 text-xs text-[#9E9288] transition hover:text-[#F0EBE5]"
            >
              {t.close}
            </button>
            <button
              type="button"
              data-testid="settings-save-btn"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#E8A838] bg-gradient-to-r from-[#8f1d22] to-[#B8292F] px-4 py-1.5 font-display text-[11px] font-bold tracking-wider text-[#FFF4DE] transition hover:brightness-115 disabled:opacity-50"
            >
              <Save size={13} />
              <span>{t.save}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
