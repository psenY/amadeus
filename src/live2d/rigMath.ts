import type { KurisuEmotion, KurisuRigAnchors } from '../types/amadeus';

/**
 * Fallback anatomical UV anchors (0..1, x: left->right, y: top->bottom) for the
 * 768x1024 Steins;Gate 0 Makise Kurisu master sprite before manifest.json loads.
 */
export const DEFAULT_RIG_ANCHORS: KurisuRigAnchors = {
  faceCenter: { x: 0.4784, y: 0.3199 },
  eyeBandY: { top: 0.266, bottom: 0.32 },
  mouthCenter: { x: 0.4806, y: 0.3602 },
  neckPivot: { x: 0.4935, y: 0.4102 },
  chestCenter: { x: 0.4775, y: 0.5566 },
  hairBounds: { leftX: 0.325, rightX: 0.878, topY: 0.1338, bottomY: 0.7998 },
};

export type MouthStage = 'closed' | 'half' | 'open';

export interface Live2DParams {
  angleX: number; // Head yaw in degrees (~ -16..+16)
  angleY: number; // Head pitch in degrees (~ -12..+12)
  angleZ: number; // Head roll/tilt in degrees (~ -8..+8)
  bodyAngleX: number; // Torso lean in degrees (~ -6..+6)
  breath: number; // Organic breathing oscillator (0..1)
  eyeOpen: number; // Eyelid openness (1 = open, 0 = closed blink)
  mouthOpenY: number; // Continuous lip-sync envelope (0..1)
  mouthStage: MouthStage; // Discrete 3-stage lip-sync bucket
  mouthBlend: number; // Smooth crossfade factor (0..1) within active stage segment
  hairSwayX: number; // Secondary pendulum horizontal sway (~ -1.2..+1.2)
  hairSwayY: number; // Secondary pendulum vertical bounce (~ -1.0..+1.0)
  recoilY: number; // Vertical kinetic impulse recoil (~ -1.0..+1.0)
  scale: number; // Subtle lean-in / recoil zoom factor (~ 0.97..1.05)
}

export interface EmotionActingProfile {
  baseAngleX: number;
  baseAngleY: number;
  baseAngleZ: number;
  baseBodyX: number;
  baseScale: number;
  impulseAngleXVel: number;
  impulseAngleYVel: number;
  impulseAngleZVel: number;
  impulseRecoilVel: number;
  impulseHairXVel: number;
  impulseHairYVel: number;
  shakeAmp: number;
  shakeFreq: number;
  shakeDuration: number;
  nodAmp: number;
  nodDuration: number;
  widenDuration: number;
}

