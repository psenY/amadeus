import { describe, expect, it, vi } from 'vitest';
import { createDefaultSettings } from '../electron/store';
import {
  applyVoicevoxParams,
  buildEdgeSsml,
  buildElevenLabsRequest,
  buildFishAudioPayload,
  buildGptSovitsPayload,
  buildOpenAiTtsRequest,
  computeEdgeProsody,
  getVoicevoxSpeakers,
  synthesizeJapaneseSpeech,
} from '../electron/tts/engine';
import type { FetchLike } from '../electron/llm/providers';
import type { TtsConfig, TtsEngineId } from '../src/types/amadeus';

function makeAudioResponse(bytes: Uint8Array, contentType = 'audio/mpeg'): Response {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Response(copy, {
    status: 200,
    headers: { 'Content-Type': contentType },
  });
}

describe('Multi-Engine Japanese TTS Router (electron/tts/engine.ts)', () => {
  const baseConfig: TtsConfig = createDefaultSettings().tts;

  it('computes Japanese Edge Neural prosody with emotion deltas and enforces ja-JP voice', () => {
    const tsundere = computeEdgeProsody(baseConfig.edge, 'tsundere', true);
    expect(tsundere.voice).toBe('ja-JP-NanamiNeural');
    expect(tsundere.pitchHz).toBe('+8Hz');
    expect(tsundere.ratePercent).toBe('+9%');

    const serious = computeEdgeProsody(baseConfig.edge, 'serious', true);
    expect(serious.pitchHz).toBe('+1Hz');
    expect(serious.ratePercent).toBe('-2%');

    const nonAdaptive = computeEdgeProsody(baseConfig.edge, 'surprised', false);
    expect(nonAdaptive.pitchHz).toBe('+4Hz');
    expect(nonAdaptive.ratePercent).toBe('+4%');

    // Non-Japanese voice override MUST be rejected back to ja-JP-NanamiNeural
    const forcedJa = computeEdgeProsody({ voice: 'en-US-AriaNeural', rate: 1.0, pitchHz: 0 }, 'neutral', true);
    expect(forcedJa.voice).toBe('ja-JP-NanamiNeural');

    const ssml = buildEdgeSsml('エル・プサイ & <岡部>', tsundere);
    expect(ssml).toContain("xml:lang='ja-JP'");
    expect(ssml).toContain("name='ja-JP-NanamiNeural'");
    expect(ssml).toContain('エル・プサイ &amp; &lt;岡部&gt;');
  });

  it('enforces Japanese voice routing and correct parameter mapping across all 6 engines', async () => {
    const fakeAudio = Buffer.from([0x49, 0x44, 0x33, 0x03, 0x00, 0x00, 0x00, 0x01]);

    // 1. edge-neural (mocked synthesizer)
    const edgeSpy = vi.fn(async (_text: string, cfg: TtsConfig) => {
      expect(cfg.voiceLang).toBe('ja-JP');
      return { audioBuffer: fakeAudio, mimeType: 'audio/mpeg' };
    });
    const edgeRes = await synthesizeJapaneseSpeech(
      {
        text: '*sigh* もしもし、岡部？',
        emotion: 'tsundere',
        // Attempt to override voiceLang to non-Japanese via cast
        configOverride: { engine: 'edge-neural', voiceLang: 'en-US' as unknown as 'ja-JP' },
      },
      baseConfig,
      { edgeSynthesizer: edgeSpy },
    );
    expect(edgeRes.voiceLang).toBe('ja-JP');
    expect(edgeRes.engine).toBe('edge-neural');
    expect(edgeRes.sanitizedText).toBe('もしもし、岡部？');
    expect(edgeRes.fallbackToWebSpeech).toBe(false);
    expect(Buffer.from(edgeRes.audioBase64, 'base64').equals(fakeAudio)).toBe(true);

    // 2. voicevox
    const vvFetch: FetchLike = vi.fn(async (url, init) => {
      const s = String(url);
      if (s.includes('/audio_query')) {
        expect(s).toContain('speaker=2');
        return new Response(JSON.stringify({ accent_phrases: [], speedScale: 1.0 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      expect(s).toContain('/synthesis?speaker=2');
      const sent = JSON.parse(String(init?.body));
      expect(sent.speedScale).toBeCloseTo(1.09, 2); // 1.04 + 0.05 tsundere delta
      return makeAudioResponse(fakeAudio, 'audio/wav');
    });
    const vvRes = await synthesizeJapaneseSpeech(
      { text: '岡部、聞いてる？', emotion: 'tsundere', configOverride: { engine: 'voicevox' } },
      baseConfig,
      { fetchImpl: vvFetch },
    );
    expect(vvRes.voiceLang).toBe('ja-JP');
    expect(vvRes.mimeType).toBe('audio/wav');
    expect(vvRes.fallbackToWebSpeech).toBe(false);

    // 3. gpt-sovits
    const sovitsPayload = buildGptSovitsPayload('テスト', {
      baseUrl: 'http://127.0.0.1:9880',
      refAudioPath: 'C:/voices/kurisu.wav',
      promptText: '私は牧瀬紅莉栖よ。',
      promptLang: 'ja',
      textLang: 'ja',
      speedFactor: 1.1,
    });
    expect(sovitsPayload.prompt_lang).toBe('ja');
    expect(sovitsPayload.text_lang).toBe('ja');
    expect(sovitsPayload.ref_audio_path).toBe('C:/voices/kurisu.wav');

    const sovitsFetch: FetchLike = vi.fn(async (url, init) => {
      expect(String(url)).toBe('http://127.0.0.1:9880/tts');
      const body = JSON.parse(String(init?.body));
      expect(body.prompt_lang).toBe('ja');
      expect(body.text_lang).toBe('ja');
      return makeAudioResponse(fakeAudio, 'audio/wav');
    });
    const sovitsRes = await synthesizeJapaneseSpeech(
      { text: '仮説の検証ね。', configOverride: { engine: 'gpt-sovits' } },
      baseConfig,
      { fetchImpl: sovitsFetch },
    );
    expect(sovitsRes.voiceLang).toBe('ja-JP');
    expect(sovitsRes.engine).toBe('gpt-sovits');
    expect(sovitsRes.fallbackToWebSpeech).toBe(false);

    // 4. fish-audio
    const fishPayload = buildFishAudioPayload('もしもし', {
      baseUrl: 'https://api.fish.audio/v1/tts',
      apiKey: 'fish-key',
      referenceId: 'kurisu-ref-01',
      format: 'mp3',
      speed: 1.05,
    });
    expect(fishPayload.reference_id).toBe('kurisu-ref-01');
    expect(fishPayload.format).toBe('mp3');

    const fishFetch: FetchLike = vi.fn(async (_url, init) => {
      expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer fish-key');
      return makeAudioResponse(fakeAudio, 'audio/mpeg');
    });
    const fishRes = await synthesizeJapaneseSpeech(
      {
        text: 'もしもし',
        configOverride: {
          engine: 'fish-audio',
          fishAudio: { ...baseConfig.fishAudio, apiKey: 'fish-key', referenceId: 'kurisu-ref-01' },
        },
      },
      baseConfig,
      { fetchImpl: fishFetch },
    );
    expect(fishRes.voiceLang).toBe('ja-JP');
    expect(fishRes.fallbackToWebSpeech).toBe(false);

    // 5. elevenlabs
    const elReq = buildElevenLabsRequest('こんにちは', {
      ...baseConfig.elevenlabs,
      apiKey: 'xi-key',
      voiceId: 'voice-kurisu',
    });
    expect(elReq.url).toContain('/text-to-speech/voice-kurisu');
    expect(elReq.headers['xi-api-key']).toBe('xi-key');
    expect(elReq.body.language_code).toBe('ja');

    const elFetch: FetchLike = vi.fn(async () => makeAudioResponse(fakeAudio, 'audio/mpeg'));
    const elRes = await synthesizeJapaneseSpeech(
      {
        text: 'こんにちは',
        configOverride: {
          engine: 'elevenlabs',
          elevenlabs: { ...baseConfig.elevenlabs, apiKey: 'xi-key', voiceId: 'voice-kurisu' },
        },
      },
      baseConfig,
      { fetchImpl: elFetch },
    );
    expect(elRes.voiceLang).toBe('ja-JP');
    expect(elRes.fallbackToWebSpeech).toBe(false);

    // 6. openai-tts
    const oaiReq = buildOpenAiTtsRequest('了解よ、岡部。', {
      ...baseConfig.openaiTts,
      apiKey: 'sk-tts',
      model: 'gpt-4o-mini-tts',
    });
    expect(oaiReq.url).toBe('https://api.openai.com/v1/audio/speech');
    expect(oaiReq.body.instructions).toContain('Japanese');

    const oaiFetch: FetchLike = vi.fn(async () => makeAudioResponse(fakeAudio, 'audio/mpeg'));
    const oaiRes = await synthesizeJapaneseSpeech(
      {
        text: '了解よ、岡部。',
        configOverride: {
          engine: 'openai-tts',
          openaiTts: { ...baseConfig.openaiTts, apiKey: 'sk-tts' },
        },
      },
      baseConfig,
      { fetchImpl: oaiFetch },
    );
    expect(oaiRes.voiceLang).toBe('ja-JP');
    expect(oaiRes.fallbackToWebSpeech).toBe(false);

    const allEngines: TtsEngineId[] = [
      edgeRes.engine,
      vvRes.engine,
      sovitsRes.engine,
      fishRes.engine,
      elRes.engine,
      oaiRes.engine,
    ];
    expect(new Set(allEngines).size).toBe(6);
  });

  it('applies VOICEVOX speaker fetch & parameter clamping and falls back gracefully on errors', async () => {
    const tuned = applyVoicevoxParams({}, { ...baseConfig.voicevox, speedScale: 5.0, pitchScale: 1.0 }, 'surprised', true);
    expect(tuned.speedScale).toBe(2.0);
    expect(tuned.pitchScale).toBe(0.15);

    const speakersRes = await getVoicevoxSpeakers('http://127.0.0.1:50021', async () =>
      new Response(JSON.stringify([{ name: '四国めたん', speaker_uuid: 'u1', styles: [{ id: 2, name: 'ノーマル' }] }]), {
        status: 200,
      }),
    );
    expect(speakersRes.ok).toBe(true);
    expect(speakersRes.speakers).toHaveLength(1);

    const failed = await synthesizeJapaneseSpeech(
      { text: 'エラーテスト', configOverride: { engine: 'elevenlabs' } },
      baseConfig,
    );
    expect(failed.fallbackToWebSpeech).toBe(true);
    expect(failed.voiceLang).toBe('ja-JP');
    expect(failed.error).toContain('ElevenLabs API key');
  });

  it('LIVE integration: synthesizes real Japanese MP3 audio via built-in Edge Neural TTS (or cleanly reports offline fallback)', async () => {
    const res = await synthesizeJapaneseSpeech(
      {
        text: 'エル・プサイ・コングルゥ。ちゃんと聞こえてるわよ、岡部。',
        emotion: 'tsundere',
        configOverride: { engine: 'edge-neural' },
      },
      baseConfig,
    );

    expect(res.engine).toBe('edge-neural');
    expect(res.voiceLang).toBe('ja-JP');

    if (!res.fallbackToWebSpeech) {
      const audioBytes = Buffer.from(res.audioBase64, 'base64');
      expect(res.mimeType).toBe('audio/mpeg');
      expect(audioBytes.length).toBeGreaterThan(2000);
      // Verify MP3 frame sync (0xFF 0xE0 mask) or ID3 tag header
      const hasMp3Sync = audioBytes[0] === 0xff && (audioBytes[1] & 0xe0) === 0xe0;
      const hasId3 = audioBytes.subarray(0, 3).toString('ascii') === 'ID3';
      expect(hasMp3Sync || hasId3).toBe(true);
    } else {
      expect(typeof res.error).toBe('string');
      expect(res.error!.length).toBeGreaterThan(0);
    }
  }, 25000);
});
