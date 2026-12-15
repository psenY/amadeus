// Shared TypeScript contract between Electron Main, Preload, Renderer UI, and Tests.

export type SupportedLanguage = 'zh-CN' | 'ja-JP' | 'en-US';
export type VoiceOutputLanguage = 'ja-JP';

export type KurisuEmotion =
  | 'neutral'
  | 'happy'
  | 'tsundere'
  | 'annoyed'
  | 'surprised'
  | 'thinking'
  | 'serious'
  | 'gentle';

export const KURISU_EMOTIONS: readonly KurisuEmotion[] = [
  'neutral',
  'happy',
  'tsundere',
  'annoyed',
  'surprised',
  'thinking',
  'serious',
  'gentle',
] as const;

export type KurisuSpriteSlot =
  | 'neutral'
  | 'neutral_half'
  | 'neutral_open'
  | 'neutral_blink'
  | 'happy'
  | 'happy_open'
  | 'tsundere'
  | 'tsundere_open'
  | 'annoyed'
  | 'annoyed_open'
  | 'surprised'
  | 'thinking'
  | 'serious'
  | 'gentle';

export const KURISU_SPRITE_SLOTS: readonly KurisuSpriteSlot[] = [
  'neutral',
  'neutral_half',
  'neutral_open',
  'neutral_blink',
  'happy',
  'happy_open',
  'tsundere',
  'tsundere_open',
  'annoyed',
  'annoyed_open',
  'surprised',
  'thinking',
  'serious',
  'gentle',
] as const;

export type CustomSpriteMap = Partial<Record<KurisuSpriteSlot, string>>;

// ---- Lightweight 2.5D Live2D Mesh Rig & External Model Types ----

export interface KurisuRigAnchors {
  faceCenter: { x: number; y: number };
  eyeBandY: { top: number; bottom: number };
  mouthCenter: { x: number; y: number };
  neckPivot: { x: number; y: number };
  chestCenter: { x: number; y: number };
  hairBounds: { leftX: number; rightX: number; topY: number; bottomY: number };
}

export type Live2DRenderMode = 'live2d-lite' | 'static-sprite' | 'live2d-external';

export const LIVE2D_RENDER_MODES: readonly Live2DRenderMode[] = [
  'live2d-lite',
  'static-sprite',
  'live2d-external',
] as const;

export interface VisualSettings {
  renderMode: Live2DRenderMode;
  live2dGazeTracking: boolean;
  live2dPhysicsIntensity: number; // 0 to 1.5, default 1.0
  live2dLipSyncSensitivity: number; // 0.5 to 2.0, default 1.0
  live2dMotionActing: boolean;
  live2dExternalModelPath: string;
  live2dExternalModelName: string;
}

// ---- Immutable Authentication ----

export interface AuthStatus {
  authenticated: boolean;
  username: 'Okabe';
  immutable: true;
}

export interface AuthLoginResult {
  ok: boolean;
  authenticated: boolean;
  username?: 'Okabe';
  immutable: true;
  error?: string;
}

// ---- Multi-Provider LLM Router (13 Providers) ----

export type LlmProviderId =
  | 'demo'
  | 'openai'
  | 'anthropic'
  | 'gemini'
  | 'deepseek'
  | 'openrouter'
  | 'xai'
  | 'qwen'
  | 'moonshot'
  | 'zhipu'
  | 'siliconflow'
  | 'ollama'
  | 'custom';

export interface LlmProviderPreset {
  id: LlmProviderId;
  name: string;
  description: string;
  defaultBaseUrl: string;
  requiresApiKey: boolean;
  defaultModel: string;
  presetModels: string[];
  supportsDynamicModels: boolean;
  protocol: 'demo' | 'openai-compatible' | 'anthropic' | 'gemini' | 'ollama';
}