export const EMOTION_ACTING_PROFILES: Record<KurisuEmotion, EmotionActingProfile> = {
  neutral: {
    baseAngleX: 0,
    baseAngleY: 0,
    baseAngleZ: 0,
    baseBodyX: 0,
    baseScale: 1.0,
    impulseAngleXVel: 0,
    impulseAngleYVel: 0,
    impulseAngleZVel: 0,
    impulseRecoilVel: 0,
    impulseHairXVel: 0,
    impulseHairYVel: 0,
    shakeAmp: 0,
    shakeFreq: 0,
    shakeDuration: 0,
    nodAmp: 0,
    nodDuration: 0,
    widenDuration: 0,
  },
  tsundere: {
    // Shy head turn away + slight tilt + crisp hair bounce
    baseAngleX: -7.6,
    baseAngleY: -1.8,
    baseAngleZ: 5.2,
    baseBodyX: -2.0,
    baseScale: 0.996,
    impulseAngleXVel: -46,
    impulseAngleYVel: -10,
    impulseAngleZVel: 28,
    impulseRecoilVel: -0.22,
    impulseHairXVel: 4.8,
    impulseHairYVel: 1.4,
    shakeAmp: 0,
    shakeFreq: 0,
    shakeDuration: 0,
    nodAmp: 0,
    nodDuration: 0,
    widenDuration: 0,
  },
  annoyed: {
    // Sharp lean-in + brisk double head-shake
    baseAngleX: 1.2,
    baseAngleY: -2.6,
    baseAngleZ: -2.4,
    baseBodyX: 0.6,
    baseScale: 1.028,
    impulseAngleXVel: 18,
    impulseAngleYVel: -18,
    impulseAngleZVel: -16,
    impulseRecoilVel: 0.16,
    impulseHairXVel: -3.2,
    impulseHairYVel: 1.2,
    shakeAmp: 6.2,
    shakeFreq: 19.5,
    shakeDuration: 0.64,
    nodAmp: 0,
    nodDuration: 0,
    widenDuration: 0,
  },
  surprised: {
    // Recoil bounce + brief eye widen
    baseAngleX: 0,
    baseAngleY: 3.4,
    baseAngleZ: -1.6,
    baseBodyX: 0,
    baseScale: 1.032,
    impulseAngleXVel: 0,
    impulseAngleYVel: 34,
    impulseAngleZVel: -14,
    impulseRecoilVel: -2.4,
    impulseHairXVel: 1.8,
    impulseHairYVel: -3.4,
    shakeAmp: 0,
    shakeFreq: 0,
    shakeDuration: 0,
    nodAmp: 0,
    nodDuration: 0,
    widenDuration: 0.65,
  },
  thinking: {
    // Contemplative head tilt + slight upward gaze
    baseAngleX: 3.6,
    baseAngleY: 5.2,
    baseAngleZ: 5.8,
    baseBodyX: 1.2,
    baseScale: 0.995,
    impulseAngleXVel: 14,
    impulseAngleYVel: 18,
    impulseAngleZVel: 22,
    impulseRecoilVel: -0.1,
    impulseHairXVel: -1.6,
    impulseHairYVel: 0.5,
    shakeAmp: 0,
    shakeFreq: 0,
    shakeDuration: 0,
    nodAmp: 0,
    nodDuration: 0,
    widenDuration: 0,
  },
  happy: {
    // Warm soft nod + buoyant lift
    baseAngleX: 1.0,
    baseAngleY: 2.2,
    baseAngleZ: 2.8,
    baseBodyX: 0.9,
    baseScale: 1.012,
    impulseAngleXVel: 8,
    impulseAngleYVel: -24,
    impulseAngleZVel: 14,
    impulseRecoilVel: 0.45,
    impulseHairXVel: 1.4,
    impulseHairYVel: 2.2,
    shakeAmp: 0,
    shakeFreq: 0,
    shakeDuration: 0,
    nodAmp: 4.2,
    nodDuration: 0.58,
    widenDuration: 0,
  },
  gentle: {
    // Warm soft nod + calm tender tilt
    baseAngleX: -1.2,
    baseAngleY: 1.4,
    baseAngleZ: 3.5,
    baseBodyX: 1.0,
    baseScale: 1.014,
    impulseAngleXVel: -6,
    impulseAngleYVel: -18,
    impulseAngleZVel: 12,
    impulseRecoilVel: 0.32,
    impulseHairXVel: 1.0,
    impulseHairYVel: 1.4,
    shakeAmp: 0,
    shakeFreq: 0,
    shakeDuration: 0,
    nodAmp: 3.4,
    nodDuration: 0.65,
    widenDuration: 0,
  },
  serious: {
    // Calm slight lowered angle + composed focus
    baseAngleX: 0.6,
    baseAngleY: -3.6,
    baseAngleZ: -1.4,
    baseBodyX: 0,
    baseScale: 1.012,
    impulseAngleXVel: 4,
    impulseAngleYVel: -16,
    impulseAngleZVel: -8,
    impulseRecoilVel: 0.14,
    impulseHairXVel: -0.8,
    impulseHairYVel: 0.6,
    shakeAmp: 0,
    shakeFreq: 0,
    shakeDuration: 0,
    nodAmp: 0,
    nodDuration: 0,
    widenDuration: 0,
  },
};

export interface RigStepInput {
  emotion?: KurisuEmotion;
  voiceAmplitude?: number; // 0..1
  isSpeaking?: boolean;
  gazeX?: number; // -1..1 (left..right)
  gazeY?: number; // -1..1 (down..up)
  pointerActive?: boolean;
  gazeTracking?: boolean;
  physicsIntensity?: number; // 0..1.5
  lipSyncSensitivity?: number; // 0.5..2.0
  motionActing?: boolean;
}

export interface KurisuRigSimulatorOptions {
  rng?: () => number;
  initialEmotion?: KurisuEmotion;
}

interface SpringState {
  value: number;
  velocity: number;
}

export function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Semi-implicit Euler spring-damper integrator with sub-stepping for unconditional stability.
 */
function stepSpring(
  state: SpringState,
  target: number,
  stiffness: number,
  damping: number,
  dt: number,
): void {
  const safeDt = clamp(dt, 0, 0.1);
  const substeps = safeDt > 0.02 ? 2 : 1;
  const h = safeDt / substeps;
  for (let i = 0; i < substeps; i++) {
    const force = (target - state.value) * stiffness - state.velocity * damping;
    state.velocity += force * h;
    state.value += state.velocity * h;
  }
}

