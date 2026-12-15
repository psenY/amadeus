import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  AmadeusStore,
  DEFAULT_SETTINGS,
  inspectLive2DModelFile,
  mergeSettings,
} from '../electron/store';
import {
  BREATH_PERIOD_SEC,
  DEFAULT_RIG_ANCHORS,
  EMOTION_ACTING_PROFILES,
  KurisuRigSimulator,
  deformMeshVertex,
  resolveMouthStageAndBlend,
  type Live2DParams,
} from '../src/live2d/rigMath';
import {
  KURISU_EMOTIONS,
  KURISU_SPRITE_SLOTS,
  type KurisuEmotion,
  type KurisuRigAnchors,
} from '../src/types/amadeus';
import { isValidRigAnchors, resolveLipSyncTextures } from '../src/utils/assets';

function createDeterministicRng(seed = 0.42): () => number {
  let state = Math.floor(seed * 2147483647) || 123456;
  return () => {
    state = (state * 48271) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

function createNeutralParams(overrides: Partial<Live2DParams> = {}): Live2DParams {
  return {
    angleX: 0,
    angleY: 0,
    angleZ: 0,
    bodyAngleX: 0,
    breath: 0,
    eyeOpen: 1,
    mouthOpenY: 0,
    mouthStage: 'closed',
    mouthBlend: 0,
    hairSwayX: 0,
    hairSwayY: 0,
    recoilY: 0,
    scale: 1,
    ...overrides,
  };
}

function readPngDimensions(filePath: string): { width: number; height: number } {
  const buf = fs.readFileSync(filePath);
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  expect(buf.subarray(0, 8).equals(pngMagic), `${path.basename(filePath)} must be a valid PNG`).toBe(
    true,
  );
  expect(buf.subarray(12, 16).toString('ascii')).toBe('IHDR');
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

describe('Lightweight 2.5D Live2D Rig Engine (src/live2d/rigMath.ts)', () => {
  it('converges springs smoothly toward cursor gaze targets and stays stable under frame drops', () => {
    const sim = new KurisuRigSimulator({ rng: createDeterministicRng(0.31) });
    sim.setGaze(1.0, 0.75, true);

    let params = sim.getParams();
    for (let i = 0; i < 180; i++) {
      params = sim.step(1 / 60, {
        gazeTracking: true,
        physicsIntensity: 1.0,
        motionActing: false,
      });
      expect(Number.isFinite(params.angleX)).toBe(true);
      expect(Number.isFinite(params.angleY)).toBe(true);
      expect(Number.isFinite(params.angleZ)).toBe(true);
      expect(Number.isFinite(params.bodyAngleX)).toBe(true);
    }

    // Target: angleX ~ +16 deg, angleY ~ +9 deg, bodyAngleX ~ +4.2 deg
    expect(params.angleX).toBeGreaterThan(14.5);
    expect(params.angleX).toBeLessThanOrEqual(18);
    expect(params.angleY).toBeGreaterThan(7.5);
    expect(params.angleY).toBeLessThanOrEqual(12);
    expect(params.bodyAngleX).toBeGreaterThan(3.5);

    // Reverse gaze to negative quadrant
    sim.setGaze(-1.0, -0.8, true);
    for (let i = 0; i < 180; i++) {
      params = sim.step(1 / 60, { gazeTracking: true, physicsIntensity: 1.0, motionActing: false });
    }
    expect(params.angleX).toBeLessThan(-14.5);
    expect(params.angleY).toBeLessThan(-7.5);
    expect(params.bodyAngleX).toBeLessThan(-3.5);

    // Huge dt frame-drop spike remains finite and clamped
    const afterSpike = sim.step(2.5, { gazeTracking: true, physicsIntensity: 1.5 });
    for (const val of [
      afterSpike.angleX,
      afterSpike.angleY,
      afterSpike.angleZ,
      afterSpike.hairSwayX,
      afterSpike.hairSwayY,
      afterSpike.recoilY,
      afterSpike.scale,
    ]) {
      expect(Number.isFinite(val)).toBe(true);
    }

    // Disabling gazeTracking returns head near center (idle drift range only)
    for (let i = 0; i < 240; i++) {
      params = sim.step(1 / 60, { gazeTracking: false, physicsIntensity: 1.0, motionActing: false });
    }
    expect(Math.abs(params.angleX)).toBeLessThan(6.5);
    expect(Math.abs(params.angleY)).toBeLessThan(5.0);
  });

  it('produces an organic 4.2s breathing cycle and disables breathing when physicsIntensity is 0', () => {
    const sim = new KurisuRigSimulator({ rng: createDeterministicRng(0.5) });
    const dt = 1 / 60;
    const samples: Array<{ t: number; breath: number }> = [];

    for (let i = 1; i <= Math.round(BREATH_PERIOD_SEC * 60); i++) {
      const p = sim.step(dt, { physicsIntensity: 1.0, gazeTracking: false, motionActing: false });
      samples.push({ t: i * dt, breath: p.breath });
      expect(p.breath).toBeGreaterThanOrEqual(0);
      expect(p.breath).toBeLessThanOrEqual(1);
    }

    const startBreath = samples[0].breath;
    const midBreath = samples[Math.floor(samples.length / 2)].breath;
    const endBreath = samples[samples.length - 1].breath;

    expect(startBreath).toBeLessThan(0.02);
    expect(midBreath).toBeGreaterThan(0.98);
    expect(endBreath).toBeLessThan(0.02);

    // Zero physics intensity zeroes breath cleanly
    const flat = sim.step(dt, { physicsIntensity: 0 });
    expect(flat.breath).toBe(0);
  });

  it('exhibits secondary pendulum hair sway inertia opposing sudden head turns', () => {
    const sim = new KurisuRigSimulator({ rng: createDeterministicRng(0.22) });

    // Settle on far left gaze
    sim.setGaze(-1, 0, true);
    for (let i = 0; i < 150; i++) {
      sim.step(1 / 60, { gazeTracking: true, physicsIntensity: 1.0, motionActing: false });
    }

    // Abruptly snap gaze to far right -> positive head velocity should drive negative hair lag first
    sim.setGaze(1, 0, true);
    let minHairSwayX = Infinity;
    let peakSpeedSeen = false;
    let prevAngleX = sim.getParams().angleX;

    for (let i = 0; i < 45; i++) {
      const p = sim.step(1 / 60, { gazeTracking: true, physicsIntensity: 1.0, motionActing: false });
      if (p.angleX - prevAngleX > 0.3) {
        peakSpeedSeen = true;
      }
      prevAngleX = p.angleX;
      if (p.hairSwayX < minHairSwayX) {
        minHairSwayX = p.hairSwayX;
      }
    }

    expect(peakSpeedSeen).toBe(true);
    expect(minHairSwayX).toBeLessThan(-0.2);

    // Eventually settles smoothly without diverging
    let finalParams = sim.getParams();
    for (let i = 0; i < 240; i++) {
      finalParams = sim.step(1 / 60, {
        gazeTracking: true,
        physicsIntensity: 1.0,
        motionActing: false,
      });
    }
    expect(Math.abs(finalParams.hairSwayX)).toBeLessThan(0.45);
  });

  it('supports all 8 emotional kinetic acting profiles with distinct physical performance', () => {
    expect(Object.keys(EMOTION_ACTING_PROFILES).sort()).toEqual([...KURISU_EMOTIONS].sort());

    const results: Record<
      KurisuEmotion,
      { peakAbsX: number; peakAbsY: number; minRecoil: number; maxScale: number; settled: Live2DParams }
    > = {} as never;

    for (const emo of KURISU_EMOTIONS) {
      const sim = new KurisuRigSimulator({
        rng: createDeterministicRng(0.17),
        initialEmotion: emo === 'neutral' ? 'happy' : 'neutral',
      });
      // Settle briefly before switching
      for (let i = 0; i < 30; i++) {
        sim.step(1 / 60, { gazeTracking: false, physicsIntensity: 1.0, motionActing: true });
      }
      sim.setEmotion(emo, true);

      let peakAbsX = 0;
      let peakAbsY = 0;
      let minRecoil = Infinity;
      let maxScale = 0;
      let last = sim.getParams();

      for (let i = 0; i < 150; i++) {
        last = sim.step(1 / 60, {
          gazeTracking: false,
          physicsIntensity: 1.0,
          motionActing: true,
        });
        peakAbsX = Math.max(peakAbsX, Math.abs(last.angleX));
        peakAbsY = Math.max(peakAbsY, Math.abs(last.angleY));
        minRecoil = Math.min(minRecoil, last.recoilY);
        maxScale = Math.max(maxScale, last.scale);
      }

      expect(sim.getEmotion()).toBe(emo);
      results[emo] = { peakAbsX, peakAbsY, minRecoil, maxScale, settled: last };
    }

    // Tsundere: shy head turn away (negative X) + positive tilt Z
    expect(results.tsundere.settled.angleX).toBeLessThan(-4.5);
    expect(results.tsundere.settled.angleZ).toBeGreaterThan(2.5);

    // Annoyed: sharp lean-in (scale > 1.02) + brisk head-shake excursion
    expect(results.annoyed.maxScale).toBeGreaterThan(1.02);
    expect(results.annoyed.peakAbsX).toBeGreaterThan(3.5);

    // Surprised: upward recoil impulse & lean-in widen
    expect(results.surprised.minRecoil).toBeLessThan(-0.08);
    expect(results.surprised.maxScale).toBeGreaterThan(1.025);

    // Thinking: contemplative upward gaze & head tilt
    expect(results.thinking.settled.angleY).toBeGreaterThan(2.5);
    expect(results.thinking.settled.angleZ).toBeGreaterThan(3.0);

    // Happy & gentle: warm soft nod excursion + slight buoyant scale
    expect(results.happy.peakAbsY).toBeGreaterThan(2.0);
    expect(results.gentle.peakAbsY).toBeGreaterThan(1.5);
    expect(results.gentle.settled.angleZ).toBeGreaterThan(1.5);

    // Serious: calm slightly lowered head pitch
    expect(results.serious.settled.angleY).toBeLessThan(-1.5);

    // Disabling motionActing suppresses emotion pose offset
    const noActingSim = new KurisuRigSimulator({ rng: createDeterministicRng(0.5) });
    noActingSim.setEmotion('tsundere', false);
    let p = noActingSim.getParams();
    for (let i = 0; i < 90; i++) {
      p = noActingSim.step(1 / 60, {
        gazeTracking: false,
        physicsIntensity: 1.0,
        motionActing: false,
      });
    }
    expect(Math.abs(p.angleX)).toBeLessThan(4.0);
  });

  it('decays click-poke impulse cleanly back to rest and triggers reactive face blink', () => {
    const sim = new KurisuRigSimulator({ rng: createDeterministicRng(0.45) });

    // Poke left cheek / upper portrait
    sim.triggerPoke(0.25, 0.3);

    let peakAngleX = 0;
    let peakRecoil = 0;
    let peakHairX = 0;
    let sawBlinkDip = false;

    for (let i = 0; i < 45; i++) {
      const p = sim.step(1 / 60, { gazeTracking: false, physicsIntensity: 1.0, motionActing: false });
      peakAngleX = Math.max(peakAngleX, Math.abs(p.angleX));
      peakRecoil = Math.max(peakRecoil, Math.abs(p.recoilY));
      peakHairX = Math.max(peakHairX, Math.abs(p.hairSwayX));
      if (p.eyeOpen < 0.5) sawBlinkDip = true;
    }

    expect(peakAngleX).toBeGreaterThan(2.5);
    expect(peakRecoil).toBeGreaterThan(0.08);
    expect(peakHairX).toBeGreaterThan(0.25);
    expect(sawBlinkDip).toBe(true);

    // Let impulse decay over 2.5 seconds
    let settled = sim.getParams();
    for (let i = 0; i < 150; i++) {
      settled = sim.step(1 / 60, {
        gazeTracking: false,
        physicsIntensity: 1.0,
        motionActing: false,
      });
    }
    expect(Math.abs(settled.recoilY)).toBeLessThan(0.03);
    expect(Math.abs(settled.scale - 1.0)).toBeLessThan(0.02);
    expect(settled.eyeOpen).toBeGreaterThan(0.8);
  });

  it('smoothly envelopes 3-stage lip-sync (closed -> half -> open -> closed) and natural blinks', () => {
    // Direct bucket mapping check
    expect(resolveMouthStageAndBlend(0.0).stage).toBe('closed');
    expect(resolveMouthStageAndBlend(0.3).stage).toBe('half');
    expect(resolveMouthStageAndBlend(0.85).stage).toBe('open');

    const sim = new KurisuRigSimulator({ rng: createDeterministicRng(0.12) });
    const stagesObserved: string[] = [];

    // Ramp up voice amplitude -> must pass through closed -> half -> open smoothly
    for (let i = 0; i < 25; i++) {
      const p = sim.step(1 / 60, {
        isSpeaking: true,
        voiceAmplitude: 0.72,
        lipSyncSensitivity: 1.0,
      });
      stagesObserved.push(p.mouthStage);
      expect(p.mouthOpenY).toBeGreaterThanOrEqual(0);
      expect(p.mouthOpenY).toBeLessThanOrEqual(1);
      expect(p.mouthBlend).toBeGreaterThanOrEqual(0);
      expect(p.mouthBlend).toBeLessThanOrEqual(1);
    }

    expect(stagesObserved).toContain('half');
    expect(stagesObserved).toContain('open');
    expect(sim.getParams().mouthStage).toBe('open');
    expect(sim.getParams().mouthOpenY).toBeGreaterThan(0.8);

    // Release back to silence -> smoothly steps down through half -> closed (no single-frame snap)
    const releaseStages: string[] = [];
    for (let i = 0; i < 35; i++) {
      const p = sim.step(1 / 60, { isSpeaking: false, voiceAmplitude: 0 });
      releaseStages.push(p.mouthStage);
    }
    expect(releaseStages).toContain('half');
    expect(releaseStages[releaseStages.length - 1]).toBe('closed');
    expect(sim.getParams().mouthOpenY).toBeLessThan(0.05);

    // Lip-sync texture resolution plan check (neutral vs emotion masking)
    const neutralPlan = resolveLipSyncTextures('neutral', 'half', 0.5);
    expect(neutralPlan.halfSlot).toBe('neutral_half');
    expect(neutralPlan.openSlot).toBe('neutral_open');
    expect(neutralPlan.useMouthMaskForHalf).toBe(false);
    expect(neutralPlan.useMouthMaskForOpen).toBe(false);

    const tsunderePlan = resolveLipSyncTextures('tsundere', 'open', 0.8);
    expect(tsunderePlan.closedSlot).toBe('tsundere');
    expect(tsunderePlan.halfSlot).toBe('neutral_half');
    expect(tsunderePlan.openSlot).toBe('tsundere_open');
    expect(tsunderePlan.useMouthMaskForHalf).toBe(true);
    expect(tsunderePlan.useMouthMaskForOpen).toBe(false);
    expect(tsunderePlan.useEyeMaskForBlink).toBe(true);

    const thinkingPlan = resolveLipSyncTextures('thinking', 'open', 0.7);
    expect(thinkingPlan.openSlot).toBe('neutral_open');
    expect(thinkingPlan.useMouthMaskForOpen).toBe(true);

    // Natural blink occurs autonomously within 6.5 seconds
    let sawFullClosed = false;
    let sawReopenAfterBlink = false;
    for (let i = 0; i < 420; i++) {
      const p = sim.step(1 / 60, { isSpeaking: false, voiceAmplitude: 0 });
      if (p.eyeOpen === 0) sawFullClosed = true;
      if (sawFullClosed && p.eyeOpen > 0.95) {
        sawReopenAfterBlink = true;
        break;
      }
    }
    expect(sawFullClosed).toBe(true);
    expect(sawReopenAfterBlink).toBe(true);
  });

  it('satisfies deformMeshVertex anatomical invariance, parallax, hair protection, and bounds', () => {
    const anchors = DEFAULT_RIG_ANCHORS;
    const neutral = createNeutralParams();

    // 1. Exact identity under neutral zeroed params
    for (let r = 0; r <= 8; r++) {
      for (let c = 0; c <= 8; c++) {
        const u = c / 8;
        const v = r / 8;
        const out = deformMeshVertex(u, v, neutral, anchors);
        expect(out.x).toBeCloseTo(u, 6);
        expect(out.y).toBeCloseTo(v, 6);
      }
    }

    // 2. Strict bottom-edge pinning (v = 1.0 -> y === 1.0) under extreme motions
    const extreme = createNeutralParams({
      angleX: 16,
      angleY: -12,
      angleZ: 8,
      bodyAngleX: 6,
      breath: 1,
      eyeOpen: 0,
      mouthOpenY: 1,
      hairSwayX: 1.2,
      hairSwayY: -0.9,
      recoilY: 0.9,
      scale: 1.04,
    });
    for (let c = 0; c <= 10; c++) {
      const u = c / 10;
      const bottom = deformMeshVertex(u, 1.0, extreme, anchors);
      expect(bottom.y).toBe(1.0);
      expect(Number.isFinite(bottom.x)).toBe(true);
    }

    // 3. 2.5D Face Perspective Parallax: inner face shifts strictly more than outer hair silhouette on yaw
    const yawRight = createNeutralParams({ angleX: 16 });
    const facePt = deformMeshVertex(anchors.faceCenter.x, anchors.faceCenter.y, yawRight, anchors);
    const outerHairPt = deformMeshVertex(anchors.hairBounds.rightX, anchors.faceCenter.y, yawRight, anchors);
    const faceShiftX = facePt.x - anchors.faceCenter.x;
    const silShiftX = outerHairPt.x - anchors.hairBounds.rightX;
    expect(faceShiftX).toBeGreaterThan(0.015);
    expect(faceShiftX).toBeGreaterThan(silShiftX * 1.5);

    // 4. Secondary Hair Sway protects face core while swaying outer hanging curtains
    const hairRight = createNeutralParams({ hairSwayX: 1.0, hairSwayY: 0.4 });
    const faceUnderHair = deformMeshVertex(anchors.faceCenter.x, anchors.faceCenter.y, hairRight, anchors);
    const curtainPt = deformMeshVertex(
      anchors.hairBounds.leftX + 0.08,
      (anchors.faceCenter.y + anchors.hairBounds.bottomY) * 0.5,
      hairRight,
      anchors,
    );
    const faceHairDisp = Math.abs(faceUnderHair.x - anchors.faceCenter.x);
    const curtainDisp = Math.abs(curtainPt.x - (anchors.hairBounds.leftX + 0.08));
    expect(faceHairDisp).toBeLessThan(0.002);
    expect(curtainDisp).toBeGreaterThan(0.008);

    // 5. Jaw articulation lowers chin smoothly when mouthOpenY = 1
    const mouthOpen = createNeutralParams({ mouthOpenY: 1.0 });
    const chinV = anchors.mouthCenter.y + 0.02;
    const chinDeformed = deformMeshVertex(anchors.mouthCenter.x, chinV, mouthOpen, anchors);
    expect(chinDeformed.y).toBeGreaterThan(chinV + 0.004);

    // 6. Eyelid micro-squash pulls upper lid downward when eyeOpen = 0
    const blinkClosed = createNeutralParams({ eyeOpen: 0 });
    const upperLidV = anchors.eyeBandY.top;
    const upperLidDeformed = deformMeshVertex(anchors.faceCenter.x, upperLidV, blinkClosed, anchors);
    expect(upperLidDeformed.y).toBeGreaterThan(upperLidV);

    // 7. Full grid under extreme params stays finite and within safe NDC-friendly margin [-0.25, 1.25]
    for (let r = 0; r <= 16; r++) {
      for (let c = 0; c <= 16; c++) {
        const pt = deformMeshVertex(c / 16, r / 16, extreme, anchors);
        expect(Number.isFinite(pt.x)).toBe(true);
        expect(Number.isFinite(pt.y)).toBe(true);
        expect(pt.x).toBeGreaterThan(-0.25);
        expect(pt.x).toBeLessThan(1.25);
        expect(pt.y).toBeGreaterThan(-0.25);
        expect(pt.y).toBeLessThan(1.25);
      }
    }
  });
});

describe('VisualSettings Backward Compatibility & External Live2D Inspector (electron/store.ts)', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'amadeus-live2d-test-'));
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('provides expected Live2D defaults and upgrades legacy settings.json without visual key cleanly', () => {
    expect(DEFAULT_SETTINGS.visual).toEqual({
      renderMode: 'live2d-lite',
      live2dGazeTracking: true,
      live2dPhysicsIntensity: 1.0,
      live2dLipSyncSensitivity: 1.0,
      live2dMotionActing: true,
      live2dExternalModelPath: '',
      live2dExternalModelName: '',
    });

    // Write a legacy settings.json lacking the `visual` field entirely
    const legacySettings = {
      inputLang: 'en-US',
      outputLang: 'ja-JP',
      dualSubtitles: false,
      voiceLang: 'en-US', // must still be forced back to ja-JP
      llm: {
        provider: 'demo',
        baseUrl: 'amadeus://offline-demo',
        apiKey: '',
        model: 'amadeus-kurisu-v1.048596',
      },
    };
    fs.writeFileSync(path.join(tempDir, 'settings.json'), JSON.stringify(legacySettings), 'utf8');

    const store = new AmadeusStore(tempDir);
    const loaded = store.getSettings();
    expect(loaded.outputLang).toBe('ja-JP');
    expect(loaded.voiceLang).toBe('ja-JP');
    expect(loaded.tts.voiceLang).toBe('ja-JP');
    expect(loaded.visual).toEqual(DEFAULT_SETTINGS.visual);

    // Clamping & validation on bad patch inputs
    const patched = mergeSettings(loaded, {
      visual: {
        renderMode: 'invalid-mode' as unknown as 'live2d-lite',
        live2dPhysicsIntensity: 99,
        live2dLipSyncSensitivity: 0.01,
        live2dGazeTracking: false,
        live2dExternalModelName: '  Kurisu Cubism 4  ',
      },
    });
    expect(patched.visual.renderMode).toBe('live2d-lite');
    expect(patched.visual.live2dPhysicsIntensity).toBe(1.5);
    expect(patched.visual.live2dLipSyncSensitivity).toBe(0.5);
    expect(patched.visual.live2dGazeTracking).toBe(false);
    expect(patched.visual.live2dExternalModelName).toBe('Kurisu Cubism 4');

    // Negative / NaN clamping
    const clampedLow = mergeSettings(patched, {
      visual: {
        renderMode: 'static-sprite',
        live2dPhysicsIntensity: -5,
        live2dLipSyncSensitivity: Number.NaN,
      },
    });
    expect(clampedLow.visual.renderMode).toBe('static-sprite');
    expect(clampedLow.visual.live2dPhysicsIntensity).toBe(0);
    expect(clampedLow.visual.live2dLipSyncSensitivity).toBe(0.5);
  });

  it('validates valid Cubism 3/4 (.model3.json) & Cubism 2 (.model.json) fixtures and rejects invalid ones', () => {
    // 1. Valid Cubism 3/4 fixture
    const model3Dir = path.join(tempDir, 'kurisu_c4');
    fs.mkdirSync(path.join(model3Dir, 'textures'), { recursive: true });
    fs.writeFileSync(path.join(model3Dir, 'kurisu.moc3'), Buffer.from('MOC3_DUMMY'));
    fs.writeFileSync(path.join(model3Dir, 'textures', 'tex_00.png'), Buffer.from('PNG_DUMMY'));
    fs.writeFileSync(path.join(model3Dir, 'textures', 'tex_01.png'), Buffer.from('PNG_DUMMY'));

    const model3Path = path.join(model3Dir, 'kurisu_s0.model3.json');
    fs.writeFileSync(
      model3Path,
      JSON.stringify({
        Version: 3,
        Name: 'Makise Kurisu SG0',
        FileReferences: {
          Moc: 'kurisu.moc3',
          Textures: ['textures/tex_00.png', 'textures/tex_01.png'],
          Expressions: [{ Name: 'happy', File: 'exp/happy.exp3.json' }, { Name: 'tsundere', File: 'exp/tsun.exp3.json' }],
          Motions: {
            Idle: [{ File: 'motions/idle.motion3.json' }],
            TapBody: [{ File: 'motions/tap.motion3.json' }],
          },
        },
      }),
      'utf8',
    );

    const validC3 = inspectLive2DModelFile(model3Path);
    expect(validC3).toEqual({
      ok: true,
      modelPath: path.resolve(model3Path),
      modelName: 'Makise Kurisu SG0',
      version: 3,
      mocFile: 'kurisu.moc3',
      textureCount: 2,
      expressionCount: 2,
      motionGroupCount: 2,
    });

    // 2. Valid Cubism 2 fixture
    const model2Dir = path.join(tempDir, 'kurisu_c2');
    fs.mkdirSync(model2Dir, { recursive: true });
    fs.writeFileSync(path.join(model2Dir, 'kurisu.moc'), Buffer.from('MOC2_DUMMY'));
    fs.writeFileSync(path.join(model2Dir, 'texture_00.png'), Buffer.from('PNG_DUMMY'));

    const model2Path = path.join(model2Dir, 'kurisu_legacy.model.json');
    fs.writeFileSync(
      model2Path,
      JSON.stringify({
        version: 2,
        model: 'kurisu.moc',
        textures: ['texture_00.png'],
        expressions: [{ name: 'neutral', file: 'n.exp.json' }],
        motions: { idle: [{ file: 'idle.mtn' }] },
      }),
      'utf8',
    );

    const validC2 = inspectLive2DModelFile(model2Path);
    expect(validC2.ok).toBe(true);
    expect(validC2.modelName).toBe('kurisu_legacy');
    expect(validC2.version).toBe(2);
    expect(validC2.mocFile).toBe('kurisu.moc');
    expect(validC2.textureCount).toBe(1);
    expect(validC2.expressionCount).toBe(1);
    expect(validC2.motionGroupCount).toBe(1);

    // 3. Invalid fixtures
    expect(inspectLive2DModelFile('').ok).toBe(false);
    expect(inspectLive2DModelFile(path.join(tempDir, 'does_not_exist.model3.json')).ok).toBe(false);
    expect(inspectLive2DModelFile(path.join(model3Dir, 'kurisu.moc3')).ok).toBe(false);

    // Malformed JSON
    const badJsonPath = path.join(tempDir, 'broken.model3.json');
    fs.writeFileSync(badJsonPath, '{ not valid json', 'utf8');
    expect(inspectLive2DModelFile(badJsonPath).ok).toBe(false);

    // Missing moc3 file on disk
    const missingMocPath = path.join(model3Dir, 'missing_moc.model3.json');
    fs.writeFileSync(
      missingMocPath,
      JSON.stringify({
        Version: 3,
        FileReferences: { Moc: 'ghost.moc3', Textures: ['textures/tex_00.png'] },
      }),
      'utf8',
    );
    const missingMocRes = inspectLive2DModelFile(missingMocPath);
    expect(missingMocRes.ok).toBe(false);
    expect(missingMocRes.error).toMatch(/not found/i);

    // Missing texture file on disk
    const missingTexPath = path.join(model3Dir, 'missing_tex.model3.json');
    fs.writeFileSync(
      missingTexPath,
      JSON.stringify({
        Version: 3,
        FileReferences: { Moc: 'kurisu.moc3', Textures: ['textures/missing.png'] },
      }),
      'utf8',
    );
    const missingTexRes = inspectLive2DModelFile(missingTexPath);
    expect(missingTexRes.ok).toBe(false);
    expect(missingTexRes.error).toMatch(/texture not found/i);

    // Path traversal attack on Moc reference
    const traversalPath = path.join(model3Dir, 'traversal.model3.json');
    fs.writeFileSync(
      traversalPath,
      JSON.stringify({
        Version: 3,
        FileReferences: { Moc: '../outside.moc3', Textures: ['textures/tex_00.png'] },
      }),
      'utf8',
    );
    const traversalRes = inspectLive2DModelFile(traversalPath);
    expect(traversalRes.ok).toBe(false);
    expect(traversalRes.error).toMatch(/stay within the model directory/i);

    // Unrecognized schema
    const badSchemaPath = path.join(tempDir, 'empty_obj.model3.json');
    fs.writeFileSync(badSchemaPath, JSON.stringify({ hello: 'world' }), 'utf8');
    expect(inspectLive2DModelFile(badSchemaPath).ok).toBe(false);
  });
});

