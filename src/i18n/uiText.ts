import type { KurisuEmotion, SupportedLanguage } from '../types/amadeus';

export interface UiDictionary {
  langCode: SupportedLanguage;
  langShort: string;
  langName: string;
  titleBar: {
    phoneMode: string;
    desktopMode: string;
    pinTop: string;
    unpinTop: string;
    minimizeTray: string;
    closeApp: string;
  };
  boot: {
    subtitle: string;
    initNeural: string;
    loadMemory: string;
    worldlineLock: string;
    skip: string;
  };
  login: {
    terminalTitle: string;
    userIdLabel: string;
    passwordLabel: string;
    userIdPlaceholder: string;
    passwordPlaceholder: string;
    loginButton: string;
    authenticating: string;
    deniedBanner: string;
    acceptedBanner: string;
    immutableNotice: string;
    securityFooter: string;
  };
  hub: {
    statusReady: string;
    activeBrain: string;
    voiceEngine: string;
    callKurisu: string;
    simulateIncoming: string;
    alarmCalls: string;
    memoryBank: string;
    systemConfig: string;
    lockLogout: string;
    worldlineLabel: string;
    voiceLockedBadge: string;
    lastCallNone: string;
    memoriesCount: string;
    alarmsActive: string;
  };
  callOverlay: {
    incomingHeader: string;
    outgoingHeader: string;
    alarmHeader: string;
    connect: string;
    decline: string;
    cancel: string;
    encryptedChannel: string;
    connecting: string;
  };
  liveCall: {
    connected: string;
    thinking: string;
    speaking: string;
    listening: string;
    transcribing: string;
    endCall: string;
    dualSubtitles: string;
    replayVoice: string;
    stopVoice: string;
    inputPlaceholder: string;
    send: string;
    holdSpaceHint: string;
    recordingHint: string;
    inputLangLabel: string;
    outputLangLabel: string;
    voiceOutputLabel: string;
    voiceOutputLocked: string;
    tabTranscript: string;
    tabMemories: string;
    tabDiagnostics: string;
    emptyTranscript: string;
    quickAddMemory: string;
    saveMemoryBtn: string;
    diagnosticsFft: string;
    diagnosticsEmotion: string;
    diagnosticsProvider: string;
    diagnosticsTts: string;
    diagnosticsAsr: string;
    diagnosticsRig: string;
    quickPrompts: { label: string; text: string }[];
    emotions: Record<KurisuEmotion, string>;
  };
  settings: {
    title: string;
    save: string;
    savedToast: string;
    close: string;
    tabs: {
      llm: string;
      tts: string;
      langAsr: string;
      visuals: string;
      account: string;
    };
    llm: {
      providerLabel: string;
      baseUrlLabel: string;
      apiKeyLabel: string;
      apiKeyPlaceholder: string;
      modelLabel: string;
      customModelPlaceholder: string;
      fetchModels: string;
      fetching: string;
      testConn: string;
      testing: string;
      demoBadge: string;
      temperatureLabel: string;
    };
    tts: {
      lockedBanner: string;
      engineLabel: string;
      voicePresetLabel: string;
      speedLabel: string;
      pitchLabel: string;
      emotionAdaptiveLabel: string;
      emotionAdaptiveDesc: string;
      volumeLabel: string;
      testVoiceBtn: string;
      testingVoice: string;
      testSampleLine: string;
      voicevoxFetchSpeakers: string;
      voicevoxSpeakerLabel: string;
      gptSovitsRefWav: string;
      pickWavFile: string;
      gptSovitsPromptText: string;
      fishRefId: string;
      elevenVoiceId: string;
      elevenModelId: string;
      openaiVoice: string;
      openaiModel: string;
    };
    langAsr: {
      inputLang: string;
      outputLang: string;
      dualSubDefault: string;
      asrProvider: string;
      vadSilence: string;
      whisperEndpoint: string;
      whisperKey: string;
      whisperModel: string;
      geminiEndpoint: string;
      geminiKey: string;
      geminiModel: string;
      browserNote: string;
    };
    visuals: {
      renderModeLabel: string;
      modeLiteTitle: string;
      modeLiteDesc: string;
      modeStaticTitle: string;
      modeStaticDesc: string;
      modeExternalTitle: string;
      modeExternalDesc: string;
      rigSectionTitle: string;
      gazeTrackingLabel: string;
      gazeTrackingDesc: string;
      motionActingLabel: string;
      motionActingDesc: string;
      physicsIntensityLabel: string;
      lipSyncSensitivityLabel: string;
      externalSectionTitle: string;
      pickModelBtn: string;
      clearModelBtn: string;
      noModelSelected: string;
      externalProxyNote: string;
      modelMetaMoc: string;
      modelMetaTextures: string;
      modelMetaExpressions: string;
      modelMetaMotions: string;
      spritesSectionTitle: string;
      importFolder: string;
      resetDefault: string;
      replaceSlotHint: string;
      crtScanlines: string;
      showDivergence: string;
      sfxVolume: string;
      sfxMute: string;
      customBadge: string;
      defaultBadge: string;
    };
    account: {
      title: string;
      subtitle: string;
      userId: string;
      password: string;
      lockedValue: string;
      immutableNote: string;
      lockNow: string;
    };
  };
  memory: {
    title: string;
    tabMemories: string;
    tabHistory: string;
    injectToggle: string;
    autoSaveToggle: string;
    addPlaceholder: string;
    addBtn: string;
    clearAll: string;
    emptyMemories: string;
    emptyHistory: string;
    exportJson: string;
    deleteBtn: string;
    sourceAuto: string;
    sourceManual: string;
    entriesUnit: string;
  };
  alarm: {
    title: string;
    testNow: string;
    addNew: string;
    timeLabel: string;
    labelPlaceholder: string;
    jpLinePlaceholder: string;
    displayLinePlaceholder: string;
    saveAlarm: string;
    emptyAlarms: string;
    everyDay: string;
    days: string[];
  };
}

