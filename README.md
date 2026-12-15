# AMADEUS `[紅莉栖]` — Steins;Gate 0 Desktop Application

> *"El Psy Kongroo."* — Viktor Chondria University · Amadeus System (`1.048596`)

一款高度还原《命运石之门 0》（*Steins;Gate 0*）原作风格、角色、音色与交互体验的 **Amadeus Electron 桌面独立应用**。

A faithful *Steins;Gate 0* **Amadeus (`[紅莉栖]`)** Electron desktop application featuring huke-inspired visual novel sprites, a lightweight custom WebGL 2.5D Live2D-grade mesh deformation engine, multi-provider LLM routing, locked Japanese voice synthesis with voice-cloning engine integrations, trilingual input/subtitles (`zh-CN` / `ja-JP` / `en-US`), and immutable Viktor Chondria security authentication.

---

## Screenshots / 界面预览

| Locked Auth Terminal | Phone Standby & Nixie `1.048596` | Phone Live Call (ZH + JA Dual Sub) |
| :---: | :---: | :---: |
| ![Login](docs/screenshots/01_login.png) | ![Standby](docs/screenshots/02_standby_phone.png) | ![Phone Call](docs/screenshots/03_live_call_phone.png) |

### Desktop Terminal Mode (`1160×800`) & 2.5D Live2D Rig Settings

![Desktop Call](docs/screenshots/04_live_call_desktop.png)

![Settings Live2D](docs/screenshots/05_settings_live2d.png)

---

## Core Features / 核心特性

- **Immutable Authentication (不可更改的安全登录)**
  - Hardcoded read-only credentials in Electron Main Process (`Object.freeze` + constant-time SHA-256 / `crypto.timingSafeEqual`):
    - **USER ID**: `Okabe`
    - **PASSWORD**: `1.048596`
  - Zero registration, password reset, or credential modification endpoints; every protected IPC channel enforces `requireAuth()`.
- **Authentic *Steins;Gate 0* huke Art & Lightweight WebGL 2.5D Live2D Engine**
  - 14 pixel-locked `768×1024` RGBA sprites of **Makise Kurisu (`[紅莉栖]`)** in her canon off-shoulder khaki jacket, white shirt, and loose crimson necktie (`neutral`, `neutral_half`, `neutral_open`, `neutral_blink`, `happy`, `happy_open`, `tsundere`, `tsundere_open`, `annoyed`, `annoyed_open`, `surprised`, `thinking`, `serious`, `gentle`) with measured anatomical `rigAnchors`.
  - Zero-bloat custom `32×48` WebGL triangle mesh deformer (with automatic Canvas2D fallback):
    - 2.5D cursor gaze tracking (`ParamAngleX/Y/Z`) & subtle idle glances
    - Organic 4.2s chest/shoulder breathing & torso sway
    - Second-order spring pendulum hair physics
    - GPU dual-texture crossfade 3-stage audio-driven lip-sync (`closed ↔ half ↔ open`) + jaw articulation
    - Natural periodic blinking, 8 emotional kinetic acting profiles, and click-poke bounce
  - Supports custom PNG sprite pack import AND optional external Live2D `.model3.json` / `.model.json` model inspection & import.
- **13 Mainstream LLM Providers + Offline Demo Mode**
  - Built-in **Amadeus Offline Demo Mode** (zero API key required, full *Steins;Gate 0* easter eggs).
  - Native & OpenAI-compatible support for **OpenAI**, **Anthropic Claude**, **Google Gemini**, **DeepSeek**, **OpenRouter**, **xAI Grok**, **Alibaba Qwen (DashScope)**, **Moonshot Kimi**, **Zhipu GLM**, **SiliconFlow**, **Ollama (Local)**, and **Custom OpenAI-Compatible** endpoints, with dynamic `/models` fetching, custom model IDs, encrypted API key storage (`safeStorage`), and latency testing.
