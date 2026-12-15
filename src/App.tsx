import React, { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AlarmItem,
  AppSettings,
  CallRecord,
  CallTranscriptEntry,
  ChatHistoryItem,
  KurisuEmotion,
  MemoryFragment,
  SupportedLanguage,
  WindowMode,
} from './types/amadeus';
import api, { createDefaultSettings } from './utils/apiBridge';
import { amadeusSfx } from './audio/amadeusSfx';
import { voicePlayer, type VoiceTelemetryFrame } from './audio/voicePlayer';
import { browserSpeech, micRecorder, type MicRecordingResult } from './audio/micRecorder';
import { TitleBar } from './components/TitleBar';
import { BootSplash } from './components/BootSplash';
import { LoginScreen } from './components/LoginScreen';
import { StandbyHub } from './components/StandbyHub';
import { CallOverlay, type CallOverlayState } from './components/CallOverlay';
import { LiveCallStage } from './components/LiveCallStage';
import { SettingsModal, type SettingsTabId } from './components/SettingsModal';
import { MemoryModal } from './components/MemoryModal';
import { AlarmModal } from './components/AlarmModal';

type AppScreen = 'boot' | 'login' | 'hub' | 'live';

const STEINS_GATE_PATTERN =
  /1\.048596|el\s*psy|エル・プサイ|コングルゥ|christina|克里斯蒂娜|クリスティーナ|time\s*machine|时间机器|タイムマシン|steins/i;

function buildGreeting(
  direction: 'outgoing' | 'incoming' | 'alarm',
  lang: SupportedLanguage,
  customJp?: string,
  customDisplay?: string,
): { emotion: KurisuEmotion; jp: string; display: string } {
  if (direction === 'alarm') {
    const jp =
      customJp?.trim() ||
      '岡部！もう起きる時間よ！いつまで寝てるつもり？……ほら、早く起きなさい！';
    const display =
      customDisplay?.trim() ||
      (lang === 'ja-JP'
        ? jp
        : lang === 'en-US'
          ? "Okabe! It's time to wake up! How long are you planning to sleep? ...Come on, get up already!"
          : '冈部！到起床时间了！你打算睡到什么时候啊？……好啦，快点起来！');
    return { emotion: 'annoyed', jp, display };
  }

  if (direction === 'incoming') {
    const jp =
      'あ、繋がった。ねえ岡部、今ちょっと時間ある？……べ、別に寂しかったわけじゃないけど、話したいことがあって。';
    const display =
      lang === 'ja-JP'
        ? jp
        : lang === 'en-US'
          ? "Oh, it connected. Hey Okabe, do you have a minute? ...N-not that I was lonely or anything, I just wanted to talk."
          : '啊，接通了。呐，冈部，你现在有点时间吗？……我、我才不是觉得寂寞呢，只是刚好有事想找你聊聊。';
    return { emotion: 'tsundere', jp, display };
  }

  const jp = 'はい、こちら Amadeus 紅莉栖よ。……それで、今日は何の用？岡部。';
  const display =
    lang === 'ja-JP'
      ? jp
      : lang === 'en-US'
        ? "Yes, this is Amadeus Kurisu. ...So, what did you call about today, Okabe?"
        : '嗯，这里是 Amadeus 红莉栖。……所以，今天找我有什么事？冈部。';
  return { emotion: 'neutral', jp, display };
}

