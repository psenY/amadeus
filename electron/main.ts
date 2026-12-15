import fs from 'node:fs';
import path from 'node:path';
import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
  nativeImage,
  Notification,
  screen,
  session,
  Tray,
} from 'electron';
import {
  KURISU_SPRITE_SLOTS,
  type AlarmItem,
  type AppSettingsPatch,
  type AsrTranscribeRequest,
  type CallRecord,
  type CustomSpriteMap,
  type IncomingCallEvent,
  type KurisuSpriteSlot,
  type Live2DExternalModelResult,
  type LlmChatRequest,
  type LlmProviderConfig,
  type SpriteImportResult,
  type TtsSynthesizeRequest,
  type WindowMode,
} from '../src/types/amadeus';
import { AlarmScheduler } from './alarm';
import { transcribeAudio } from './asr/engine';
import { authSession } from './auth';
import {
  chatWithLlm,
  LLM_PROVIDER_PRESETS,
  listModels,
  testConnection,
} from './llm/providers';
import { AmadeusStore, inspectLive2DModelFile } from './store';
import {
  getEdgeVoicePresets,
  getVoicevoxSpeakers,
  synthesizeJapaneseSpeech,
} from './tts/engine';

const PHONE_SIZE = { width: 460, height: 840, minWidth: 400, minHeight: 700 };
const DESKTOP_SIZE = { width: 1160, height: 800, minWidth: 880, minHeight: 660 };
const MAX_SPRITE_BYTES = 12 * 1024 * 1024;

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let store: AmadeusStore | null = null;
let alarmScheduler: AlarmScheduler | null = null;
let currentWindowMode: WindowMode = 'phone';
let currentAlwaysOnTop = false;
let isQuitting = false;
let pendingIncomingCall: IncomingCallEvent | null = null;

function getStore(): AmadeusStore {
  if (!store) {
    store = new AmadeusStore();
  }
  return store;
}

function resolveAppIconPath(): string | null {
  const candidates = [
    path.resolve(__dirname, '..', '..', 'dist', 'assets', 'app-icon.png'),
    path.resolve(__dirname, '..', '..', 'public', 'assets', 'app-icon.png'),
    path.resolve(process.resourcesPath || '', 'app.asar', 'dist', 'assets', 'app-icon.png'),
  ];
  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

function loadAppIcon(): Electron.NativeImage {
  const iconPath = resolveAppIconPath();
  if (iconPath) {
    const img = nativeImage.createFromPath(iconPath);
    if (!img.isEmpty()) return img;
  }
  // Minimal 1x1 crimson fallback PNG so Tray/Window never fails even before assets exist
  const fallbackPngBase64 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  return nativeImage.createFromDataURL(`data:image/png;base64,${fallbackPngBase64}`);
}

function applyWindowMode(mode: WindowMode): void {
  currentWindowMode = mode;
  if (!mainWindow || mainWindow.isDestroyed()) return;

  const target = mode === 'desktop' ? DESKTOP_SIZE : PHONE_SIZE;
  const display = screen.getDisplayMatching(mainWindow.getBounds());
  const workArea = display.workArea;

  const width = Math.min(target.width, Math.max(target.minWidth, workArea.width - 32));
  const height = Math.min(target.height, Math.max(target.minHeight, workArea.height - 32));
  const minWidth = Math.min(target.minWidth, width);
  const minHeight = Math.min(target.minHeight, height);

  const bounds = mainWindow.getBounds();
  const centerX = bounds.x + Math.round(bounds.width / 2);
  const centerY = bounds.y + Math.round(bounds.height / 2);
  const nextX = Math.max(
    workArea.x,
    Math.min(workArea.x + workArea.width - width, centerX - Math.round(width / 2)),
  );
  const nextY = Math.max(
    workArea.y,
    Math.min(workArea.y + workArea.height - height, centerY - Math.round(height / 2)),
  );

  mainWindow.setMinimumSize(minWidth, minHeight);
  mainWindow.setBounds({ x: nextX, y: nextY, width, height }, true);
}

function showAndFocusWindow(): void {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createMainWindow();
    return;
  }
  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }
  mainWindow.show();
  mainWindow.focus();
}

