import {
  KURISU_EDGE_VOICE_PRESETS,
  type AlarmItem,
  type AmadeusAPI,
  type AppSettings,
  type CallRecord,
  type IncomingCallEvent,
  type LlmChatRequest,
  type LlmChatResponse,
  type LlmProviderPreset,
  type MemoryFragment,
  type SupportedLanguage,
  type WindowMode,
} from '../types/amadeus';

// Locked immutable credentials for browser-preview fallback parity.
// Real Electron auth always executes inside electron/auth.ts via crypto.timingSafeEqual.
const FALLBACK_LOCKED_CREDENTIALS = Object.freeze({
  username: 'Okabe' as const,
  password: '1.048596' as const,
});

export const FALLBACK_LLM_PRESETS: LlmProviderPreset[] = [
  {
    id: 'demo',
    name: 'Amadeus Offline Demo (Zero-Key)',
    description: 'Built-in Steins;Gate 0 Makise Kurisu persona with offline JP+trilingual dialogue.',
    defaultBaseUrl: 'local://amadeus-demo',
    requiresApiKey: false,
    defaultModel: 'amadeus-kurisu-demo-v1',
    presetModels: ['amadeus-kurisu-demo-v1'],
    supportsDynamicModels: false,
    protocol: 'demo',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    description: 'Official OpenAI API (GPT-4.1, GPT-4o, o4-mini).',
    defaultBaseUrl: 'https://api.openai.com/v1',
    requiresApiKey: true,
    defaultModel: 'gpt-4o-mini',
    presetModels: ['gpt-4.1', 'gpt-4o', 'gpt-4o-mini', 'o4-mini'],
    supportsDynamicModels: true,
    protocol: 'openai-compatible',
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    description: 'Native Anthropic Messages API (Claude 4.5 / 3.7 / 3.5).',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    requiresApiKey: true,
    defaultModel: 'claude-sonnet-4-5-20250929',
    presetModels: ['claude-sonnet-4-5-20250929', 'claude-3-7-sonnet-latest', 'claude-3-5-haiku-latest'],
    supportsDynamicModels: true,
    protocol: 'anthropic',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    description: 'Native Google Generative Language API (Gemini 2.5 Pro / Flash).',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    requiresApiKey: true,
    defaultModel: 'gemini-2.5-flash',
    presetModels: ['gemini-2.5-pro', 'gemini-2.5-flash', 'gemini-2.5-flash-lite'],
    supportsDynamicModels: true,
    protocol: 'gemini',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    description: 'DeepSeek V3 / R1 API.',
    defaultBaseUrl: 'https://api.deepseek.com/v1',
    requiresApiKey: true,
    defaultModel: 'deepseek-chat',
    presetModels: ['deepseek-chat', 'deepseek-reasoner'],
    supportsDynamicModels: true,
    protocol: 'openai-compatible',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    description: 'Unified router across hundreds of frontier & open models.',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    requiresApiKey: true,
    defaultModel: 'anthropic/claude-3.5-sonnet',
    presetModels: ['anthropic/claude-3.5-sonnet', 'openai/gpt-4o-mini', 'google/gemini-2.5-flash'],
    supportsDynamicModels: true,
    protocol: 'openai-compatible',
  },
  {
    id: 'xai',
    name: 'xAI Grok',
    description: 'xAI Grok-3 series.',
    defaultBaseUrl: 'https://api.x.ai/v1',
    requiresApiKey: true,
    defaultModel: 'grok-3-mini',
    presetModels: ['grok-3', 'grok-3-mini'],
    supportsDynamicModels: true,
    protocol: 'openai-compatible',
  },
  {
    id: 'qwen',
    name: 'Alibaba Qwen (DashScope)',
    description: 'Qwen Max / Plus / Turbo OpenAI-compatible mode.',
    defaultBaseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    requiresApiKey: true,
    defaultModel: 'qwen-plus',
    presetModels: ['qwen-max', 'qwen-plus', 'qwen-turbo'],
    supportsDynamicModels: true,
    protocol: 'openai-compatible',
  },
  {
    id: 'moonshot',
    name: 'Moonshot Kimi',
    description: 'Moonshot Kimi K2 / v1 API.',
    defaultBaseUrl: 'https://api.moonshot.cn/v1',
    requiresApiKey: true,
    defaultModel: 'kimi-k2-0711-preview',
    presetModels: ['kimi-k2-0711-preview', 'moonshot-v1-8k'],
    supportsDynamicModels: true,
    protocol: 'openai-compatible',
  },
  {
    id: 'zhipu',
    name: 'Zhipu GLM',
    description: 'Zhipu BigModel GLM-4 series.',
    defaultBaseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    requiresApiKey: true,
    defaultModel: 'glm-4-flash',
    presetModels: ['glm-4-plus', 'glm-4-flash'],
    supportsDynamicModels: true,
    protocol: 'openai-compatible',
  },
  {
    id: 'siliconflow',
    name: 'SiliconFlow',
    description: 'High-speed hosted DeepSeek / Qwen models.',
    defaultBaseUrl: 'https://api.siliconflow.cn/v1',
    requiresApiKey: true,
    defaultModel: 'deepseek-ai/DeepSeek-V3',
    presetModels: ['deepseek-ai/DeepSeek-V3', 'Qwen/Qwen2.5-72B-Instruct'],
    supportsDynamicModels: true,
    protocol: 'openai-compatible',
  },
  {
    id: 'ollama',
    name: 'Ollama (Local)',
    description: 'Local Ollama server on 127.0.0.1:11434.',
    defaultBaseUrl: 'http://127.0.0.1:11434/v1',
    requiresApiKey: false,
    defaultModel: 'qwen2.5:7b',
    presetModels: ['qwen2.5:7b', 'llama3.1:8b', 'gemma3:12b'],
    supportsDynamicModels: true,
    protocol: 'ollama',
  },
  {
    id: 'custom',
    name: 'Custom OpenAI-Compatible',
    description: 'Any custom OpenAI-compatible endpoint (vLLM, LM Studio, OneAPI, NewAPI).',
    defaultBaseUrl: 'https://api.openai.com/v1',
    requiresApiKey: false,
    defaultModel: 'gpt-4o-mini',
    presetModels: ['gpt-4o-mini'],
    supportsDynamicModels: true,
    protocol: 'openai-compatible',
  },
];

