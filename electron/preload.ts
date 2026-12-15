import { contextBridge, ipcRenderer } from 'electron';
import type {
  AlarmItem,
  AmadeusAPI,
  AppSettings,
  AsrTranscribeRequest,
  CallRecord,
  IncomingCallEvent,
  KurisuSpriteSlot,
  LlmChatRequest,
  LlmProviderConfig,
  TtsSynthesizeRequest,
  WindowMode,
} from '../src/types/amadeus';

const amadeusAPI: AmadeusAPI = {
  auth: {
    login: (username: string, password: string) =>
      ipcRenderer.invoke('auth:login', { username, password }),
    logout: () => ipcRenderer.invoke('auth:logout'),
    status: () => ipcRenderer.invoke('auth:status'),
  },
  llm: {
    getPresets: () => ipcRenderer.invoke('llm:getPresets'),
    listModels: (config: LlmProviderConfig) => ipcRenderer.invoke('llm:listModels', config),
    testConnection: (config: LlmProviderConfig) => ipcRenderer.invoke('llm:testConnection', config),
    chat: (payload: LlmChatRequest) => ipcRenderer.invoke('llm:chat', payload),
  },
  tts: {
    getEdgeVoices: () => ipcRenderer.invoke('tts:getEdgeVoices'),
    getVoicevoxSpeakers: (baseUrl?: string) =>
      ipcRenderer.invoke('tts:getVoicevoxSpeakers', baseUrl),
    synthesize: (payload: TtsSynthesizeRequest) => ipcRenderer.invoke('tts:synthesize', payload),
  },
  asr: {
    transcribe: (payload: AsrTranscribeRequest) => ipcRenderer.invoke('asr:transcribe', payload),
  },
  store: {
    getSettings: () => ipcRenderer.invoke('store:getSettings'),
    saveSettings: (patch: Partial<AppSettings>) => ipcRenderer.invoke('store:saveSettings', patch),
    getMemories: () => ipcRenderer.invoke('store:getMemories'),
    addMemory: (content: string, source: 'auto' | 'manual' = 'manual') =>
      ipcRenderer.invoke('store:addMemory', { content, source }),
    deleteMemory: (id: string) => ipcRenderer.invoke('store:deleteMemory', id),
    clearMemories: () => ipcRenderer.invoke('store:clearMemories'),
    getCallHistory: () => ipcRenderer.invoke('store:getCallHistory'),
    saveCallRecord: (record: Omit<CallRecord, 'id'> & { id?: string }) =>
      ipcRenderer.invoke('store:saveCallRecord', record),
    deleteCallRecord: (id: string) => ipcRenderer.invoke('store:deleteCallRecord', id),
    clearCallHistory: () => ipcRenderer.invoke('store:clearCallHistory'),
  },
  alarm: {
    list: () => ipcRenderer.invoke('alarm:list'),
    upsert: (alarm: Omit<AlarmItem, 'id' | 'createdAt'> & { id?: string; createdAt?: number }) =>
      ipcRenderer.invoke('alarm:upsert', alarm),
    toggle: (id: string, enabled: boolean) => ipcRenderer.invoke('alarm:toggle', { id, enabled }),
    delete: (id: string) => ipcRenderer.invoke('alarm:delete', id),
    triggerNow: (alarmId?: string) => ipcRenderer.invoke('alarm:triggerNow', alarmId),
    onIncomingCall: (cb: (event: IncomingCallEvent) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: IncomingCallEvent) => {
        cb(payload);
      };
      ipcRenderer.on('alarm:incoming-call', listener);
      return () => {
        ipcRenderer.removeListener('alarm:incoming-call', listener);
      };
    },
  },
  assets: {
    pickSpriteFolder: () => ipcRenderer.invoke('assets:pickSpriteFolder'),
    pickSingleSprite: (slot: KurisuSpriteSlot) =>
      ipcRenderer.invoke('assets:pickSingleSprite', slot),
    resetCustomSprites: () => ipcRenderer.invoke('assets:resetCustomSprites'),
    pickRefAudioWav: () => ipcRenderer.invoke('assets:pickRefAudioWav'),
    pickLive2DModel: () => ipcRenderer.invoke('assets:pickLive2DModel'),
  },
  window: {
    setMode: (mode: WindowMode) => ipcRenderer.invoke('window:setMode', mode),
    setAlwaysOnTop: (flag: boolean) => ipcRenderer.invoke('window:setAlwaysOnTop', flag),
    minimizeToTray: () => ipcRenderer.invoke('window:minimizeToTray'),
    minimize: () => ipcRenderer.invoke('window:minimize'),
    close: () => ipcRenderer.invoke('window:close'),
    getState: () => ipcRenderer.invoke('window:getState'),
  },
};

contextBridge.exposeInMainWorld('amadeusAPI', amadeusAPI);
