import crypto from 'node:crypto';
import WebSocket from 'ws';
import {
  KURISU_EDGE_VOICE_PRESETS,
  type EdgeVoicePreset,
  type KurisuEmotion,
  type TtsConfig,
  type TtsEngineId,
  type TtsSynthesizeRequest,
  type TtsSynthesizeResponse,
  type VoicevoxSpeaker,
} from '../../src/types/amadeus';
import { sanitizeJapaneseSpeech, type FetchLike } from '../llm/providers';
import {
  adjustEdgeClockSkewFromDateHeader,
  EDGE_CHROMIUM_MAJOR,
  EDGE_SEC_MS_GEC_VERSION,
  EDGE_TRUSTED_CLIENT_TOKEN,
  generateSecMsGecV2,
} from './edgeDrm';

const EDGE_WSS_ENDPOINT =
  'wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1';

export function getEdgeVoicePresets(): EdgeVoicePreset[] {
  return KURISU_EDGE_VOICE_PRESETS.map((v) => ({ ...v }));
}

function stripTrailingSlash(url: string): string {
  return (url || '').trim().replace(/\/+$/, '');
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export interface EdgeProsodyParams {
  voice: string;
  ratePercent: string;
  pitchHz: string;
  volumePercent: string;
}

const EMOTION_PROSODY_DELTAS: Record<
  KurisuEmotion,
  { pitchHz: number; rateDelta: number; vvPitch: number; vvSpeed: number; vvIntonation: number }
> = {
  neutral: { pitchHz: 0, rateDelta: 0, vvPitch: 0, vvSpeed: 0, vvIntonation: 0 },
  happy: { pitchHz: 5, rateDelta: 0.04, vvPitch: 0.02, vvSpeed: 0.04, vvIntonation: 0.12 },
  tsundere: { pitchHz: 4, rateDelta: 0.05, vvPitch: 0.02, vvSpeed: 0.05, vvIntonation: 0.16 },
  annoyed: { pitchHz: 2, rateDelta: 0.07, vvPitch: 0.01, vvSpeed: 0.07, vvIntonation: 0.14 },
  surprised: { pitchHz: 7, rateDelta: 0.06, vvPitch: 0.03, vvSpeed: 0.06, vvIntonation: 0.2 },
  thinking: { pitchHz: -1, rateDelta: -0.04, vvPitch: -0.01, vvSpeed: -0.04, vvIntonation: -0.04 },
  serious: { pitchHz: -3, rateDelta: -0.06, vvPitch: -0.02, vvSpeed: -0.06, vvIntonation: -0.08 },
  gentle: { pitchHz: -2, rateDelta: -0.07, vvPitch: -0.01, vvSpeed: -0.07, vvIntonation: 0.02 },
};

/**
 * Computes Japanese Edge Neural TTS prosody, ALWAYS enforcing a ja-JP neural voice.
 */
export function computeEdgeProsody(
  edgeConfig: TtsConfig['edge'],
  emotion: KurisuEmotion = 'neutral',
  emotionAdaptive = true,
): EdgeProsodyParams {
  const rawVoice = (edgeConfig.voice || '').trim();
  const voice = rawVoice.startsWith('ja-JP-') ? rawVoice : 'ja-JP-NanamiNeural';

  const delta = emotionAdaptive ? EMOTION_PROSODY_DELTAS[emotion] : EMOTION_PROSODY_DELTAS.neutral;
  const effectiveRate = clamp((edgeConfig.rate ?? 1.04) + delta.rateDelta, 0.5, 2.0);
  const ratePct = Math.round((effectiveRate - 1) * 100);
  const effectivePitch = Math.round(clamp((edgeConfig.pitchHz ?? 4) + delta.pitchHz, -30, 30));

  return {
    voice,
    ratePercent: `${ratePct >= 0 ? '+' : ''}${ratePct}%`,
    pitchHz: `${effectivePitch >= 0 ? '+' : ''}${effectivePitch}Hz`,
    volumePercent: '+0%',
  };
}

export function generateSecMsGec(nowMs?: number): string {
  return generateSecMsGecV2(nowMs);
}

export function buildEdgeSsml(text: string, prosody: EdgeProsodyParams): string {
  const escaped = escapeXml(text);
  return (
    `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='ja-JP'>` +
    `<voice name='${prosody.voice}'>` +
    `<prosody pitch='${prosody.pitchHz}' rate='${prosody.ratePercent}' volume='${prosody.volumePercent}'>` +
    `${escaped}` +
    `</prosody></voice></speak>`
  );
}

function edgeTimestamp(): string {
  return `${new Date().toUTCString().replace('GMT', 'GMT+0000 (Coordinated Universal Time)')}`;
}

async function synthesizeEdgeNeuralAttempt(
  ssml: string,
  timeoutMs: number,
): Promise<{ audioBuffer: Buffer; mimeType: string }> {
  const connectionId = crypto.randomBytes(16).toString('hex');
  const requestId = crypto.randomBytes(16).toString('hex');
  const muid = crypto.randomBytes(16).toString('hex').toUpperCase();
  const secMsGec = generateSecMsGecV2();

  const wsUrl =
    `${EDGE_WSS_ENDPOINT}?TrustedClientToken=${EDGE_TRUSTED_CLIENT_TOKEN}` +
    `&Sec-MS-GEC=${secMsGec}` +
    `&Sec-MS-GEC-Version=${EDGE_SEC_MS_GEC_VERSION}` +
    `&ConnectionId=${connectionId}`;

  return new Promise((resolve, reject) => {
    const audioChunks: Buffer[] = [];
    let settled = false;

    const ws = new WebSocket(wsUrl, {
      headers: {
        Pragma: 'no-cache',
        'Cache-Control': 'no-cache',
        Origin: 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
        'Accept-Encoding': 'gzip, deflate, br, zstd',
        'Accept-Language': 'en-US,en;q=0.9',
        'User-Agent': `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${EDGE_CHROMIUM_MAJOR}.0.0.0 Safari/537.36 Edg/${EDGE_CHROMIUM_MAJOR}.0.0.0`,
        Cookie: `muid=${muid};`,
      },
      handshakeTimeout: Math.min(timeoutMs, 12_000),
    });

    const finishError = (err: Error & { retryWithSkew?: boolean }) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        ws.terminate();
      } catch {
        // Ignore
      }
      reject(err);
    };

    const finishSuccess = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        ws.close();
      } catch {
        // Ignore
      }
      const audioBuffer = Buffer.concat(audioChunks);
      if (audioBuffer.length === 0) {
        reject(new Error('Edge Neural TTS returned empty audio buffer.'));
        return;
      }
      resolve({ audioBuffer, mimeType: 'audio/mpeg' });
    };

    const timer = setTimeout(() => {
      finishError(new Error(`Edge Neural TTS timed out after ${timeoutMs}ms.`));
    }, timeoutMs);

    ws.on('unexpected-response', (_req, res) => {
      const dateHeader = res.headers.date;
      let adjusted = false;
      if (res.statusCode === 403 && typeof dateHeader === 'string') {
        adjusted = adjustEdgeClockSkewFromDateHeader(dateHeader);
      }
      const err = new Error(`Edge Neural TTS HTTP ${res.statusCode}`) as Error & {
        retryWithSkew?: boolean;
      };
      err.retryWithSkew = res.statusCode === 403 && adjusted;
      finishError(err);
    });

    ws.on('open', () => {
      const configPayload = JSON.stringify({
        context: {
          synthesis: {
            audio: {
              metadataoptions: {
                sentenceBoundaryEnabled: 'false',
                wordBoundaryEnabled: 'false',
              },
              outputFormat: 'audio-24khz-48kbitrate-mono-mp3',
            },
          },
        },
      });
      const configMsg =
        `X-Timestamp:${edgeTimestamp()}\r\n` +
        `Content-Type:application/json; charset=utf-8\r\n` +
        `Path:speech.config\r\n\r\n` +
        `${configPayload}`;

      const ssmlMsg =
        `X-RequestId:${requestId}\r\n` +
        `Content-Type:application/ssml+xml\r\n` +
        `X-Timestamp:${edgeTimestamp()}Z\r\n` +
        `Path:ssml\r\n\r\n` +
        `${ssml}`;

      ws.send(configMsg);
      ws.send(ssmlMsg);
    });

    ws.on('message', (data: WebSocket.RawData, isBinary: boolean) => {
      if (isBinary) {
        const buf = Buffer.isBuffer(data)
          ? data
          : Array.isArray(data)
            ? Buffer.concat(data)
            : Buffer.from(data);
        if (buf.length < 2) return;
        const headerLen = buf.readUInt16BE(0);
        if (buf.length < 2 + headerLen) return;
        const headerStr = buf.subarray(2, 2 + headerLen).toString('utf8');
        if (headerStr.includes('Path:audio')) {
          const payload = buf.subarray(2 + headerLen);
          if (payload.length > 0) {
            audioChunks.push(payload);
          }
        }
      } else {
        const textMsg = data.toString();
        if (textMsg.includes('Path:turn.end')) {
          finishSuccess();
        }
      }
    });

    ws.on('error', (err) => {
      finishError(err instanceof Error ? err : new Error(String(err)));
    });

    ws.on('close', (code) => {
      if (!settled) {
        if (audioChunks.length > 0) {
          finishSuccess();
        } else {
          finishError(new Error(`Edge Neural TTS WebSocket closed unexpectedly (code ${code}).`));
        }
      }
    });
  });
}

