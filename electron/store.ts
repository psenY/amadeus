import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  LIVE2D_RENDER_MODES,
  type AlarmItem,
  type AppSettings,
  type AppSettingsPatch,
  type CallRecord,
  type Live2DExternalModelResult,
  type Live2DRenderMode,
  type LlmProviderId,
  type LlmProviderProfile,
  type MemoryFragment,
  type VisualSettings,
} from '../src/types/amadeus';

const ENCRYPTED_PREFIX = 'enc:v1:';
const MAX_LIVE2D_MODEL_JSON_BYTES = 10 * 1024 * 1024;
const PHYSICS_INTENSITY_MIN = 0;
const PHYSICS_INTENSITY_MAX = 1.5;
const LIP_SYNC_SENSITIVITY_MIN = 0.5;
const LIP_SYNC_SENSITIVITY_MAX = 2.0;

function createDefaultVisualSettings(): VisualSettings {
  return {
    renderMode: 'live2d-lite',
    live2dGazeTracking: true,
    live2dPhysicsIntensity: 1.0,
    live2dLipSyncSensitivity: 1.0,
    live2dMotionActing: true,
    live2dExternalModelPath: '',
    live2dExternalModelName: '',
  };
}

function clampFiniteNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, value));
}

function normalizeRenderMode(value: unknown, fallback: Live2DRenderMode): Live2DRenderMode {
  if (typeof value === 'string' && (LIVE2D_RENDER_MODES as readonly string[]).includes(value)) {
    return value as Live2DRenderMode;
  }
  return fallback;
}

function normalizeVisualSettings(
  base?: Partial<VisualSettings> | null,
  patch?: Partial<VisualSettings> | null,
): VisualSettings {
  const defaults = createDefaultVisualSettings();
  const safeBase: VisualSettings = {
    renderMode: normalizeRenderMode(base?.renderMode, defaults.renderMode),
    live2dGazeTracking:
      typeof base?.live2dGazeTracking === 'boolean'
        ? base.live2dGazeTracking
        : defaults.live2dGazeTracking,
    live2dPhysicsIntensity: clampFiniteNumber(
      base?.live2dPhysicsIntensity,
      PHYSICS_INTENSITY_MIN,
      PHYSICS_INTENSITY_MAX,
      defaults.live2dPhysicsIntensity,
    ),
    live2dLipSyncSensitivity: clampFiniteNumber(
      base?.live2dLipSyncSensitivity,
      LIP_SYNC_SENSITIVITY_MIN,
      LIP_SYNC_SENSITIVITY_MAX,
      defaults.live2dLipSyncSensitivity,
    ),
    live2dMotionActing:
      typeof base?.live2dMotionActing === 'boolean'
        ? base.live2dMotionActing
        : defaults.live2dMotionActing,
    live2dExternalModelPath:
      typeof base?.live2dExternalModelPath === 'string'
        ? base.live2dExternalModelPath.trim()
        : defaults.live2dExternalModelPath,
    live2dExternalModelName:
      typeof base?.live2dExternalModelName === 'string'
        ? base.live2dExternalModelName.trim()
        : defaults.live2dExternalModelName,
  };

  if (!patch || typeof patch !== 'object') {
    return safeBase;
  }

  return {
    renderMode: normalizeRenderMode(patch.renderMode, safeBase.renderMode),
    live2dGazeTracking:
      typeof patch.live2dGazeTracking === 'boolean'
        ? patch.live2dGazeTracking
        : safeBase.live2dGazeTracking,
    live2dPhysicsIntensity:
      patch.live2dPhysicsIntensity !== undefined
        ? clampFiniteNumber(
            patch.live2dPhysicsIntensity,
            PHYSICS_INTENSITY_MIN,
            PHYSICS_INTENSITY_MAX,
            safeBase.live2dPhysicsIntensity,
          )
        : safeBase.live2dPhysicsIntensity,
    live2dLipSyncSensitivity:
      patch.live2dLipSyncSensitivity !== undefined
        ? clampFiniteNumber(
            patch.live2dLipSyncSensitivity,
            LIP_SYNC_SENSITIVITY_MIN,
            LIP_SYNC_SENSITIVITY_MAX,
            safeBase.live2dLipSyncSensitivity,
          )
        : safeBase.live2dLipSyncSensitivity,
    live2dMotionActing:
      typeof patch.live2dMotionActing === 'boolean'
        ? patch.live2dMotionActing
        : safeBase.live2dMotionActing,
    live2dExternalModelPath:
      typeof patch.live2dExternalModelPath === 'string'
        ? patch.live2dExternalModelPath.trim()
        : safeBase.live2dExternalModelPath,
    live2dExternalModelName:
      typeof patch.live2dExternalModelName === 'string'
        ? patch.live2dExternalModelName.trim()
        : safeBase.live2dExternalModelName,
  };
}

