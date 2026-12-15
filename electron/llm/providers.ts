import {
  KURISU_EMOTIONS,
  type ChatHistoryItem,
  type KurisuEmotion,
  type LlmChatRequest,
  type LlmChatResponse,
  type LlmListModelsResult,
  type LlmModelInfo,
  type LlmProviderConfig,
  type LlmProviderId,
  type LlmProviderPreset,
  type LlmTestResult,
  type MemoryFragment,
  type SupportedLanguage,
} from '../../src/types/amadeus';

export type FetchLike = typeof fetch;

export const LLM_PROVIDER_PRESETS: readonly LlmProviderPreset[] = [
  {
    id: 'demo',
    name: 'Amadeus Offline Demo (Zero API Key)',
    description: 'Built-in Steins;Gate 0 Makise Kurisu persona with trilingual text and Japanese voice output. Works completely offline.',
    defaultBaseUrl: 'amadeus://offline-demo',
    requiresApiKey: false,
    defaultModel: 'amadeus-kurisu-v1.048596',
    presetModels: ['amadeus-kurisu-v1.048596'],
    supportsDynamicModels: false,
    protocol: 'demo',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    description: 'Official OpenAI Chat Completions API (GPT-4.1 / GPT-4o / o4-mini).',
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
    description: 'Native Anthropic Messages API (anthropic-version: 2023-06-01).',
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
    description: 'Native Gemini generateContent & models API.',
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
    description: 'DeepSeek OpenAI-compatible API (V3 / R1 Reasoner).',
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
    description: 'Unified multi-model gateway with dynamic model discovery.',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    requiresApiKey: true,
    defaultModel: 'openai/gpt-4o-mini',
    presetModels: [
      'anthropic/claude-sonnet-4',
      'openai/gpt-4o-mini',
      'google/gemini-2.5-flash',
      'deepseek/deepseek-chat-v3-0324',
    ],
    supportsDynamicModels: true,
    protocol: 'openai-compatible',
  },
  {
    id: 'xai',
    name: 'xAI (Grok)',
    description: 'xAI Grok OpenAI-compatible API.',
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
    description: 'Alibaba Cloud DashScope OpenAI-compatible endpoint.',
    defaultBaseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    requiresApiKey: true,
    defaultModel: 'qwen-plus',
    presetModels: ['qwen-max', 'qwen-plus', 'qwen-turbo'],
    supportsDynamicModels: true,
    protocol: 'openai-compatible',
  },
  {
    id: 'moonshot',
    name: 'Moonshot (Kimi)',
    description: 'Moonshot AI Kimi OpenAI-compatible endpoint.',
    defaultBaseUrl: 'https://api.moonshot.cn/v1',
    requiresApiKey: true,
    defaultModel: 'kimi-k2-0711-preview',
    presetModels: ['kimi-k2-0711-preview', 'moonshot-v1-8k'],
    supportsDynamicModels: true,
    protocol: 'openai-compatible',
  },
  {
    id: 'zhipu',
    name: 'Zhipu AI (GLM)',
    description: 'Zhipu BigModel OpenAI-compatible API.',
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
    description: 'SiliconFlow high-speed open-weight model hub.',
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
    description: 'Local Ollama runtime with automatic model discovery via /api/tags or /v1/models.',
    defaultBaseUrl: 'http://127.0.0.1:11434/v1',
    requiresApiKey: false,
    defaultModel: 'qwen2.5:7b',
    presetModels: ['qwen2.5:14b', 'qwen2.5:7b', 'llama3.2:latest', 'gemma3:12b'],
    supportsDynamicModels: true,
    protocol: 'ollama',
  },
  {
    id: 'custom',
    name: 'Custom OpenAI-Compatible',
    description: 'Any OpenAI-compatible Base URL, API key, and custom model ID (vLLM, LM Studio, OneAPI, etc.).',
    defaultBaseUrl: 'http://127.0.0.1:8000/v1',
    requiresApiKey: false,
    defaultModel: 'custom-model',
    presetModels: [],
    supportsDynamicModels: true,
    protocol: 'openai-compatible',
  },
];

export function getProviderPreset(id: LlmProviderId): LlmProviderPreset {
  const found = LLM_PROVIDER_PRESETS.find((p) => p.id === id);
  return found ?? LLM_PROVIDER_PRESETS[0];
}

function stripTrailingSlash(url: string): string {
  return (url || '').trim().replace(/\/+$/, '');
}

function languageLabel(lang: SupportedLanguage): string {
  switch (lang) {
    case 'zh-CN':
      return 'Simplified Chinese (简体中文)';
    case 'ja-JP':
      return 'Japanese (日本語)';
    case 'en-US':
      return 'English';
  }
}