export interface LlmProviderProfile {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface LlmProviderConfig extends LlmProviderProfile {
  provider: LlmProviderId;
  temperature?: number;
  maxTokens?: number;
  customHeaders?: Record<string, string>;
}

export interface LlmModelInfo {
  id: string;
  name: string;
  isPreset?: boolean;
}

export interface LlmListModelsResult {
  ok: boolean;
  models: LlmModelInfo[];
  error?: string;
}

export interface LlmTestResult {
  ok: boolean;
  latencyMs: number;
  message: string;
  modelUsed?: string;
}

export interface ChatHistoryItem {
  role: 'user' | 'assistant';
  content: string;
  jpSpeech?: string;
  emotion?: KurisuEmotion;
  timestamp?: number;
}

export interface LlmChatRequest {
  message: string;
  history: ChatHistoryItem[];
  inputLang: SupportedLanguage;
  outputLang: SupportedLanguage;
  memories?: MemoryFragment[];
  injectMemories?: boolean;
  configOverride?: Partial<LlmProviderConfig>;
}

export interface LlmChatResponse {
  emotion: KurisuEmotion;
  jp_speech: string;
  display_text: string;
  memory_note: string;
  divergenceTrigger?: string;
  provider: LlmProviderId;
  model: string;
  raw?: string;
}

// ---- Multi-Engine Japanese TTS Router (6 Engines) ----

export type TtsEngineId =
  | 'edge-neural'
  | 'voicevox'
  | 'gpt-sovits'
  | 'fish-audio'
  | 'elevenlabs'
  | 'openai-tts';

export interface EdgeVoicePreset {
  id: string;
  name: string;
  description: string;
  defaultPitchHz: number;
  defaultRate: number;
}

export const KURISU_EDGE_VOICE_PRESETS: readonly EdgeVoicePreset[] = [
  {
    id: 'ja-JP-NanamiNeural',
    name: 'Nanami (Kurisu Recommended)',
    description: 'Clear, poised Japanese female neural voice tuned to Makise Kurisu.',
    defaultPitchHz: 4,
    defaultRate: 1.04,
  },
  {
    id: 'ja-JP-MayuNeural',
    name: 'Mayu (Bright Sharp)',
    description: 'Crisp, lively Japanese female voice ideal for sharp tsundere retorts.',
    defaultPitchHz: 2,
    defaultRate: 1.05,
  },
  {
    id: 'ja-JP-AoiNeural',
    name: 'Aoi (Cool Intellectual)',
    description: 'Composed, slightly lower intellectual timbre for scientific discourse.',
    defaultPitchHz: 3,
    defaultRate: 1.02,
  },
  {
    id: 'ja-JP-ShioriNeural',
    name: 'Shiori (Gentle Soft)',
    description: 'Warm, wistful Steins;Gate 0 tone for quieter moments.',
    defaultPitchHz: 1,
    defaultRate: 1.0,
  },
] as const;

export interface VoicevoxSpeakerStyle {
  id: number;
  name: string;
}

export interface VoicevoxSpeaker {
  name: string;
  speaker_uuid: string;
  styles: VoicevoxSpeakerStyle[];
}

export interface TtsConfig {
  engine: TtsEngineId;
  voiceLang: VoiceOutputLanguage;
  emotionAdaptive: boolean;
  volume: number;
  edge: {
    voice: string;
    rate: number;
    pitchHz: number;
  };
  voicevox: {
    baseUrl: string;
    speakerId: number;
    speedScale: number;
    pitchScale: number;
    intonationScale: number;
    volumeScale: number;
  };
  gptSovits: {
    baseUrl: string;
    refAudioPath: string;
    promptText: string;
    promptLang: 'ja';
    textLang: 'ja';
    speedFactor: number;
  };
  fishAudio: {
    baseUrl: string;
    apiKey: string;
    referenceId: string;
    format: 'mp3' | 'wav';
    speed: number;
  };
  elevenlabs: {
    baseUrl: string;
    apiKey: string;
    voiceId: string;
    modelId: string;
    stability: number;
    similarityBoost: number;
    style: number;
  };
  openaiTts: {
    baseUrl: string;
    apiKey: string;
    model: string;
    voice: string;
    speed: number;
    instructions: string;
  };
}

export interface TtsSynthesizeRequest {
  text: string;
  emotion?: KurisuEmotion;
  configOverride?: Partial<TtsConfig>;
}

export interface TtsSynthesizeResponse {
  audioBase64: string;
  mimeType: string;
  engine: TtsEngineId;
  voiceLang: VoiceOutputLanguage;
  sanitizedText: string;
  fallbackToWebSpeech?: boolean;
  error?: string;
}

// ---- Trilingual ASR ----

export type AsrProviderId = 'browser' | 'whisper-api' | 'gemini-audio';

export interface AsrConfig {
  provider: AsrProviderId;
  whisperBaseUrl: string;
  whisperApiKey: string;
  whisperModel: string;
  geminiBaseUrl: string;
  geminiApiKey: string;
  geminiModel: string;
  vadSilenceMs: number;
}

export interface AsrTranscribeRequest {
  audioBase64: string;
  mimeType: string;
  language: SupportedLanguage;
  configOverride?: Partial<AsrConfig>;
}

export interface AsrTranscribeResponse {
  ok: boolean;
  text: string;
  language: SupportedLanguage;
  provider: AsrProviderId;
  error?: string;
}

// ---- Persistent Store, Memories, Call History & Alarms ----

export type WindowMode = 'phone' | 'desktop';

export interface UiSettings {
  windowMode: WindowMode;
  alwaysOnTop: boolean;
  crtScanlines: boolean;
  sfxVolume: number;
  sfxMuted: boolean;
  injectMemories: boolean;
  autoSaveMemoryNotes: boolean;
  showDivergenceMeter: boolean;
}

export interface AppSettings {
  inputLang: SupportedLanguage;
  outputLang: SupportedLanguage;
  dualSubtitles: boolean;
  voiceLang: VoiceOutputLanguage;
  llm: LlmProviderConfig;
  llmProfiles: Partial<Record<LlmProviderId, LlmProviderProfile>>;
  tts: TtsConfig;
  asr: AsrConfig;
  ui: UiSettings;
  visual: VisualSettings;
  customSprites: CustomSpriteMap;
}

export type AppSettingsPatch = Partial<
  Omit<AppSettings, 'llm' | 'tts' | 'asr' | 'ui' | 'visual'>
> & {
  llm?: Partial<LlmProviderConfig>;
  tts?: Partial<
    Omit<TtsConfig, 'edge' | 'voicevox' | 'gptSovits' | 'fishAudio' | 'elevenlabs' | 'openaiTts'>
  > & {
    edge?: Partial<TtsConfig['edge']>;
    voicevox?: Partial<TtsConfig['voicevox']>;
    gptSovits?: Partial<TtsConfig['gptSovits']>;
    fishAudio?: Partial<TtsConfig['fishAudio']>;
    elevenlabs?: Partial<TtsConfig['elevenlabs']>;
    openaiTts?: Partial<TtsConfig['openaiTts']>;
  };
  asr?: Partial<AsrConfig>;
  ui?: Partial<UiSettings>;
  visual?: Partial<VisualSettings>;
};

export interface MemoryFragment {
  id: string;
  content: string;
  source: 'auto' | 'manual';
  createdAt: number;
}

export interface CallTranscriptEntry {
  id: string;
  role: 'user' | 'assistant';
  displayText: string;
  jpSpeech?: string;
  emotion?: KurisuEmotion;
  lang: SupportedLanguage;
  timestamp: number;
}

export interface CallRecord {
  id: string;
  startedAt: number;
  endedAt: number;
  durationSec: number;
  direction: 'outgoing' | 'incoming' | 'alarm';
  entries: CallTranscriptEntry[];
}

export interface AlarmItem {
  id: string;
  time: string; // 'HH:MM' 24h
  label: string;
  enabled: boolean;
  repeatDays: number[]; // 0=Sun..6=Sat; empty means every day
  customJpLine: string;
  customDisplayLine?: string;
  lastTriggeredDate?: string; // 'YYYY-MM-DD'
  createdAt: number;
}

export interface IncomingCallEvent {
  source: 'alarm' | 'tray' | 'manual';
  alarmId?: string;
  label?: string;
  customJpLine?: string;
  customDisplayLine?: string;
  timestamp: number;
}

// ---- Custom Asset Dialog Results ----

export interface SpriteImportResult {
  ok: boolean;
  canceled?: boolean;
  imported: CustomSpriteMap;
  count: number;
  error?: string;
}

export interface AudioFilePickResult {
  ok: boolean;
  canceled?: boolean;
  filePath?: string;
  error?: string;
}

export interface Live2DExternalModelResult {
  ok: boolean;
  canceled?: boolean;
  modelPath?: string;
  modelName?: string;
  version?: number;
  mocFile?: string;
  textureCount?: number;
  expressionCount?: number;
  motionGroupCount?: number;
  error?: string;
}

// ---- Preload IPC Bridge Contract (window.amadeusAPI) ----

export interface AmadeusAPI {
  auth: {
    login: (username: string, password: string) => Promise<AuthLoginResult>;
    logout: () => Promise<AuthStatus>;
    status: () => Promise<AuthStatus>;
  };
  llm: {
    getPresets: () => Promise<LlmProviderPreset[]>;
    listModels: (config: LlmProviderConfig) => Promise<LlmListModelsResult>;
    testConnection: (config: LlmProviderConfig) => Promise<LlmTestResult>;
    chat: (payload: LlmChatRequest) => Promise<LlmChatResponse>;
  };
  tts: {
    getEdgeVoices: () => Promise<EdgeVoicePreset[]>;
    getVoicevoxSpeakers: (
      baseUrl?: string,
    ) => Promise<{ ok: boolean; speakers: VoicevoxSpeaker[]; error?: string }>;
    synthesize: (payload: TtsSynthesizeRequest) => Promise<TtsSynthesizeResponse>;
  };
  asr: {
    transcribe: (payload: AsrTranscribeRequest) => Promise<AsrTranscribeResponse>;
  };
  store: {
    getSettings: () => Promise<AppSettings>;
    saveSettings: (patch: Partial<AppSettings>) => Promise<AppSettings>;
    getMemories: () => Promise<MemoryFragment[]>;
    addMemory: (content: string, source?: 'auto' | 'manual') => Promise<MemoryFragment>;
    deleteMemory: (id: string) => Promise<{ ok: boolean }>;
    clearMemories: () => Promise<{ ok: boolean }>;
    getCallHistory: () => Promise<CallRecord[]>;
    saveCallRecord: (record: Omit<CallRecord, 'id'> & { id?: string }) => Promise<CallRecord>;
    deleteCallRecord: (id: string) => Promise<{ ok: boolean }>;
    clearCallHistory: () => Promise<{ ok: boolean }>;
  };
  alarm: {
    list: () => Promise<AlarmItem[]>;
    upsert: (
      alarm: Omit<AlarmItem, 'id' | 'createdAt'> & { id?: string; createdAt?: number },
    ) => Promise<AlarmItem>;
    toggle: (id: string, enabled: boolean) => Promise<AlarmItem | null>;
    delete: (id: string) => Promise<{ ok: boolean }>;
    triggerNow: (alarmId?: string) => Promise<{ ok: boolean }>;
    onIncomingCall: (cb: (event: IncomingCallEvent) => void) => () => void;
  };
  assets: {
    pickSpriteFolder: () => Promise<SpriteImportResult>;
    pickSingleSprite: (slot: KurisuSpriteSlot) => Promise<SpriteImportResult>;
    resetCustomSprites: () => Promise<AppSettings>;
    pickRefAudioWav: () => Promise<AudioFilePickResult>;
    pickLive2DModel: () => Promise<Live2DExternalModelResult>;
  };
  window: {
    setMode: (mode: WindowMode) => Promise<{ ok: boolean; mode: WindowMode }>;
    setAlwaysOnTop: (flag: boolean) => Promise<{ ok: boolean; alwaysOnTop: boolean }>;
    minimizeToTray: () => Promise<{ ok: boolean }>;
    minimize: () => Promise<{ ok: boolean }>;
    close: () => Promise<{ ok: boolean }>;
    getState: () => Promise<{ mode: WindowMode; alwaysOnTop: boolean }>;
  };
}

declare global {
  interface Window {
    amadeusAPI?: AmadeusAPI;
  }
}