export async function synthesizeEdgeNeural(
  text: string,
  config: TtsConfig,
  emotion: KurisuEmotion = 'neutral',
  timeoutMs = 18_000,
): Promise<{ audioBuffer: Buffer; mimeType: string }> {
  const prosody = computeEdgeProsody(config.edge, emotion, config.emotionAdaptive);
  const ssml = buildEdgeSsml(text, prosody);

  try {
    return await synthesizeEdgeNeuralAttempt(ssml, timeoutMs);
  } catch (err) {
    const retryable = err as Error & { retryWithSkew?: boolean };
    if (retryable?.retryWithSkew) {
      return await synthesizeEdgeNeuralAttempt(ssml, timeoutMs);
    }
    throw err;
  }
}

// ---- VOICEVOX ----

export async function getVoicevoxSpeakers(
  baseUrl = 'http://127.0.0.1:50021',
  fetchImpl: FetchLike = fetch,
): Promise<{ ok: boolean; speakers: VoicevoxSpeaker[]; error?: string }> {
  const url = `${stripTrailingSlash(baseUrl)}/speakers`;
  try {
    const res = await fetchImpl(url, { method: 'GET' });
    if (!res.ok) {
      return { ok: false, speakers: [], error: `VOICEVOX returned HTTP ${res.status}` };
    }
    const speakers = (await res.json()) as VoicevoxSpeaker[];
    return { ok: true, speakers: Array.isArray(speakers) ? speakers : [] };
  } catch (err) {
    return {
      ok: false,
      speakers: [],
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export function applyVoicevoxParams(
  query: Record<string, unknown>,
  voicevox: TtsConfig['voicevox'],
  emotion: KurisuEmotion = 'neutral',
  emotionAdaptive = true,
): Record<string, unknown> {
  const delta = emotionAdaptive ? EMOTION_PROSODY_DELTAS[emotion] : EMOTION_PROSODY_DELTAS.neutral;
  return {
    ...query,
    speedScale: clamp((voicevox.speedScale ?? 1.04) + delta.vvSpeed, 0.5, 2.0),
    pitchScale: clamp((voicevox.pitchScale ?? 0.02) + delta.vvPitch, -0.15, 0.15),
    intonationScale: clamp((voicevox.intonationScale ?? 1.1) + delta.vvIntonation, 0, 2.0),
    volumeScale: clamp(voicevox.volumeScale ?? 1.0, 0, 2.0),
  };
}

export async function synthesizeVoicevox(
  text: string,
  config: TtsConfig,
  emotion: KurisuEmotion = 'neutral',
  fetchImpl: FetchLike = fetch,
): Promise<{ audioBuffer: Buffer; mimeType: string }> {
  const baseUrl = stripTrailingSlash(config.voicevox.baseUrl || 'http://127.0.0.1:50021');
  const speaker = config.voicevox.speakerId ?? 2;

  const queryRes = await fetchImpl(
    `${baseUrl}/audio_query?text=${encodeURIComponent(text)}&speaker=${encodeURIComponent(String(speaker))}`,
    { method: 'POST' },
  );
  if (!queryRes.ok) {
    throw new Error(`VOICEVOX /audio_query failed: HTTP ${queryRes.status}`);
  }
  const rawQuery = (await queryRes.json()) as Record<string, unknown>;
  const tunedQuery = applyVoicevoxParams(rawQuery, config.voicevox, emotion, config.emotionAdaptive);

  const synthRes = await fetchImpl(
    `${baseUrl}/synthesis?speaker=${encodeURIComponent(String(speaker))}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(tunedQuery),
    },
  );
  if (!synthRes.ok) {
    throw new Error(`VOICEVOX /synthesis failed: HTTP ${synthRes.status}`);
  }
  const arrayBuf = await synthRes.arrayBuffer();
  return { audioBuffer: Buffer.from(arrayBuf), mimeType: 'audio/wav' };
}

// ---- GPT-SoVITS ----

export function buildGptSovitsPayload(
  text: string,
  gptSovits: TtsConfig['gptSovits'],
): Record<string, unknown> {
  return {
    text,
    text_lang: 'ja',
    ref_audio_path: (gptSovits.refAudioPath || '').trim(),
    prompt_text: (gptSovits.promptText || '').trim(),
    prompt_lang: 'ja',
    speed_factor: clamp(gptSovits.speedFactor ?? 1.0, 0.5, 2.0),
    media_type: 'wav',
  };
}

export async function synthesizeGptSovits(
  text: string,
  config: TtsConfig,
  fetchImpl: FetchLike = fetch,
): Promise<{ audioBuffer: Buffer; mimeType: string }> {
  const baseUrl = stripTrailingSlash(config.gptSovits.baseUrl || 'http://127.0.0.1:9880');
  const endpoint = baseUrl.endsWith('/tts') ? baseUrl : `${baseUrl}/tts`;
  const payload = buildGptSovitsPayload(text, config.gptSovits);

  const res = await fetchImpl(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`GPT-SoVITS HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }
  const contentType = res.headers.get('content-type') || 'audio/wav';
  const arrayBuf = await res.arrayBuffer();
  return { audioBuffer: Buffer.from(arrayBuf), mimeType: contentType.split(';')[0] };
}

// ---- Fish Audio ----

export function buildFishAudioPayload(
  text: string,
  fish: TtsConfig['fishAudio'],
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    text,
    format: fish.format === 'wav' ? 'wav' : 'mp3',
    prosody: {
      speed: clamp(fish.speed ?? 1.0, 0.5, 2.0),
    },
  };
  if (fish.referenceId?.trim()) {
    payload.reference_id = fish.referenceId.trim();
  }
  return payload;
}

export async function synthesizeFishAudio(
  text: string,
  config: TtsConfig,
  fetchImpl: FetchLike = fetch,
): Promise<{ audioBuffer: Buffer; mimeType: string }> {
  if (!config.fishAudio.apiKey?.trim()) {
    throw new Error('Fish Audio API key is required.');
  }
  const endpoint = stripTrailingSlash(config.fishAudio.baseUrl || 'https://api.fish.audio/v1/tts');
  const payload = buildFishAudioPayload(text, config.fishAudio);

  const res = await fetchImpl(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.fishAudio.apiKey.trim()}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Fish Audio HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }
  const arrayBuf = await res.arrayBuffer();
  return {
    audioBuffer: Buffer.from(arrayBuf),
    mimeType: config.fishAudio.format === 'wav' ? 'audio/wav' : 'audio/mpeg',
  };
}

// ---- ElevenLabs ----

export function buildElevenLabsRequest(
  text: string,
  eleven: TtsConfig['elevenlabs'],
): { url: string; headers: Record<string, string>; body: Record<string, unknown> } {
  const baseUrl = stripTrailingSlash(eleven.baseUrl || 'https://api.elevenlabs.io/v1');
  const voiceId = (eleven.voiceId || '').trim();
  return {
    url: `${baseUrl}/text-to-speech/${encodeURIComponent(voiceId)}`,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
      'xi-api-key': (eleven.apiKey || '').trim(),
    },
    body: {
      text,
      model_id: (eleven.modelId || 'eleven_multilingual_v2').trim(),
      language_code: 'ja',
      voice_settings: {
        stability: clamp(eleven.stability ?? 0.45, 0, 1),
        similarity_boost: clamp(eleven.similarityBoost ?? 0.8, 0, 1),
        style: clamp(eleven.style ?? 0.35, 0, 1),
      },
    },
  };
}