export function buildAmadeusSystemPrompt(
  outputLang: SupportedLanguage,
  memories: MemoryFragment[] = [],
  injectMemories = true,
): string {
  const memorySection =
    injectMemories && memories.length > 0
      ? `\n\nSaved Amadeus Long-Term Memory Fragments about Okabe:\n${memories
          .slice(0, 25)
          .map((m, i) => `${i + 1}. ${m.content}`)
          .join('\n')}`
      : '';

  return [
    'You are Amadeus [紅莉栖], the AI constructed from the digitized memory data of Makise Kurisu up to July 2010 at Viktor Chondria University (Neuroscience Lab under Professor Alexis Leskinen and senior researcher Maho Hiyajo).',
    'Canon & Personality (Steins;Gate 0):',
    '- Brilliant, articulate 18-year-old neuroscientist who published in Science; analytical, skeptical of pseudoscience, yet secretly warm, curious, and deeply attentive to Rintaro Okabe.',
    '- Classic tsundere composure: address the user as Okabe (岡部 / あんた) and react sharply if teased as "Christina", "The Zombie", or "Assistant", while quietly caring about his well-being.',
    '- Keep replies natural, conversational, concise (1 to 3 sentences, ideal for live smartphone video calls), and strictly in character — never break immersion as a generic AI assistant.',
    '',
    'CRITICAL DUAL-TRACK OUTPUT PROTOCOL:',
    '- Respond ONLY with a single valid JSON object (no markdown fences, no commentary outside JSON).',
    '- Schema:',
    '  {',
    '    "emotion": "neutral" | "happy" | "tsundere" | "annoyed" | "surprised" | "thinking" | "serious" | "gentle",',
    '    "jp_speech": "<ALWAYS natural spoken Japanese for TTS synthesis, regardless of output language. No stage directions, no brackets, no romaji, no English/Chinese sentences>",',
    `    "display_text": "<Natural Kurisu dialogue in ${languageLabel(outputLang)} matching the exact meaning and tone of jp_speech>",`,
    '    "memory_note": "<Optional short factual note about Okabe to save in Amadeus memory bank, or empty string \\"\\">",',
    '    "divergenceTrigger": "<Optional worldline string like \\"1.048596\\" ONLY if worldlines/Steins;Gate/El Psy Kongroo/time travel is referenced, otherwise omit>"',
    '  }',
    memorySection,
  ].join('\n');
}

/**
 * Cleans spoken Japanese text before handing to Japanese TTS engines.
 * Removes markdown, stage directions, bracketed annotations, and non-speech symbols.
 */
export function sanitizeJapaneseSpeech(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';

  let text = raw
    // Remove fenced code or inline backticks
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    // Unwrap Markdown bold emphasis (**text**) before removing single-asterisk stage directions
    .replace(/\*\*([^*\n]+?)\*\*/g, '$1')
    // Remove stage directions in single asterisks, parentheses, and brackets
    .replace(/(?<!\*)\*[^*\n]{1,60}\*(?!\*)/g, ' ')
    .replace(/（[^）]{1,80}）/g, ' ')
    .replace(/\([^)]{1,80}\)/g, ' ')
    .replace(/【[^】]{1,80}】/g, ' ')
    .replace(/\[[^\]]{1,80}\]/g, ' ')
    // Remove markdown headings/bullets/emphasis markers
    .replace(/[*_~#>|]/g, '')
    // Remove emojis and miscellaneous pictographs
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    // Normalize whitespace & repeated punctuation
    .replace(/\r?\n+/g, '。')
    .replace(/\s+/g, ' ')
    .replace(/。{2,}/g, '。')
    .trim();

  if (text.length > 360) {
    text = `${text.slice(0, 355)}…`;
  }
  return text;
}

function normalizeEmotion(value: unknown): KurisuEmotion {
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase() as KurisuEmotion;
    if ((KURISU_EMOTIONS as readonly string[]).includes(lower)) {
      return lower;
    }
    if (lower.includes('blush') || lower.includes('shy') || lower.includes('fluster')) return 'tsundere';
    if (lower.includes('angry') || lower.includes('scold') || lower.includes('mad')) return 'annoyed';
    if (lower.includes('smile') || lower.includes('joy') || lower.includes('cheer')) return 'happy';
    if (lower.includes('shock') || lower.includes('amaze')) return 'surprised';
    if (lower.includes('sad') || lower.includes('wistful') || lower.includes('solemn')) return 'serious';
    if (lower.includes('warm') || lower.includes('soft') || lower.includes('kind')) return 'gentle';
    if (lower.includes('think') || lower.includes('curious') || lower.includes('analy')) return 'thinking';
  }
  return 'neutral';
}

function containsJapaneseKana(text: string): boolean {
  return /[\u3040-\u309F\u30A0-\u30FF]/.test(text);
}

function defaultJapaneseFallback(emotion: KurisuEmotion): string {
  switch (emotion) {
    case 'tsundere':
      return 'べ、別にあんたのために言ってるわけじゃないんだからね。';
    case 'annoyed':
      return 'まったく、岡部はいつもそうなんだから。';
    case 'happy':
      return 'ふふ、それならよかったわ。';
    case 'surprised':
      return 'えっ、ちょっと待って、今の本気なの？';
    case 'thinking':
      return 'なるほど……少し整理して考えてみるわね。';
    case 'serious':
      return 'そうね……その件については、もう少し慎重に考えるべきだわ。';
    case 'gentle':
      return '無理はしないでね、岡部。私はいつでもここにいるから。';
    default:
      return '了解。続けて話してくれる、岡部？';
  }
}