function dispatchIncomingCall(event: IncomingCallEvent): void {
  showAndFocusWindow();

  if (Notification.isSupported()) {
    try {
      const note = new Notification({
        title: 'AMADEUS // INCOMING CALL [紅莉栖]',
        body: event.label || 'Makise Kurisu is calling you, Okabe.',
        icon: loadAppIcon(),
      });
      note.on('click', () => showAndFocusWindow());
      note.show();
    } catch {
      // Ignore notification errors in headless/restricted environments
    }
  }

  if (!authSession.isAuthenticated()) {
    pendingIncomingCall = event;
    return;
  }

  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('alarm:incoming-call', event);
  }
}

function createTray(): void {
  if (tray) return;
  try {
    const icon = loadAppIcon().resize({ width: 16, height: 16 });
    tray = new Tray(icon);
    tray.setToolTip('AMADEUS // [紅莉栖] — Viktor Chondria University');

    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Open Amadeus',
        click: () => showAndFocusWindow(),
      },
      {
        label: 'Simulate Incoming Call [紅莉栖]',
        click: () => {
          const event: IncomingCallEvent = {
            source: 'tray',
            label: 'Incoming Call from Makise Kurisu',
            timestamp: Date.now(),
          };
          dispatchIncomingCall(event);
        },
      },
      { type: 'separator' },
      {
        label: 'Quit Amadeus',
        click: () => {
          isQuitting = true;
          app.quit();
        },
      },
    ]);

    tray.setContextMenu(contextMenu);
    tray.on('click', () => showAndFocusWindow());
    tray.on('double-click', () => showAndFocusWindow());
  } catch {
    // Gracefully skip tray if running in a headless CI session
  }
}