export const BREATH_PERIOD_SEC = 4.2;
export const LIP_ATTACK_SEC = 0.03; // 30ms attack
export const LIP_RELEASE_SEC = 0.085; // 85ms release
export const MOUTH_HALF_PEAK = 0.45;
export const MOUTH_CLOSED_THRESHOLD = 0.14;
export const MOUTH_OPEN_THRESHOLD = 0.55;

/**
 * Compute discrete 3-stage lip-sync state and continuous crossfade blend from mouthOpenY (0..1).
 */
export function resolveMouthStageAndBlend(mouthOpenY: number): {
  stage: MouthStage;
  blend: number;
} {
  const open = clamp(mouthOpenY, 0, 1);
  if (open <= MOUTH_HALF_PEAK) {
    const blend = clamp((open - 0.035) / (MOUTH_HALF_PEAK - 0.035), 0, 1);
    return {
      stage: open < MOUTH_CLOSED_THRESHOLD ? 'closed' : 'half',
      blend,
    };
  }
  const blend = clamp((open - MOUTH_HALF_PEAK) / (0.86 - MOUTH_HALF_PEAK), 0, 1);
  return {
    stage: open < MOUTH_OPEN_THRESHOLD ? 'half' : 'open',
    blend,
  };
}

/**
 * Pure TypeScript 2.5D Live2D physics & animation simulator for Makise Kurisu.
 * Zero DOM dependencies — 100% deterministic & unit-testable.
 */
export class KurisuRigSimulator {
  private readonly rng: () => number;
  private elapsed = 0;

  // Core second-order springs
  private angleX: SpringState = { value: 0, velocity: 0 };
  private angleY: SpringState = { value: 0, velocity: 0 };
  private angleZ: SpringState = { value: 0, velocity: 0 };
  private bodyAngleX: SpringState = { value: 0, velocity: 0 };
  private hairSwayX: SpringState = { value: 0, velocity: 0 };
  private hairSwayY: SpringState = { value: 0, velocity: 0 };
  private recoilY: SpringState = { value: 0, velocity: 0 };
  private scale: SpringState = { value: 1.0, velocity: 0 };

  // Emotion kinetic macro state
  private emotion: KurisuEmotion;
  private emotionElapsed = 10;

  // Continuous lip-sync envelope
  private mouthOpenY = 0;

  // Natural blink state machine
  private blinkPhase: 'open' | 'closing' | 'hold' | 'opening' = 'open';
  private blinkTimer = 0;
  private nextBlinkWait = 3.2;
  private pendingDoubleBlink = false;
  private eyeOpen = 1.0;

  // Organic idle micro-saccades when pointer is away
  private idleGazeX = 0;
  private idleGazeY = 0;
  private idleSaccadeTimer = 1.8;

  // Stored state for ergonomic setter-driven or input-driven stepping
  private targetGazeX = 0;
  private targetGazeY = 0;
  private pointerActive = false;
  private gazeTracking = true;
  private physicsIntensity = 1.0;
  private lipSyncSensitivity = 1.0;
  private motionActing = true;
  private voiceAmplitude = 0;
  private isSpeaking = false;

  // Latest computed parameters snapshot
  private params: Live2DParams;

  constructor(options: KurisuRigSimulatorOptions = {}) {
    this.rng = options.rng ?? Math.random;
    this.emotion = options.initialEmotion ?? 'neutral';
    this.nextBlinkWait = 2.8 + this.rng() * 3.0;
    this.params = {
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
    };
  }

  setEmotion(next: KurisuEmotion, motionActing = this.motionActing): void {
    this.motionActing = motionActing;
    if (next === this.emotion) return;
    this.emotion = next;
    this.emotionElapsed = 0;

    if (!motionActing) return;
    const intensity = clamp(this.physicsIntensity, 0, 1.5);
    const p = EMOTION_ACTING_PROFILES[next] ?? EMOTION_ACTING_PROFILES.neutral;

    this.angleX.velocity += p.impulseAngleXVel * intensity;
    this.angleY.velocity += p.impulseAngleYVel * intensity;
    this.angleZ.velocity += p.impulseAngleZVel * intensity;
    this.recoilY.velocity += p.impulseRecoilVel * intensity;
    this.hairSwayX.velocity += p.impulseHairXVel * intensity;
    this.hairSwayY.velocity += p.impulseHairYVel * intensity;

    if (p.widenDuration > 0) {
      this.blinkPhase = 'open';
      this.eyeOpen = 1.0;
      this.blinkTimer = 0;
      this.nextBlinkWait = Math.max(this.nextBlinkWait, p.widenDuration + 0.8);
    }
  }

  setGaze(normX: number, normY: number, active = true): void {
    this.targetGazeX = clamp(normX, -1, 1);
    this.targetGazeY = clamp(normY, -1, 1);
    this.pointerActive = active;
  }