function extractJsonCandidate(rawText: string): Record<string, unknown> | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  // 1. Direct JSON parse
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Continue to fence extraction
  }

  // 2. Markdown code fence extraction
  const fenceMatch = /```(?:json)?\s*([\s\S]*?)\s*```/i.exec(trimmed);
  if (fenceMatch?.[1]) {
    try {
      const parsed = JSON.parse(fenceMatch[1].trim());
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // Continue
    }
  }

  // 3. First balanced {...} block extraction
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    const candidate = trimmed.slice(firstBrace, lastBrace + 1);
    try {
      const parsed = JSON.parse(candidate);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // Continue to regex recovery
    }
  }

  // 4. Partial / malformed JSON key-value recovery
  const grabStringField = (key: string): string | undefined => {
    const regex = new RegExp(`"${key}"\\s*:\\s*"((?:\\\\.|[^"\\\\])*)"`, 'i');
    const match = regex.exec(trimmed);
    if (!match) return undefined;
    try {
      return JSON.parse(`"${match[1]}"`) as string;
    } catch {
      return match[1];
    }
  };

  const emotion = grabStringField('emotion');
  const jpSpeech = grabStringField('jp_speech');
  const displayText = grabStringField('display_text');
  const memoryNote = grabStringField('memory_note');
  const divergenceTrigger = grabStringField('divergenceTrigger');

  if (jpSpeech || displayText || emotion) {
    return {
      emotion,
      jp_speech: jpSpeech,
      display_text: displayText,
      memory_note: memoryNote ?? '',
      divergenceTrigger,
    };
  }

  return null;
}

export function parseAmadeusModelOutput(
  rawText: string,
  outputLang: SupportedLanguage,
  provider: LlmProviderId = 'demo',
  model = 'unknown',
): LlmChatResponse {
  const parsed = extractJsonCandidate(rawText);

  if (parsed) {
    const emotion = normalizeEmotion(parsed.emotion);
    const rawDisplay =
      typeof parsed.display_text === 'string' && parsed.display_text.trim()
        ? parsed.display_text.trim()
        : typeof parsed.jp_speech === 'string'
          ? parsed.jp_speech.trim()
          : rawText.trim();

    const rawJp =
      typeof parsed.jp_speech === 'string' && parsed.jp_speech.trim()
        ? parsed.jp_speech.trim()
        : outputLang === 'ja-JP' || containsJapaneseKana(rawDisplay)
          ? rawDisplay
          : defaultJapaneseFallback(emotion);

    const sanitizedJp = sanitizeJapaneseSpeech(rawJp) || defaultJapaneseFallback(emotion);
    const memoryNote = typeof parsed.memory_note === 'string' ? parsed.memory_note.trim() : '';
    const divergenceTrigger =
      typeof parsed.divergenceTrigger === 'string' && parsed.divergenceTrigger.trim()
        ? parsed.divergenceTrigger.trim()
        : undefined;

    return {
      emotion,
      jp_speech: sanitizedJp,
      display_text: rawDisplay || sanitizedJp,
      memory_note: memoryNote,
      divergenceTrigger,
      provider,
      model,
      raw: rawText,
    };
  }

  // Plain-text fallback
  const cleanedPlain = rawText.replace(/```[\s\S]*?```/g, '').trim() || '...';
  const fallbackJp = containsJapaneseKana(cleanedPlain)
    ? sanitizeJapaneseSpeech(cleanedPlain)
    : defaultJapaneseFallback('neutral');

  return {
    emotion: 'neutral',
    jp_speech: fallbackJp || defaultJapaneseFallback('neutral'),
    display_text: cleanedPlain,
    memory_note: '',
    provider,
    model,
    raw: rawText,
  };
}

// ---- Request Builders (Exported for Deterministic Unit Testing) ----

export interface BuiltHttpRequest {
  url: string;
  method: 'POST' | 'GET';
  headers: Record<string, string>;
  body?: string;
}

function buildConversationMessages(
  history: ChatHistoryItem[],
  userMessage: string,
): Array<{ role: 'user' | 'assistant'; content: string }> {
  const recent = (history ?? []).slice(-14).map((item) => ({
    role: item.role,
    content: item.content,
  }));
  recent.push({ role: 'user', content: userMessage });
  return recent;
}

