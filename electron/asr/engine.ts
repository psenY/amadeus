import type {
  AsrConfig,
  AsrTranscribeRequest,
  AsrTranscribeResponse,
  SupportedLanguage,
} from '../../src/types/amadeus';
import type { FetchLike } from '../llm/providers';

function stripTrailingSlash(url: string): string {
  return (url || '').trim().replace(/\/+$/, '');
}

export function mapLanguageToIso639(language: SupportedLanguage): 'zh' | 'ja' | 'en' {
  switch (language) {
    case 'zh-CN':
      return 'zh';
    case 'ja-JP':
      return 'ja';
    case 'en-US':
      return 'en';
  }
}

function extensionFromMimeType(mimeType: string): string {
  const lower = (mimeType || '').toLowerCase();
  if (lower.includes('wav')) return 'wav';
  if (lower.includes('mp3') || lower.includes('mpeg')) return 'mp3';
  if (lower.includes('ogg')) return 'ogg';
  if (lower.includes('mp4') || lower.includes('m4a')) return 'm4a';
  return 'webm';
}

function languageDisplayName(language: SupportedLanguage): string {
  switch (language) {
    case 'zh-CN':
      return 'Simplified Chinese (简体中文)';
    case 'ja-JP':
      return 'Japanese (日本語)';
    case 'en-US':
      return 'English';
  }
}

export async function transcribeWithWhisperApi(
  request: AsrTranscribeRequest,
  config: AsrConfig,
  fetchImpl: FetchLike = fetch,
): Promise<AsrTranscribeResponse> {
  const baseUrl = stripTrailingSlash(config.whisperBaseUrl || 'https://api.openai.com/v1');
  const endpoint = baseUrl.endsWith('/audio/transcriptions')
    ? baseUrl
    : `${baseUrl}/audio/transcriptions`;
  const audioBytes = Buffer.from(request.audioBase64, 'base64');
  if (audioBytes.length === 0) {
    return {
      ok: false,
      text: '',
      language: request.language,
      provider: 'whisper-api',
      error: 'Recorded audio buffer is empty.',
    };
  }

  const mimeType = (request.mimeType || 'audio/webm').split(';')[0];
  const ext = extensionFromMimeType(mimeType);
  const form = new FormData();
  const blob = new Blob([audioBytes], { type: mimeType });
  form.append('file', blob, `amadeus-input.${ext}`);
  form.append('model', (config.whisperModel || 'whisper-1').trim());
  form.append('language', mapLanguageToIso639(request.language));
  form.append('response_format', 'json');

  const headers: Record<string, string> = {};
  if (config.whisperApiKey?.trim()) {
    headers.Authorization = `Bearer ${config.whisperApiKey.trim()}`;
  }

  const res = await fetchImpl(endpoint, {
    method: 'POST',
    headers,
    body: form,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    return {
      ok: false,
      text: '',
      language: request.language,
      provider: 'whisper-api',
      error: `Whisper API HTTP ${res.status}: ${errText.slice(0, 240)}`,
    };
  }

  const data = (await res.json()) as { text?: string };
  return {
    ok: true,
    text: (data.text || '').trim(),
    language: request.language,
    provider: 'whisper-api',
  };
}

export async function transcribeWithGeminiAudio(
  request: AsrTranscribeRequest,
  config: AsrConfig,
  fetchImpl: FetchLike = fetch,
): Promise<AsrTranscribeResponse> {
  if (!config.geminiApiKey?.trim()) {
    return {
      ok: false,
      text: '',
      language: request.language,
      provider: 'gemini-audio',
      error: 'Gemini API key is required for Gemini Audio ASR.',
    };
  }
  if (!request.audioBase64?.trim()) {
    return {
      ok: false,
      text: '',
      language: request.language,
      provider: 'gemini-audio',
      error: 'Recorded audio payload is empty.',
    };
  }

  const baseUrl = stripTrailingSlash(
    config.geminiBaseUrl || 'https://generativelanguage.googleapis.com/v1beta',
  );
  const model = (config.geminiModel || 'gemini-2.5-flash').trim().replace(/^models\//, '');
  const url = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(config.geminiApiKey.trim())}`;
  const mimeType = (request.mimeType || 'audio/webm').split(';')[0];

  const payload = {
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: `Transcribe the spoken audio verbatim in ${languageDisplayName(request.language)}. Output ONLY the transcribed text with zero commentary, timestamps, or quotes.`,
          },
          {
            inlineData: {
              mimeType,
              data: request.audioBase64,
            },
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.0,
      maxOutputTokens: 256,
    },
  };

  const res = await fetchImpl(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    return {
      ok: false,
      text: '',
      language: request.language,
      provider: 'gemini-audio',
      error: `Gemini Audio ASR HTTP ${res.status}: ${errText.slice(0, 240)}`,
    };
  }

  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = (json.candidates?.[0]?.content?.parts ?? [])
    .map((p) => p.text || '')
    .join('')
    .trim();

  return {
    ok: true,
    text,
    language: request.language,
    provider: 'gemini-audio',
  };
}

export async function transcribeAudio(
  request: AsrTranscribeRequest,
  baseConfig: AsrConfig,
  fetchImpl: FetchLike = fetch,
): Promise<AsrTranscribeResponse> {
  const config: AsrConfig = {
    ...baseConfig,
    ...(request.configOverride ?? {}),
  };

  try {
    if (config.provider === 'whisper-api') {
      return await transcribeWithWhisperApi(request, config, fetchImpl);
    }
    if (config.provider === 'gemini-audio') {
      return await transcribeWithGeminiAudio(request, config, fetchImpl);
    }
    return {
      ok: false,
      text: '',
      language: request.language,
      provider: 'browser',
      error: 'Browser Web Speech ASR runs directly in the renderer.',
    };
  } catch (err) {
    return {
      ok: false,
      text: '',
      language: request.language,
      provider: config.provider,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