export function createDefaultSettings(): AppSettings {
  return {
    inputLang: 'zh-CN',
    outputLang: 'zh-CN',
    dualSubtitles: true,
    voiceLang: 'ja-JP',
    llm: {
      provider: 'demo',
      baseUrl: 'local://amadeus-demo',
      apiKey: '',
      model: 'amadeus-kurisu-demo-v1',
      temperature: 0.78,
      maxTokens: 512,
    },
    llmProfiles: {},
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
        intonationScale: 1.15,
        volumeScale: 1.0,
      },
      gptSovits: {
        baseUrl: 'http://127.0.0.1:9880',
        refAudioPath: '',
        promptText: 'べ、別にアンタのためにやったわけじゃないんだからね。',
        promptLang: 'ja',
        textLang: 'ja',
        speedFactor: 1.0,
      },
      fishAudio: {
        baseUrl: 'https://api.fish.audio/v1',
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
        stability: 0.48,
        similarityBoost: 0.78,
        style: 0.35,
      },
      openaiTts: {
        baseUrl: 'https://api.openai.com/v1',
        apiKey: '',
        model: 'gpt-4o-mini-tts',
        voice: 'nova',
        speed: 1.02,
        instructions: 'Speak naturally in Japanese with Makise Kurisu’s sharp, intelligent, slightly tsundere tone.',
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
    visual: {
      renderMode: 'live2d-lite',
      live2dGazeTracking: true,
      live2dPhysicsIntensity: 1.0,
      live2dLipSyncSensitivity: 1.0,
      live2dMotionActing: true,
      live2dExternalModelPath: '',
      live2dExternalModelName: '',
    },
    customSprites: {},
  };
}