function createMainWindow(): void {
  const icon = loadAppIcon();
  mainWindow = new BrowserWindow({
    width: PHONE_SIZE.width,
    height: PHONE_SIZE.height,
    minWidth: PHONE_SIZE.minWidth,
    minHeight: PHONE_SIZE.minHeight,
    frame: false,
    transparent: false,
    backgroundColor: '#090707',
    title: 'AMADEUS // [紅莉栖]',
    icon,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.on('close', (e) => {
    if (!isQuitting && process.env.AMADEUS_TEST_MODE !== '1' && tray) {
      // Allow explicit window:close IPC to quit, while clicking tray minimize hides
      return;
    }
    void e;
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    const indexPath = path.resolve(__dirname, '..', '..', 'dist', 'index.html');
    void mainWindow.loadFile(indexPath);
  }
}

function imageFileToDataUrl(filePath: string): string | null {
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile() || stat.size === 0 || stat.size > MAX_SPRITE_BYTES) {
      return null;
    }
    const ext = path.extname(filePath).toLowerCase();
    let mime = 'image/png';
    if (ext === '.webp') mime = 'image/webp';
    else if (ext === '.jpg' || ext === '.jpeg') mime = 'image/jpeg';
    else if (ext !== '.png') return null;

    const bytes = fs.readFileSync(filePath);
    return `data:${mime};base64,${bytes.toString('base64')}`;
  } catch {
    return null;
  }
}

function registerIpcHandlers(): void {
  // ---- Immutable Authentication (ONLY login / logout / status) ----
  ipcMain.handle('auth:login', (_event, payload: { username: string; password: string }) => {
    const result = authSession.login(payload?.username ?? '', payload?.password ?? '');
    if (result.ok) {
      const settings = getStore().getSettings();
      if (settings.ui.alwaysOnTop !== currentAlwaysOnTop) {
        currentAlwaysOnTop = settings.ui.alwaysOnTop;
        mainWindow?.setAlwaysOnTop(currentAlwaysOnTop);
      }
      if (pendingIncomingCall && mainWindow && !mainWindow.isDestroyed()) {
        const queued = pendingIncomingCall;
        pendingIncomingCall = null;
        setTimeout(() => {
          mainWindow?.webContents.send('alarm:incoming-call', queued);
        }, 400);
      }
    }
    return result;
  });

  ipcMain.handle('auth:logout', () => {
    return authSession.logout();
  });

  ipcMain.handle('auth:status', () => {
    return authSession.status();
  });

  // ---- Window Controls (Available on frameless titlebar pre- & post-login) ----
  ipcMain.handle('window:setMode', (_event, mode: WindowMode) => {
    const validMode: WindowMode = mode === 'desktop' ? 'desktop' : 'phone';
    applyWindowMode(validMode);
    if (authSession.isAuthenticated()) {
      const settings = getStore().getSettings();
      getStore().saveSettings({ ui: { ...settings.ui, windowMode: validMode } });
    }
    return { ok: true, mode: currentWindowMode };
  });

  ipcMain.handle('window:setAlwaysOnTop', (_event, flag: boolean) => {
    currentAlwaysOnTop = Boolean(flag);
    mainWindow?.setAlwaysOnTop(currentAlwaysOnTop);
    if (authSession.isAuthenticated()) {
      const settings = getStore().getSettings();
      getStore().saveSettings({ ui: { ...settings.ui, alwaysOnTop: currentAlwaysOnTop } });
    }
    return { ok: true, alwaysOnTop: currentAlwaysOnTop };
  });

  ipcMain.handle('window:minimizeToTray', () => {
    if (tray && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.hide();
    } else {
      mainWindow?.minimize();
    }
    return { ok: true };
  });

  ipcMain.handle('window:minimize', () => {
    mainWindow?.minimize();
    return { ok: true };
  });

  ipcMain.handle('window:close', () => {
    isQuitting = true;
    app.quit();
    return { ok: true };
  });

  ipcMain.handle('window:getState', () => {
    return { mode: currentWindowMode, alwaysOnTop: currentAlwaysOnTop };
  });

  // ---- Protected LLM Handlers ----
  ipcMain.handle('llm:getPresets', () => {
    authSession.requireAuth();
    return LLM_PROVIDER_PRESETS.map((p) => ({ ...p, presetModels: [...p.presetModels] }));
  });

  ipcMain.handle('llm:listModels', async (_event, config: LlmProviderConfig) => {
    authSession.requireAuth();
    return listModels(config);
  });

  ipcMain.handle('llm:testConnection', async (_event, config: LlmProviderConfig) => {
    authSession.requireAuth();
    return testConnection(config);
  });

  ipcMain.handle('llm:chat', async (_event, payload: LlmChatRequest) => {
    authSession.requireAuth();
    const s = getStore();
    const settings = s.getSettings();
    const memories =
      payload.memories ?? (settings.ui.injectMemories ? s.getMemories() : []);
    const response = await chatWithLlm(
      {
        ...payload,
        memories,
        injectMemories: payload.injectMemories ?? settings.ui.injectMemories,
      },
      settings.llm,
    );

    if (settings.ui.autoSaveMemoryNotes && response.memory_note?.trim()) {
      try {
        s.addMemory(response.memory_note.trim(), 'auto');
      } catch {
        // Non-fatal memory note save failure
      }
    }

    return response;
  });

  // ---- Protected Japanese TTS Handlers ----
  ipcMain.handle('tts:getEdgeVoices', () => {
    authSession.requireAuth();
    return getEdgeVoicePresets();
  });

  ipcMain.handle('tts:getVoicevoxSpeakers', async (_event, baseUrl?: string) => {
    authSession.requireAuth();
    const settings = getStore().getSettings();
    return getVoicevoxSpeakers(baseUrl || settings.tts.voicevox.baseUrl);
  });

  ipcMain.handle('tts:synthesize', async (_event, payload: TtsSynthesizeRequest) => {
    authSession.requireAuth();
    const settings = getStore().getSettings();
    return synthesizeJapaneseSpeech(payload, settings.tts);
  });

  // ---- Protected Trilingual ASR Handler ----
  ipcMain.handle('asr:transcribe', async (_event, payload: AsrTranscribeRequest) => {
    authSession.requireAuth();
    const settings = getStore().getSettings();
    return transcribeAudio(payload, settings.asr);
  });

  // ---- Protected Store Handlers ----
  ipcMain.handle('store:getSettings', () => {
    authSession.requireAuth();
    return getStore().getSettings();
  });

  ipcMain.handle('store:saveSettings', (_event, patch: AppSettingsPatch) => {
    authSession.requireAuth();
    const updated = getStore().saveSettings(patch);
    if (patch?.ui?.alwaysOnTop !== undefined) {
      currentAlwaysOnTop = Boolean(patch.ui.alwaysOnTop);
      mainWindow?.setAlwaysOnTop(currentAlwaysOnTop);
    }
    return updated;
  });

  ipcMain.handle('store:getMemories', () => {
    authSession.requireAuth();
    return getStore().getMemories();
  });

  ipcMain.handle(
    'store:addMemory',
    (_event, payload: { content: string; source?: 'auto' | 'manual' }) => {
      authSession.requireAuth();
      return getStore().addMemory(payload.content, payload.source ?? 'manual');
    },
  );

  ipcMain.handle('store:deleteMemory', (_event, id: string) => {
    authSession.requireAuth();
    return getStore().deleteMemory(id);
  });

  ipcMain.handle('store:clearMemories', () => {
    authSession.requireAuth();
    return getStore().clearMemories();
  });

  ipcMain.handle('store:getCallHistory', () => {
    authSession.requireAuth();
    return getStore().getCallHistory();
  });

  ipcMain.handle(
    'store:saveCallRecord',
    (_event, record: Omit<CallRecord, 'id'> & { id?: string }) => {
      authSession.requireAuth();
      return getStore().saveCallRecord(record);
    },
  );

  ipcMain.handle('store:deleteCallRecord', (_event, id: string) => {
    authSession.requireAuth();
    return getStore().deleteCallRecord(id);
  });

  ipcMain.handle('store:clearCallHistory', () => {
    authSession.requireAuth();
    return getStore().clearCallHistory();
  });

  // ---- Protected Alarm Handlers ----
  ipcMain.handle('alarm:list', () => {
    authSession.requireAuth();
    return getStore().getAlarms();
  });

  ipcMain.handle(
    'alarm:upsert',
    (_event, alarm: Omit<AlarmItem, 'id' | 'createdAt'> & { id?: string; createdAt?: number }) => {
      authSession.requireAuth();
      return getStore().upsertAlarm(alarm);
    },
  );

  ipcMain.handle('alarm:toggle', (_event, payload: { id: string; enabled: boolean }) => {
    authSession.requireAuth();
    return getStore().toggleAlarm(payload.id, payload.enabled);
  });

  ipcMain.handle('alarm:delete', (_event, id: string) => {
    authSession.requireAuth();
    return getStore().deleteAlarm(id);
  });

  ipcMain.handle('alarm:triggerNow', (_event, alarmId?: string) => {
    authSession.requireAuth();
    if (alarmScheduler) {
      alarmScheduler.triggerNow(alarmId, 'alarm');
    } else {
      dispatchIncomingCall({
        source: 'alarm',
        alarmId,
        label: 'Amadeus [紅莉栖] Alarm Call',
        timestamp: Date.now(),
      });
    }
    return { ok: true };
  });

  // ---- Protected Custom Asset Pickers ----
  ipcMain.handle('assets:pickSpriteFolder', async (): Promise<SpriteImportResult> => {
    authSession.requireAuth();
    const openOpts: Electron.OpenDialogOptions = {
      title: 'Select Custom Makise Kurisu Sprite Pack Folder',
      properties: ['openDirectory'],
    };
    const res = mainWindow
      ? await dialog.showOpenDialog(mainWindow, openOpts)
      : await dialog.showOpenDialog(openOpts);
    if (res.canceled || res.filePaths.length === 0) {
      return { ok: false, canceled: true, imported: {}, count: 0 };
    }

    const folder = res.filePaths[0];
    const imported: CustomSpriteMap = {};
    const exts = ['.png', '.webp', '.jpg', '.jpeg'];

    for (const slot of KURISU_SPRITE_SLOTS) {
      for (const ext of exts) {
        const candidate = path.join(folder, `${slot}${ext}`);
        if (fs.existsSync(candidate)) {
          const dataUrl = imageFileToDataUrl(candidate);
          if (dataUrl) {
            imported[slot] = dataUrl;
            break;
          }
        }
      }
    }

    const count = Object.keys(imported).length;
    if (count === 0) {
      return {
        ok: false,
        imported: {},
        count: 0,
        error:
          'No matching sprite filenames found (expected neutral.png, neutral_half.png, happy.png, tsundere.png, etc.).',
      };
    }

    const s = getStore();
    const current = s.getSettings();
    s.saveSettings({
      customSprites: {
        ...current.customSprites,
        ...imported,
      },
    });
    return { ok: true, imported, count };
  });

  ipcMain.handle(
    'assets:pickSingleSprite',
    async (_event, slot: KurisuSpriteSlot): Promise<SpriteImportResult> => {
      authSession.requireAuth();
      if (!(KURISU_SPRITE_SLOTS as readonly string[]).includes(slot)) {
        return { ok: false, imported: {}, count: 0, error: `Invalid sprite slot: ${String(slot)}` };
      }
      const openOpts: Electron.OpenDialogOptions = {
        title: `Select Sprite Image for "${slot}"`,
        properties: ['openFile'],
        filters: [{ name: 'Images', extensions: ['png', 'webp', 'jpg', 'jpeg'] }],
      };
      const res = mainWindow
        ? await dialog.showOpenDialog(mainWindow, openOpts)
        : await dialog.showOpenDialog(openOpts);
      if (res.canceled || res.filePaths.length === 0) {
        return { ok: false, canceled: true, imported: {}, count: 0 };
      }

      const dataUrl = imageFileToDataUrl(res.filePaths[0]);
      if (!dataUrl) {
        return {
          ok: false,
          imported: {},
          count: 0,
          error: 'Could not read image file (must be PNG/WebP/JPG under 12MB).',
        };
      }

      const imported: CustomSpriteMap = { [slot]: dataUrl };
      const s = getStore();
      const current = s.getSettings();
      s.saveSettings({
        customSprites: {
          ...current.customSprites,
          ...imported,
        },
      });
      return { ok: true, imported, count: 1 };
    },
  );

  ipcMain.handle('assets:resetCustomSprites', () => {
    authSession.requireAuth();
    return getStore().saveSettings({ customSprites: {} });
  });

  ipcMain.handle('assets:pickRefAudioWav', async () => {
    authSession.requireAuth();
    const openOpts: Electron.OpenDialogOptions = {
      title: 'Select Kurisu Japanese Reference Audio (.wav) for GPT-SoVITS',
      properties: ['openFile'],
      filters: [{ name: 'Audio Files', extensions: ['wav', 'mp3', 'flac', 'ogg'] }],
    };
    const res = mainWindow
      ? await dialog.showOpenDialog(mainWindow, openOpts)
      : await dialog.showOpenDialog(openOpts);
    if (res.canceled || res.filePaths.length === 0) {
      return { ok: false, canceled: true };
    }
    return { ok: true, filePath: res.filePaths[0] };
  });

  ipcMain.handle('assets:pickLive2DModel', async (): Promise<Live2DExternalModelResult> => {
    authSession.requireAuth();
    const openOpts: Electron.OpenDialogOptions = {
      title: 'Select External Live2D Model (*.model3.json / *.model.json)',
      properties: ['openFile'],
      filters: [
        { name: 'Live2D Model (*.model3.json, *.model.json)', extensions: ['model3.json', 'model.json'] },
        { name: 'JSON Files', extensions: ['json'] },
      ],
    };
    const res = mainWindow
      ? await dialog.showOpenDialog(mainWindow, openOpts)
      : await dialog.showOpenDialog(openOpts);
    if (res.canceled || res.filePaths.length === 0) {
      return { ok: false, canceled: true };
    }
    return inspectLive2DModelFile(res.filePaths[0]);
  });
}

// ---- App Lifecycle ----

const allowMultiInstance =
  process.env.AMADEUS_TEST_MODE === '1' || process.env.AMADEUS_ALLOW_MULTI_INSTANCE === '1';

const gotLock = allowMultiInstance ? true : app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    showAndFocusWindow();
  });

  app.whenReady().then(() => {
    if (process.platform === 'win32') {
      app.setAppUserModelId('edu.viktorchondria.amadeus.kurisu');
    }

    // Grant microphone / audio capture permissions for voice input
    session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
      if (permission === 'media' || permission === 'notifications') {
        callback(true);
      } else {
        callback(false);
      }
    });

    const appStore = getStore();
    alarmScheduler = new AlarmScheduler(appStore, (event) => {
      dispatchIncomingCall(event);
    });
    alarmScheduler.start(10_000);

    registerIpcHandlers();
    createTray();
    createMainWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
      } else {
        showAndFocusWindow();
      }
    });
  });

  app.on('before-quit', () => {
    isQuitting = true;
    alarmScheduler?.stop();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin' && (isQuitting || process.env.AMADEUS_TEST_MODE === '1')) {
      app.quit();
    }
  });
}