  clearPointer(): void {
    this.pointerActive = false;
  }

  setVoice(amplitude: number, isSpeaking: boolean): void {
    this.voiceAmplitude = clamp(amplitude, 0, 1);
    this.isSpeaking = isSpeaking;
  }

  /**
   * Interactive Live2D poke/click impulse.
   * normX, normY are normalized viewport coordinates in [0, 1] (0.5, 0.5 is center).
   */
  triggerPoke(normX = 0.5, normY = 0.35): void {
    const nx = clamp(normX, 0, 1);
    const ny = clamp(normY, 0, 1);
    const intensity = clamp(Math.max(0.25, this.physicsIntensity), 0, 1.5);

    // Offset from center: clicking left pushes head slightly right and tilts away
    const dx = nx - 0.5;
    const dy = ny - 0.35;
    const horizontalDir = Math.abs(dx) < 0.04 ? (this.rng() > 0.5 ? 1 : -1) : -Math.sign(dx);
    const sideMag = 0.55 + Math.min(0.45, Math.abs(dx) * 1.4);

    this.angleX.velocity += horizontalDir * 68 * sideMag * intensity;
    this.angleY.velocity += (dy < 0.1 ? -32 : 24) * intensity;
    this.angleZ.velocity += horizontalDir * 36 * sideMag * intensity;
    this.bodyAngleX.velocity += horizontalDir * 16 * sideMag * intensity;
    this.recoilY.velocity += (dy < 0.25 ? 2.6 : -2.2) * intensity;
    this.scale.velocity += -0.26 * intensity;

    // Secondary hair whip opposite to initial head jerk
    this.hairSwayX.velocity += -horizontalDir * 5.8 * sideMag * intensity;
    this.hairSwayY.velocity += 3.2 * intensity;

    // Trigger an instinctive reactive micro-blink when poked near the face
    if (ny < 0.55 && this.blinkPhase === 'open') {
      this.triggerBlink(false);
    }
  }

  triggerBlink(allowDouble = false): void {
    this.blinkPhase = 'closing';
    this.blinkTimer = 0;
    this.pendingDoubleBlink = allowDouble;
  }

  getParams(): Live2DParams {
    return { ...this.params };
  }

  getEmotion(): KurisuEmotion {
    return this.emotion;
  }