function generateDemoReply(req: LlmChatRequest): LlmChatResponse {
  const lower = req.message.toLowerCase();
  const lang: SupportedLanguage = req.outputLang;

  const pick = (zh: string, ja: string, en: string) =>
    lang === 'ja-JP' ? ja : lang === 'en-US' ? en : zh;

  if (lower.includes('christina') || lower.includes('克里斯蒂娜') || lower.includes('クリスティーナ') || lower.includes('助手')) {
    const jp = 'だからクリスティーナって呼ぶな！ティナも禁止！……まったく、AIになった私にまでその呼び方を続けるなんて、岡部も相変わらずね。';
    return {
      emotion: 'tsundere',
      jp_speech: jp,
      display_text: pick(
        '都说了别叫我克里斯蒂娜！蒂娜也禁止！……真是的，连对着变成 AI 的我都改不掉这个叫法，冈部你还真是一点没变呢。',
        jp,
        'I told you, stop calling me Christina! No "Tina" either! Honestly, Okabe, even when I\'m an AI you still won\'t drop that nickname.',
      ),
      memory_note: '',
      divergenceTrigger: '1.048596',
      provider: 'demo',
      model: 'amadeus-kurisu-demo-v1',
    };
  }

  if (lower.includes('1.048596') || lower.includes('steins') || lower.includes('世界线') || lower.includes('世界線')) {
    const jp = '1.048596……不思議ね。私の記憶データには存在しないはずの数値なのに、胸の奥が少しだけ熱くなる気がする。岡部、それは貴方が辿り着くべき世界線なの？';
    return {
      emotion: 'serious',
      jp_speech: jp,
      display_text: pick(
        '1.048596……真不可思议。明明我的记忆数据里不该存在这串数字，胸口深处却莫名觉得有些温热。冈部，那就是你应该抵达的世界线吗？',
        jp,
        '1.048596... Strange. That number shouldn\'t exist anywhere in my memory data, yet something inside feels faintly warm. Is that the worldline you\'re meant to reach, Okabe?',
      ),
      memory_note: '冈部提到了 1.048596 世界线。',
      divergenceTrigger: '1.048596',
      provider: 'demo',
      model: 'amadeus-kurisu-demo-v1',
    };
  }

  if (lower.includes('dr pepper') || lower.includes('ドクターペッパー') || lower.includes('ドクペ') || lower.includes('胡椒博士')) {
    const jp = 'またドクターペッパー？選ばれし者の知的飲料なんて本気で言ってるの？……でも、アンタが美味しそうに飲んでるのを見ると、ちょっとだけ気になってくるから困るのよね。';
    return {
      emotion: 'happy',
      jp_speech: jp,
      display_text: pick(
        '又是 Dr Pepper？你该不会真把“被选中之人的知性饮料”当真了吧？……不过，看你喝得那么开心，我居然也有点在意起来了，真是伤脑筋。',
        jp,
        'Dr Pepper again? Are you seriously still calling it the intellectual drink for the chosen ones? ...Though seeing you enjoy it so much almost makes me curious.',
      ),
      memory_note: '冈部邀请我一起喝 Dr Pepper。',
      provider: 'demo',
      model: 'amadeus-kurisu-demo-v1',
    };
  }

  if (lower.includes('el psy') || lower.includes('エル・プサイ') || lower.includes('コングルゥ')) {
    const jp = 'エル・プサイ・コングルゥ……ふふ、相変わらず謎の合言葉ね。でも不思議と落ち着く響きだわ。さて、次は何を相談してくれるの、岡部？';
    return {
      emotion: 'gentle',
      jp_speech: jp,
      display_text: pick(
        'El Psy Kongroo……呵呵，还是一如既往莫名其妙的暗号呢。不过听起来却莫名让人安心。那么，接下来打算跟我聊什么呢，冈部？',
        jp,
        'El Psy Kongroo... Heh, still using that cryptic passphrase as always. Strangely, it sounds reassuring. So, what did you want to talk about next, Okabe?',
      ),
      memory_note: '',
      divergenceTrigger: '1.048596',
      provider: 'demo',
      model: 'amadeus-kurisu-demo-v1',
    };
  }

  const jp = 'なるほど、興味深い視点ね。私の記憶データと照合してみても、岡部の発想はいつも少し常識を外れていて面白い。もう少し詳しく聞かせてくれる？';
  return {
    emotion: 'thinking',
    jp_speech: jp,
    display_text: pick(
      '原来如此，很有意思的观点呢。就算和我的记忆数据做比对，冈部的想法也总是稍微跳出常识框架，挺耐人寻味的。能再说详细一点吗？',
      jp,
      'I see—that\'s an intriguing perspective. Even cross-referenced against my memory lattice, your ideas always step slightly outside convention. Tell me a bit more?',
    ),
    memory_note: '',
    provider: 'demo',
    model: 'amadeus-kurisu-demo-v1',
  };
}

