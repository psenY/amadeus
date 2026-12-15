import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  KURISU_SPRITE_SLOTS,
  type CustomSpriteMap,
  type KurisuEmotion,
  type KurisuRigAnchors,
  type KurisuSpriteSlot,
  type VisualSettings,
} from '../types/amadeus';
import {
  AMADEUS_CREST_URL,
  getAllPreloadSpriteUrls,
  getSpriteUrl,
  loadKurisuRigAnchors,
  resolveActiveKurisuSlot,
  resolveLipSyncTextures,
} from '../utils/assets';
import {
  DEFAULT_RIG_ANCHORS,
  KurisuLive2DRenderer,
  KurisuRigSimulator,
  type MouthStage,
  type RigRendererBackend,
} from '../live2d';

interface KurisuViewportProps {
  emotion: KurisuEmotion;
  voiceAmplitude: number; // 0..1
  isSpeaking: boolean;
  isThinking: boolean;
  crtScanlines: boolean;
  customSprites?: CustomSpriteMap;
  visual?: VisualSettings;
}

const DEFAULT_VISUAL: VisualSettings = {
  renderMode: 'live2d-lite',
  live2dGazeTracking: true,
  live2dPhysicsIntensity: 1.0,
  live2dLipSyncSensitivity: 1.0,
  live2dMotionActing: true,
  live2dExternalModelPath: '',
  live2dExternalModelName: '',
};

const EMOTION_GLOW: Record<KurisuEmotion, { primary: string; secondary: string }> = {
  neutral: { primary: 'rgba(232, 168, 56, 0.24)', secondary: 'rgba(184, 41, 47, 0.22)' },
  happy: { primary: 'rgba(244, 204, 122, 0.34)', secondary: 'rgba(54, 179, 143, 0.16)' },
  tsundere: { primary: 'rgba(224, 60, 66, 0.34)', secondary: 'rgba(232, 168, 56, 0.26)' },
  annoyed: { primary: 'rgba(184, 41, 47, 0.42)', secondary: 'rgba(232, 120, 48, 0.18)' },
  surprised: { primary: 'rgba(244, 204, 122, 0.36)', secondary: 'rgba(184, 41, 47, 0.28)' },
  thinking: { primary: 'rgba(54, 179, 143, 0.22)', secondary: 'rgba(232, 168, 56, 0.2)' },
  serious: { primary: 'rgba(140, 42, 48, 0.34)', secondary: 'rgba(92, 74, 70, 0.24)' },
  gentle: { primary: 'rgba(244, 204, 122, 0.32)', secondary: 'rgba(206, 130, 96, 0.22)' },
};

interface PokeRipple {
  id: number;
  xPct: number;
  yPct: number;
}

