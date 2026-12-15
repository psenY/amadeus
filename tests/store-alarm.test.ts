import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AlarmScheduler, shouldAlarmTrigger } from '../electron/alarm';
import { AmadeusStore } from '../electron/store';
import type { AlarmItem, IncomingCallEvent } from '../src/types/amadeus';

describe('Persistent Store & Alarm Scheduler (electron/store.ts, electron/alarm.ts)', () => {
  let tempDir: string;
  let store: AmadeusStore;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'amadeus-test-'));
    store = new AmadeusStore(tempDir);
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('persists settings across reloads and always locks Japanese voice language', () => {
    const initial = store.getSettings();
    expect(initial.voiceLang).toBe('ja-JP');
    expect(initial.tts.voiceLang).toBe('ja-JP');
    expect(initial.llm.provider).toBe('demo');
    expect(initial.tts.engine).toBe('edge-neural');

    store.saveSettings({
      outputLang: 'en-US',
      dualSubtitles: false,
      voiceLang: 'en-US' as unknown as 'ja-JP',
      llm: {
        provider: 'deepseek',
        baseUrl: 'https://api.deepseek.com/v1',
        apiKey: 'sk-secret-ds',
        model: 'deepseek-chat',
      },
    });

    const reloaded = new AmadeusStore(tempDir).getSettings();
    expect(reloaded.outputLang).toBe('en-US');
    expect(reloaded.dualSubtitles).toBe(false);
    expect(reloaded.voiceLang).toBe('ja-JP');
    expect(reloaded.tts.voiceLang).toBe('ja-JP');
    expect(reloaded.llm.provider).toBe('deepseek');
    expect(reloaded.llm.apiKey).toBe('sk-secret-ds');
    expect(reloaded.llmProfiles.deepseek?.model).toBe('deepseek-chat');
  });

  it('performs Memory CRUD with deduplication and persistence', () => {
    expect(store.getMemories()).toEqual([]);

    const m1 = store.addMemory('Okabe loves Dr Pepper', 'manual');
    const m2 = store.addMemory('  okabe loves dr pepper  ', 'auto');
    expect(m2.id).toBe(m1.id); // Deduplicated case-insensitively

    const m3 = store.addMemory('Worldline 1.048596 is Steins Gate', 'auto');
    expect(() => store.addMemory('   ')).toThrow();

    const reloaded = new AmadeusStore(tempDir);
    const list = reloaded.getMemories();
    expect(list).toHaveLength(2);
    expect(list[0].id).toBe(m3.id);
    expect(list[1].id).toBe(m1.id);

    expect(reloaded.deleteMemory(m1.id)).toEqual({ ok: true });
    expect(reloaded.deleteMemory('nonexistent')).toEqual({ ok: false });
    expect(reloaded.getMemories()).toHaveLength(1);

    expect(reloaded.clearMemories()).toEqual({ ok: true });
    expect(reloaded.getMemories()).toEqual([]);
  });

  it('persists, updates, and deletes Call History records', () => {
    const saved = store.saveCallRecord({
      startedAt: 1_700_000_000_000,
      endedAt: 1_700_000_060_000,
      durationSec: 60,
      direction: 'outgoing',
      entries: [
        {
          id: 'e1',
          role: 'user',
          displayText: '红莉栖！',
          lang: 'zh-CN',
          timestamp: 1_700_000_010_000,
        },
        {
          id: 'e2',
          role: 'assistant',
          displayText: '怎么了，冈部？',
          jpSpeech: 'どうしたの、岡部？',
          emotion: 'neutral',
          lang: 'zh-CN',
          timestamp: 1_700_000_015_000,
        },
      ],
    });

    expect(saved.id).toMatch(/^call_/);

    // Update existing record by id
    store.saveCallRecord({ ...saved, durationSec: 95 });
    const history = new AmadeusStore(tempDir).getCallHistory();
    expect(history).toHaveLength(1);
    expect(history[0].durationSec).toBe(95);
    expect(history[0].entries).toHaveLength(2);

    expect(store.deleteCallRecord(saved.id)).toEqual({ ok: true });
    expect(store.getCallHistory()).toEqual([]);
  });

  it('validates alarm CRUD and accurately triggers AlarmScheduler without double-firing', () => {
    expect(() =>
      store.upsertAlarm({ time: '25:00', label: 'Bad', enabled: true, repeatDays: [], customJpLine: '' }),
    ).toThrow(/out of range/i);
    expect(() =>
      store.upsertAlarm({ time: 'not-a-time', label: 'Bad', enabled: true, repeatDays: [], customJpLine: '' }),
    ).toThrow(/Invalid alarm time/i);

    const alarm = store.upsertAlarm({
      time: '7:05',
      label: 'Morning Lab Call',
      enabled: true,
      repeatDays: [3, 1, 1], // Monday (1) & Wednesday (3)
      customJpLine: 'おはよう、岡部！起きなさい！',
      customDisplayLine: '早安，冈部！快起床！',
    });
    expect(alarm.time).toBe('07:05');
    expect(alarm.repeatDays).toEqual([1, 3]);

    // Wednesday 2026-06-10 07:05 local time (getDay() === 3)
    const wed0705 = new Date(2026, 5, 10, 7, 5, 0);
    // Tuesday 2026-06-09 07:05 local time (getDay() === 2 -> not in repeatDays)
    const tue0705 = new Date(2026, 5, 9, 7, 5, 0);
    // Wednesday 07:06 (wrong minute)
    const wed0706 = new Date(2026, 5, 10, 7, 6, 0);

    expect(shouldAlarmTrigger(alarm, tue0705).due).toBe(false);
    expect(shouldAlarmTrigger(alarm, wed0706).due).toBe(false);
    expect(shouldAlarmTrigger(alarm, wed0705).due).toBe(true);

    const triggered: IncomingCallEvent[] = [];
    const scheduler = new AlarmScheduler(store, (event) => {
      triggered.push(event);
    });

    // First check fires
    const firedFirst = scheduler.checkNow(wed0705);
    expect(firedFirst).toHaveLength(1);
    expect(triggered).toHaveLength(1);
    expect(triggered[0].source).toBe('alarm');
    expect(triggered[0].alarmId).toBe(alarm.id);
    expect(triggered[0].customJpLine).toBe('おはよう、岡部！起きなさい！');

    // Second check on same day/minute MUST NOT double-fire
    const firedSecond = scheduler.checkNow(wed0705);
    expect(firedSecond).toHaveLength(0);
    expect(triggered).toHaveLength(1);

    // Next Monday (2026-06-15 07:05, getDay() === 1) fires again
    const mon0705 = new Date(2026, 5, 15, 7, 5, 0);
    const firedNextWeek = scheduler.checkNow(mon0705);
    expect(firedNextWeek).toHaveLength(1);
    expect(triggered).toHaveLength(2);

    // Disabled alarm does not trigger
    const toggled = store.toggleAlarm(alarm.id, false) as AlarmItem;
    expect(toggled.enabled).toBe(false);
    const nextWed = new Date(2026, 5, 17, 7, 5, 0);
    expect(scheduler.checkNow(nextWed)).toHaveLength(0);

    // triggerNow fires immediately with alarm details
    const spyTrigger = vi.fn();
    const manualScheduler = new AlarmScheduler(store, spyTrigger);
    const manualEvent = manualScheduler.triggerNow(alarm.id, 'alarm');
    expect(manualEvent.label).toBe('Morning Lab Call');
    expect(spyTrigger).toHaveBeenCalledTimes(1);

    expect(store.deleteAlarm(alarm.id)).toEqual({ ok: true });
    expect(store.getAlarms()).toEqual([]);
  });
});