  /**
   * Advance the simulation by `dtSec` seconds (clamped for frame drops / tab backgrounding).
   */
  step(dtSec: number, input?: RigStepInput): Live2DParams {
    const dt = clamp(dtSec, 0, 0.1);
    if (input) {
      if (input.physicsIntensity !== undefined) {
        this.physicsIntensity = clamp(input.physicsIntensity, 0, 1.5);
      }
      if (input.lipSyncSensitivity !== undefined) {
        this.lipSyncSensitivity = clamp(input.lipSyncSensitivity, 0.5, 2.0);
      }
      if (input.gazeTracking !== undefined) {
        this.gazeTracking = input.gazeTracking;
      }
      if (input.motionActing !== undefined) {
        this.motionActing = input.motionActing;
      }
      if (input.pointerActive !== undefined) {
        this.pointerActive = input.pointerActive;
      }
      if (input.gazeX !== undefined) {
        this.targetGazeX = clamp(input.gazeX, -1, 1);
      }
      if (input.gazeY !== undefined) {
        this.targetGazeY = clamp(input.gazeY, -1, 1);
      }
      if (input.voiceAmplitude !== undefined) {
        this.voiceAmplitude = clamp(input.voiceAmplitude, 0, 1);
      }
      if (input.isSpeaking !== undefined) {
        this.isSpeaking = input.isSpeaking;
      }
      if (input.emotion !== undefined && input.emotion !== this.emotion) {
        this.setEmotion(input.emotion, this.motionActing);
      }
    }

    this.elapsed += dt;
    this.emotionElapsed += dt;

    const physics = clamp(this.physicsIntensity, 0, 1.5);
    const acting = this.motionActing;
    const profile = EMOTION_ACTING_PROFILES[this.emotion] ?? EMOTION_ACTING_PROFILES.neutral;

    // 1. Organic 4.2s breathing oscillator (0..1)
    const breathPhase = (this.elapsed * 2 * Math.PI) / BREATH_PERIOD_SEC;
    const breath = 0.5 - 0.5 * Math.cos(breathPhase);
    const breathSlope = Math.sin(breathPhase); // counter-phase subtle head balance

    // 2. Organic idle micro-saccades when cursor is away
    this.idleSaccadeTimer -= dt;
    if (this.idleSaccadeTimer <= 0) {
      this.idleSaccadeTimer = 1.9 + this.rng() * 2.6;
      this.idleGazeX = (this.rng() * 2 - 1) * 0.24;
      this.idleGazeY = (this.rng() * 2 - 1) * 0.16;
    }

    const driftX =
      (Math.sin(this.elapsed * 0.53) * 0.11 + Math.sin(this.elapsed * 0.29 + 1.2) * 0.08 + this.idleGazeX * 0.45) *
      physics;
    const driftY =
      (Math.sin(this.elapsed * 0.41 + 0.7) * 0.09 + this.idleGazeY * 0.35) * physics;

    // 3. Gaze targets (±16° X, ±12° Y, ±8° Z) + Emotional Kinetic Acting Macros
    const usePointer = this.gazeTracking && this.pointerActive;
    const gazeScale = physics > 0 ? Math.max(0.35, Math.min(1.25, physics)) : 0;
    const effGazeX = usePointer ? this.targetGazeX * gazeScale : driftX;
    const effGazeY = usePointer ? this.targetGazeY * gazeScale : driftY;

    let targetAngleX = effGazeX * 16.0;
    let targetAngleY = effGazeY * 12.0 + (breath - 0.5) * 1.1 * physics;
    let targetAngleZ = (effGazeX * 4.4 - effGazeY * 1.4 + breathSlope * 0.55) * (physics > 0 ? 1 : 0);
    let targetBodyX = effGazeX * 4.2;
    let targetScale = 1.0;

    if (acting && physics > 0) {
      const actWeight = Math.min(1.2, physics);
      targetAngleX += profile.baseAngleX * actWeight;
      targetAngleY += profile.baseAngleY * actWeight;
      targetAngleZ += profile.baseAngleZ * actWeight;
      targetBodyX += profile.baseBodyX * actWeight;
      targetScale += (profile.baseScale - 1.0) * actWeight;

      // Brisk double head-shake (e.g., annoyed)
      if (profile.shakeDuration > 0 && this.emotionElapsed < profile.shakeDuration) {
        const decay = 1.0 - this.emotionElapsed / profile.shakeDuration;
        targetAngleX +=
          Math.sin(this.emotionElapsed * profile.shakeFreq) * profile.shakeAmp * decay * actWeight;
        targetAngleZ +=
          Math.cos(this.emotionElapsed * profile.shakeFreq) *
          (profile.shakeAmp * 0.35) *
          decay *
          actWeight;
      }

      // Warm soft nod (e.g., happy / gentle)
      if (profile.nodDuration > 0 && this.emotionElapsed < profile.nodDuration) {
        const pNorm = this.emotionElapsed / profile.nodDuration;
        const nodWave = -Math.sin(pNorm * Math.PI * 2) * (1.0 - pNorm * 0.5);
        targetAngleY += nodWave * profile.nodAmp * actWeight;
      }
    }

    // Subtle speaking prosody head motion
    if (this.isSpeaking && physics > 0) {
      const speakEnergy = clamp(this.voiceAmplitude * this.lipSyncSensitivity, 0, 1.2);
      targetAngleY += Math.sin(this.elapsed * 9.5) * speakEnergy * 1.35 * physics;
      targetAngleZ += Math.cos(this.elapsed * 6.2) * speakEnergy * 0.9 * physics;
    }

    // Clamp head targets within safe Live2D operating ranges
    targetAngleX = clamp(targetAngleX, -18, 18);
    targetAngleY = clamp(targetAngleY, -14, 14);
    targetAngleZ = clamp(targetAngleZ, -10, 10);
    targetBodyX = clamp(targetBodyX, -6.5, 6.5);
    targetScale = clamp(targetScale, 0.96, 1.055);

    const prevAngleXVel = this.angleX.velocity;
    const prevAngleYVel = this.angleY.velocity;
    const prevAngleZVel = this.angleZ.velocity;

    // 4. Integrate second-order head/torso/recoil/scale springs
    stepSpring(this.angleX, targetAngleX, 58, 11.2, dt);
    stepSpring(this.angleY, targetAngleY, 54, 10.8, dt);
    stepSpring(this.angleZ, targetAngleZ, 48, 10.0, dt);
    stepSpring(this.bodyAngleX, targetBodyX, 32, 8.6, dt);
    stepSpring(this.recoilY, 0, 72, 11.5, dt);
    stepSpring(this.scale, targetScale, 52, 10.4, dt);

    // 5. Secondary pendulum hair physics reacting with lag to head turns, nods & speech
    const headAccelX = dt > 1e-5 ? (this.angleX.velocity - prevAngleXVel) / dt : 0;
    const headAccelY = dt > 1e-5 ? (this.angleY.velocity - prevAngleYVel) / dt : 0;
    const headAccelZ = dt > 1e-5 ? (this.angleZ.velocity - prevAngleZVel) / dt : 0;

    if (physics > 0) {
      // Hair drags opposite to head horizontal turn & tilt velocity/acceleration
      const inertiaDriveX =
        (-this.angleX.velocity * 0.022 - this.angleZ.velocity * 0.02 - headAccelX * 0.0007 - headAccelZ * 0.0006) *
        physics;
      const inertiaDriveY =
        (this.angleY.velocity * 0.014 + this.recoilY.velocity * 0.12 + headAccelY * 0.0005) *
        physics;

      this.hairSwayX.velocity += inertiaDriveX * dt * 14;
      this.hairSwayY.velocity += inertiaDriveY * dt * 14;

      // Gentle ambient air draft + speaking micro-resonance
      const ambientHairX =
        (Math.sin(this.elapsed * 1.45) * 0.065 + Math.sin(this.elapsed * 2.35 + 1.1) * 0.03) *
        physics;
      const ambientHairY =
        (Math.sin(breathPhase - 0.55) * 0.055 +
          (this.isSpeaking ? this.mouthOpenY * 0.08 * Math.sin(this.elapsed * 13) : 0)) *
        physics;

      // Gravity tilt pulls hanging hair sideways when head tilts (angleZ)
      const gravityPullX = -(this.angleZ.value / 10) * 0.24 * physics;

      stepSpring(this.hairSwayX, ambientHairX + gravityPullX, 38, 4.9, dt);
      stepSpring(this.hairSwayY, ambientHairY, 44, 5.8, dt);
    } else {
      stepSpring(this.hairSwayX, 0, 50, 12, dt);
      stepSpring(this.hairSwayY, 0, 50, 12, dt);
    }

    // Clamp secondary physics outputs safely
    this.angleX.value = clamp(this.angleX.value, -20, 20);
    this.angleY.value = clamp(this.angleY.value, -15, 15);
    this.angleZ.value = clamp(this.angleZ.value, -11, 11);
    this.bodyAngleX.value = clamp(this.bodyAngleX.value, -7.5, 7.5);
    this.hairSwayX.value = clamp(this.hairSwayX.value, -1.25, 1.25);
    this.hairSwayY.value = clamp(this.hairSwayY.value, -1.0, 1.0);
    this.recoilY.value = clamp(this.recoilY.value, -1.0, 1.0);
    this.scale.value = clamp(this.scale.value, 0.94, 1.08);

    // 6. Continuous 3-stage audio lip-sync envelope (30ms attack / 85ms release)
    let targetMouth = 0;
    if (this.isSpeaking) {
      const scaled = this.voiceAmplitude * this.lipSyncSensitivity;
      const noiseFloor = 0.025;
      if (scaled > noiseFloor) {
        const normalized = clamp((scaled - noiseFloor) / 0.58, 0, 1);
        targetMouth = Math.pow(normalized, 0.78);
      }
    }
    const tau = targetMouth > this.mouthOpenY ? LIP_ATTACK_SEC : LIP_RELEASE_SEC;
    const alpha = dt > 0 ? 1 - Math.exp(-dt / tau) : 0;
    this.mouthOpenY = clamp(this.mouthOpenY + (targetMouth - this.mouthOpenY) * alpha, 0, 1);
    if (!this.isSpeaking && this.mouthOpenY < 0.004) {
      this.mouthOpenY = 0;
    }

    const { stage: mouthStage, blend: mouthBlend } = resolveMouthStageAndBlend(this.mouthOpenY);

    // 7. Natural blink state machine (2.8s - 5.8s + occasional double-blink)
    this.stepBlink(dt, acting && profile.widenDuration > 0 && this.emotionElapsed < profile.widenDuration);

    this.params = {
      angleX: this.angleX.value,
      angleY: this.angleY.value,
      angleZ: this.angleZ.value,
      bodyAngleX: this.bodyAngleX.value,
      breath: physics > 0 ? breath : 0,
      eyeOpen: this.eyeOpen,
      mouthOpenY: this.mouthOpenY,
      mouthStage,
      mouthBlend,
      hairSwayX: this.hairSwayX.value,
      hairSwayY: this.hairSwayY.value,
      recoilY: this.recoilY.value,
      scale: this.scale.value,
    };

    return this.getParams();
  }