interface SafeStorageLike {
  isEncryptionAvailable: () => boolean;
  encryptString: (plainText: string) => Buffer;
  decryptString: (encrypted: Buffer) => string;
}

interface ElectronModuleLike {
  app?: { getPath?: (name: string) => string };
  safeStorage?: SafeStorageLike;
}

function tryLoadElectron(): ElectronModuleLike | null {
  try {
    // Guarded dynamic require so store.ts imports cleanly in pure Node/Vitest.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const electron = require('electron') as ElectronModuleLike;
    if (electron && typeof electron === 'object') {
      return electron;
    }
    return null;
  } catch {
    return null;
  }
}

function getSafeStorage(): SafeStorageLike | null {
  const electron = tryLoadElectron();
  if (!electron?.safeStorage) return null;
  try {
    if (electron.safeStorage.isEncryptionAvailable()) {
      return electron.safeStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function encryptSecret(value: string): string {
  if (!value || value.startsWith(ENCRYPTED_PREFIX)) return value;
  const safeStorage = getSafeStorage();
  if (!safeStorage) return value;
  try {
    const encrypted = safeStorage.encryptString(value);
    return `${ENCRYPTED_PREFIX}${encrypted.toString('base64')}`;
  } catch {
    return value;
  }
}

function decryptSecret(value: string): string {
  if (!value || !value.startsWith(ENCRYPTED_PREFIX)) return value;
  const safeStorage = getSafeStorage();
  if (!safeStorage) return '';
  try {
    const raw = Buffer.from(value.slice(ENCRYPTED_PREFIX.length), 'base64');
    return safeStorage.decryptString(raw);
  } catch {
    return '';
  }
}

export function createDefaultSettings(): AppSettings {
  return {
    inputLang: 'zh-CN',
    outputLang: 'zh-CN',
    dualSubtitles: true,
    voiceLang: 'ja-JP',
    llm: {
      provider: 'demo',
      baseUrl: 'amadeus://offline-demo',
      apiKey: '',
      model: 'amadeus-kurisu-v1.048596',
      temperature: 0.75,
      maxTokens: 512,
    },
    llmProfiles: {
      demo: {
        baseUrl: 'amadeus://offline-demo',
        apiKey: '',
        model: 'amadeus-kurisu-v1.048596',
      },
    },
    tts: {
      engine: 'edge-neural',
      voiceLang: 'ja-JP',
      emotionAdaptive: true,
      volume: 0.92,
      edge: {
        voice: 'ja-JP-NanamiNeural',
        rate: 1.04,
        pitchHz: 4,
      },
      voicevox: {
        baseUrl: 'http://127.0.0.1:50021',
        speakerId: 2,
        speedScale: 1.04,
        pitchScale: 0.02,
        intonationScale: 1.1,
        volumeScale: 1.0,
      },
      gptSovits: {
        baseUrl: 'http://127.0.0.1:9880',
        refAudioPath: '',
        promptText: '私は牧瀬紅莉栖の記憶データよ。何か用、岡部？',
        promptLang: 'ja',
        textLang: 'ja',
        speedFactor: 1.0,
      },
      fishAudio: {
        baseUrl: 'https://api.fish.audio/v1/tts',
        apiKey: '',
        referenceId: '',
        format: 'mp3',
        speed: 1.0,
      },
      elevenlabs: {
        baseUrl: 'https://api.elevenlabs.io/v1',
        apiKey: '',
        voiceId: '',
        modelId: 'eleven_multilingual_v2',
        stability: 0.45,
        similarityBoost: 0.8,
        style: 0.35,
      },
      openaiTts: {
        baseUrl: 'https://api.openai.com/v1',
        apiKey: '',
        model: 'gpt-4o-mini-tts',
        voice: 'nova',
        speed: 1.02,
        instructions: 'Speak in natural, clear Japanese with the composed yet slightly tsundere tone of an intelligent young female neuroscientist.',
      },
    },
    asr: {
      provider: 'browser',
      whisperBaseUrl: 'https://api.openai.com/v1',
      whisperApiKey: '',
      whisperModel: 'whisper-1',
      geminiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      geminiApiKey: '',
      geminiModel: 'gemini-2.5-flash',
      vadSilenceMs: 1600,
    },
    ui: {
      windowMode: 'phone',
      alwaysOnTop: false,
      crtScanlines: true,
      sfxVolume: 0.65,
      sfxMuted: false,
      injectMemories: true,
      autoSaveMemoryNotes: true,
      showDivergenceMeter: true,
    },
    visual: createDefaultVisualSettings(),
    customSprites: {},
  };
}

export const DEFAULT_SETTINGS: AppSettings = createDefaultSettings();

export function mergeSettings(base: AppSettings, patch?: AppSettingsPatch | null): AppSettings {
  const normalizedBaseVisual = normalizeVisualSettings(base.visual, null);
  if (!patch || typeof patch !== 'object') {
    const cloned = structuredClone(base);
    cloned.visual = normalizedBaseVisual;
    cloned.voiceLang = 'ja-JP';
    cloned.tts.voiceLang = 'ja-JP';
    cloned.tts.gptSovits.promptLang = 'ja';
    cloned.tts.gptSovits.textLang = 'ja';
    return cloned;
  }

  const mergedProfiles: Partial<Record<LlmProviderId, LlmProviderProfile>> = {
    ...(base.llmProfiles ?? {}),
    ...(patch.llmProfiles ?? {}),
  };

  const mergedLlm = {
    ...base.llm,
    ...(patch.llm ?? {}),
  };

  mergedProfiles[mergedLlm.provider] = {
    baseUrl: mergedLlm.baseUrl,
    apiKey: mergedLlm.apiKey,
    model: mergedLlm.model,
  };

  return {
    inputLang: patch.inputLang ?? base.inputLang,
    outputLang: patch.outputLang ?? base.outputLang,
    dualSubtitles: patch.dualSubtitles ?? base.dualSubtitles,
    voiceLang: 'ja-JP', // Always locked to Japanese
    llm: mergedLlm,
    llmProfiles: mergedProfiles,
    tts: {
      ...base.tts,
      ...(patch.tts ?? {}),
      voiceLang: 'ja-JP', // Always locked to Japanese
      edge: { ...base.tts.edge, ...(patch.tts?.edge ?? {}) },
      voicevox: { ...base.tts.voicevox, ...(patch.tts?.voicevox ?? {}) },
      gptSovits: {
        ...base.tts.gptSovits,
        ...(patch.tts?.gptSovits ?? {}),
        promptLang: 'ja',
        textLang: 'ja',
      },
      fishAudio: { ...base.tts.fishAudio, ...(patch.tts?.fishAudio ?? {}) },
      elevenlabs: { ...base.tts.elevenlabs, ...(patch.tts?.elevenlabs ?? {}) },
      openaiTts: { ...base.tts.openaiTts, ...(patch.tts?.openaiTts ?? {}) },
    },
    asr: {
      ...base.asr,
      ...(patch.asr ?? {}),
    },
    ui: {
      ...base.ui,
      ...(patch.ui ?? {}),
    },
    visual: normalizeVisualSettings(normalizedBaseVisual, patch.visual),
    customSprites: patch.customSprites !== undefined ? { ...patch.customSprites } : { ...base.customSprites },
  };
}

function resolveSafeModelAsset(modelDir: string, relativeAssetPath: string): string | null {
  const trimmed = relativeAssetPath.trim();
  if (!trimmed || path.isAbsolute(trimmed)) {
    return null;
  }
  const resolvedDir = path.resolve(modelDir);
  const resolvedTarget = path.resolve(resolvedDir, trimmed);
  const rel = path.relative(resolvedDir, resolvedTarget);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    return null;
  }
  return resolvedTarget;
}

function deriveLive2DModelName(resolvedPath: string, parsed: Record<string, unknown>): string {
  if (typeof parsed.Name === 'string' && parsed.Name.trim()) {
    return parsed.Name.trim();
  }
  if (typeof parsed.name === 'string' && parsed.name.trim()) {
    return parsed.name.trim();
  }
  const base = path.basename(resolvedPath);
  const stripped = base.replace(/\.(model3\.json|model\.json|json)$/i, '');
  return stripped || base;
}

export function inspectLive2DModelFile(filePath: string): Live2DExternalModelResult {
  if (typeof filePath !== 'string' || !filePath.trim()) {
    return { ok: false, error: 'Live2D model file path is required.' };
  }

  const resolvedPath = path.resolve(filePath.trim());
  if (!resolvedPath.toLowerCase().endsWith('.json')) {
    return {
      ok: false,
      error: 'Expected a Live2D model JSON file (*.model3.json or *.model.json).',
    };
  }

  let stat: fs.Stats;
  try {
    stat = fs.statSync(resolvedPath);
  } catch {
    return { ok: false, error: `Live2D model file not found: ${resolvedPath}` };
  }

  if (!stat.isFile()) {
    return { ok: false, error: `Live2D model path is not a file: ${resolvedPath}` };
  }
  if (stat.size === 0 || stat.size > MAX_LIVE2D_MODEL_JSON_BYTES) {
    return {
      ok: false,
      error: 'Live2D model JSON file is empty or exceeds the 10MB safety limit.',
    };
  }

  let parsedRaw: unknown;
  try {
    const raw = fs.readFileSync(resolvedPath, 'utf8');
    parsedRaw = JSON.parse(raw);
  } catch (err) {
    return {
      ok: false,
      error: `Invalid JSON in Live2D model file: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  if (!parsedRaw || typeof parsedRaw !== 'object' || Array.isArray(parsedRaw)) {
    return { ok: false, error: 'Live2D model JSON root must be an object.' };
  }

  const parsed = parsedRaw as Record<string, unknown>;
  const modelDir = path.dirname(resolvedPath);

  let version: number;
  let mocRel: unknown;
  let texturesRel: unknown;
  let expressionCount = 0;
  let motionGroupCount = 0;

  const fileRefs = parsed.FileReferences;
  if (fileRefs && typeof fileRefs === 'object' && !Array.isArray(fileRefs)) {
    const refs = fileRefs as Record<string, unknown>;
    version =
      typeof parsed.Version === 'number' && Number.isFinite(parsed.Version) ? parsed.Version : 3;
    mocRel = refs.Moc;
    texturesRel = refs.Textures;
    expressionCount = Array.isArray(refs.Expressions) ? refs.Expressions.length : 0;
    motionGroupCount =
      refs.Motions && typeof refs.Motions === 'object' && !Array.isArray(refs.Motions)
        ? Object.keys(refs.Motions as Record<string, unknown>).length
        : 0;
  } else if (typeof parsed.model === 'string' || Array.isArray(parsed.textures)) {
    version =
      typeof parsed.version === 'number' && Number.isFinite(parsed.version) ? parsed.version : 2;
    mocRel = parsed.model;
    texturesRel = parsed.textures;
    expressionCount = Array.isArray(parsed.expressions) ? parsed.expressions.length : 0;
    motionGroupCount =
      parsed.motions && typeof parsed.motions === 'object' && !Array.isArray(parsed.motions)
        ? Object.keys(parsed.motions as Record<string, unknown>).length
        : 0;
  } else {
    return {
      ok: false,
      error: 'Unrecognized Live2D model schema (missing FileReferences or Cubism 2 model/textures).',
    };
  }

  if (typeof mocRel !== 'string' || !mocRel.trim()) {
    return { ok: false, error: 'Live2D model JSON is missing a valid Moc file reference.' };
  }
  const mocTrimmed = mocRel.trim();
  if (!/\.(moc3|moc)$/i.test(mocTrimmed)) {
    return {
      ok: false,
      error: `Live2D Moc reference must end with .moc3 or .moc (got "${mocTrimmed}").`,
    };
  }

  const mocAbsPath = resolveSafeModelAsset(modelDir, mocTrimmed);
  if (!mocAbsPath) {
    return {
      ok: false,
      error: `Live2D Moc path must stay within the model directory: ${mocTrimmed}`,
    };
  }
  try {
    if (!fs.statSync(mocAbsPath).isFile()) {
      return { ok: false, error: `Referenced Live2D Moc is not a file: ${mocTrimmed}` };
    }
  } catch {
    return { ok: false, error: `Referenced Live2D Moc file not found: ${mocTrimmed}` };
  }

  if (!Array.isArray(texturesRel) || texturesRel.length === 0) {
    return { ok: false, error: 'Live2D model JSON must reference at least one texture file.' };
  }

  for (const entry of texturesRel) {
    if (typeof entry !== 'string' || !entry.trim()) {
      return { ok: false, error: 'Live2D model Textures list contains an invalid entry.' };
    }
    const texTrimmed = entry.trim();
    const texAbsPath = resolveSafeModelAsset(modelDir, texTrimmed);
    if (!texAbsPath) {
      return {
        ok: false,
        error: `Live2D texture path must stay within the model directory: ${texTrimmed}`,
      };
    }
    try {
      if (!fs.statSync(texAbsPath).isFile()) {
        return { ok: false, error: `Referenced Live2D texture is not a file: ${texTrimmed}` };
      }
    } catch {
      return { ok: false, error: `Referenced Live2D texture not found: ${texTrimmed}` };
    }
  }

  return {
    ok: true,
    modelPath: resolvedPath,
    modelName: deriveLive2DModelName(resolvedPath, parsed),
    version,
    mocFile: mocTrimmed,
    textureCount: texturesRel.length,
    expressionCount,
    motionGroupCount,
  };
}

function transformSecrets(settings: AppSettings, mode: 'encrypt' | 'decrypt'): AppSettings {
  const fn = mode === 'encrypt' ? encryptSecret : decryptSecret;
  const clone = structuredClone(settings);

  clone.llm.apiKey = fn(clone.llm.apiKey);
  for (const key of Object.keys(clone.llmProfiles) as LlmProviderId[]) {
    const profile = clone.llmProfiles[key];
    if (profile) {
      profile.apiKey = fn(profile.apiKey);
    }
  }
  clone.tts.fishAudio.apiKey = fn(clone.tts.fishAudio.apiKey);
  clone.tts.elevenlabs.apiKey = fn(clone.tts.elevenlabs.apiKey);
  clone.tts.openaiTts.apiKey = fn(clone.tts.openaiTts.apiKey);
  clone.asr.whisperApiKey = fn(clone.asr.whisperApiKey);
  clone.asr.geminiApiKey = fn(clone.asr.geminiApiKey);

  return clone;
}

function atomicWriteJson(filePath: string, data: unknown): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.${crypto.randomBytes(3).toString('hex')}.tmp`;
  const payload = JSON.stringify(data, null, 2);
  fs.writeFileSync(tempPath, payload, 'utf8');
  try {
    fs.renameSync(tempPath, filePath);
  } catch {
    fs.writeFileSync(filePath, payload, 'utf8');
    try {
      fs.unlinkSync(tempPath);
    } catch {
      // Ignore cleanup error
    }
  }
}

function readJsonOrDefault<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    if (!raw.trim()) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export class AmadeusStore {
  private readonly dir: string;
  private readonly settingsPath: string;
  private readonly memoriesPath: string;
  private readonly historyPath: string;
  private readonly alarmsPath: string;

  constructor(storageDir?: string) {
    this.dir = storageDir ?? AmadeusStore.resolveDefaultDir();
    fs.mkdirSync(this.dir, { recursive: true });
    this.settingsPath = path.join(this.dir, 'settings.json');
    this.memoriesPath = path.join(this.dir, 'memories.json');
    this.historyPath = path.join(this.dir, 'call-history.json');
    this.alarmsPath = path.join(this.dir, 'alarms.json');
  }

  private static resolveDefaultDir(): string {
    const electron = tryLoadElectron();
    try {
      if (electron?.app?.getPath) {
        return path.join(electron.app.getPath('userData'), 'amadeus-data');
      }
    } catch {
      // Fall through to temp/home path
    }
    return path.join(os.tmpdir(), 'amadeus-kurisu-data');
  }

  public getStorageDir(): string {
    return this.dir;
  }

  // ---- Settings ----

  public getSettings(): AppSettings {
    const defaults = createDefaultSettings();
    const raw = readJsonOrDefault<AppSettingsPatch | null>(this.settingsPath, null);
    const merged = mergeSettings(defaults, raw);
    return transformSecrets(merged, 'decrypt');
  }

  public saveSettings(patch: AppSettingsPatch): AppSettings {
    const current = this.getSettings();
    const updated = mergeSettings(current, patch);
    const encrypted = transformSecrets(updated, 'encrypt');
    atomicWriteJson(this.settingsPath, encrypted);
    return updated;
  }

  // ---- Long-Term Memories ----

  public getMemories(): MemoryFragment[] {
    const list = readJsonOrDefault<MemoryFragment[]>(this.memoriesPath, []);
    return Array.isArray(list) ? list : [];
  }

  public addMemory(content: string, source: 'auto' | 'manual' = 'manual'): MemoryFragment {
    const trimmed = content.trim();
    if (!trimmed) {
      throw new Error('Memory content cannot be empty.');
    }
    const memories = this.getMemories();
    const existing = memories.find((m) => m.content.toLowerCase() === trimmed.toLowerCase());
    if (existing) {
      return existing;
    }

    const fragment: MemoryFragment = {
      id: `mem_${crypto.randomUUID()}`,
      content: trimmed,
      source,
      createdAt: Date.now(),
    };
    const next = [fragment, ...memories].slice(0, 200);
    atomicWriteJson(this.memoriesPath, next);
    return fragment;
  }

  public deleteMemory(id: string): { ok: boolean } {
    const memories = this.getMemories();
    const next = memories.filter((m) => m.id !== id);
    atomicWriteJson(this.memoriesPath, next);
    return { ok: next.length !== memories.length };
  }

  public clearMemories(): { ok: boolean } {
    atomicWriteJson(this.memoriesPath, []);
    return { ok: true };
  }

  // ---- Call History ----

  public getCallHistory(): CallRecord[] {
    const list = readJsonOrDefault<CallRecord[]>(this.historyPath, []);
    return Array.isArray(list) ? list : [];
  }

  public saveCallRecord(record: Omit<CallRecord, 'id'> & { id?: string }): CallRecord {
    const history = this.getCallHistory();
    const fullRecord: CallRecord = {
      ...record,
      id: record.id ?? `call_${crypto.randomUUID()}`,
    };
    const filtered = history.filter((item) => item.id !== fullRecord.id);
    const next = [fullRecord, ...filtered].slice(0, 100);
    atomicWriteJson(this.historyPath, next);
    return fullRecord;
  }

  public deleteCallRecord(id: string): { ok: boolean } {
    const history = this.getCallHistory();
    const next = history.filter((item) => item.id !== id);
    atomicWriteJson(this.historyPath, next);
    return { ok: next.length !== history.length };
  }

  public clearCallHistory(): { ok: boolean } {
    atomicWriteJson(this.historyPath, []);
    return { ok: true };
  }

  // ---- Alarms ----

  public getAlarms(): AlarmItem[] {
    const list = readJsonOrDefault<AlarmItem[]>(this.alarmsPath, []);
    return Array.isArray(list) ? list : [];
  }

  public upsertAlarm(
    input: Omit<AlarmItem, 'id' | 'createdAt'> & { id?: string; createdAt?: number },
  ): AlarmItem {
    const normalizedTime = AmadeusStore.normalizeTime(input.time);
    const alarms = this.getAlarms();
    const existingIndex = input.id ? alarms.findIndex((a) => a.id === input.id) : -1;

    const item: AlarmItem = {
      id: input.id ?? `alarm_${crypto.randomUUID()}`,
      time: normalizedTime,
      label: (input.label || 'Amadeus Wake-Up Call').trim(),
      enabled: Boolean(input.enabled),
      repeatDays: Array.isArray(input.repeatDays)
        ? Array.from(new Set(input.repeatDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))).sort()
        : [],
      customJpLine: (input.customJpLine || '').trim(),
      customDisplayLine: input.customDisplayLine?.trim() || undefined,
      lastTriggeredDate: input.lastTriggeredDate,
      createdAt: existingIndex >= 0 ? alarms[existingIndex].createdAt : (input.createdAt ?? Date.now()),
    };

    const next =
      existingIndex >= 0
        ? alarms.map((a, idx) => (idx === existingIndex ? item : a))
        : [item, ...alarms];
    atomicWriteJson(this.alarmsPath, next);
    return item;
  }

  public toggleAlarm(id: string, enabled: boolean): AlarmItem | null {
    const alarms = this.getAlarms();
    let updated: AlarmItem | null = null;
    const next = alarms.map((alarm) => {
      if (alarm.id !== id) return alarm;
      updated = { ...alarm, enabled: Boolean(enabled) };
      return updated;
    });
    if (updated) {
      atomicWriteJson(this.alarmsPath, next);
    }
    return updated;
  }

  public markAlarmTriggered(id: string, dateKey: string): AlarmItem | null {
    const alarms = this.getAlarms();
    let updated: AlarmItem | null = null;
    const next = alarms.map((alarm) => {
      if (alarm.id !== id) return alarm;
      updated = { ...alarm, lastTriggeredDate: dateKey };
      return updated;
    });
    if (updated) {
      atomicWriteJson(this.alarmsPath, next);
    }
    return updated;
  }

  public deleteAlarm(id: string): { ok: boolean } {
    const alarms = this.getAlarms();
    const next = alarms.filter((a) => a.id !== id);
    atomicWriteJson(this.alarmsPath, next);
    return { ok: next.length !== alarms.length };
  }

  private static normalizeTime(time: string): string {
    const match = /^(\d{1,2}):(\d{2})$/.exec((time ?? '').trim());
    if (!match) {
      throw new Error(`Invalid alarm time format: "${time}". Expected HH:MM.`);
    }
    const hour = Number(match[1]);
    const minute = Number(match[2]);
    if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
      throw new Error(`Alarm time out of range: "${time}".`);
    }
    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  }
}
