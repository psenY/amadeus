import { describe, expect, it, vi } from 'vitest';
import {
  buildAmadeusSystemPrompt,
  buildAnthropicRequest,
  buildGeminiRequest,
  buildOpenAICompatibleRequest,
  chatWithLlm,
  generateDemoResponse,
  LLM_PROVIDER_PRESETS,
  listModels,
  parseAmadeusModelOutput,
  sanitizeJapaneseSpeech,
  testConnection,
  type FetchLike,
} from '../electron/llm/providers';
import type { LlmProviderConfig } from '../src/types/amadeus';

function mockJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Multi-Provider LLM Router (electron/llm/providers.ts)', () => {
  it('registers all 13 required LLM provider presets', () => {
    const ids = LLM_PROVIDER_PRESETS.map((p) => p.id);
    expect(ids).toHaveLength(13);
    expect(ids).toEqual([
      'demo',
      'openai',
      'anthropic',
      'gemini',
      'deepseek',
      'openrouter',
      'xai',
      'qwen',
      'moonshot',
      'zhipu',
      'siliconflow',
      'ollama',
      'custom',
    ]);
  });

  it('formats OpenAI, DeepSeek, Ollama, OpenRouter, and Custom OpenAI-compatible requests properly', () => {
    const systemPrompt = buildAmadeusSystemPrompt('zh-CN');
    const history = [
      { role: 'user' as const, content: '红莉栖，听得到吗？' },
      { role: 'assistant' as const, content: '听得很清楚哦，冈部。' },
    ];

    // OpenAI GPT-4o includes json_object response_format
    const openaiReq = buildOpenAICompatibleRequest(
      {
        provider: 'openai',
        baseUrl: 'https://api.openai.com/v1/',
        apiKey: 'sk-openai-test',
        model: 'gpt-4o',
      },
      systemPrompt,
      history,
      '今天实验怎么样？',
    );
    expect(openaiReq.url).toBe('https://api.openai.com/v1/chat/completions');
    expect(openaiReq.method).toBe('POST');
    expect(openaiReq.headers.Authorization).toBe('Bearer sk-openai-test');
    const openaiBody = JSON.parse(openaiReq.body!);
    expect(openaiBody.model).toBe('gpt-4o');
    expect(openaiBody.response_format).toEqual({ type: 'json_object' });
    expect(openaiBody.messages[0]).toEqual({ role: 'system', content: systemPrompt });
    expect(openaiBody.messages).toHaveLength(4);

    // OpenAI reasoning model (o4-mini) skips response_format
    const o4Req = buildOpenAICompatibleRequest(
      { provider: 'openai', baseUrl: 'https://api.openai.com/v1', apiKey: 'sk-1', model: 'o4-mini' },
      systemPrompt,
      [],
      'Test',
    );
    expect(JSON.parse(o4Req.body!).response_format).toBeUndefined();

    // DeepSeek chat vs reasoner
    const deepseekChat = buildOpenAICompatibleRequest(
      { provider: 'deepseek', baseUrl: 'https://api.deepseek.com/v1', apiKey: 'sk-ds', model: 'deepseek-chat' },
      systemPrompt,
      [],
      'Hello',
    );
    expect(deepseekChat.url).toBe('https://api.deepseek.com/v1/chat/completions');
    expect(JSON.parse(deepseekChat.body!).response_format).toEqual({ type: 'json_object' });

    const deepseekReasoner = buildOpenAICompatibleRequest(
      { provider: 'deepseek', baseUrl: 'https://api.deepseek.com/v1', apiKey: 'sk-ds', model: 'deepseek-reasoner' },
      systemPrompt,
      [],
      'Hello',
    );
    expect(JSON.parse(deepseekReasoner.body!).response_format).toBeUndefined();

    // Ollama local endpoint without API key
    const ollamaReq = buildOpenAICompatibleRequest(
      { provider: 'ollama', baseUrl: 'http://127.0.0.1:11434/v1', apiKey: '', model: 'qwen2.5:7b' },
      systemPrompt,
      [],
      'おはよう',
    );
    expect(ollamaReq.url).toBe('http://127.0.0.1:11434/v1/chat/completions');
    expect(ollamaReq.headers.Authorization).toBeUndefined();
    expect(JSON.parse(ollamaReq.body!).model).toBe('qwen2.5:7b');

    // OpenRouter includes referer & title headers
    const openrouterReq = buildOpenAICompatibleRequest(
      { provider: 'openrouter', baseUrl: 'https://openrouter.ai/api/v1', apiKey: 'sk-or', model: 'openai/gpt-4o-mini' },
      systemPrompt,
      [],
      'Hi',
    );
    expect(openrouterReq.headers['HTTP-Referer']).toBeTruthy();
    expect(openrouterReq.headers['X-Title']).toContain('Amadeus');

    // Custom OpenAI-compatible with custom headers
    const customReq = buildOpenAICompatibleRequest(
      {
        provider: 'custom',
        baseUrl: 'https://my-gateway.internal/v1///',
        apiKey: 'secret-token',
        model: 'my-kurisu-finetune',
        customHeaders: { 'X-Custom-Lab': 'Viktor-Chondria' },
      },
      systemPrompt,
      [],
      'Ping',
    );
    expect(customReq.url).toBe('https://my-gateway.internal/v1/chat/completions');
    expect(customReq.headers['X-Custom-Lab']).toBe('Viktor-Chondria');
    expect(customReq.headers.Authorization).toBe('Bearer secret-token');
  });

  it('formats native Anthropic Messages API requests properly', () => {
    const req = buildAnthropicRequest(
      {
        provider: 'anthropic',
        baseUrl: 'https://api.anthropic.com/v1',
        apiKey: 'sk-ant-test',
        model: 'claude-sonnet-4-5-20250929',
        maxTokens: 600,
      },
      'SYSTEM_PROMPT',
      [{ role: 'user', content: 'Hi' }, { role: 'assistant', content: 'Hello' }],
      'Christina?',
    );
    expect(req.url).toBe('https://api.anthropic.com/v1/messages');
    expect(req.headers['anthropic-version']).toBe('2023-06-01');
    expect(req.headers['x-api-key']).toBe('sk-ant-test');
    expect(req.headers.Authorization).toBeUndefined();

    const body = JSON.parse(req.body!);
    expect(body.system).toBe('SYSTEM_PROMPT');
    expect(body.model).toBe('claude-sonnet-4-5-20250929');
    expect(body.max_tokens).toBe(600);
    expect(body.messages).toHaveLength(3);
  });

  it('formats native Gemini generateContent requests properly', () => {
    const req = buildGeminiRequest(
      {
        provider: 'gemini',
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
        apiKey: 'AIza-test-key',
        model: 'models/gemini-2.5-flash',
      },
      'SYSTEM_PROMPT',
      [{ role: 'user', content: 'Yo' }, { role: 'assistant', content: 'Okabe.' }],
      '1.048596',
    );
    expect(req.url).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=AIza-test-key',
    );
    const body = JSON.parse(req.body!);
    expect(body.systemInstruction.parts[0].text).toBe('SYSTEM_PROMPT');
    expect(body.contents).toEqual([
      { role: 'user', parts: [{ text: 'Yo' }] },
      { role: 'model', parts: [{ text: 'Okabe.' }] },
      { role: 'user', parts: [{ text: '1.048596' }] },
    ]);
    expect(body.generationConfig.responseMimeType).toBe('application/json');
  });

  it('parses dual-track JSON output across zh-CN, ja-JP, and en-US plus malformed recovery', () => {
    // 1. Clean JSON (zh-CN)
    const zhOut = parseAmadeusModelOutput(
      JSON.stringify({
        emotion: 'tsundere',
        jp_speech: 'べ、別に心配してたわけじゃないからね、岡部！',
        display_text: '才、才不是在担心你呢，冈部！',
        memory_note: 'Okabe stayed up late.',
        divergenceTrigger: '1.048596',
      }),
      'zh-CN',
      'openai',
      'gpt-4o',
    );
    expect(zhOut.emotion).toBe('tsundere');
    expect(zhOut.jp_speech).toBe('べ、別に心配してたわけじゃないからね、岡部！');
    expect(zhOut.display_text).toBe('才、才不是在担心你呢，冈部！');
    expect(zhOut.memory_note).toBe('Okabe stayed up late.');
    expect(zhOut.divergenceTrigger).toBe('1.048596');

    // 2. Markdown-fenced JSON (en-US)
    const enOut = parseAmadeusModelOutput(
      'Sure, here is the response:\n```json\n{"emotion":"blush","jp_speech":"もう、変なこと言わないでよ。","display_text":"Honestly, stop saying weird things."}\n```',
      'en-US',
      'anthropic',
      'claude-sonnet-4-5-20250929',
    );
    expect(enOut.emotion).toBe('tsundere');
    expect(enOut.jp_speech).toBe('もう、変なこと言わないでよ。');
    expect(enOut.display_text).toBe('Honestly, stop saying weird things.');

    // 3. Japanese output language
    const jaOut = parseAmadeusModelOutput(
      '{"emotion":"thinking","jp_speech":"仮説を検証してみましょう。","display_text":"仮説を検証してみましょう。"}',
      'ja-JP',
      'gemini',
      'gemini-2.5-flash',
    );
    expect(jaOut.emotion).toBe('thinking');
    expect(jaOut.jp_speech).toBe('仮説を検証してみましょう。');
    expect(jaOut.display_text).toBe('仮説を検証してみましょう。');

    // 4. Malformed / truncated JSON partial field recovery
    const malformed = parseAmadeusModelOutput(
      '{"emotion": "annoyed", "jp_speech": "ティーナを付けるなって言ってるでしょ！", "display_text": "都说了不要加蒂娜！", "memory_note": "',
      'zh-CN',
      'deepseek',
      'deepseek-chat',
    );
    expect(malformed.emotion).toBe('annoyed');
    expect(malformed.jp_speech).toBe('ティーナを付けるなって言ってるでしょ！');
    expect(malformed.display_text).toBe('都说了不要加蒂娜！');

    // 5. Plain-text fallback guarantees Japanese jp_speech even when model ignores JSON
    const plainEn = parseAmadeusModelOutput('Hello Okabe, connection verified.', 'en-US');
    expect(plainEn.display_text).toBe('Hello Okabe, connection verified.');
    expect(/[\u3040-\u309F\u30A0-\u30FF]/.test(plainEn.jp_speech)).toBe(true);
  });

  it('sanitizes stage directions, brackets, markdown, and emojis from Japanese speech', () => {
    const dirty =
      '*blushes* （少し照れながら）**べ、別に**あんたのためじゃないからね！[pause]【心の声】😊\n\n`code` 岡部。';
    const cleaned = sanitizeJapaneseSpeech(dirty);
    expect(cleaned).not.toContain('*');
    expect(cleaned).not.toContain('blushes');
    expect(cleaned).not.toContain('少し照れながら');
    expect(cleaned).not.toContain('pause');
    expect(cleaned).not.toContain('心の声');
    expect(cleaned).not.toContain('😊');
    expect(cleaned).toContain('べ、別にあんたのためじゃないからね！');
    expect(cleaned).toContain('岡部。');
  });

  it('supports Steins;Gate 0 Offline Demo Mode across zh-CN, ja-JP, en-US with easter eggs', async () => {
    const demoConfig: LlmProviderConfig = {
      provider: 'demo',
      baseUrl: 'amadeus://offline-demo',
      apiKey: '',
      model: 'amadeus-kurisu-v1.048596',
    };

    const elPsyZh = await chatWithLlm(
      { message: 'El Psy Kongroo', history: [], inputLang: 'en-US', outputLang: 'zh-CN' },
      demoConfig,
    );
    expect(elPsyZh.emotion).toBe('tsundere');
    expect(elPsyZh.divergenceTrigger).toBe('1.048596');
    expect(elPsyZh.display_text).toContain('El Psy Kongroo');
    expect(elPsyZh.jp_speech).toContain('エル・プサイ・コングルゥ');

    const christinaEn = generateDemoResponse({
      message: 'Hey Christina!',
      history: [],
      inputLang: 'en-US',
      outputLang: 'en-US',
    });
    expect(christinaEn.emotion).toBe('annoyed');
    expect(christinaEn.display_text).toContain('-tina');
    expect(christinaEn.jp_speech).toContain('ティーナ');

    const drPepperJa = generateDemoResponse({
      message: '要不要喝 Dr Pepper？',
      history: [],
      inputLang: 'zh-CN',
      outputLang: 'ja-JP',
    });
    expect(drPepperJa.emotion).toBe('tsundere');
    expect(drPepperJa.memory_note).toContain('Dr Pepper');
    expect(drPepperJa.display_text).toBe(drPepperJa.jp_speech);

    const worldlineZh = generateDemoResponse({
      message: '红莉栖，你还记得 1.048596 吗？',
      history: [],
      inputLang: 'zh-CN',
      outputLang: 'zh-CN',
    });
    expect(worldlineZh.emotion).toBe('serious');
    expect(worldlineZh.divergenceTrigger).toBe('1.048596');
    expect(worldlineZh.display_text).toContain('1.048596');
    expect(worldlineZh.jp_speech).toContain('1.048596');
  });

  it('executes mocked live chat, model listing, and connection tests across providers', async () => {
    const anthropicFetch: FetchLike = vi.fn(async () =>
      mockJsonResponse({
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              emotion: 'happy',
              jp_speech: '接続は正常よ、岡部。',
              display_text: '连接正常哦，冈部。',
              memory_note: '',
            }),
          },
        ],
      }),
    );

    const antReply = await chatWithLlm(
      { message: '测试', history: [], inputLang: 'zh-CN', outputLang: 'zh-CN' },
      {
        provider: 'anthropic',
        baseUrl: 'https://api.anthropic.com/v1',
        apiKey: 'sk-ant',
        model: 'claude-sonnet-4-5-20250929',
      },
      anthropicFetch,
    );
    expect(antReply.emotion).toBe('happy');
    expect(antReply.display_text).toBe('连接正常哦，冈部。');
    expect(antReply.jp_speech).toBe('接続は正常よ、岡部。');

    const ollamaTagsFetch: FetchLike = vi.fn(async (url) => {
      expect(String(url)).toBe('http://127.0.0.1:11434/api/tags');
      return mockJsonResponse({ models: [{ name: 'kurisu-local:latest' }] });
    });
    const ollamaModels = await listModels(
      { provider: 'ollama', baseUrl: 'http://127.0.0.1:11434/v1', apiKey: '', model: 'qwen2.5:7b' },
      ollamaTagsFetch,
    );
    expect(ollamaModels.ok).toBe(true);
    expect(ollamaModels.models.some((m) => m.id === 'kurisu-local:latest')).toBe(true);

    const demoTest = await testConnection({
      provider: 'demo',
      baseUrl: 'amadeus://offline-demo',
      apiKey: '',
      model: 'amadeus-kurisu-v1.048596',
    });
    expect(demoTest.ok).toBe(true);
  });
});