  private stepBlink(dt: number, suppressBlink: boolean): void {
    const closeDur = 0.055;
    const holdDur = 0.045;
    const openDur = 0.095;

    if (suppressBlink) {
      this.blinkPhase = 'open';
      this.eyeOpen = 1.0;
      return;
    }

    this.blinkTimer += dt;

    if (this.blinkPhase === 'open') {
      this.eyeOpen = 1.0;
      if (this.blinkTimer >= this.nextBlinkWait) {
        this.blinkPhase = 'closing';
        this.blinkTimer = 0;
        this.pendingDoubleBlink = this.rng() < 0.18;
      }
    } else if (this.blinkPhase === 'closing') {
      const t = clamp(this.blinkTimer / closeDur, 0, 1);
      this.eyeOpen = 1.0 - t * t;
      if (t >= 1) {
        this.blinkPhase = 'hold';
        this.blinkTimer = 0;
        this.eyeOpen = 0;
      }
    } else if (this.blinkPhase === 'hold') {
      this.eyeOpen = 0;
      if (this.blinkTimer >= holdDur) {
        this.blinkPhase = 'opening';
        this.blinkTimer = 0;
      }
    } else {
      const t = clamp(this.blinkTimer / openDur, 0, 1);
      this.eyeOpen = smoothstep(0, 1, t);
      if (t >= 1) {
        this.blinkPhase = 'open';
        this.blinkTimer = 0;
        this.eyeOpen = 1.0;
        if (this.pendingDoubleBlink) {
          this.pendingDoubleBlink = false;
          this.nextBlinkWait = 0.14;
        } else {
          this.nextBlinkWait = 2.8 + this.rng() * 3.0;
        }
      }
    }
  }
}