export const UI_TEXT: Record<SupportedLanguage, UiDictionary> = {
  'zh-CN': {
    langCode: 'zh-CN',
    langShort: '简中',
    langName: '简体中文',
    titleBar: {
      phoneMode: '手机竖屏 (460×840)',
      desktopMode: '桌面终端 (1160×800)',
      pinTop: '窗口置顶',
      unpinTop: '取消置顶',
      minimizeTray: '最小化到托盘',
      closeApp: '关闭',
    },
    boot: {
      subtitle: 'VIKTOR CHONDRIA UNIVERSITY // 脑神经数字化终端',
      initNeural: '正在初始化 Amadeus 记忆回廊 [紅莉栖]...',
      loadMemory: '载入 2010.07 牧濑红莉栖人格矩阵与情感向量...',
      worldlineLock: '世界线变动率锁定 // DIVERGENCE 1.048596',
      skip: '跳过自检 [ESC]',
    },
    login: {
      terminalTitle: 'AMADEUS 安全终端认证',
      userIdLabel: 'USER ID / 授权账号',
      passwordLabel: 'PASSWORD / 变动率密钥',
      userIdPlaceholder: '输入 USER ID',
      passwordPlaceholder: '输入安全密钥',
      loginButton: '接入 AMADEUS',
      authenticating: '验证身份签名...',
      deniedBanner: 'ACCESS DENIED — INVALID USER ID OR PASSWORD',
      acceptedBanner: 'ACCESS GRANTED — WELCOME BACK, OKABE',
      immutableNotice: 'CREDENTIALS IMMUTABLE // VIKTOR CHONDRIA SECURITY',
      securityFooter: '维克多·孔多利亚大学只读加密凭证 · 禁止外部注册或修改',
    },
    hub: {
      statusReady: '神经链路待机 · [紅莉栖] 在线',
      activeBrain: '当前大模型',
      voiceEngine: '日语语音引擎',
      callKurisu: '呼叫 [紅莉栖]',
      simulateIncoming: '模拟红莉栖来电',
      alarmCalls: '定时闹钟来电',
      memoryBank: '记忆库与通话记录',
      systemConfig: '系统与音色配置',
      lockLogout: '锁定终端 / 登出',
      worldlineLabel: 'WORLDLINE DIVERGENCE',
      voiceLockedBadge: '🔊 日语原声锁定',
      lastCallNone: '尚无通话记录',
      memoriesCount: '条记忆碎片',
      alarmsActive: '个闹钟已启用',
    },
    callOverlay: {
      incomingHeader: 'INCOMING CALL // [紅莉栖]',
      outgoingHeader: 'CALLING [紅莉栖]...',
      alarmHeader: 'SCHEDULED ALARM CALL // [紅莉栖]',
      connect: '接听 CONNECT',
      decline: '挂断 DECLINE',
      cancel: '取消呼叫',
      encryptedChannel: 'AMADEUS ENCRYPTED NEURAL CHANNEL · 1.048596',
      connecting: '正在建立双向神经音频连接...',
    },
    liveCall: {
      connected: 'CONNECTED',
      thinking: '神经解析中...',
      speaking: '正在语音回传 [JA]',
      listening: '正在聆听语音...',
      transcribing: '语音识别转写中...',
      endCall: '挂断',
      dualSubtitles: '双语字幕',
      replayVoice: '重播日语语音',
      stopVoice: '停止播报',
      inputPlaceholder: '对红莉栖说点什么…（按 Enter 发送，长按 Space 说话）',
      send: '发送',
      holdSpaceHint: '长按 Space 或点击麦克风说话',
      recordingHint: '正在录音（松开或静音自动发送）',
      inputLangLabel: '输入',
      outputLangLabel: '字幕',
      voiceOutputLabel: '语音',
      voiceOutputLocked: '🔊 日本語 🔒',
      tabTranscript: '通话记录',
      tabMemories: '记忆碎片',
      tabDiagnostics: '神经遥测',
      emptyTranscript: '通话已接通。你可以用中文、日语或英语与红莉栖交流，她始终以日语声线回应。',
      quickAddMemory: '写入一条长期记忆（如：冈部喜欢喝 Dr Pepper）...',
      saveMemoryBtn: '写入',
      diagnosticsFft: '实时声波频谱 (JA AUDIO)',
      diagnosticsEmotion: '当前情绪向量',
      diagnosticsProvider: 'LLM 推理核心',
      diagnosticsTts: '日语语音合成',
      diagnosticsAsr: '语音识别通道',
      diagnosticsRig: '立绘渲染引擎',
      quickPrompts: [
        { label: '1.048596', text: '红莉栖，你还记得 1.048596 这条世界线吗？' },
        { label: '克里斯蒂娜', text: '助手，克里斯蒂娜！实验室有紧急情况！' },
        { label: 'Dr Pepper', text: '要不要一起喝一瓶 Dr Pepper？' },
        { label: 'El Psy Kongroo', text: 'El Psy Kongroo，你现在在想什么？' },
      ],
      emotions: {
        neutral: '平静 NEUTRAL',
        happy: '愉悦 HAPPY',
        tsundere: '傲娇 TSUNDERE',
        annoyed: '生气 ANNOYED',
        surprised: '惊讶 SURPRISED',
        thinking: '思索 THINKING',
        serious: '严肃 SERIOUS',
        gentle: '温柔 GENTLE',
      },
    },
    settings: {
      title: 'AMADEUS 系统配置终端',
      save: '保存配置',
      savedToast: '配置已写入本地安全存储',
      close: '关闭',
      tabs: {
        llm: 'LLM 模型',
        tts: '日语语音',
        langAsr: '语言 / 语音输入',
        visuals: '立绘与动态模型',
        account: '安全凭证',
      },
      llm: {
        providerLabel: '模型服务商 (13 种预设 / 自定义兼容)',
        baseUrlLabel: 'API Base URL',
        apiKeyLabel: 'API Key（本地安全加密存储）',
        apiKeyPlaceholder: '填入对应厂商的 API Key（内置 Demo 或本地 Ollama 可留空）',
        modelLabel: '模型选择 / 自定义 Model ID',
        customModelPlaceholder: '可直接手动输入任意模型 ID，如 gpt-4.1 / deepseek-chat',
        fetchModels: '拉取远端模型列表',
        fetching: '拉取中...',
        testConn: '测试连通性',
        testing: '测试中...',
        demoBadge: '离线零配置可用',
        temperatureLabel: '创造性温度 (Temperature)',
      },
      tts: {
        lockedBanner: '日语原声锁定：无论你用中/日/英对话，牧濑红莉栖始终以日语 (ja-JP) 发声。',
        engineLabel: '日语语音引擎 (6 引擎可选)',
        voicePresetLabel: '红莉栖音色预设',
        speedLabel: '语速 Rate',
        pitchLabel: '音调 Pitch',
        emotionAdaptiveLabel: '情绪自适应韵律',
        emotionAdaptiveDesc: '傲娇/生气时语调略扬，温柔/严肃时放缓沉静',
        volumeLabel: '语音输出音量',
        testVoiceBtn: '试听红莉栖日语语音',
        testingVoice: '正在合成日语语音...',
        testSampleLine: 'べ、別にアンタのためにテストしてるわけじゃないんだからね。……ちゃんと聞こえてる？岡部。',
        voicevoxFetchSpeakers: '拉取 VOICEVOX 角色',
        voicevoxSpeakerLabel: 'VOICEVOX 说话人 ID',
        gptSovitsRefWav: '参考音频 (.wav 路径)',
        pickWavFile: '选择本地 .wav',
        gptSovitsPromptText: '参考音频对应日语文本',
        fishRefId: 'Fish Audio 模型 reference_id',
        elevenVoiceId: 'ElevenLabs Voice ID',
        elevenModelId: 'ElevenLabs Model ID',
        openaiVoice: '音色名称',
        openaiModel: '模型名称',
      },
      langAsr: {
        inputLang: '用户输入 / 语音识别语言',
        outputLang: '字幕与界面显示语言',
        dualSubDefault: '默认显示双语字幕（译文 + 红莉栖日语原文）',
        asrProvider: '语音转文字引擎 (ASR)',
        vadSilence: '静音自动停止阈值 (ms)',
        whisperEndpoint: 'Whisper API Base URL',
        whisperKey: 'Whisper API Key',
        whisperModel: 'Whisper 模型名',
        geminiEndpoint: 'Gemini API Base URL',
        geminiKey: 'Gemini API Key',
        geminiModel: 'Gemini 模型名',
        browserNote: '浏览器内置 Web Speech API 无需额外 Key，适合快速体验；若需高稳定离线/精确识别推荐使用 Whisper API 或 Gemini Audio。',
      },
      visuals: {
        renderModeLabel: '渲染模式 (RENDER ENGINE)',
        modeLiteTitle: '轻量化 2.5D 类 Live2D 引擎（推荐/默认）',
        modeLiteDesc: 'WebGL 2.5D 网格变形 + 视线跟随 + 发丝/呼吸弹簧物理 + 3 阶平滑口型',
        modeStaticTitle: '经典静态立绘模式',
        modeStaticDesc: '超低开销视觉小说立绘渲染，适合极简性能场景',
        modeExternalTitle: '外部 Live2D 模型 (.model3.json)',
        modeExternalDesc: '导入并校验外部 Cubism .model3.json 模型配置包（缺省回退 2.5D 渲染）',
        rigSectionTitle: '2.5D LIVE-MESH 物理与动作参数',
        gazeTrackingLabel: '视线跟随 (Mouse Gaze Tracking)',
        gazeTrackingDesc: '红莉栖头部与视线随鼠标指针平滑偏转，静置时自动微动',
        motionActingLabel: '情绪动作演出 (Motion Acting)',
        motionActingDesc: '傲娇转头、生气摇头、惊讶后仰、开心轻点等实时微动作',
        physicsIntensityLabel: '发丝 / 呼吸物理强度',
        lipSyncSensitivityLabel: '音频口型灵敏度',
        externalSectionTitle: '外部 Live2D 模型导入 (.model3.json)',
        pickModelBtn: '选择 .model3.json 模型',
        clearModelBtn: '清除外部模型',
        noModelSelected: '尚未选择外部 .model3.json 模型（当前以 2.5D 引擎驱动立绘）',
        externalProxyNote: '已校验外部模型结构元数据；因零重型专有 SDK 架构，舞台实时由 2.5D Live-Mesh 代理渲染。',
        modelMetaMoc: '网格文件',
        modelMetaTextures: '纹理数',
        modelMetaExpressions: '表情数',
        modelMetaMotions: '动作组',
        spritesSectionTitle: '牧濑红莉栖 8 表情立绘槽位',
        importFolder: '导入自定义立绘文件夹',
        resetDefault: '恢复默认红莉栖立绘',
        replaceSlotHint: '点击任意表情卡片可单独替换 PNG/WebP 立绘（支持 neutral_half.png 三阶口型）',
        crtScanlines: 'CRT 实验室扫描线滤镜',
        showDivergence: '显示世界线变动率辉光管',
        sfxVolume: '系统音效 (SFX) 音量',
        sfxMute: '静音系统音效',
        customBadge: '自定义',
        defaultBadge: '默认',
      },
      account: {
        title: '维克多·孔多利亚安全凭证 (只读)',
        subtitle: 'AMADEUS 终端登录账号与世界线密钥已在内核硬编码锁定，不支持新建、修改或找回操作。',
        userId: 'USER ID',
        password: 'PASSWORD',
        lockedValue: '•••••••• (LOCKED / IMMUTABLE)',
        immutableNote: 'PROTOCOL: READ-ONLY // CRYPTO TIMING-SAFE VERIFICATION ENABLED',
        lockNow: '立即锁定并返回登录界面',
      },
    },
    memory: {
      title: 'AMADEUS 记忆矩阵与通话档案',
      tabMemories: '长期记忆碎片',
      tabHistory: '历史通话记录',
      injectToggle: '对话时自动注入记忆碎片',
      autoSaveToggle: '自动提取对话中的重要记忆',
      addPlaceholder: '手动添加一条记忆事实，红莉栖将在通话中记住它…',
      addBtn: '写入记忆',
      clearAll: '清空全部',
      emptyMemories: '记忆矩阵为空。对话中产生的新印象或你手动写入的碎片会显示在这里。',
      emptyHistory: '尚无历史通话记录。挂断一次通话后会自动存档于此。',
      exportJson: '导出 JSON',
      deleteBtn: '删除',
      sourceAuto: 'AI 自动提取',
      sourceManual: '手动写入',
      entriesUnit: '条对话',
    },
    alarm: {
      title: 'AMADEUS 定时来电闹钟',
      testNow: '立即测试系统来电',
      addNew: '新增定时来电',
      timeLabel: '响铃时间 (24h)',
      labelPlaceholder: '闹钟备注（如：早安叫醒 / 实验室会议）',
      jpLinePlaceholder: '自定义红莉栖日语叫醒台词（留空则自动使用默认叫醒语）',
      displayLinePlaceholder: '可选：对应字幕显示文本',
      saveAlarm: '保存闹钟',
      emptyAlarms: '尚未设定定时来电。设定后到点会弹出系统通知并响起 Amadeus 来电铃声。',
      everyDay: '每天',
      days: ['日', '一', '二', '三', '四', '五', '六'],
    },
  },

  'ja-JP': {
    langCode: 'ja-JP',
    langShort: '日本語',
    langName: '日本語',
    titleBar: {
      phoneMode: 'モバイル縦画面 (460×840)',
      desktopMode: 'デスクトップ端末 (1160×800)',
      pinTop: '最前面に固定',
      unpinTop: '固定を解除',
      minimizeTray: 'トレイへ最小化',
      closeApp: '閉じる',
    },
    boot: {
      subtitle: 'VIKTOR CHONDRIA UNIVERSITY // 記憶デジタル化端末',
      initNeural: 'Amadeus ニューラル記憶回廊 [紅莉栖] を初期化中...',
      loadMemory: '2010.07 牧瀬紅莉栖パーソナリティ・マトリクス読込中...',
      worldlineLock: '世界線変動率ロック // DIVERGENCE 1.048596',
      skip: 'スキップ [ESC]',
    },
    login: {
      terminalTitle: 'AMADEUS セキュリティ認証',
      userIdLabel: 'USER ID / 認証ID',
      passwordLabel: 'PASSWORD / 認証パス',
      userIdPlaceholder: 'USER ID を入力',
      passwordPlaceholder: 'パスワードを入力',
      loginButton: 'LOGIN',
      authenticating: '認証照合中...',
      deniedBanner: 'ACCESS DENIED — INVALID USER ID OR PASSWORD',
      acceptedBanner: 'ACCESS GRANTED — WELCOME BACK, OKABE',
      immutableNotice: 'CREDENTIALS IMMUTABLE // VIKTOR CHONDRIA SECURITY',
      securityFooter: 'ヴィクトル・コンドリア大学 固定認証プロトコル・登録／変更不可',
    },
    hub: {
      statusReady: 'ニューラル待機中 · [紅莉栖] オンライン',
      activeBrain: 'アクティブLLM',
      voiceEngine: '日本語音声エンジン',
      callKurisu: '[紅莉栖] に発信',
      simulateIncoming: '着信シミュレーション',
      alarmCalls: 'アラーム着信',
      memoryBank: '記憶バンク・通話履歴',
      systemConfig: 'システム設定',
      lockLogout: 'ロック / ログアウト',
      worldlineLabel: 'WORLDLINE DIVERGENCE',
      voiceLockedBadge: '🔊 日本語音声ロック',
      lastCallNone: '通話履歴なし',
      memoriesCount: '件の記憶フラグメント',
      alarmsActive: '件のアラーム稼働中',
    },
    callOverlay: {
      incomingHeader: 'INCOMING CALL // [紅莉栖]',
      outgoingHeader: 'CALLING [紅莉栖]...',
      alarmHeader: 'SCHEDULED ALARM CALL // [紅莉栖]',
      connect: '応答 CONNECT',
      decline: '拒否 DECLINE',
      cancel: '発信キャンセル',
      encryptedChannel: 'AMADEUS ENCRYPTED NEURAL CHANNEL · 1.048596',
      connecting: '双方向ニューラル音声チャネル接続中...',
    },
    liveCall: {
      connected: 'CONNECTED',
      thinking: '思考演算中...',
      speaking: '日本語音声出力中 [JA]',
      listening: '音声収音中...',
      transcribing: '音声認識処理中...',
      endCall: '通話終了',
      dualSubtitles: '日/訳 併記',
      replayVoice: '音声再生',
      stopVoice: '再生停止',
      inputPlaceholder: '紅莉栖に話しかける…（Enter送信 / Space長押しで通話）',
      send: '送信',
      holdSpaceHint: 'Space長押しまたはマイクで発話',
      recordingHint: '録音中（無音またはキー解放で送信）',
      inputLangLabel: '入力',
      outputLangLabel: '字幕',
      voiceOutputLabel: '音声',
      voiceOutputLocked: '🔊 日本語 🔒',
      tabTranscript: '通話ログ',
      tabMemories: '記憶断片',
      tabDiagnostics: '生体テレメトリ',
      emptyTranscript: '接続完了。日本語・中国語・英語で話しかけても、紅莉栖は常に日本語音声で応答します。',
      quickAddMemory: '長期記憶を追加（例：岡部はドクターペッパーが好き）...',
      saveMemoryBtn: '登録',
      diagnosticsFft: 'リアルタイム音声スペクトル (JA)',
      diagnosticsEmotion: '感情ベクトル',
      diagnosticsProvider: 'LLM コア',
      diagnosticsTts: '日本語 TTS',
      diagnosticsAsr: '音声認識 ASR',
      diagnosticsRig: '描画エンジン',
      quickPrompts: [
        { label: '1.048596', text: '紅莉栖、1.048596 の世界線を覚えているか？' },
        { label: 'クリスティーナ', text: 'おい助手、クリスティーナ！ラボが大変だ！' },
        { label: 'ドクペ', text: 'ドクターペッパーでも一緒に飲まないか？' },
        { label: 'El Psy Kongroo', text: 'エル・プサイ・コングルゥ。今何を考えてる？' },
      ],
      emotions: {
        neutral: '通常 NEUTRAL',
        happy: '笑顔 HAPPY',
        tsundere: 'ツンデレ TSUNDERE',
        annoyed: '呆れ ANNOYED',
        surprised: '驚き SURPRISED',
        thinking: '思案 THINKING',
        serious: '真剣 SERIOUS',
        gentle: '柔和 GENTLE',
      },
    },
    settings: {
      title: 'AMADEUS システム設定',
      save: '設定を保存',
      savedToast: '設定をローカルに保存しました',
      close: '閉じる',
      tabs: {
        llm: 'LLM API',
        tts: '日本語音声',
        langAsr: '言語・音声入力',
        visuals: '立ち絵・Live2D',
        account: '認証情報',
      },
      llm: {
        providerLabel: 'LLM プロバイダ (13種プリセット / カスタム)',
        baseUrlLabel: 'API Base URL',
        apiKeyLabel: 'API Key（ローカル暗号化保存）',
        apiKeyPlaceholder: 'API Key を入力（Demo / Ollama は不要）',
        modelLabel: 'モデル選択 / カスタム Model ID',
        customModelPlaceholder: '任意のモデル ID を直接入力可能',
        fetchModels: 'モデル一覧を取得',
        fetching: '取得中...',
        testConn: '接続テスト',
        testing: 'テスト中...',
        demoBadge: 'オフライン動作可',
        temperatureLabel: 'Temperature',
      },
      tts: {
        lockedBanner: '日本語音声ロック：どの言語で会話しても、紅莉栖の声は常に日本語 (ja-JP) で出力されます。',
        engineLabel: '日本語音声エンジン (6種)',
        voicePresetLabel: '紅莉栖ボイスプリセット',
        speedLabel: '話速 Rate',
        pitchLabel: 'ピッチ Pitch',
        emotionAdaptiveLabel: '感情連動プロソディ',
        emotionAdaptiveDesc: '感情タグに応じて抑揚・速度を微調整します',
        volumeLabel: '音声ボリューム',
        testVoiceBtn: '紅莉栖の日本語ボイスを試聴',
        testingVoice: '音声合成中...',
        testSampleLine: 'べ、別にアンタのためにテストしてるわけじゃないんだからね。……ちゃんと聞こえてる？岡部。',
        voicevoxFetchSpeakers: 'VOICEVOX 話者取得',
        voicevoxSpeakerLabel: 'VOICEVOX 話者ID',
        gptSovitsRefWav: '参照音声 (.wav パス)',
        pickWavFile: '.wav を選択',
        gptSovitsPromptText: '参照音声の日本語テキスト',
        fishRefId: 'Fish Audio reference_id',
        elevenVoiceId: 'ElevenLabs Voice ID',
        elevenModelId: 'ElevenLabs Model ID',
        openaiVoice: 'Voice',
        openaiModel: 'Model',
      },
      langAsr: {
        inputLang: 'ユーザー入力 / 音声認識言語',
        outputLang: '字幕・UI 表示言語',
        dualSubDefault: 'デフォルトで二言語字幕を表示',
        asrProvider: '音声認識エンジン (ASR)',
        vadSilence: '無音自動停止 (ms)',
        whisperEndpoint: 'Whisper API Base URL',
        whisperKey: 'Whisper API Key',
        whisperModel: 'Whisper モデル',
        geminiEndpoint: 'Gemini API Base URL',
        geminiKey: 'Gemini API Key',
        geminiModel: 'Gemini モデル',
        browserNote: 'Web Speech API はキー不要で利用可能。高精度・安定運用には Whisper API または Gemini Audio を推奨します。',
      },
      visuals: {
        renderModeLabel: '描画モード (RENDER ENGINE)',
        modeLiteTitle: '軽量 2.5D Live2D エンジン（推奨・既定）',
        modeLiteDesc: 'WebGL 2.5D メッシュ変形・視線追従・髪揺れ/呼吸物理・3段階リップシンク',
        modeStaticTitle: 'クラシック静止立ち絵モード',
        modeStaticDesc: '超軽量のビジュアルノベル静止立ち絵表示',
        modeExternalTitle: '外部 Live2D モデル (.model3.json)',
        modeExternalDesc: '外部 Cubism .model3.json パッケージを検証登録（2.5D プロキシ併用）',
        rigSectionTitle: '2.5D LIVE-MESH 物理・モーション設定',
        gazeTrackingLabel: '視線追従 (Mouse Gaze Tracking)',
        gazeTrackingDesc: 'カーソルに合わせて頭部と視線が自然に追従します',
        motionActingLabel: '感情モーション演出 (Motion Acting)',
        motionActingDesc: 'ツンデレのそらし・呆れ首振り・驚きリアクション等を再生',
        physicsIntensityLabel: '髪揺れ / 呼吸物理の強度',
        lipSyncSensitivityLabel: 'リップシンク感度',
        externalSectionTitle: '外部 Live2D モデル設定 (.model3.json)',
        pickModelBtn: '.model3.json を選択',
        clearModelBtn: 'クリア',
        noModelSelected: '外部 .model3.json 未選択（2.5D Live-Mesh で稼働中）',
        externalProxyNote: 'モデル構成を検証済み。軽量設計のため描画ステージは 2.5D Live-Mesh プロキシで動作します。',
        modelMetaMoc: 'MOC ファイル',
        modelMetaTextures: 'テクスチャ',
        modelMetaExpressions: '表情',
        modelMetaMotions: 'モーション群',
        spritesSectionTitle: '牧瀬紅莉栖 8表情立ち絵スロット',
        importFolder: '立ち絵フォルダを読み込む',
        resetDefault: 'デフォルト立ち絵に戻す',
        replaceSlotHint: '各表情カードをクリックして個別 PNG/WebP を差し替え',
        crtScanlines: 'CRT スキャンライン演出',
        showDivergence: 'ダイバージェンスメーター表示',
        sfxVolume: '効果音 (SFX) 音量',
        sfxMute: '効果音ミュート',
        customBadge: 'カスタム',
        defaultBadge: '標準',
      },
      account: {
        title: 'ヴィクトル・コンドリア認証情報 (読み取り専用)',
        subtitle: 'この端末のログイン ID とパスワードは固定ロックされており、変更・新規登録はできません。',
        userId: 'USER ID',
        password: 'PASSWORD',
        lockedValue: '•••••••• (LOCKED / IMMUTABLE)',
        immutableNote: 'PROTOCOL: READ-ONLY // CRYPTO TIMING-SAFE VERIFICATION ENABLED',
        lockNow: '端末をロックしてログイン画面へ',
      },
    },
    memory: {
      title: 'AMADEUS 記憶マトリクス＆通話記録',
      tabMemories: '長期記憶',
      tabHistory: '通話履歴',
      injectToggle: '会話時に記憶フラグメントを自動注入',
      autoSaveToggle: '重要な発言を自動で記憶抽出',
      addPlaceholder: '紅莉栖に覚えておいてほしい事実を追加…',
      addBtn: '追加',
      clearAll: 'すべて削除',
      emptyMemories: '記憶フラグメントはまだありません。',
      emptyHistory: '保存された通話記録はまだありません。',
      exportJson: 'JSON 書出',
      deleteBtn: '削除',
      sourceAuto: '自動抽出',
      sourceManual: '手動登録',
      entriesUnit: '件の発話',
    },
    alarm: {
      title: 'AMADEUS アラーム着信設定',
      testNow: '今すぐ着信テスト',
      addNew: '新規アラーム作成',
      timeLabel: '時刻 (24h)',
      labelPlaceholder: 'ラベル（例：モーニングコール）',
      jpLinePlaceholder: '紅莉栖の日本語セリフ（空欄で既定セリフ）',
      displayLinePlaceholder: '任意：字幕表示テキスト',
      saveAlarm: 'アラーム保存',
      emptyAlarms: 'アラームは未登録です。時刻になると通知と Amadeus 着信画面が起動します。',
      everyDay: '毎日',
      days: ['日', '月', '火', '水', '木', '金', '土'],
    },
  },

  'en-US': {
    langCode: 'en-US',
    langShort: 'EN',
    langName: 'English',
    titleBar: {
      phoneMode: 'Phone Mode (460×840)',
      desktopMode: 'Desktop Terminal (1160×800)',
      pinTop: 'Always on Top',
      unpinTop: 'Unpin Window',
      minimizeTray: 'Minimize to Tray',
      closeApp: 'Close',
    },
    boot: {
      subtitle: 'VIKTOR CHONDRIA UNIVERSITY // NEURAL DIGITIZATION TERMINAL',
      initNeural: 'Initializing Amadeus Memory Matrix [紅莉栖]...',
      loadMemory: 'Loading Makise Kurisu (2010.07) personality lattice...',
      worldlineLock: 'WORLDLINE LOCKED // DIVERGENCE 1.048596',
      skip: 'SKIP [ESC]',
    },
    login: {
      terminalTitle: 'AMADEUS ACCESS TERMINAL',
      userIdLabel: 'USER ID',
      passwordLabel: 'PASSWORD',
      userIdPlaceholder: 'Enter USER ID',
      passwordPlaceholder: 'Enter security key',
      loginButton: 'LOGIN',
      authenticating: 'VERIFYING SIGNATURE...',
      deniedBanner: 'ACCESS DENIED — INVALID USER ID OR PASSWORD',
      acceptedBanner: 'ACCESS GRANTED — WELCOME BACK, OKABE',
      immutableNotice: 'CREDENTIALS IMMUTABLE // VIKTOR CHONDRIA SECURITY',
      securityFooter: 'Locked Viktor Chondria University terminal · Registration & edits disabled',
    },
    hub: {
      statusReady: 'NEURAL LINK STANDBY · [紅莉栖] ONLINE',
      activeBrain: 'ACTIVE LLM',
      voiceEngine: 'JAPANESE VOICE',
      callKurisu: 'CALL [紅莉栖]',
      simulateIncoming: 'SIMULATE INCOMING CALL',
      alarmCalls: 'ALARM CALLS',
      memoryBank: 'MEMORY BANK',
      systemConfig: 'SYSTEM CONFIG',
      lockLogout: 'LOCK / LOGOUT',
      worldlineLabel: 'WORLDLINE DIVERGENCE',
      voiceLockedBadge: '🔊 JAPANESE VOICE LOCKED',
      lastCallNone: 'No call history yet',
      memoriesCount: 'memories',
      alarmsActive: 'alarms active',
    },
    callOverlay: {
      incomingHeader: 'INCOMING CALL // [紅莉栖]',
      outgoingHeader: 'CALLING [紅莉栖]...',
      alarmHeader: 'SCHEDULED ALARM CALL // [紅莉栖]',
      connect: 'CONNECT',
      decline: 'DECLINE',
      cancel: 'CANCEL CALL',
      encryptedChannel: 'AMADEUS ENCRYPTED NEURAL CHANNEL · 1.048596',
      connecting: 'Establishing duplex neural audio channel...',
    },
    liveCall: {
      connected: 'CONNECTED',
      thinking: 'NEURAL PROCESSING...',
      speaking: 'TRANSMITTING VOICE [JA]',
      listening: 'LISTENING...',
      transcribing: 'TRANSCRIBING AUDIO...',
      endCall: 'END CALL',
      dualSubtitles: 'Dual Sub',
      replayVoice: 'Replay JP Voice',
      stopVoice: 'Stop Voice',
      inputPlaceholder: 'Speak to Kurisu... (Enter to send, hold Space to talk)',
      send: 'SEND',
      holdSpaceHint: 'Hold Space or tap Mic to speak',
      recordingHint: 'Recording (release or pause to send)',
      inputLangLabel: 'IN',
      outputLangLabel: 'SUB',
      voiceOutputLabel: 'VOICE',
      voiceOutputLocked: '🔊 日本語 🔒',
      tabTranscript: 'CALL LOG',
      tabMemories: 'MEMORIES',
      tabDiagnostics: 'TELEMETRY',
      emptyTranscript: 'Channel connected. Speak in Chinese, Japanese, or English — Kurisu always replies in Japanese voice.',
      quickAddMemory: 'Store a memory fragment (e.g. Okabe loves Dr Pepper)...',
      saveMemoryBtn: 'STORE',
      diagnosticsFft: 'LIVE VOICE SPECTRUM (JA)',
      diagnosticsEmotion: 'EMOTION STATE',
      diagnosticsProvider: 'LLM ENGINE',
      diagnosticsTts: 'JP VOICE ENGINE',
      diagnosticsAsr: 'ASR CHANNEL',
      diagnosticsRig: 'VISUAL RIG',
      quickPrompts: [
        { label: '1.048596', text: 'Kurisu, do you remember the 1.048596 worldline?' },
        { label: 'Christina', text: 'Hey Christina! Emergency at the Future Gadget Lab!' },
        { label: 'Dr Pepper', text: 'Want to grab a cold Dr Pepper together?' },
        { label: 'El Psy Kongroo', text: 'El Psy Kongroo. What are you thinking about right now?' },
      ],
      emotions: {
        neutral: 'NEUTRAL',
        happy: 'HAPPY',
        tsundere: 'TSUNDERE',
        annoyed: 'ANNOYED',
        surprised: 'SURPRISED',
        thinking: 'THINKING',
        serious: 'SERIOUS',
        gentle: 'GENTLE',
      },
    },
    settings: {
      title: 'AMADEUS SYSTEM CONFIG',
      save: 'Save Changes',
      savedToast: 'Configuration saved to encrypted store',
      close: 'Close',
      tabs: {
        llm: 'LLM API',
        tts: 'JP Voice',
        langAsr: 'Lang & ASR',
        visuals: 'Sprites & Live2D',
        account: 'Credentials',
      },
      llm: {
        providerLabel: 'LLM Provider (13 Presets + Custom)',
        baseUrlLabel: 'API Base URL',
        apiKeyLabel: 'API Key (Encrypted Locally)',
        apiKeyPlaceholder: 'Enter provider API Key (leave empty for Demo / Ollama)',
        modelLabel: 'Model Selection / Custom Model ID',
        customModelPlaceholder: 'Type any custom Model ID, e.g. gpt-4.1',
        fetchModels: 'Fetch Models',
        fetching: 'Fetching...',
        testConn: 'Test Connection',
        testing: 'Testing...',
        demoBadge: 'Zero-Key Offline',
        temperatureLabel: 'Temperature',
      },
      tts: {
        lockedBanner: 'JAPANESE VOICE LOCKED: Kurisu always speaks Japanese (ja-JP) regardless of text language.',
        engineLabel: 'Japanese TTS Engine (6 Engines)',
        voicePresetLabel: 'Kurisu Voice Preset',
        speedLabel: 'Speed Rate',
        pitchLabel: 'Pitch Shift',
        emotionAdaptiveLabel: 'Emotion-Adaptive Prosody',
        emotionAdaptiveDesc: 'Automatically modulates pitch & tempo by emotion state',
        volumeLabel: 'Voice Volume',
        testVoiceBtn: 'Test Kurisu Japanese Voice',
        testingVoice: 'Synthesizing JP Voice...',
        testSampleLine: 'べ、別にアンタのためにテストしてるわけじゃないんだからね。……ちゃんと聞こえてる？岡部。',
        voicevoxFetchSpeakers: 'Fetch VOICEVOX Speakers',
        voicevoxSpeakerLabel: 'VOICEVOX Speaker ID',
        gptSovitsRefWav: 'Reference Audio (.wav Path)',
        pickWavFile: 'Pick Local .wav',
        gptSovitsPromptText: 'Reference Japanese Prompt Text',
        fishRefId: 'Fish Audio reference_id',
        elevenVoiceId: 'ElevenLabs Voice ID',
        elevenModelId: 'ElevenLabs Model ID',
        openaiVoice: 'Voice Name',
        openaiModel: 'Model Name',
      },
      langAsr: {
        inputLang: 'User Input / ASR Language',
        outputLang: 'Subtitle & UI Language',
        dualSubDefault: 'Enable Dual Subtitles by Default (Translation + JP Speech)',
        asrProvider: 'Speech Recognition Engine (ASR)',
        vadSilence: 'Silence Auto-Stop Timeout (ms)',
        whisperEndpoint: 'Whisper API Base URL',
        whisperKey: 'Whisper API Key',
        whisperModel: 'Whisper Model',
        geminiEndpoint: 'Gemini API Base URL',
        geminiKey: 'Gemini API Key',
        geminiModel: 'Gemini Model',
        browserNote: 'Browser Web Speech requires no API key; use Whisper API or Gemini Audio for higher reliability.',
      },
      visuals: {
        renderModeLabel: 'RENDER MODE (VISUAL ENGINE)',
        modeLiteTitle: 'Lightweight 2.5D Live2D Engine (Default)',
        modeLiteDesc: 'WebGL 2.5D mesh deformation, gaze tracking, hair/breath physics & 3-stage lip-sync',
        modeStaticTitle: 'Classic Static Sprite Mode',
        modeStaticDesc: 'Minimal-overhead classic visual-novel sprite switching',
        modeExternalTitle: 'External Live2D Model (.model3.json)',
        modeExternalDesc: 'Import & inspect an external Cubism .model3.json package (2.5D proxy active)',
        rigSectionTitle: '2.5D LIVE-MESH PHYSICS & ACTING',
        gazeTrackingLabel: 'Mouse Gaze Tracking',
        gazeTrackingDesc: 'Smoothly turns Kurisu’s head and eyes toward the cursor with idle micro-saccades',
        motionActingLabel: 'Emotion Motion Acting',
        motionActingDesc: 'Plays expressive head turns, double-shakes, recoils, and gentle nods per emotion',
        physicsIntensityLabel: 'Hair & Breath Physics Intensity',
        lipSyncSensitivityLabel: 'Audio Lip-Sync Sensitivity',
        externalSectionTitle: 'EXTERNAL LIVE2D MODEL (.model3.json)',
        pickModelBtn: 'Pick .model3.json Model',
        clearModelBtn: 'Clear Model',
        noModelSelected: 'No external .model3.json selected (stage runs on 2.5D Live-Mesh fallback)',
        externalProxyNote: 'External model metadata validated; zero-SDK stage renders via lightweight 2.5D Live-Mesh proxy.',
        modelMetaMoc: 'MOC File',
        modelMetaTextures: 'Textures',
        modelMetaExpressions: 'Expressions',
        modelMetaMotions: 'Motion Groups',
        spritesSectionTitle: 'MAKISE KURISU 8 EXPRESSION SPRITES',
        importFolder: 'Import Custom Sprite Folder',
        resetDefault: 'Reset Default Sprites',
        replaceSlotHint: 'Click any expression tile to replace an individual PNG/WebP sprite',
        crtScanlines: 'CRT Lab Scanline Overlay',
        showDivergence: 'Show Nixie Divergence Meter',
        sfxVolume: 'System SFX Volume',
        sfxMute: 'Mute System SFX',
        customBadge: 'CUSTOM',
        defaultBadge: 'DEFAULT',
      },
      account: {
        title: 'Viktor Chondria Credentials (Read-Only)',
        subtitle: 'Terminal credentials are hardcoded and immutable. Registration, password change, and reset are disabled.',
        userId: 'USER ID',
        password: 'PASSWORD',
        lockedValue: '•••••••• (LOCKED / IMMUTABLE)',
        immutableNote: 'PROTOCOL: READ-ONLY // CRYPTO TIMING-SAFE VERIFICATION ENABLED',
        lockNow: 'Lock Terminal & Return to Login',
      },
    },
    memory: {
      title: 'AMADEUS MEMORY MATRIX & CALL ARCHIVE',
      tabMemories: 'Memory Fragments',
      tabHistory: 'Call History',
      injectToggle: 'Inject saved memories into live calls',
      autoSaveToggle: 'Auto-extract new memory notes from conversation',
      addPlaceholder: 'Add a long-term memory fact for Kurisu to recall...',
      addBtn: 'Store',
      clearAll: 'Clear All',
      emptyMemories: 'No memory fragments stored yet.',
      emptyHistory: 'No call recordings archived yet.',
      exportJson: 'Export JSON',
      deleteBtn: 'Delete',
      sourceAuto: 'AUTO',
      sourceManual: 'MANUAL',
      entriesUnit: 'turns',
    },
    alarm: {
      title: 'AMADEUS ALARM CALL SCHEDULER',
      testNow: 'Test Native Alarm Call Now',
      addNew: 'New Scheduled Alarm Call',
      timeLabel: 'Trigger Time (24h)',
      labelPlaceholder: 'Alarm label (e.g. Morning Wake-up / Lab Briefing)',
      jpLinePlaceholder: 'Custom Japanese wake-up line (optional)',
      displayLinePlaceholder: 'Optional subtitle display line',
      saveAlarm: 'Save Alarm',
      emptyAlarms: 'No scheduled alarm calls configured yet.',
      everyDay: 'Daily',
      days: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
    },
  },
};

export function getUiText(lang: SupportedLanguage): UiDictionary {
  return UI_TEXT[lang] ?? UI_TEXT['zh-CN'];
}