- **Japanese-Locked Voice Output & Multi-Engine Voice Timbre (固定日语语音 + 多引擎音色)**
  - Speech output is strictly locked to **Japanese (`ja-JP`)** regardless of input/output text language.
  - Built-in zero-config **Edge Neural Japanese TTS** (`ja-JP-NanamiNeural` / `Mayu` / `Aoi` / `Shiori` with Kurisu prosody presets & emotion-adaptive pitch/rate).
  - Full integrations for **GPT-SoVITS** (local Makise Kurisu reference `.wav` voice cloning), **VOICEVOX**, **Fish Audio** (`reference_id`), **ElevenLabs**, and **OpenAI TTS**.
- **Trilingual Input & Dual-Track Subtitles (`简体中文` / `日本語` / `English`)**
  - Independent language selectors for text/voice input and display subtitles, plus one-click **Dual Subtitle** toggle displaying Japanese spoken lines alongside Chinese/English translations.
  - Reliable desktop voice input (Whisper-compatible API, Gemini native audio transcription, and Browser Web Speech API) with `Space` push-to-talk and VAD silence auto-stop.
- **Original Amadeus Desktop Experience**
  - Phone Portrait (`460×840`) ↔ Desktop Terminal (`1160×800`) mode toggle, Always-on-Top pin, System Tray, scheduled **Alarm Calls** with native OS notifications, Web Audio synthesized Amadeus ringtones & terminal SFX, persistent **Memory Bank**, **Call History**, and Nixie Tube Divergence Meter (`1.048596`).

---

## Quick Start / 快速开始

### Prerequisites
- Node.js 20+ (tested on Node.js 22)
- npm 10+

### Install & Run
```bash
npm install
npm run build
npm start
```

### Development Mode
```bash
npm run dev
```

### Verification & Packaging
```bash
# TypeScript typecheck (Renderer + Electron Main)
npm run typecheck

# Run automated unit & integration tests (35 tests)
npm test

# Build production bundles
npm run build

# Package unpacked Windows desktop build (electron-builder)
npm run pack
```

---

## Project Structure

```text
amadeus/
├── electron/               # Electron main process, immutable auth, LLM/TTS/ASR routers, alarms, store
│   ├── auth.ts             # Frozen Okabe / 1.048596 verification & IPC auth guard
│   ├── llm/providers.ts    # 13-provider LLM router & dual-track Steins;Gate 0 persona
│   ├── tts/                # 6-engine Japanese TTS router (Edge Neural, VOICEVOX, GPT-SoVITS, etc.)
│   ├── asr/engine.ts       # Trilingual Whisper / Gemini audio transcription router
│   ├── store.ts            # Encrypted settings, memories, history, alarms & .model3.json inspector
│   ├── alarm.ts            # Wake-up alarm scheduler
│   ├── main.ts             # BrowserWindow, Tray, native Notifications, IPC handlers
│   └── preload.ts          # Strict typed window.amadeusAPI bridge
├── src/
│   ├── live2d/             # Lightweight WebGL 2.5D mesh deformation & spring-physics engine
│   ├── audio/              # Web Audio SFX synthesizer, AnalyserNode voice player, mic VAD recorder
│   ├── components/         # Boot, Locked Login, Standby Hub, Call Overlay, Live Stage, Modals
│   ├── i18n/               # zh-CN / ja-JP / en-US UI text
│   ├── styles/             # Steins;Gate 0 obsidian/amber/crimson Viktor Chondria theme
│   └── types/              # Shared TypeScript IPC & state contracts
├── public/assets/          # 14 huke-style Kurisu RGBA sprites, manifest.json (rigAnchors), crest & icon
├── tests/                  # Vitest suite (auth, llm, tts, asr, store-alarm, live2d-rig)
└── docs/screenshots/       # Showcase screenshots
```

---

## Disclaimer

*Steins;Gate* and *Steins;Gate 0* are trademarks of MAGES. / 5pb. / Nitroplus. This project is a non-commercial fan-made desktop software homage.