const PORTRAIT_ASPECT = 768 / 1024; // 0.75

/**
 * Pure anatomical 2.5D vertex deformer for a normalized portrait UV coordinate (u, v in [0, 1]).
 * - u = 0..1 (left -> right)
 * - v = 0..1 (top -> bottom; v = 1 is strictly pinned to the bottom edge)
 *
 * Applies:
 * 1. Bottom-anchored torso sway & breathing expansion around chestCenter
 * 2. Aspect-corrected head tilt around neckPivot (angleZ)
 * 3. 2.5D face perspective warp (inner face parallax > outer hair silhouette for angleX/angleY)
 * 4. Secondary pendulum hair curtain sway concentrated in hairBounds while protecting face core
 * 5. Subtle jaw/chin articulation synced with mouthOpenY around mouthCenter
 * 6. Eyelid micro-squash across eyeBandY synced with eyeOpen
 * 7. Vertical recoil & bottom-centered dynamic scale
 */
export function deformMeshVertex(
  u: number,
  v: number,
  params: Live2DParams,
  anchors: KurisuRigAnchors = DEFAULT_RIG_ANCHORS,
): { x: number; y: number } {
  let x = u;
  let y = v;

  // Strictly pin bottom edge (v = 1) so shoulders/waist never detach from frame bottom
  const bottomPin = smoothstep(1.0, 0.89, v);
  if (bottomPin <= 0) {
    return {
      x: 0.5 + (x - 0.5) * params.scale,
      y: 1.0,
    };
  }

  const face = anchors.faceCenter;
  const mouth = anchors.mouthCenter;
  const neck = anchors.neckPivot;
  const chest = anchors.chestCenter;
  const hair = anchors.hairBounds;
  const eyeMidY = (anchors.eyeBandY.top + anchors.eyeBandY.bottom) * 0.5;
  const eyeHalfH = Math.max(0.012, (anchors.eyeBandY.bottom - anchors.eyeBandY.top) * 0.5);

  // Anatomical masks
  const upperBodyMask = smoothstep(0.98, 0.44, v);
  const headMask = smoothstep(neck.y + 0.085, neck.y - 0.055, v);

  // Face core vs outer silhouette masks for 2.5D pseudo-3D depth parallax
  const fx = (u - face.x) / 0.165;
  const fy = (v - face.y) / 0.145;
  const faceDistSq = fx * fx + fy * fy;
  const faceCoreWeight = Math.exp(-0.55 * faceDistSq) * headMask;
  const faceProtect = Math.exp(-1.55 * faceDistSq);
  const headSilWeight = headMask * (1.0 - faceCoreWeight);

  // 1. Torso sway (anchored at waist v = 1)
  const bodyRad = (params.bodyAngleX * Math.PI) / 180;
  const torsoHeight = 1.0 - v;
  x += Math.sin(bodyRad) * torsoHeight * 0.115 * bottomPin;
  y += (1.0 - Math.cos(bodyRad)) * torsoHeight * 0.045 * bottomPin;

  // 2. Chest / shoulder breathing expansion & subtle vertical lift
  const cx = (u - chest.x) / 0.28;
  const cy = (v - chest.y) / 0.21;
  const chestWeight = Math.exp(-0.5 * (cx * cx + cy * cy)) * bottomPin;
  x += (u - chest.x) * params.breath * 0.018 * chestWeight;
  y -= params.breath * (0.0085 * chestWeight + 0.0055 * upperBodyMask * bottomPin);

  // 3. Aspect-corrected neck pivot roll/tilt (angleZ)
  if (Math.abs(params.angleZ) > 1e-4 && headMask > 1e-4) {
    const rotRad = (params.angleZ * Math.PI) / 180 * 0.62 * headMask;
    const cosR = Math.cos(rotRad);
    const sinR = Math.sin(rotRad);
    const rx = (x - neck.x) * PORTRAIT_ASPECT;
    const ry = y - neck.y;
    const rotX = rx * cosR - ry * sinR;
    const rotY = rx * sinR + ry * cosR;
    x = neck.x + rotX / PORTRAIT_ASPECT;
    y = neck.y + rotY;
  }

  // 4. 2.5D Face Perspective Warp (yaw angleX & pitch angleY)
  const yawNorm = clamp(params.angleX / 16, -1.25, 1.25);
  const pitchNorm = clamp(params.angleY / 12, -1.25, 1.25);

  // Inner face translates more than outer head silhouette -> authentic 2.5D turn!
  x += yawNorm * (0.028 * faceCoreWeight + 0.0085 * headSilWeight) * bottomPin;
  y += -pitchNorm * (0.022 * faceCoreWeight + 0.0065 * headSilWeight) * bottomPin;

  // Cylindrical cheek foreshortening & subtle 3D eye-line arc during yaw
  const cheekSide = clamp((u - face.x) / 0.18, -1, 1);
  const foreshorten = 1.0 - Math.abs(yawNorm) * 0.055 * Math.max(0, cheekSide * Math.sign(yawNorm));
  x = face.x + (x - face.x) * (1.0 - (1.0 - foreshorten) * faceCoreWeight);
  y += yawNorm * (u - face.x) * 0.02 * faceCoreWeight;

  // 5. Secondary pendulum hair sway (outer hanging curtains + crown, face kept undistorted!)
  const inHairX =
    smoothstep(hair.leftX - 0.07, hair.leftX + 0.03, u) *
    smoothstep(hair.rightX + 0.07, hair.rightX - 0.03, u);
  const inHairY =
    smoothstep(hair.topY - 0.04, hair.topY + 0.06, v) *
    smoothstep(hair.bottomY + 0.07, hair.bottomY - 0.08, v);
  const hairSpanY = Math.max(0.05, hair.bottomY - hair.topY);
  const hangFactor = clamp((v - hair.topY) / hairSpanY, 0, 1);
  const sideCurtain = smoothstep(0.02, 0.09, Math.abs(u - face.x));
  const crownMask = smoothstep(face.y - 0.05, hair.topY, v) * 0.26;
  const hairWeight =
    inHairX *
    inHairY *
    ((0.18 + 0.82 * hangFactor * hangFactor) * sideCurtain + crownMask) *
    (1.0 - faceProtect * 0.96) *
    bottomPin;

  x += params.hairSwayX * 0.038 * hairWeight;
  y += (params.hairSwayY * 0.018 + Math.abs(params.hairSwayX) * 0.004) * hairWeight;

  // 6. Subtle jaw / chin articulation synced with mouthOpenY
  if (params.mouthOpenY > 1e-4) {
    const mx = (u - mouth.x) / 0.072;
    const my = (v - (mouth.y + 0.022)) / 0.052;
    const jawMask =
      smoothstep(mouth.y - 0.012, mouth.y + 0.016, v) *
      Math.exp(-0.5 * (mx * mx + my * my)) *
      bottomPin;
    y += params.mouthOpenY * 0.011 * jawMask;
    x -= (u - mouth.x) * params.mouthOpenY * 0.024 * jawMask;
  }

  // 7. Eyelid micro-squash across eyeBandY during blinking
  const blinkAmount = 1.0 - clamp(params.eyeOpen, 0, 1);
  if (blinkAmount > 1e-4) {
    const eyeXMask = Math.exp(-Math.pow((u - face.x) / 0.11, 2));
    const eyeYMask = Math.exp(-Math.pow((v - eyeMidY) / (eyeHalfH * 1.2), 2));
    const targetLidY = eyeMidY + eyeHalfH * 0.12;
    y += (targetLidY - v) * blinkAmount * 0.145 * eyeXMask * eyeYMask * bottomPin;
  }

  // 8. Vertical kinetic recoil + bottom-anchored scale
  y += params.recoilY * 0.022 * bottomPin;
  x = 0.5 + (x - 0.5) * params.scale;
  y = 1.0 + (y - 1.0) * params.scale;

  return { x, y };
}