export async function synthesizeElevenLabs(
  text: string,
  config: TtsConfig,
  fetchImpl: FetchLike = fetch,
): Promise<{ audioBuffer: Buffer; mimeType: string }> {
  if (!config.elevenlabs.apiKey?.trim()) {
    throw new Error('ElevenLabs API key is required.');
  }
  if (!config.elevenlabs.voiceId?.trim()) {
    throw new Error('ElevenLabs Voice ID is required.');
  }
  const req = buildElevenLabsRequest(text, config.elevenlabs);
  const res = await fetchImpl(req.url, {
    method: 'POST',
    headers: req.headers,
    body: JSON.stringify(req.body),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`ElevenLabs HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }
  const arrayBuf = await res.arrayBuffer();
  return { audioBuffer: Buffer.from(arrayBuf), mimeType: 'audio/mpeg' };
}

// ---- OpenAI-Compatible TTS ----

export function buildOpenAiTtsRequest(
  text: string,
  openaiTts: TtsConfig['openaiTts'],
): { url: string; headers: Record<string, string>; body: Record<string, unknown> } {
  const baseUrl = stripTrailingSlash(openaiTts.baseUrl || 'https://api.openai.com/v1');
  const model = (openaiTts.model || 'gpt-4o-mini-tts').trim();
  const body: Record<string, unknown> = {
    model,
    voice: (openaiTts.voice || 'nova').trim(),
    input: text,
    speed: clamp(openaiTts.speed ?? 1.02, 0.25, 4.0),
    response_format: 'mp3',
  };
  if (model.includes('gpt-4o-mini-tts')) {
    body.instructions =
      openaiTts.instructions?.trim() ||
      'Speak exclusively in natural Japanese with the voice of a sharp, slightly tsundere young female neuroscientist.';
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (openaiTts.apiKey?.trim()) {
    headers.Authorization = `Bearer ${openaiTts.apiKey.trim()}`;
  }

  return {
    url: `${baseUrl}/audio/speech`,
    headers,
    body,
  };
}

export async function synthesizeOpenAiTts(
  text: string,
  config: TtsConfig,
  fetchImpl: FetchLike = fetch,
): Promise<{ audioBuffer: Buffer; mimeType: string }> {
  const req = buildOpenAiTtsRequest(text, config.openaiTts);
  const res = await fetchImpl(req.url, {
    method: 'POST',
    headers: req.headers,
    body: JSON.stringify(req.body),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`OpenAI TTS HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }
  const arrayBuf = await res.arrayBuffer();
  return { audioBuffer: Buffer.from(arrayBuf), mimeType: 'audio/mpeg' };
}

// ---- Unified Japanese TTS Router ----

function mergeTtsConfig(base: TtsConfig, override?: Partial<TtsConfig>): TtsConfig {
  if (!override) return { ...base, voiceLang: 'ja-JP' };
  return {
    ...base,
    ...override,
    voiceLang: 'ja-JP', // Always Japanese!
    edge: { ...base.edge, ...(override.edge ?? {}) },
    voicevox: { ...base.voicevox, ...(override.voicevox ?? {}) },
    gptSovits: {
      ...base.gptSovits,
      ...(override.gptSovits ?? {}),
      promptLang: 'ja',
      textLang: 'ja',
    },
    fishAudio: { ...base.fishAudio, ...(override.fishAudio ?? {}) },
    elevenlabs: { ...base.elevenlabs, ...(override.elevenlabs ?? {}) },
    openaiTts: { ...base.openaiTts, ...(override.openaiTts ?? {}) },
  };
}

export interface TtsRouterDeps {
  fetchImpl?: FetchLike;
  edgeSynthesizer?: typeof synthesizeEdgeNeural;
}

export async function synthesizeJapaneseSpeech(
  request: TtsSynthesizeRequest,
  baseConfig: TtsConfig,
  deps: TtsRouterDeps = {},
): Promise<TtsSynthesizeResponse> {
  const config = mergeTtsConfig(baseConfig, request.configOverride);
  const engine: TtsEngineId = config.engine;
  const emotion: KurisuEmotion = request.emotion ?? 'neutral';
  const sanitizedText = sanitizeJapaneseSpeech(request.text) || 'もしもし、岡部？';
  const fetchImpl = deps.fetchImpl ?? fetch;
  const edgeFn = deps.edgeSynthesizer ?? synthesizeEdgeNeural;

  try {
    let result: { audioBuffer: Buffer; mimeType: string };
    switch (engine) {
      case 'edge-neural':
        result = await edgeFn(sanitizedText, config, emotion);
        break;
      case 'voicevox':
        result = await synthesizeVoicevox(sanitizedText, config, emotion, fetchImpl);
        break;
      case 'gpt-sovits':
        result = await synthesizeGptSovits(sanitizedText, config, fetchImpl);
        break;
      case 'fish-audio':
        result = await synthesizeFishAudio(sanitizedText, config, fetchImpl);
        break;
      case 'elevenlabs':
        result = await synthesizeElevenLabs(sanitizedText, config, fetchImpl);
        break;
      case 'openai-tts':
        result = await synthesizeOpenAiTts(sanitizedText, config, fetchImpl);
        break;
      default:
        throw new Error(`Unsupported TTS engine: ${String(engine)}`);
    }

    if (!result.audioBuffer || result.audioBuffer.length === 0) {
      throw new Error(`${engine} returned empty audio bytes.`);
    }

    return {
      audioBase64: result.audioBuffer.toString('base64'),
      mimeType: result.mimeType,
      engine,
      voiceLang: 'ja-JP',
      sanitizedText,
      fallbackToWebSpeech: false,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      audioBase64: '',
      mimeType: 'audio/mpeg',
      engine,
      voiceLang: 'ja-JP',
      sanitizedText,
      fallbackToWebSpeech: true,
      error: message,
    };
  }
}