export const KurisuViewport: React.FC<KurisuViewportProps> = ({
  emotion,
  voiceAmplitude,
  isSpeaking,
  isThinking,
  crtScanlines,
  customSprites,
  visual,
}) => {
  const effectiveVisual = visual ?? DEFAULT_VISUAL;
  const isStaticMode = effectiveVisual.renderMode === 'static-sprite';
  const isExternalMode = effectiveVisual.renderMode === 'live2d-external';
  const useLiveMesh = !isStaticMode;

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<KurisuLive2DRenderer | null>(null);
  const simulatorRef = useRef<KurisuRigSimulator | null>(null);
  if (!simulatorRef.current) {
    simulatorRef.current = new KurisuRigSimulator({ initialEmotion: emotion });
  }

  const [rigBackend, setRigBackend] = useState<RigRendererBackend>('webgl-2.5d');
  const rigBackendRef = useRef<RigRendererBackend>('webgl-2.5d');
  const [isMouthOpen, setIsMouthOpen] = useState(false);
  const [mouthStage, setMouthStage] = useState<MouthStage>('closed');
  const [isBlinking, setIsBlinking] = useState(false);
  const [failedSlots, setFailedSlots] = useState<Record<string, boolean>>({});
  const [allSpritesFailed, setAllSpritesFailed] = useState(false);
  const [pokeRipple, setPokeRipple] = useState<PokeRipple | null>(null);

  // Refs synced to latest props so the 60fps animation loop runs without restarting
  const anchorsRef = useRef<KurisuRigAnchors>(DEFAULT_RIG_ANCHORS);
  const emotionRef = useRef<KurisuEmotion>(emotion);
  const prevClosedSlotRef = useRef<KurisuSpriteSlot>(emotion);
  const emotionMixRef = useRef<number>(1.0);
  const voiceAmpRef = useRef<number>(voiceAmplitude);
  const isSpeakingRef = useRef<boolean>(isSpeaking);
  const visualRef = useRef<VisualSettings>(effectiveVisual);
  const customSpritesRef = useRef<CustomSpriteMap | undefined>(customSprites);
  const mouthOpenStateRef = useRef<boolean>(false);

  voiceAmpRef.current = voiceAmplitude;
  isSpeakingRef.current = isSpeaking;
  visualRef.current = effectiveVisual;
  customSpritesRef.current = customSprites;

  // Trigger smooth emotion crossfade + kinetic acting macro when emotion changes
  useEffect(() => {
    if (emotion !== emotionRef.current) {
      prevClosedSlotRef.current = emotionRef.current;
      emotionRef.current = emotion;
      emotionMixRef.current = 0;
      simulatorRef.current?.setEmotion(emotion, visualRef.current.live2dMotionActing);
    }
  }, [emotion]);

  // Load anatomical rigAnchors from manifest.json once
  useEffect(() => {
    let active = true;
    void loadKurisuRigAnchors().then((loaded) => {
      if (active) {
        anchorsRef.current = loaded;
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Preload static sprites when in classic static-sprite mode
  useEffect(() => {
    if (!isStaticMode) return;
    setFailedSlots({});
    const urls = getAllPreloadSpriteUrls(customSprites);
    const images: HTMLImageElement[] = [];
    for (const url of urls) {
      const img = new Image();
      img.src = url;
      images.push(img);
    }
    return () => {
      images.length = 0;
    };
  }, [isStaticMode, customSprites]);

  // Classic static-sprite lip-sync & blink controllers
  useEffect(() => {
    if (!isStaticMode) return;
    if (!isSpeaking) {
      mouthOpenStateRef.current = false;
      setIsMouthOpen(false);
      setMouthStage('closed');
      return;
    }
    const scaled = voiceAmplitude * effectiveVisual.live2dLipSyncSensitivity;
    const nextStage: MouthStage =
      scaled >= 0.22 ? 'open' : scaled >= 0.065 ? 'half' : 'closed';
    const nextOpen = nextStage !== 'closed';
    setMouthStage(nextStage);
    if (nextOpen !== mouthOpenStateRef.current) {
      mouthOpenStateRef.current = nextOpen;
      setIsMouthOpen(nextOpen);
    }
  }, [isStaticMode, isSpeaking, voiceAmplitude, effectiveVisual.live2dLipSyncSensitivity]);

  useEffect(() => {
    if (!isStaticMode) return;
    let blinkTimeout: number;
    let reopenTimeout: number;
    let cancelled = false;

    const scheduleBlink = () => {
      const delay = 2900 + Math.random() * 2900;
      blinkTimeout = window.setTimeout(() => {
        if (cancelled) return;
        setIsBlinking(true);
        reopenTimeout = window.setTimeout(() => {
          if (cancelled) return;
          setIsBlinking(false);
          scheduleBlink();
        }, 140);
      }, delay);
    };

    scheduleBlink();
    return () => {
      cancelled = true;
      window.clearTimeout(blinkTimeout);
      window.clearTimeout(reopenTimeout);
    };
  }, [isStaticMode]);

  // Initialize WebGL 2.5D Live2D Renderer, ResizeObserver, Texture Upload, and 60fps RAF Loop
  useEffect(() => {
    if (!useLiveMesh) return;
    const canvas = canvasRef.current;
    const container = viewportRef.current;
    if (!canvas || !container) return;

    const renderer = new KurisuLive2DRenderer(canvas);
    rendererRef.current = renderer;
    const initialBackend = renderer.getBackend();
    rigBackendRef.current = initialBackend;
    setRigBackend(initialBackend);
    setAllSpritesFailed(false);

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(120, rect.width || 360);
      const h = Math.max(160, rect.height || 480);
      renderer.resize(w, h, window.devicePixelRatio || 1);
    };
    syncSize();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(syncSize);
      resizeObserver.observe(container);
    }
    window.addEventListener('resize', syncSize);

    // Subtle reduced-motion preference check
    const reducedMotionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const rawDt = (now - lastTs) / 1000;
      lastTs = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      const vis = visualRef.current;
      const sim = simulatorRef.current!;
      const reduceMotion = reducedMotionQuery?.matches ?? false;

      const params = sim.step(dt, {
        emotion: emotionRef.current,
        voiceAmplitude: voiceAmpRef.current,
        isSpeaking: isSpeakingRef.current,
        gazeTracking: vis.live2dGazeTracking && !reduceMotion,
        physicsIntensity: reduceMotion ? Math.min(0.25, vis.live2dPhysicsIntensity) : vis.live2dPhysicsIntensity,
        lipSyncSensitivity: vis.live2dLipSyncSensitivity,
        motionActing: vis.live2dMotionActing && !reduceMotion,
      });

      // Advance emotion transition crossfade smoothly (~170ms)
      if (emotionMixRef.current < 1.0) {
        emotionMixRef.current = Math.min(1.0, emotionMixRef.current + dt / 0.17);
      }

      const nextMouthOpen = params.mouthStage !== 'closed';
      if (nextMouthOpen !== mouthOpenStateRef.current) {
        mouthOpenStateRef.current = nextMouthOpen;
        setIsMouthOpen(nextMouthOpen);
      }

      const texPlan = resolveLipSyncTextures(
        emotionRef.current,
        params.mouthStage,
        params.mouthBlend,
        customSpritesRef.current,
      );

      renderer.render({
        params,
        anchors: anchorsRef.current,
        closedSlot: texPlan.closedSlot,
        halfSlot: texPlan.halfSlot,
        openSlot: texPlan.openSlot,
        blinkSlot: texPlan.blinkSlot,
        prevClosedSlot: prevClosedSlotRef.current,
        emotionMix: emotionMixRef.current,
        useMouthMaskForHalf: texPlan.useMouthMaskForHalf,
        useMouthMaskForOpen: texPlan.useMouthMaskForOpen,
        useEyeMaskForBlink: texPlan.useEyeMaskForBlink,
      });

      const currentBackend = renderer.getBackend();
      if (currentBackend !== rigBackendRef.current) {
        rigBackendRef.current = currentBackend;
        setRigBackend(currentBackend);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncSize);
      resizeObserver?.disconnect();
      renderer.dispose();
      rendererRef.current = null;
    };
  }, [useLiveMesh]);

  // Upload all 14 Kurisu sprite textures into WebGL/Canvas2D renderer whenever customSprites changes
  useEffect(() => {
    if (!useLiveMesh) return;
    const renderer = rendererRef.current;
    if (!renderer) return;

    let cancelled = false;
    let loadedCount = 0;
    let failedCount = 0;
    const total = KURISU_SPRITE_SLOTS.length;
    setAllSpritesFailed(false);

    const imgs: HTMLImageElement[] = [];
    for (const slot of KURISU_SPRITE_SLOTS) {
      const img = new Image();
      img.decoding = 'async';
      let handled = false;
      const onReady = () => {
        if (cancelled || handled) return;
        handled = true;
        loadedCount++;
        renderer.uploadTexture(slot, img);
        setAllSpritesFailed(false);
      };
      img.onload = onReady;
      img.onerror = () => {
        if (cancelled || handled) return;
        handled = true;
        failedCount++;
        if (failedCount >= total && loadedCount === 0) {
          setAllSpritesFailed(true);
        }
      };
      img.src = getSpriteUrl(slot, customSprites);
      if (img.complete && img.naturalWidth > 0) {
        onReady();
      }
      imgs.push(img);
    }

    return () => {
      cancelled = true;
      imgs.length = 0;
    };
  }, [useLiveMesh, customSprites]);

  // Smooth global pointer gaze tracking across window (with safe decay when leaving window)
  useEffect(() => {
    if (!useLiveMesh || !effectiveVisual.live2dGazeTracking) {
      simulatorRef.current?.clearPointer();
      return;
    }

    const handleWindowMove = (e: PointerEvent) => {
      const el = viewportRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      // Center around Kurisu's head (~30% from top of viewport)
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.34;
      const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / (rect.width * 0.68)));
      const ny = Math.max(-1, Math.min(1, (cy - e.clientY) / (rect.height * 0.58)));
      simulatorRef.current?.setGaze(nx, ny, true);
    };

    const handleWindowLeave = () => {
      simulatorRef.current?.clearPointer();
    };

    window.addEventListener('pointermove', handleWindowMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', handleWindowLeave);
    window.addEventListener('blur', handleWindowLeave);

    return () => {
      window.removeEventListener('pointermove', handleWindowMove);
      document.documentElement.removeEventListener('pointerleave', handleWindowLeave);
      window.removeEventListener('blur', handleWindowLeave);
    };
  }, [useLiveMesh, effectiveVisual.live2dGazeTracking]);

  // Interactive click/poke spring bounce
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!useLiveMesh) return;
    const el = viewportRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const normX = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const normY = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));

    simulatorRef.current?.triggerPoke(normX, normY);

    const rippleId = Date.now();
    setPokeRipple({ id: rippleId, xPct: normX * 100, yPct: normY * 100 });
    window.setTimeout(() => {
      setPokeRipple((curr) => (curr?.id === rippleId ? null : curr));
    }, 460);
  };

  // Classic static sprite fallback resolution
  const allowStaticBlink = emotion === 'neutral' || emotion === 'thinking' || emotion === 'gentle';
  const activeStaticSlot = resolveActiveKurisuSlot(
    emotion,
    isMouthOpen,
    allowStaticBlink && isBlinking,
    customSprites,
    mouthStage,
  );

  const resolvedStaticSrc = useMemo(() => {
    if (!isStaticMode) return '';
    if (!failedSlots[activeStaticSlot]) {
      return getSpriteUrl(activeStaticSlot, customSprites);
    }
    if (!failedSlots[emotion]) {
      return getSpriteUrl(emotion, customSprites);
    }
    if (!failedSlots['neutral']) {
      return getSpriteUrl('neutral', customSprites);
    }
    return '';
  }, [isStaticMode, activeStaticSlot, emotion, failedSlots, customSprites]);

  const glow = EMOTION_GLOW[emotion] ?? EMOTION_GLOW.neutral;
  const ringScale = 1 + voiceAmplitude * 0.16;
  const outerRingScale = 1 + voiceAmplitude * 0.24;

  const dataRigMode = isStaticMode ? 'static-sprite' : rigBackend;
  const rigHudLabel = isStaticMode
    ? 'RIG // STATIC SPRITE'
    : rigBackend === 'webgl-2.5d'
      ? 'RIG // 2.5D LIVE-MESH'
      : 'RIG // 2.5D CANVAS';

  return (
    <div
      ref={viewportRef}
      onPointerDown={handleStagePointerDown}
      className="relative flex flex-1 min-h-[240px] w-full items-end justify-center overflow-hidden select-none"
      data-testid="kurisu-viewport"
      data-emotion={emotion}
      data-mouth-open={isMouthOpen ? 'true' : 'false'}
      data-rig-mode={dataRigMode}
    >
      {/* Emotion-reactive ambient radial aura */}
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-500"
        style={{
          background: `radial-gradient(ellipse 68% 60% at 50% 44%, ${glow.primary} 0%, ${glow.secondary} 45%, transparent 78%)`,
          opacity: isSpeaking ? 0.95 + voiceAmplitude * 0.2 : 0.72,
        }}
      />

      {/* Signature Audio-Reactive Concentric Neural Voice Halo */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div
          className="relative flex h-[280px] w-[280px] items-center justify-center sm:h-[330px] sm:w-[330px]"
          style={{
            transform: `translateY(-8%) scale(${ringScale.toFixed(3)})`,
            transition: 'transform 70ms ease-out',
          }}
        >
          {/* Outer audio-reactive pulse halo */}
          <div
            className="absolute inset-0 rounded-full border border-[rgba(232,168,56,0.22)]"
            style={{
              transform: `scale(${outerRingScale.toFixed(3)})`,
              boxShadow: isSpeaking
                ? `0 0 ${Math.round(16 + voiceAmplitude * 32)}px rgba(232, 168, 56, ${0.22 + voiceAmplitude * 0.45})`
                : '0 0 12px rgba(232, 168, 56, 0.1)',
              transition: 'transform 65ms ease-out, box-shadow 80ms ease-out',
            }}
          />

          {/* SVG Precision Tech Mandala */}
          <svg
            viewBox="0 0 320 320"
            className="h-full w-full opacity-75 animate-spin-slow-cw"
            aria-hidden="true"
          >
            <circle
              cx="160"
              cy="160"
              r="148"
              fill="none"
              stroke="rgba(232,168,56,0.28)"
              strokeWidth="1"
              strokeDasharray="10 6 2 6"
            />
            <circle
              cx="160"
              cy="160"
              r="128"
              fill="none"
              stroke={isThinking ? 'rgba(54,179,143,0.48)' : 'rgba(184,41,47,0.46)'}
              strokeWidth="1.5"
              strokeDasharray="48 16 8 16"
            />
            <circle
              cx="160"
              cy="160"
              r="104"
              fill="none"
              stroke="rgba(244,204,122,0.22)"
              strokeWidth="0.9"
              strokeDasharray="3 5"
            />
          </svg>

          {/* Counter-rotating inner crimson ring */}
          <div className="absolute inset-10 rounded-full border border-dashed border-[rgba(184,41,47,0.34)] animate-spin-slow-ccw" />
        </div>
      </div>

      {/* Subtle neural coordinates & Live2D rig readout watermark in corners */}
      <div className="pointer-events-none absolute top-2 left-3 z-20 font-mono text-[9px] tracking-[0.18em] text-[#9E9288]/80">
        <div>NODE // [紅莉栖]</div>
        <div>
          SYNC //{' '}
          {isSpeaking
            ? `ACTIVE ${(voiceAmplitude * 100).toFixed(0)}%`
            : isThinking
              ? 'COMPUTING'
              : 'STANDBY'}
        </div>
        <div className="text-[#36B38F]/85" data-testid="kurisu-rig-hud">
          {rigHudLabel}
        </div>
      </div>
      <div className="pointer-events-none absolute top-2 right-3 z-20 text-right font-mono text-[9px] tracking-[0.18em] text-[#9E9288]/80">
        <div>MEM.2010.07</div>
        <div className="text-[#E8A838]/85">{emotion.toUpperCase()}</div>
      </div>

      {/* External Live2D (.model3.json) honest status banner when in external mode */}
      {isExternalMode && (
        <div
          data-testid="external-live2d-banner"
          className="pointer-events-none absolute bottom-3 left-3 z-30 max-w-[85%] rounded-sm border border-[rgba(232,168,56,0.38)] bg-[#110a09]/88 px-2.5 py-1 font-mono text-[9px] tracking-wider text-[#F4CC7A] backdrop-blur-sm"
        >
          {effectiveVisual.live2dExternalModelPath
            ? `EXT LIVE2D // ${effectiveVisual.live2dExternalModelName || 'model3.json'} · 2.5D MESH PROXY ACTIVE`
            : 'EXT LIVE2D // NO .model3.json SELECTED · 2.5D MESH FALLBACK'}
        </div>
      )}

      {/* Makise Kurisu Stage: WebGL 2.5D Live2D Mesh Canvas OR Classic Sprite */}
      <div className="relative z-10 flex h-full w-full items-end justify-center">
        {useLiveMesh ? (
          !allSpritesFailed ? (
            <canvas
              ref={canvasRef}
              data-testid="kurisu-live2d-canvas"
              aria-label="Makise Kurisu 2.5D Live2D Stage"
              className="amadeus-live2d-canvas h-full w-full cursor-pointer"
            />
          ) : (
            <div className="mb-10 flex flex-col items-center justify-center gap-3 text-center">
              <img
                src={AMADEUS_CREST_URL}
                alt="Amadeus Hologram"
                className="h-36 w-36 object-contain opacity-90 drop-shadow-[0_0_24px_rgba(232,168,56,0.5)]"
              />
              <span className="font-display text-xs tracking-[0.26em] text-[#F4CC7A]">
                [紅莉栖] NEURAL PROJECTION
              </span>
            </div>
          )
        ) : resolvedStaticSrc ? (
          <img
            src={resolvedStaticSrc}
            alt="Makise Kurisu"
            data-testid="kurisu-sprite-img"
            onError={() => {
              setFailedSlots((prev) => ({ ...prev, [activeStaticSlot]: true }));
            }}
            className="animate-kurisu-breathe max-h-[97%] w-auto max-w-[92%] object-contain object-bottom drop-shadow-[0_14px_28px_rgba(0,0,0,0.75)]"
          />
        ) : (
          <div className="mb-10 flex flex-col items-center justify-center gap-3 text-center">
            <img
              src={AMADEUS_CREST_URL}
              alt="Amadeus Hologram"
              className="h-36 w-36 object-contain opacity-90 drop-shadow-[0_0_24px_rgba(232,168,56,0.5)]"
            />
            <span className="font-display text-xs tracking-[0.26em] text-[#F4CC7A]">
              [紅莉栖] NEURAL PROJECTION
            </span>
          </div>
        )}
      </div>

      {/* Interactive poke neural pulse ring */}
      {pokeRipple && (
        <div
          key={pokeRipple.id}
          className="amadeus-poke-ripple pointer-events-none absolute z-20 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#F4CC7A]/75"
          style={{ left: `${pokeRipple.xPct}%`, top: `${pokeRipple.yPct}%` }}
        />
      )}

      {/* Bottom dark vignette feathering cleanly into SubtitlePanel */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-16 bg-gradient-to-t from-[#090707] via-[#090707]/65 to-transparent" />

      {/* Toggleable CRT Scanlines */}
      {crtScanlines && (
        <div className="amadeus-crt-scanlines absolute inset-0 z-30 opacity-45" />
      )}
    </div>
  );
};