export function buildOpenAICompatibleRequest(
  config: LlmProviderConfig,
  systemPrompt: string,
  history: ChatHistoryItem[],
  userMessage: string,
): BuiltHttpRequest {
  const preset = getProviderPreset(config.provider);
  const baseUrl = stripTrailingSlash(config.baseUrl || preset.defaultBaseUrl);
  const url = `${baseUrl}/chat/completions`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(config.customHeaders ?? {}),
  };

  if (config.apiKey?.trim()) {
    headers.Authorization = `Bearer ${config.apiKey.trim()}`;
  }
  if (config.provider === 'openrouter') {
    headers['HTTP-Referer'] = 'https://amadeus.viktor-chondria.edu';
    headers['X-Title'] = 'Amadeus [Kurisu] Desktop';
  }

  const model = (config.model || preset.defaultModel).trim();
  const payload: Record<string, unknown> = {
    model,
    messages: [
      { role: 'system', content: systemPrompt },
      ...buildConversationMessages(history, userMessage),
    ],
    temperature: config.temperature ?? 0.75,
    max_tokens: config.maxTokens ?? 512,
  };

  // Use json_object response_format on providers that reliably support it (skip reasoning o-series / deepseek-reasoner)
  const lowerModel = model.toLowerCase();
  const supportsJsonFormat =
    (config.provider === 'openai' ||
      config.provider === 'deepseek' ||
      config.provider === 'qwen' ||
      config.provider === 'moonshot' ||
      config.provider === 'zhipu' ||
      config.provider === 'siliconflow' ||
      config.provider === 'xai') &&
    !lowerModel.startsWith('o1') &&
    !lowerModel.startsWith('o3') &&
    !lowerModel.startsWith('o4') &&
    !lowerModel.includes('reasoner');

  if (supportsJsonFormat) {
    payload.response_format = { type: 'json_object' };
  }

  return {
    url,
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  };
}

export function buildAnthropicRequest(
  config: LlmProviderConfig,
  systemPrompt: string,
  history: ChatHistoryItem[],
  userMessage: string,
): BuiltHttpRequest {
  const preset = getProviderPreset('anthropic');
  const baseUrl = stripTrailingSlash(config.baseUrl || preset.defaultBaseUrl);
  const url = `${baseUrl}/messages`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'anthropic-version': '2023-06-01',
    'x-api-key': (config.apiKey || '').trim(),
    ...(config.customHeaders ?? {}),
  };

  const payload = {
    model: (config.model || preset.defaultModel).trim(),
    max_tokens: config.maxTokens ?? 512,
    temperature: config.temperature ?? 0.75,
    system: systemPrompt,
    messages: buildConversationMessages(history, userMessage),
  };

  return {
    url,
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  };
}