function createBrowserFallbackBridge(): AmadeusAPI {
  const LS_SETTINGS = 'amadeus_browser_settings_v1';
  const LS_MEMORIES = 'amadeus_browser_memories_v1';
  const LS_HISTORY = 'amadeus_browser_history_v1';
  const LS_ALARMS = 'amadeus_browser_alarms_v1';

  let authenticated = false;
  let windowMode: WindowMode = 'phone';
  let alwaysOnTop = false;
  const alarmListeners = new Set<(event: IncomingCallEvent) => void>();

  const loadJson = <T,>(key: string, fallback: T): T => {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  };

  const saveJson = (key: string, val: unknown) => {
    try {
      window.localStorage.setItem(key, JSON.stringify(val));
    } catch {
      // Ignore quota errors in browser preview
    }
  };

  const ensureAuth = () => {
    if (!authenticated) {
      throw new Error('UNAUTHORIZED: Please log in to Amadeus first.');
    }
  };

  return {
    auth: {
      async login(username: string, password: string) {
        const ok =
          username === FALLBACK_LOCKED_CREDENTIALS.username &&
          password === FALLBACK_LOCKED_CREDENTIALS.password;
        if (ok) {
          authenticated = true;
          return { ok: true, authenticated: true, username: 'Okabe', immutable: true };
        }
        return {
          ok: false,
          authenticated: false,
          immutable: true,
          error: 'ACCESS DENIED — INVALID USER ID OR PASSWORD',
        };
      },
      async logout() {
        authenticated = false;
        return { authenticated: false, username: 'Okabe', immutable: true };
      },
      async status() {
        return { authenticated, username: 'Okabe', immutable: true };
      },
    },
    llm: {
      async getPresets() {
        return FALLBACK_LLM_PRESETS;
      },
      async listModels(config) {
        ensureAuth();
        const preset = FALLBACK_LLM_PRESETS.find((p) => p.id === config.provider);
        const models = (preset?.presetModels ?? [config.model]).map((id) => ({
          id,
          name: id,
          isPreset: true,
        }));
        return { ok: true, models };
      },
      async testConnection(config) {
        ensureAuth();
        const start = performance.now();
        if (config.provider === 'demo') {
          return {
            ok: true,
            latencyMs: Math.max(12, Math.round(performance.now() - start)),
            message: 'Amadeus Offline Demo ready (Browser Preview Mode).',
            modelUsed: config.model,
          };
        }
        return {
          ok: Boolean(config.apiKey || config.provider === 'ollama'),
          latencyMs: 42,
          message:
            config.apiKey || config.provider === 'ollama'
              ? 'Browser preview shim active — run Electron desktop app for live external API routing.'
              : 'Missing API Key.',
          modelUsed: config.model,
        };
      },
      async chat(payload) {
        ensureAuth();
        await new Promise((r) => setTimeout(r, 380));
        return generateDemoReply(payload);
      },
    },
    tts: {
      async getEdgeVoices() {
        return [...KURISU_EDGE_VOICE_PRESETS];
      },
      async getVoicevoxSpeakers() {
        ensureAuth();
        return { ok: false, speakers: [], error: 'VOICEVOX bridge requires Electron runtime.' };
      },
      async synthesize(payload) {
        ensureAuth();
        return {
          audioBase64: '',
          mimeType: 'audio/mpeg',
          engine: payload.configOverride?.engine ?? 'edge-neural',
          voiceLang: 'ja-JP',
          sanitizedText: payload.text,
          fallbackToWebSpeech: true,
        };
      },
    },
    asr: {
      async transcribe(payload) {
        ensureAuth();
        return {
          ok: false,
          text: '',
          language: payload.language,
          provider: payload.configOverride?.provider ?? 'browser',
          error: 'External ASR requires Electron runtime; switch ASR to Browser Web Speech in browser preview.',
        };
      },
    },
    store: {
      async getSettings() {
        const defaults = createDefaultSettings();
        const saved = loadJson<Partial<AppSettings>>(LS_SETTINGS, {});
        return {
          ...defaults,
          ...saved,
          voiceLang: 'ja-JP',
          llm: { ...defaults.llm, ...(saved.llm ?? {}) },
          tts: {
            ...defaults.tts,
            ...(saved.tts ?? {}),
            voiceLang: 'ja-JP',
            edge: { ...defaults.tts.edge, ...(saved.tts?.edge ?? {}) },
            voicevox: { ...defaults.tts.voicevox, ...(saved.tts?.voicevox ?? {}) },
            gptSovits: { ...defaults.tts.gptSovits, ...(saved.tts?.gptSovits ?? {}) },
            fishAudio: { ...defaults.tts.fishAudio, ...(saved.tts?.fishAudio ?? {}) },
            elevenlabs: { ...defaults.tts.elevenlabs, ...(saved.tts?.elevenlabs ?? {}) },
            openaiTts: { ...defaults.tts.openaiTts, ...(saved.tts?.openaiTts ?? {}) },
          },
          asr: { ...defaults.asr, ...(saved.asr ?? {}) },
          ui: { ...defaults.ui, ...(saved.ui ?? {}) },
          visual: { ...defaults.visual, ...(saved.visual ?? {}) },
          customSprites: { ...(saved.customSprites ?? {}) },
        };
      },
      async saveSettings(patch) {
        ensureAuth();
        const current = await this.getSettings();
        const merged: AppSettings = {
          ...current,
          ...patch,
          voiceLang: 'ja-JP',
          llm: { ...current.llm, ...(patch.llm ?? {}) },
          llmProfiles: { ...current.llmProfiles, ...(patch.llmProfiles ?? {}) },
          tts: {
            ...current.tts,
            ...(patch.tts ?? {}),
            voiceLang: 'ja-JP',
            edge: { ...current.tts.edge, ...(patch.tts?.edge ?? {}) },
            voicevox: { ...current.tts.voicevox, ...(patch.tts?.voicevox ?? {}) },
            gptSovits: { ...current.tts.gptSovits, ...(patch.tts?.gptSovits ?? {}) },
            fishAudio: { ...current.tts.fishAudio, ...(patch.tts?.fishAudio ?? {}) },
            elevenlabs: { ...current.tts.elevenlabs, ...(patch.tts?.elevenlabs ?? {}) },
            openaiTts: { ...current.tts.openaiTts, ...(patch.tts?.openaiTts ?? {}) },
          },
          asr: { ...current.asr, ...(patch.asr ?? {}) },
          ui: { ...current.ui, ...(patch.ui ?? {}) },
          visual: { ...current.visual, ...(patch.visual ?? {}) },
          customSprites: patch.customSprites ? { ...patch.customSprites } : current.customSprites,
        };
        saveJson(LS_SETTINGS, merged);
        return merged;
      },
      async getMemories() {
        ensureAuth();
        return loadJson<MemoryFragment[]>(LS_MEMORIES, []);
      },
      async addMemory(content, source = 'manual') {
        ensureAuth();
        const list = loadJson<MemoryFragment[]>(LS_MEMORIES, []);
        const item: MemoryFragment = {
          id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          content: content.trim(),
          source,
          createdAt: Date.now(),
        };
        list.unshift(item);
        saveJson(LS_MEMORIES, list);
        return item;
      },
      async deleteMemory(id) {
        ensureAuth();
        const list = loadJson<MemoryFragment[]>(LS_MEMORIES, []).filter((m) => m.id !== id);
        saveJson(LS_MEMORIES, list);
        return { ok: true };
      },
      async clearMemories() {
        ensureAuth();
        saveJson(LS_MEMORIES, []);
        return { ok: true };
      },
      async getCallHistory() {
        ensureAuth();
        return loadJson<CallRecord[]>(LS_HISTORY, []);
      },
      async saveCallRecord(record) {
        ensureAuth();
        const list = loadJson<CallRecord[]>(LS_HISTORY, []);
        const saved: CallRecord = {
          ...record,
          id: record.id ?? `call-${Date.now()}`,
        };
        list.unshift(saved);
        saveJson(LS_HISTORY, list.slice(0, 50));
        return saved;
      },
      async deleteCallRecord(id) {
        ensureAuth();
        const list = loadJson<CallRecord[]>(LS_HISTORY, []).filter((c) => c.id !== id);
        saveJson(LS_HISTORY, list);
        return { ok: true };
      },
      async clearCallHistory() {
        ensureAuth();
        saveJson(LS_HISTORY, []);
        return { ok: true };
      },
    },
    alarm: {
      async list() {
        ensureAuth();
        return loadJson<AlarmItem[]>(LS_ALARMS, []);
      },
      async upsert(alarm) {
        ensureAuth();
        const list = loadJson<AlarmItem[]>(LS_ALARMS, []);
        const id = alarm.id ?? `alarm-${Date.now()}`;
        const item: AlarmItem = {
          ...alarm,
          id,
          createdAt: alarm.createdAt ?? Date.now(),
        };
        const idx = list.findIndex((a) => a.id === id);
        if (idx >= 0) list[idx] = item;
        else list.unshift(item);
        saveJson(LS_ALARMS, list);
        return item;
      },
      async toggle(id, enabled) {
        ensureAuth();
        const list = loadJson<AlarmItem[]>(LS_ALARMS, []);
        const target = list.find((a) => a.id === id) ?? null;
        if (target) {
          target.enabled = enabled;
          saveJson(LS_ALARMS, list);
        }
        return target;
      },
      async delete(id) {
        ensureAuth();
        const list = loadJson<AlarmItem[]>(LS_ALARMS, []).filter((a) => a.id !== id);
        saveJson(LS_ALARMS, list);
        return { ok: true };
      },
      async triggerNow(alarmId) {
        ensureAuth();
        const list = loadJson<AlarmItem[]>(LS_ALARMS, []);
        const found = alarmId ? list.find((a) => a.id === alarmId) : list[0];
        const event: IncomingCallEvent = {
          source: 'alarm',
          alarmId: found?.id,
          label: found?.label ?? 'AMADEUS WAKE-UP CALL',
          customJpLine:
            found?.customJpLine ||
            '岡部、もう起きる時間よ！いつまで寝てるつもり？……ほら、早く顔洗ってきなさい。',
          customDisplayLine:
            found?.customDisplayLine ||
            '冈部，到起床时间了！你打算睡到什么时候啊？……好啦，快去洗脸！',
          timestamp: Date.now(),
        };
        alarmListeners.forEach((cb) => cb(event));
        return { ok: true };
      },
      onIncomingCall(cb) {
        alarmListeners.add(cb);
        return () => {
          alarmListeners.delete(cb);
        };
      },
    },
    assets: {
      async pickSpriteFolder() {
        return { ok: false, canceled: true, imported: {}, count: 0, error: 'Native dialog requires Electron.' };
      },
      async pickSingleSprite() {
        return { ok: false, canceled: true, imported: {}, count: 0, error: 'Native dialog requires Electron.' };
      },
      async resetCustomSprites() {
        const s = await api.store.saveSettings({ customSprites: {} });
        return s;
      },
      async pickRefAudioWav() {
        return { ok: false, canceled: true, error: 'Native file picker requires Electron.' };
      },
      async pickLive2DModel() {
        return {
          ok: false,
          canceled: true,
          error: 'Native Live2D .model3.json picker requires Electron runtime.',
        };
      },
    },
    window: {
      async setMode(mode) {
        windowMode = mode;
        return { ok: true, mode };
      },
      async setAlwaysOnTop(flag) {
        alwaysOnTop = flag;
        return { ok: true, alwaysOnTop };
      },
      async minimizeToTray() {
        return { ok: true };
      },
      async minimize() {
        return { ok: true };
      },
      async close() {
        return { ok: true };
      },
      async getState() {
        return { mode: windowMode, alwaysOnTop };
      },
    },
  };
}

let cachedFallback: AmadeusAPI | null = null;

export const isElectronRuntime = (): boolean =>
  typeof window !== 'undefined' && typeof window.amadeusAPI !== 'undefined';

export function getAmadeusAPI(): AmadeusAPI {
  if (typeof window !== 'undefined' && window.amadeusAPI) {
    return window.amadeusAPI;
  }
  if (!cachedFallback) {
    cachedFallback = createBrowserFallbackBridge();
  }
  return cachedFallback;
}

const api = getAmadeusAPI();
export default api;