describe('Kurisu Sprite Manifest & 14-Frame Asset Integrity (public/assets/kurisu/manifest.json)', () => {
  const kurisuDir = path.resolve(__dirname, '../public/assets/kurisu');
  const manifestPath = path.join(kurisuDir, 'manifest.json');

  it('contains all 14 valid 768x1024 PNG sprites (including neutral_half.png) and normalized rigAnchors', () => {
    expect(fs.existsSync(manifestPath)).toBe(true);
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
      dimensions?: { width: number; height: number };
      halfMouthSprite?: string;
      sprites?: Record<string, string | { file: string; width: number; height: number }>;
      emotions?: string[];
      rigAnchors?: KurisuRigAnchors;
    };

    expect(manifest.dimensions).toEqual({ width: 768, height: 1024 });
    expect(manifest.halfMouthSprite).toBe('neutral_half.png');
    expect(manifest.sprites).toBeTruthy();
    expect(KURISU_SPRITE_SLOTS).toHaveLength(14);
    expect(KURISU_SPRITE_SLOTS).toContain('neutral_half');

    // Every one of the 14 sprite slots must exist in manifest and on disk as a 768x1024 PNG
    for (const slot of KURISU_SPRITE_SLOTS) {
      const entry = manifest.sprites?.[slot];
      const filename = typeof entry === 'string' ? entry : entry?.file;
      expect(filename, `manifest.sprites.${slot} must resolve to ${slot}.png`).toBe(`${slot}.png`);

      if (typeof entry === 'object' && entry !== null) {
        expect(entry.width).toBe(768);
        expect(entry.height).toBe(1024);
      }

      const pngPath = path.join(kurisuDir, filename!);
      expect(fs.existsSync(pngPath), `Missing sprite PNG on disk: ${pngPath}`).toBe(true);
      const stat = fs.statSync(pngPath);
      expect(stat.size).toBeGreaterThan(20_000);

      const dims = readPngDimensions(pngPath);
      expect(dims, `${slot}.png must be 768x1024`).toEqual({ width: 768, height: 1024 });
    }

    // Validate rigAnchors presence, [0..1] range, and anatomical vertical/horizontal ordering
    expect(manifest.rigAnchors).toBeDefined();
    expect(isValidRigAnchors(manifest.rigAnchors)).toBe(true);
    const a = manifest.rigAnchors!;

    expect(a.eyeBandY.top).toBeLessThan(a.eyeBandY.bottom);
    expect(a.eyeBandY.bottom).toBeLessThan(a.mouthCenter.y);
    expect(a.mouthCenter.y).toBeLessThan(a.neckPivot.y);
    expect(a.neckPivot.y).toBeLessThan(a.chestCenter.y);

    expect(a.hairBounds.leftX).toBeLessThan(a.faceCenter.x);
    expect(a.faceCenter.x).toBeLessThan(a.hairBounds.rightX);
    expect(a.hairBounds.topY).toBeLessThan(a.eyeBandY.top);
    expect(a.eyeBandY.bottom).toBeLessThan(a.hairBounds.bottomY);
  });
});