export const App: React.FC = () => {
  const [screen, setScreen] = useState<AppScreen>('boot');
  const [authenticated, setAuthenticated] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(() => createDefaultSettings());
  const [windowMode, setWindowMode] = useState<WindowMode>('phone');
  const [alwaysOnTop, setAlwaysOnTop] = useState(false);

  // Persistent collections
  const [memories, setMemories] = useState<MemoryFragment[]>([]);
  const [callHistory, setCallHistory] = useState<CallRecord[]>([]);
  const [alarms, setAlarms] = useState<AlarmItem[]>([]);

  // Active call state
  const [callOverlay, setCallOverlay] = useState<CallOverlayState | null>(null);
  const [callDirection, setCallDirection] = useState<'outgoing' | 'incoming' | 'alarm'>('outgoing');
  const [callStartedAt, setCallStartedAt] = useState<number>(0);
  const [callDurationSec, setCallDurationSec] = useState(0);
  const [emotion, setEmotion] = useState<KurisuEmotion>('neutral');
  const [currentDisplayText, setCurrentDisplayText] = useState('');
  const [currentJpSpeech, setCurrentJpSpeech] = useState('');
  const [transcript, setTranscript] = useState<CallTranscriptEntry[]>([]);
  const [isThinking, setIsThinking] = useState(false);
  const [divergenceTriggerKey, setDivergenceTriggerKey] = useState(0);

  // Voice & Mic telemetry
  const [voiceFrame, setVoiceFrame] = useState<VoiceTelemetryFrame>({
    isPlaying: false,
    amplitude: 0,
    bars: new Array<number>(24).fill(0),
  });
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [micError, setMicError] = useState<string | null>(null);

  // Modals
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<SettingsTabId>('llm');
  const [memoryModalOpen, setMemoryModalOpen] = useState(false);
  const [alarmModalOpen, setAlarmModalOpen] = useState(false);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const transcriptRef = useRef(transcript);
  transcriptRef.current = transcript;
  const memoriesRef = useRef(memories);
  memoriesRef.current = memories;

  // Subscribe to 60fps Japanese Voice Player telemetry
  useEffect(() => {
    return voicePlayer.subscribe(setVoiceFrame);
  }, []);

  // Sync window state on mount
  useEffect(() => {
    void api.window
      .getState()
      .then((st) => {
        setWindowMode(st.mode);
        setAlwaysOnTop(st.alwaysOnTop);
      })
      .catch(() => {});
  }, []);

  // Call duration timer
  useEffect(() => {
    if (screen !== 'live') return;
    setCallDurationSec(0);
    const interval = window.setInterval(() => {
      setCallDurationSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [screen]);

  const hydrateAuthenticatedState = useCallback(async () => {
    try {
      const [loadedSettings, loadedMemories, loadedHistory, loadedAlarms, winState] =
        await Promise.all([
          api.store.getSettings(),
          api.store.getMemories(),
          api.store.getCallHistory(),
          api.alarm.list(),
          api.window.getState(),
        ]);
      setSettings(loadedSettings);
      setMemories(loadedMemories);
      setCallHistory(loadedHistory);
      setAlarms(loadedAlarms);
      setWindowMode(winState.mode || loadedSettings.ui.windowMode || 'phone');
      setAlwaysOnTop(winState.alwaysOnTop);
      amadeusSfx.configure(loadedSettings.ui.sfxVolume, loadedSettings.ui.sfxMuted);
      voicePlayer.setVolume(loadedSettings.tts.volume);
    } catch {
      // Keep safe defaults
    }
  }, []);

  // Listen to native Electron alarm / tray incoming call IPC events
  useEffect(() => {
    if (!authenticated) return;
    const unsubscribe = api.alarm.onIncomingCall((event) => {
      setCallOverlay({
        mode: event.source === 'alarm' ? 'alarm' : 'incoming',
        alarmLabel: event.label,
        customJpLine: event.customJpLine,
        customDisplayLine: event.customDisplayLine,
      });
    });
    return unsubscribe;
  }, [authenticated]);

  const handleBootComplete = useCallback(async () => {
    try {
      const status = await api.auth.status();
      if (status.authenticated) {
        setAuthenticated(true);
        await hydrateAuthenticatedState();
        setScreen('hub');
        return;
      }
    } catch {
      // Fall through to login
    }
    setAuthenticated(false);
    setScreen('login');
  }, [hydrateAuthenticatedState]);

  const handleLoginSuccess = useCallback(async () => {
    setAuthenticated(true);
    await hydrateAuthenticatedState();
    setScreen('hub');
  }, [hydrateAuthenticatedState]);

  const persistSettingsPatch = useCallback(async (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const optimistic: AppSettings = {
        ...prev,
        ...patch,
        voiceLang: 'ja-JP',
        llm: patch.llm ? { ...prev.llm, ...patch.llm } : prev.llm,
        tts: patch.tts ? { ...prev.tts, ...patch.tts, voiceLang: 'ja-JP' } : prev.tts,
        asr: patch.asr ? { ...prev.asr, ...patch.asr } : prev.asr,
        ui: patch.ui ? { ...prev.ui, ...patch.ui } : prev.ui,
        visual: patch.visual ? { ...prev.visual, ...patch.visual } : prev.visual,
      };
      return optimistic;
    });

    if (!authenticated) return;
    try {
      const saved = await api.store.saveSettings(patch);
      setSettings(saved);
      amadeusSfx.configure(saved.ui.sfxVolume, saved.ui.sfxMuted);
      voicePlayer.setVolume(saved.tts.volume);
    } catch {
      // Keep optimistic state
    }
  }, [authenticated]);

  const handleSpeakJapanese = useCallback(async (jpText: string, emo: KurisuEmotion) => {
    const clean = jpText.trim();
    if (!clean) return;
    try {
      voicePlayer.setVolume(settingsRef.current.tts.volume);
      const ttsRes = await api.tts.synthesize({
        text: clean,
        emotion: emo,
      });
      await voicePlayer.playSynthesized(ttsRes, clean);
    } catch {
      await voicePlayer.playWithWebSpeechFallback(clean);
    }
  }, []);

  const handleAcceptCall = useCallback(() => {
    const active = callOverlay;
    const direction: 'outgoing' | 'incoming' | 'alarm' = active?.mode ?? 'outgoing';
    setCallOverlay(null);
    setCallDirection(direction);
    setCallStartedAt(Date.now());
    setScreen('live');

    const greeting = buildGreeting(
      direction,
      settingsRef.current.outputLang,
      active?.customJpLine,
      active?.customDisplayLine,
    );

    const firstEntry: CallTranscriptEntry = {
      id: `entry-${Date.now()}`,
      role: 'assistant',
      displayText: greeting.display,
      jpSpeech: greeting.jp,
      emotion: greeting.emotion,
      lang: settingsRef.current.outputLang,
      timestamp: Date.now(),
    };

    setEmotion(greeting.emotion);
    setCurrentDisplayText(greeting.display);
    setCurrentJpSpeech(greeting.jp);
    setTranscript([firstEntry]);
    setMicError(null);

    void handleSpeakJapanese(greeting.jp, greeting.emotion);
  }, [callOverlay, handleSpeakJapanese]);

  const handleEndCall = useCallback(async () => {
    voicePlayer.stop();
    browserSpeech.stop();
    await micRecorder.stopAudioCapture();
    setIsRecording(false);
    setIsTranscribing(false);
    setMicLevel(0);
    setInterimTranscript('');

    const entries = transcriptRef.current;
    if (entries.length > 0 && authenticated) {
      try {
        const saved = await api.store.saveCallRecord({
          startedAt: callStartedAt || Date.now() - callDurationSec * 1000,
          endedAt: Date.now(),
          durationSec: callDurationSec,
          direction: callDirection,
          entries,
        });
        setCallHistory((prev) => [saved, ...prev.filter((c) => c.id !== saved.id)]);
      } catch {
        // Ignore persistence error on hangup
      }
    }

    setScreen('hub');
  }, [authenticated, callDirection, callDurationSec, callStartedAt]);

  const handleLogout = useCallback(async () => {
    voicePlayer.stop();
    browserSpeech.stop();
    await micRecorder.stopAudioCapture();
    setCallOverlay(null);
    setSettingsOpen(false);
    setMemoryModalOpen(false);
    setAlarmModalOpen(false);
    setIsRecording(false);
    setIsTranscribing(false);
    try {
      await api.auth.logout();
    } catch {
      // Ignore
    }
    setAuthenticated(false);
    setScreen('login');
  }, []);

  const handleSendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || isThinking) return;

      voicePlayer.stop();
      setMicError(null);

      if (STEINS_GATE_PATTERN.test(text)) {
        setDivergenceTriggerKey((k) => k + 1);
      }

      const activeSettings = settingsRef.current;
      const userEntry: CallTranscriptEntry = {
        id: `user-${Date.now()}`,
        role: 'user',
        displayText: text,
        lang: activeSettings.inputLang,
        timestamp: Date.now(),
      };

      const nextTranscript = [...transcriptRef.current, userEntry];
      setTranscript(nextTranscript);
      setIsThinking(true);
      setEmotion('thinking');

      const historyPayload: ChatHistoryItem[] = nextTranscript.slice(-14).map((item) => ({
        role: item.role,
        content: item.displayText,
        jpSpeech: item.jpSpeech,
        emotion: item.emotion,
        timestamp: item.timestamp,
      }));

      try {
        const reply = await api.llm.chat({
          message: text,
          history: historyPayload.slice(0, -1),
          inputLang: activeSettings.inputLang,
          outputLang: activeSettings.outputLang,
          memories: memoriesRef.current,
          injectMemories: activeSettings.ui.injectMemories,
        });

        const assistantEntry: CallTranscriptEntry = {
          id: `kurisu-${Date.now()}`,
          role: 'assistant',
          displayText: reply.display_text,
          jpSpeech: reply.jp_speech,
          emotion: reply.emotion,
          lang: activeSettings.outputLang,
          timestamp: Date.now(),
        };

        setEmotion(reply.emotion);
        setCurrentDisplayText(reply.display_text);
        setCurrentJpSpeech(reply.jp_speech);
        setTranscript((prev) => [...prev, assistantEntry]);

        if (reply.divergenceTrigger || STEINS_GATE_PATTERN.test(reply.display_text)) {
          setDivergenceTriggerKey((k) => k + 1);
        }

        // Auto-save extracted memory note if enabled
        if (
          reply.memory_note &&
          reply.memory_note.trim().length > 2 &&
          activeSettings.ui.autoSaveMemoryNotes
        ) {
          void api.store
            .addMemory(reply.memory_note.trim(), 'auto')
            .then((mem) => setMemories((prev) => [mem, ...prev.filter((m) => m.id !== mem.id)]))
            .catch(() => {});
        }

        setIsThinking(false);
        // Always synthesize and speak Japanese voice!
        await handleSpeakJapanese(reply.jp_speech, reply.emotion);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Neural link error while querying LLM.';
        const fallbackJp = 'ちょっと待って、回線が不安定みたい。設定を確認してくれる？';
        setEmotion('serious');
        setCurrentDisplayText(`[AMADEUS LINK ERROR] ${message}`);
        setCurrentJpSpeech(fallbackJp);
        setIsThinking(false);
      }
    },
    [handleSpeakJapanese, isThinking],
  );

  // Transcribe captured audio via Whisper API / Gemini Audio
  const transcribeAndSend = useCallback(
    async (recording: MicRecordingResult | null) => {
      if (!recording || !recording.audioBase64) return;
      setIsTranscribing(true);
      setMicError(null);
      try {
        const res = await api.asr.transcribe({
          audioBase64: recording.audioBase64,
          mimeType: recording.mimeType,
          language: settingsRef.current.inputLang,
        });
        if (res.ok && res.text.trim()) {
          void handleSendMessage(res.text.trim());
        } else {
          setMicError(res.error || 'No speech recognized.');
        }
      } catch (err) {
        setMicError(err instanceof Error ? err.message : 'ASR transcription failed.');
      } finally {
        setIsTranscribing(false);
      }
    },
    [handleSendMessage],
  );

  const handleStartRecording = useCallback(async () => {
    if (isRecording || isTranscribing) return;
    voicePlayer.stop();
    setMicError(null);
    setInterimTranscript('');

    const asrProvider = settingsRef.current.asr.provider;
    if (asrProvider === 'browser') {
      if (!browserSpeech.isSupported()) {
        setMicError(
          'Browser Web Speech unavailable here. Switch ASR to Whisper API or Gemini Audio in Settings.',
        );
        return;
      }
      setIsRecording(true);
      browserSpeech.start({
        language: settingsRef.current.inputLang,
        onInterim: (txt) => setInterimTranscript(txt),
        onFinal: (txt) => {
          setInterimTranscript('');
          void handleSendMessage(txt);
        },
        onError: (msg) => setMicError(msg),
        onEnd: () => {
          setIsRecording(false);
          setMicLevel(0);
        },
      });
      return;
    }

    try {
      setIsRecording(true);
      await micRecorder.startAudioCapture({
        vadSilenceMs: settingsRef.current.asr.vadSilenceMs || 1600,
        onLevel: (lvl) => setMicLevel(lvl),
        onAutoStop: (result) => {
          setIsRecording(false);
          setMicLevel(0);
          void transcribeAndSend(result);
        },
      });
    } catch (err) {
      setIsRecording(false);
      setMicLevel(0);
      setMicError(err instanceof Error ? err.message : 'Could not access microphone.');
    }
  }, [handleSendMessage, isRecording, isTranscribing, transcribeAndSend]);

  const handleStopRecording = useCallback(async () => {
    if (!isRecording) return;
    const asrProvider = settingsRef.current.asr.provider;
    if (asrProvider === 'browser') {
      browserSpeech.stop();
      setIsRecording(false);
      return;
    }
    setIsRecording(false);
    setMicLevel(0);
    const result = await micRecorder.stopAudioCapture();
    if (result) {
      await transcribeAndSend(result);
    }
  }, [isRecording, transcribeAndSend]);

  const handleToggleWindowMode = async () => {
    const next: WindowMode = windowMode === 'phone' ? 'desktop' : 'phone';
    setWindowMode(next);
    try {
      await api.window.setMode(next);
    } catch {
      // Ignore browser shim errors
    }
    if (authenticated) {
      void persistSettingsPatch({
        ui: { ...settingsRef.current.ui, windowMode: next },
      });
    }
  };

  const handleToggleAlwaysOnTop = async () => {
    const next = !alwaysOnTop;
    setAlwaysOnTop(next);
    try {
      await api.window.setAlwaysOnTop(next);
    } catch {
      // Ignore
    }
    if (authenticated) {
      void persistSettingsPatch({
        ui: { ...settingsRef.current.ui, alwaysOnTop: next },
      });
    }
  };

  const statusTone: 'locked' | 'standby' | 'calling' | 'connected' =
    screen === 'live'
      ? 'connected'
      : callOverlay
        ? 'calling'
        : authenticated
          ? 'standby'
          : 'locked';

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#090707] text-[#F0EBE5]">
      <TitleBar
        lang={settings.outputLang}
        windowMode={windowMode}
        alwaysOnTop={alwaysOnTop}
        statusTone={statusTone}
        onToggleMode={handleToggleWindowMode}
        onToggleAlwaysOnTop={handleToggleAlwaysOnTop}
        onMinimizeToTray={() => void api.window.minimizeToTray()}
        onClose={() => void api.window.close()}
      />

      <main className="relative flex-1 overflow-hidden">
        {screen === 'boot' && (
          <BootSplash lang={settings.outputLang} onComplete={() => void handleBootComplete()} />
        )}

        {screen === 'login' && (
          <LoginScreen
            lang={settings.outputLang}
            onChangeLang={(lang) =>
              setSettings((prev) => ({ ...prev, outputLang: lang, inputLang: lang }))
            }
            onLoginSuccess={() => void handleLoginSuccess()}
          />
        )}

        {screen === 'hub' && (
          <StandbyHub
            settings={settings}
            memoryCount={memories.length}
            activeAlarmCount={alarms.filter((a) => a.enabled).length}
            onChangeLang={(lang) => void persistSettingsPatch({ outputLang: lang })}
            onStartOutgoingCall={() => setCallOverlay({ mode: 'outgoing' })}
            onSimulateIncomingCall={() => setCallOverlay({ mode: 'incoming' })}
            onOpenAlarms={() => setAlarmModalOpen(true)}
            onOpenMemories={() => setMemoryModalOpen(true)}
            onOpenSettings={(tab = 'llm') => {
              setSettingsInitialTab(tab);
              setSettingsOpen(true);
            }}
            onLogout={() => void handleLogout()}
          />
        )}

        {screen === 'live' && (
          <LiveCallStage
            settings={settings}
            windowMode={windowMode}
            callDurationSec={callDurationSec}
            emotion={emotion}
            currentDisplayText={currentDisplayText}
            currentJpSpeech={currentJpSpeech}
            divergenceTriggerKey={divergenceTriggerKey}
            transcript={transcript}
            memories={memories}
            voiceFrame={voiceFrame}
            isThinking={isThinking}
            isRecording={isRecording}
            isTranscribing={isTranscribing}
            micLevel={micLevel}
            interimTranscript={interimTranscript}
            micError={micError}
            hasReplayableAudio={voicePlayer.hasLastAudio()}
            onEndCall={() => void handleEndCall()}
            onSendMessage={(text) => void handleSendMessage(text)}
            onStartRecording={() => void handleStartRecording()}
            onStopRecording={() => void handleStopRecording()}
            onChangeInputLang={(lang) => void persistSettingsPatch({ inputLang: lang })}
            onChangeOutputLang={(lang) => void persistSettingsPatch({ outputLang: lang })}
            onToggleDualSubtitles={() =>
              void persistSettingsPatch({ dualSubtitles: !settings.dualSubtitles })
            }
            onReplayVoice={(jpText, emo) => {
              if (jpText) {
                void handleSpeakJapanese(jpText, emo ?? emotion);
              } else {
                void voicePlayer.replayLast();
              }
            }}
            onStopVoice={() => voicePlayer.stop()}
            onOpenSettings={(tab = 'llm') => {
              setSettingsInitialTab(tab);
              setSettingsOpen(true);
            }}
            onAddMemory={(content) => {
              void api.store
                .addMemory(content, 'manual')
                .then((m) => setMemories((prev) => [m, ...prev.filter((item) => item.id !== m.id)]))
                .catch(() => {});
            }}
            onDeleteMemory={(id) => {
              void api.store
                .deleteMemory(id)
                .then(() => setMemories((prev) => prev.filter((m) => m.id !== id)))
                .catch(() => {});
            }}
          />
        )}

        {/* Fullscreen Incoming / Alarm / Outgoing Call Overlay */}
        {callOverlay && (
          <CallOverlay
            callState={callOverlay}
            lang={settings.outputLang}
            customSprites={settings.customSprites}
            onAccept={handleAcceptCall}
            onDecline={() => setCallOverlay(null)}
          />
        )}
      </main>

      {/* Modals */}
      <SettingsModal
        open={settingsOpen}
        initialTab={settingsInitialTab}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSave={async (next) => {
          await persistSettingsPatch(next);
        }}
        onLogout={() => void handleLogout()}
      />

      <MemoryModal
        open={memoryModalOpen}
        lang={settings.outputLang}
        memories={memories}
        callHistory={callHistory}
        injectMemories={settings.ui.injectMemories}
        autoSaveMemoryNotes={settings.ui.autoSaveMemoryNotes}
        onClose={() => setMemoryModalOpen(false)}
        onAddMemory={async (content) => {
          const created = await api.store.addMemory(content, 'manual');
          setMemories((prev) => [created, ...prev.filter((m) => m.id !== created.id)]);
        }}
        onDeleteMemory={async (id) => {
          await api.store.deleteMemory(id);
          setMemories((prev) => prev.filter((m) => m.id !== id));
        }}
        onClearMemories={async () => {
          await api.store.clearMemories();
          setMemories([]);
        }}
        onDeleteCallRecord={async (id) => {
          await api.store.deleteCallRecord(id);
          setCallHistory((prev) => prev.filter((c) => c.id !== id));
        }}
        onClearCallHistory={async () => {
          await api.store.clearCallHistory();
          setCallHistory([]);
        }}
        onToggleMemoryFlags={(patch) => {
          void persistSettingsPatch({
            ui: { ...settings.ui, ...patch },
          });
        }}
      />

      <AlarmModal
        open={alarmModalOpen}
        lang={settings.outputLang}
        alarms={alarms}
        onClose={() => setAlarmModalOpen(false)}
        onSaveAlarm={async (alarm) => {
          const saved = await api.alarm.upsert(alarm);
          setAlarms((prev) => [saved, ...prev.filter((a) => a.id !== saved.id)]);
        }}
        onToggleAlarm={async (id, enabled) => {
          const updated = await api.alarm.toggle(id, enabled);
          if (updated) {
            setAlarms((prev) => prev.map((a) => (a.id === id ? updated : a)));
          }
        }}
        onDeleteAlarm={async (id) => {
          await api.alarm.delete(id);
          setAlarms((prev) => prev.filter((a) => a.id !== id));
        }}
        onTriggerTestAlarm={async (alarmId) => {
          await api.alarm.triggerNow(alarmId);
        }}
      />
    </div>
  );
};

export default App;
