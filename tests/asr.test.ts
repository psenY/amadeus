import { describe, expect, it, vi } from 'vitest';
import { mapLanguageToIso639, transcribeAudio } from '../electron/asr/engine';
import { createDefaultSettings } from '../electron/store';
import type { FetchLike } from '../electron/llm/providers';

describe('Trilingual ASR Engine (electron/asr/engine.ts)', () => {
  const baseAsr = createDefaultSettings().asr;

  it('maps trilingual locale codes to ISO-639 codes', () => {
    expect(mapLanguageToIso639('zh-CN')).toBe('zh');
    expect(mapLanguageToIso639('ja-JP')).toBe('ja');
    expect(mapLanguageToIso639('en-US')).toBe('en');
  });

  it('uploads multipart FormData to Whisper API with language hint', async () => {
    const fetchMock: FetchLike = vi.fn(async (url, init) => {
      expect(String(url)).toBe('https://api.openai.com/v1/audio/transcriptions');
      expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer sk-asr');
      const form = init?.body as FormData;
      expect(form.get('language')).toBe('zh');
      expect(form.get('model')).toBe('whisper-1');
      return new Response(JSON.stringify({ text: '红莉栖，你还记得 1.048596 吗？' }), { status: 200 });
    });

    const res = await transcribeAudio(
      {
        audioBase64: Buffer.from('fake-webm-audio').toString('base64'),
        mimeType: 'audio/webm;codecs=opus',
        language: 'zh-CN',
        configOverride: { provider: 'whisper-api', whisperApiKey: 'sk-asr' },
      },
      baseAsr,
      fetchMock,
    );

    expect(res.ok).toBe(true);
    expect(res.text).toBe('红莉栖，你还记得 1.048596 吗？');
    expect(res.provider).toBe('whisper-api');
  });

  it('transcribes audio using Gemini inlineData payload', async () => {
    const fetchMock: FetchLike = vi.fn(async (url, init) => {
      expect(String(url)).toContain('gemini-2.5-flash:generateContent?key=gem-key');
      const body = JSON.parse(String(init?.body));
      expect(body.contents[0].parts[1].inlineData.mimeType).toBe('audio/wav');
      return new Response(
        JSON.stringify({ candidates: [{ content: { parts: [{ text: 'El Psy Kongroo' }] } }] }),
        { status: 200 },
      );
    });

    const res = await transcribeAudio(
      {
        audioBase64: Buffer.from('RIFFfake').toString('base64'),
        mimeType: 'audio/wav',
        language: 'en-US',
        configOverride: { provider: 'gemini-audio', geminiApiKey: 'gem-key' },
      },
      baseAsr,
      fetchMock,
    );

    expect(res.ok).toBe(true);
    expect(res.text).toBe('El Psy Kongroo');
    expect(res.provider).toBe('gemini-audio');
  });

  it('reports renderer-side execution for browser provider', async () => {
    const res = await transcribeAudio(
      { audioBase64: '', mimeType: 'audio/webm', language: 'ja-JP', configOverride: { provider: 'browser' } },
      baseAsr,
    );
    expect(res.ok).toBe(false);
    expect(res.provider).toBe('browser');
  });
});