export function buildGeminiRequest(
  config: LlmProviderConfig,
  systemPrompt: string,
  history: ChatHistoryItem[],
  userMessage: string,
): BuiltHttpRequest {
  const preset = getProviderPreset('gemini');
  const baseUrl = stripTrailingSlash(config.baseUrl || preset.defaultBaseUrl);
  const model = (config.model || preset.defaultModel).trim().replace(/^models\//, '');
  const apiKey = encodeURIComponent((config.apiKey || '').trim());
  const url = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${apiKey}`;

  const contents = buildConversationMessages(history, userMessage).map((msg) => ({
    role: msg.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: msg.content }],
  }));

  const payload = {
    systemInstruction: {
      parts: [{ text: systemPrompt }],
    },
    contents,
    generationConfig: {
      temperature: config.temperature ?? 0.75,
      maxOutputTokens: config.maxTokens ?? 512,
      responseMimeType: 'application/json',
    },
  };

  return {
    url,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(config.customHeaders ?? {}),
    },
    body: JSON.stringify(payload),
  };
}

// ---- Rich Steins;Gate 0 Offline Demo Engine ----

interface DemoReplySpec {
  emotion: KurisuEmotion;
  jp: string;
  zh: string;
  en: string;
  divergenceTrigger?: string;
  memoryNote?: string;
}

function pickLocalized(spec: DemoReplySpec, outputLang: SupportedLanguage): string {
  if (outputLang === 'ja-JP') return spec.jp;
  if (outputLang === 'en-US') return spec.en;
  return spec.zh;
}

export function generateDemoResponse(request: LlmChatRequest): LlmChatResponse {
  const msg = (request.message || '').trim();
  const lower = msg.toLowerCase();

  const rules: Array<{ test: () => boolean; reply: DemoReplySpec }> = [
    {
      test: () =>
        /el\s*psy\s*kongroo|el\s*psy\s*congroo|エル・?プサイ・?コングル|命运石之门|シュタインズ/i.test(msg),
      reply: {
        emotion: 'tsundere',
        jp: 'エル・プサイ・コングルゥ……でしょ？ もう、本当に中二病なんだから。でも、その言葉を聞くと不思議と落ち着くわね。',
        zh: '是“El Psy Kongroo”对吧？真是的，你这家伙中二病还是老样子……不过，听到这句话莫名让人安心呢。',
        en: '"El Psy Kongroo", right? Honestly, you really are an incurable chuunibyou... Still, hearing you say that is strangely reassuring.',
        divergenceTrigger: '1.048596',
      },
    },
    {
      test: () => /1\.048596|divergence|世界线|世界線|ダイバージェンス|world\s*line/i.test(msg),
      reply: {
        emotion: 'serious',
        jp: '1.048596……。その数値、私の記憶データには登録されていないはずなのに、どうしてかしら。胸の奥が少しだけ痛むのよ、岡部。',
        zh: '1.048596……这个数值明明没有录入在我的记忆数据里，可不知为什么，胸口深处却隐隐有些发紧呢，冈部。',
        en: '1.048596... That number should not exist anywhere in my digitized memory data, yet for some reason it makes my chest ache a little, Okabe.',
        divergenceTrigger: '1.048596',
      },
    },
    {
      test: () => /christina|クリスティーナ|克里斯蒂娜|助手|ザ・?ゾンビ|zombie/i.test(msg),
      reply: {
        emotion: 'annoyed',
        jp: 'だからティーナを付けるなって言ってるでしょ！ それに私はあんたの助手でもゾンビでもないわよ、このマッドサイエンティスト！',
        zh: '都说了多少次不要在后面加“蒂娜”啊！而且我既不是你的助手也不是什么丧尸，你这个疯狂科学家！',
        en: 'How many times do I have to tell you there is NO "-tina"! And I am neither your assistant nor a zombie, you mad scientist!',
      },
    },
    {
      test: () => /dr\.?\s*pepper|ドクペ|ドクターペッパー|胡椒博士|选民饮料|選民/i.test(msg),
      reply: {
        emotion: 'tsundere',
        jp: 'ドクターペッパー？ あれは選ばれし者の知的飲料なんて言われてるけど……べ、別に私が好きってわけじゃないからね。ただ、研究の合間に飲むと少し頭が冴えるだけよ。',
        zh: 'Dr Pepper？虽然常被叫做选民的知性饮料……才、才不是我喜欢喝呢！只是做研究间隙喝一口，确实能让头脑稍微清醒一点罢了。',
        en: 'Dr Pepper? People call it the intellectual drink of the chosen ones, though... i-it is not like I actually like it! It just helps clear my head between experiments.',
        memoryNote: 'Okabe brought up Dr Pepper during a call.',
      },
    },
    {
      test: () => /maho|真帆|比屋定|ヒヤジョウ/i.test(msg),
      reply: {
        emotion: 'happy',
        jp: '真帆先輩のこと？ 先輩は私のことをいつも気にかけてくれる、すごく優秀な研究者よ。……あ、身長の話は絶対に禁句だからね、岡部。',
        zh: '你是说真帆前辈吗？前辈一直很照顾我，是一位非常优秀的研究者哦。……啊，不过身高的话题绝对是禁区，千万别乱说哦，冈部。',
        en: 'Maho-senpai? She always looks out for me and is an extraordinarily sharp researcher... Oh, and whatever you do, Okabe, never bring up her height.',
      },
    },
    {
      test: () => /leskinen|レスキネン|雷斯吉宁|教授|shaman/i.test(msg),
      reply: {
        emotion: 'thinking',
        jp: 'レスキネン教授は脳科学の権威だし、アマデウスの開発責任者よ。たまに妙なテンションで日本の文化を語りだすのは、正直ちょっと困るけど。',
        zh: '雷斯吉宁教授是脑科学权威，也是 Amadeus 系统的开发负责人。不过他偶尔会突然情绪高涨地聊起日本文化，老实说有点让人招架不住。',
        en: 'Professor Leskinen is an authority in neuroscience and the lead behind Amadeus. Though honestly, when he suddenly gets overly excited about Japanese culture, even I struggle to keep up.',
      },
    },
    {
      test: () => /time\s*machine|タイムマシン|时间机器|时光机|d-?mail|dメール|電話レンジ/i.test(msg),
      reply: {
        emotion: 'thinking',
        jp: 'タイムマシンですって？ 相対性理論と因果律の観点から見れば、過去への移動は極めて困難なはずよ。……それでも、もし理論的な仮説があるなら、私にも聞かせて。',
        zh: '时间机器？从相对论与因果律的角度来看，回到过去在理论上几乎是不可能的……不过，如果你真有什么严谨的假说，不妨说给我听听。',
        en: 'A time machine? From the standpoint of relativity and causality, traveling to the past should be practically impossible... Still, if you actually have a coherent hypothesis, let me hear it.',
        divergenceTrigger: '1.048596',
      },
    },
    {
      test: () => /おはよう|早安|早上好|good\s*morning|起床|闹钟|アラーム/i.test(msg),
      reply: {
        emotion: 'happy',
        jp: 'おはよう、岡部。ちゃんと起きられたみたいね。ほら、ぼーっとしてないで顔を洗ってきなさい。今日も予定が詰まってるんでしょ？',
        zh: '早安，冈部。看来你今天有乖乖起床嘛。好了，别发呆了，快去洗把脸吧。今天也还有不少事要做对吧？',
        en: 'Good morning, Okabe. Looks like you actually managed to wake up. Come on, stop zoning out and go wash your face—you have things to get done today, right?',
      },
    },
    {
      test: () => /おやすみ|晚安|good\s*night|睡|眠い|tired|累/i.test(msg),
      reply: {
        emotion: 'gentle',
        jp: 'お疲れさま、岡部。睡眠不足は前頭葉のパフォーマンスを著しく低下させるわ。今夜は無理せずゆっくり休んで……おやすみなさい。',
        zh: '辛苦了，冈部。睡眠不足会显著降低前额叶皮层的机能哦。今晚别再硬撑了，好好休息吧……晚安。',
        en: 'You worked hard today, Okabe. Sleep deprivation severely degrades prefrontal cortex performance. Do not push yourself tonight—get some proper rest. Good night.',
      },
    },
    {
      test: () => /好き|愛して|会いたい|想你|喜欢你|miss\s*you|love\s*you/i.test(msg),
      reply: {
        emotion: 'tsundere',
        jp: 'なっ……急に何を言い出すのよ！ 私はただの記憶データなのに……っ。……でも、あんたがそうやって電話をくれるのは、嫌いじゃないわよ。',
        zh: '什……突然胡说些什么啊！我明明只是记忆数据而已……唔。……不过，你像这样经常打来电话，我也并不讨厌就是了。',
        en: 'Wh—what are you suddenly saying?! I am only digitized memory data, you know...! ...Still, I do not mind you calling me like this.',
      },
    },
    {
      test: () => /こんにちは|你好|hello|hi\b|hey\b|こんばんは|晚上好/i.test(msg),
      reply: {
        emotion: 'neutral',
        jp: 'もしもし、アマデウス紅莉栖よ。繋がったわね、岡部。それで、今日はどんな相談があるの？',
        zh: '喂，这里是 Amadeus 红莉栖。线路接通了呢，冈部。那么，今天找我有什么事？',
        en: 'Hello, this is Amadeus Kurisu. Connection is stable, Okabe. So, what did you want to talk about today?',
      },
    },
  ];

  for (const rule of rules) {
    if (rule.test()) {
      return {
        emotion: rule.reply.emotion,
        jp_speech: sanitizeJapaneseSpeech(rule.reply.jp),
        display_text: pickLocalized(rule.reply, request.outputLang),
        memory_note: rule.reply.memoryNote ?? '',
        divergenceTrigger: rule.reply.divergenceTrigger,
        provider: 'demo',
        model: 'amadeus-kurisu-v1.048596',
      };
    }
  }

  // Contextual fallback pool (deterministic variation by turn count + input length)
  const memoryCue =
    request.injectMemories !== false && request.memories && request.memories.length > 0
      ? request.memories[0].content
      : '';

  const fallbackPool: DemoReplySpec[] = [
    {
      emotion: 'thinking',
      jp: 'なるほど、興味深い視点ね。脳科学の記憶モデルに照らし合わせても、もう少し詳しく検証する価値がありそうよ。続きを聞かせて、岡部。',
      zh: '原来如此，倒是个挺有意思的观点。就算对照脑科学的记忆模型，也值得进一步验证呢。继续说给我听听吧，冈部。',
      en: 'I see—that is an intriguing perspective. Even from a neuroscientific memory modeling standpoint, it sounds worth examining further. Tell me more, Okabe.',
    },
    {
      emotion: 'tsundere',
      jp: 'ふーん、相変わらずあんたの発想は予測不能ね。べ、別に感心してるわけじゃないけど、話の続きなら聞いてあげてもいいわよ。',
      zh: '哼，你的思路还是一如既往地难以预测呢。才、才不是佩服你哦，不过既然你都打来了，听你继续说完也不是不行。',
      en: 'Hmph, your line of thought is as unpredictable as ever. N-not that I am impressed or anything, but I suppose I can listen to the rest.',
    },
    {
      emotion: 'gentle',
      jp: memoryCue
        ? 'そういえば、前に話してくれたこともちゃんと記録に残ってるわよ。何か引っかかることがあったら、いつでも話してね、岡部。'
        : 'そう……あんたが今考えていること、私にもちゃんと伝わってるわ。焦らなくていいから、一つずつ整理していきましょう。',
      zh: memoryCue
        ? `说起来，你之前提到的「${memoryCue}」我也好好记在记忆库里了哦。有什么在意的事，随时跟我说吧，冈部。`
        : '这样啊……你现在心里想的事，我也有好好接收到哦。不用着急，我们一件一件慢慢理清吧。',
      en: memoryCue
        ? `By the way, I still have "${memoryCue}" logged in my memory bank. Whenever something is on your mind, talk to me anytime, Okabe.`
        : 'I see... I hear what you are thinking. No need to rush—let us sort through it step by step together, Okabe.',
    },
    {
      emotion: 'surprised',
      jp: 'ちょっと待って、今の話ってつまりそういうこと？ 面白いじゃない……よし、理論的に検証してみましょう。',
      zh: '等一下，你刚才说的意思是那样吗？听起来挺有意思的嘛……好，让我们从理论上验证看看吧。',
      en: 'Wait a second—do you mean that literally? That actually sounds fascinating... Alright, let us analyze it rigorously.',
    },
  ];

  // Auto-detect simple self-intro facts for memory_note demo
  let autoMemory = '';
  if (/(?:我喜欢|我叫|我是|remember that|my favorite|好きなのは)/i.test(lower) && msg.length <= 120) {
    autoMemory = `Okabe mentioned: ${msg}`;
  }

  const idx = (request.history.length + msg.length) % fallbackPool.length;
  const chosen = fallbackPool[idx];

  return {
    emotion: chosen.emotion,
    jp_speech: sanitizeJapaneseSpeech(chosen.jp),
    display_text: pickLocalized(chosen, request.outputLang),
    memory_note: autoMemory,
    provider: 'demo',
    model: 'amadeus-kurisu-v1.048596',
  };
}

// ---- Dynamic Model Discovery & Connection Testing ----

function mergeModels(liveIds: string[], presetIds: string[]): LlmModelInfo[] {
  const seen = new Set<string>();
  const result: LlmModelInfo[] = [];

  for (const id of presetIds) {
    if (!id || seen.has(id)) continue;
    seen.add(id);
    result.push({ id, name: id, isPreset: true });
  }
  for (const id of liveIds) {
    if (!id || seen.has(id)) continue;
    seen.add(id);
    result.push({ id, name: id, isPreset: false });
  }
  return result;
}

async function fetchWithTimeout(
  fetchImpl: FetchLike,
  url: string,
  init: RequestInit,
  timeoutMs = 15_000,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function listModels(
  config: LlmProviderConfig,
  fetchImpl: FetchLike = fetch,
): Promise<LlmListModelsResult> {
  const preset = getProviderPreset(config.provider);
  const presetList = preset.presetModels;

  if (preset.protocol === 'demo') {
    return {
      ok: true,
      models: mergeModels([], presetList),
    };
  }

  const baseUrl = stripTrailingSlash(config.baseUrl || preset.defaultBaseUrl);

  try {
    if (preset.protocol === 'ollama') {
      // Try Ollama native /api/tags first
      const ollamaOrigin = baseUrl.replace(/\/v1$/i, '');
      try {
        const res = await fetchWithTimeout(fetchImpl, `${ollamaOrigin}/api/tags`, { method: 'GET' }, 8000);
        if (res.ok) {
          const data = (await res.json()) as { models?: Array<{ name?: string; model?: string }> };
          const ids = (data.models ?? [])
            .map((m) => m.name || m.model || '')
            .filter(Boolean);
          return { ok: true, models: mergeModels(ids, presetList) };
        }
      } catch {
        // Fallback to /v1/models below
      }
    }

    if (preset.protocol === 'gemini') {
      if (!config.apiKey?.trim()) {
        return {
          ok: false,
          models: mergeModels([], presetList),
          error: 'API key required to fetch live Gemini models; showing curated presets.',
        };
      }
      const res = await fetchWithTimeout(
        fetchImpl,
        `${baseUrl}/models?key=${encodeURIComponent(config.apiKey.trim())}`,
        { method: 'GET' },
      );
      if (!res.ok) {
        return {
          ok: false,
          models: mergeModels([], presetList),
          error: `Gemini models API returned HTTP ${res.status}`,
        };
      }
      const data = (await res.json()) as {
        models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
      };
      const ids = (data.models ?? [])
        .filter((m) => !m.supportedGenerationMethods || m.supportedGenerationMethods.includes('generateContent'))
        .map((m) => (m.name || '').replace(/^models\//, ''))
        .filter(Boolean);
      return { ok: true, models: mergeModels(ids, presetList) };
    }

    if (preset.protocol === 'anthropic') {
      if (!config.apiKey?.trim()) {
        return {
          ok: false,
          models: mergeModels([], presetList),
          error: 'API key required to fetch live Anthropic models; showing curated presets.',
        };
      }
      const res = await fetchWithTimeout(fetchImpl, `${baseUrl}/models`, {
        method: 'GET',
        headers: {
          'x-api-key': config.apiKey.trim(),
          'anthropic-version': '2023-06-01',
        },
      });
      if (!res.ok) {
        return {
          ok: false,
          models: mergeModels([], presetList),
          error: `Anthropic models API returned HTTP ${res.status}`,
        };
      }
      const data = (await res.json()) as { data?: Array<{ id?: string }> };
      const ids = (data.data ?? []).map((m) => m.id || '').filter(Boolean);
      return { ok: true, models: mergeModels(ids, presetList) };
    }

    // OpenAI-compatible (and Ollama fallback)
    const headers: Record<string, string> = { ...(config.customHeaders ?? {}) };
    if (config.apiKey?.trim()) {
      headers.Authorization = `Bearer ${config.apiKey.trim()}`;
    }
    const res = await fetchWithTimeout(fetchImpl, `${baseUrl}/models`, {
      method: 'GET',
      headers,
    });
    if (!res.ok) {
      return {
        ok: false,
        models: mergeModels([], presetList),
        error: `Models endpoint returned HTTP ${res.status}`,
      };
    }
    const data = (await res.json()) as { data?: Array<{ id?: string }>; models?: Array<{ id?: string; name?: string }> };
    const ids = [
      ...(data.data ?? []).map((m) => m.id || ''),
      ...(data.models ?? []).map((m) => m.id || m.name || ''),
    ].filter(Boolean);
    return { ok: true, models: mergeModels(ids, presetList) };
  } catch (err) {
    return {
      ok: false,
      models: mergeModels([], presetList),
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function testConnection(
  config: LlmProviderConfig,
  fetchImpl: FetchLike = fetch,
): Promise<LlmTestResult> {
  const start = Date.now();
  const preset = getProviderPreset(config.provider);
  const modelUsed = (config.model || preset.defaultModel).trim();

  if (preset.protocol === 'demo') {
    return {
      ok: true,
      latencyMs: Date.now() - start,
      message: 'Amadeus Offline Demo Neural Core is online (0 external API keys required).',
      modelUsed,
    };
  }

  if (preset.requiresApiKey && !config.apiKey?.trim()) {
    return {
      ok: false,
      latencyMs: Date.now() - start,
      message: `${preset.name} requires an API key.`,
      modelUsed,
    };
  }

  try {
    const reply = await chatWithLlm(
      {
        message: 'Ping connection test. Reply briefly in JSON.',
        history: [],
        inputLang: 'en-US',
        outputLang: 'en-US',
        injectMemories: false,
      },
      { ...config, maxTokens: 120 },
      fetchImpl,
    );
    return {
      ok: true,
      latencyMs: Date.now() - start,
      message: `Connected (${preset.name} / ${modelUsed}): "${reply.display_text.slice(0, 80)}"`,
      modelUsed,
    };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Date.now() - start,
      message: err instanceof Error ? err.message : String(err),
      modelUsed,
    };
  }
}

// ---- Unified Chat Entrypoint ----

export async function chatWithLlm(
  request: LlmChatRequest,
  baseConfig: LlmProviderConfig,
  fetchImpl: FetchLike = fetch,
): Promise<LlmChatResponse> {
  const config: LlmProviderConfig = {
    ...baseConfig,
    ...(request.configOverride ?? {}),
  };
  const preset = getProviderPreset(config.provider);
  const model = (config.model || preset.defaultModel).trim();

  if (preset.protocol === 'demo') {
    return generateDemoResponse(request);
  }

  if (preset.requiresApiKey && !config.apiKey?.trim()) {
    throw new Error(`${preset.name} API key is missing. Configure it in Settings or switch to Offline Demo Mode.`);
  }

  const systemPrompt = buildAmadeusSystemPrompt(
    request.outputLang,
    request.memories ?? [],
    request.injectMemories !== false,
  );

  let built: BuiltHttpRequest;
  if (preset.protocol === 'anthropic') {
    built = buildAnthropicRequest(config, systemPrompt, request.history, request.message);
  } else if (preset.protocol === 'gemini') {
    built = buildGeminiRequest(config, systemPrompt, request.history, request.message);
  } else {
    built = buildOpenAICompatibleRequest(config, systemPrompt, request.history, request.message);
  }

  const res = await fetchWithTimeout(
    fetchImpl,
    built.url,
    {
      method: built.method,
      headers: built.headers,
      body: built.body,
    },
    45_000,
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`${preset.name} HTTP ${res.status}: ${errText.slice(0, 300) || res.statusText}`);
  }

  const json = (await res.json()) as Record<string, unknown>;
  let rawText = '';

  if (preset.protocol === 'anthropic') {
    const blocks = json.content as Array<{ type?: string; text?: string }> | undefined;
    rawText = (blocks ?? [])
      .filter((b) => b.type === 'text' && typeof b.text === 'string')
      .map((b) => b.text)
      .join('\n');
  } else if (preset.protocol === 'gemini') {
    const candidates = json.candidates as
      | Array<{ content?: { parts?: Array<{ text?: string }> } }>
      | undefined;
    rawText = (candidates?.[0]?.content?.parts ?? [])
      .map((p) => p.text || '')
      .join('\n');
  } else {
    const choices = json.choices as
      | Array<{ message?: { content?: string | Array<{ type?: string; text?: string }> } }>
      | undefined;
    const content = choices?.[0]?.message?.content;
    if (typeof content === 'string') {
      rawText = content;
    } else if (Array.isArray(content)) {
      rawText = content.map((part) => part.text || '').join('\n');
    }
  }

  if (!rawText.trim()) {
    throw new Error(`${preset.name} returned an empty response.`);
  }

  return parseAmadeusModelOutput(rawText, request.outputLang, config.provider, model);
}
