import {
  KURISU_SPRITE_SLOTS,
  type CustomSpriteMap,
  type KurisuEmotion,
  type KurisuRigAnchors,
  type KurisuSpriteSlot,
} from '../types/amadeus';
import { DEFAULT_RIG_ANCHORS, type MouthStage } from '../live2d/rigMath';

/**
 * Resolve a static public asset path relative to the current document so it works
 * identically in Vite dev (`http://127.0.0.1:5173`) and packaged Electron (`file://.../dist/index.html`).
 */
export function assetUrl(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  return `./${clean}`;
}

export const AMADEUS_CREST_URL = assetUrl('assets/amadeus-crest.svg');
export const AMADEUS_ICON_URL = assetUrl('assets/app-icon.png');
export const KURISU_MANIFEST_URL = assetUrl('assets/kurisu/manifest.json');

const DEDICATED_OPEN_SLOTS: Partial<Record<KurisuEmotion, KurisuSpriteSlot>> = {
  neutral: 'neutral_open',
  happy: 'happy_open',
  tsundere: 'tsundere_open',
  annoyed: 'annoyed_open',
};

const FALLBACK_OPEN_SLOTS: Record<KurisuEmotion, KurisuSpriteSlot> = {
  neutral: 'neutral_open',
  happy: 'happy_open',
  tsundere: 'tsundere_open',
  annoyed: 'annoyed_open',
  gentle: 'happy_open',
  surprised: 'neutral_open',
  thinking: 'neutral_open',
  serious: 'neutral_open',
};

export function getSpriteUrl(
  slot: KurisuSpriteSlot,
  customSprites?: CustomSpriteMap,
): string {
  const custom = customSprites?.[slot];
  if (custom && custom.trim().length > 0) {
    return custom;
  }
  return assetUrl(`assets/kurisu/${slot}.png`);
}

export interface LipSyncTexturePlan {
  closedSlot: KurisuSpriteSlot;
  halfSlot: KurisuSpriteSlot;
  openSlot: KurisuSpriteSlot;
  blinkSlot: KurisuSpriteSlot;
  primarySlot: KurisuSpriteSlot;
  secondarySlot: KurisuSpriteSlot;
  mix: number;
  primaryUrl: string;
  secondaryUrl: string;
  useMouthMaskForHalf: boolean;
  useMouthMaskForOpen: boolean;
  useEyeMaskForBlink: boolean;
}

/**
 * Resolve smooth 3-stage lip-sync textures (closed -> neutral_half -> {emotion}_open)
 * plus mask hints so borrowed neutral lip/blink frames preserve emotion-specific blush and eyes.
 */
export function resolveLipSyncTextures(
  emotion: KurisuEmotion,
  mouthStage: MouthStage,
  mouthBlend: number,
  customSprites?: CustomSpriteMap,
): LipSyncTexturePlan {
  const closedSlot: KurisuSpriteSlot = emotion;
  const halfSlot: KurisuSpriteSlot = 'neutral_half';
  const dedicatedOpen = DEDICATED_OPEN_SLOTS[emotion];
  const openSlot: KurisuSpriteSlot = dedicatedOpen ?? FALLBACK_OPEN_SLOTS[emotion] ?? 'neutral_open';
  const blinkSlot: KurisuSpriteSlot = 'neutral_blink';

  let primarySlot: KurisuSpriteSlot = closedSlot;
  let secondarySlot: KurisuSpriteSlot = halfSlot;
  const safeBlend = Math.min(1, Math.max(0, Number.isFinite(mouthBlend) ? mouthBlend : 0));

  if (mouthStage === 'closed') {
    primarySlot = closedSlot;
    secondarySlot = halfSlot;
  } else if (mouthStage === 'half') {
    primarySlot = halfSlot;
    secondarySlot = openSlot;
  } else {
    primarySlot = halfSlot;
    secondarySlot = openSlot;
  }

  return {
    closedSlot,
    halfSlot,
    openSlot,
    blinkSlot,
    primarySlot,
    secondarySlot,
    mix: safeBlend,
    primaryUrl: getSpriteUrl(primarySlot, customSprites),
    secondaryUrl: getSpriteUrl(secondarySlot, customSprites),
    useMouthMaskForHalf: emotion !== 'neutral',
    useMouthMaskForOpen: !dedicatedOpen,
    useEyeMaskForBlink: emotion !== 'neutral',
  };
}

/**
 * Choose a single discrete sprite slot for classic static-sprite mode or legacy callers.
 */
export function resolveActiveKurisuSlot(
  emotion: KurisuEmotion,
  isMouthOpen: boolean,
  isBlinking: boolean,
  customSprites?: CustomSpriteMap,
  mouthStage?: MouthStage,
): KurisuSpriteSlot {
  if (isBlinking && !isMouthOpen && mouthStage !== 'half' && mouthStage !== 'open') {
    return 'neutral_blink';
  }
  if (mouthStage === 'half') {
    return emotion === 'neutral' ? 'neutral_half' : emotion;
  }
  if (isMouthOpen || mouthStage === 'open') {
    const dedicated = DEDICATED_OPEN_SLOTS[emotion];
    if (dedicated) {
      return dedicated;
    }
    if (emotion === 'gentle') {
      return 'happy_open';
    }
    if (emotion === 'surprised') {
      return customSprites?.neutral_open ? 'neutral_open' : 'surprised';
    }
    return 'neutral_open';
  }
  return emotion;
}

export function getAllPreloadSpriteUrls(customSprites?: CustomSpriteMap): string[] {
  return KURISU_SPRITE_SLOTS.map((slot) => getSpriteUrl(slot, customSprites));
}

function isUnitCoord(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;
}

export function isValidRigAnchors(value: unknown): value is KurisuRigAnchors {
  if (!value || typeof value !== 'object') return false;
  const a = value as Record<string, unknown>;
  const fc = a.faceCenter as Record<string, unknown> | undefined;
  const eb = a.eyeBandY as Record<string, unknown> | undefined;
  const mc = a.mouthCenter as Record<string, unknown> | undefined;
  const np = a.neckPivot as Record<string, unknown> | undefined;
  const cc = a.chestCenter as Record<string, unknown> | undefined;
  const hb = a.hairBounds as Record<string, unknown> | undefined;

  return Boolean(
    fc &&
      isUnitCoord(fc.x) &&
      isUnitCoord(fc.y) &&
      eb &&
      isUnitCoord(eb.top) &&
      isUnitCoord(eb.bottom) &&
      eb.bottom > eb.top &&
      mc &&
      isUnitCoord(mc.x) &&
      isUnitCoord(mc.y) &&
      np &&
      isUnitCoord(np.x) &&
      isUnitCoord(np.y) &&
      cc &&
      isUnitCoord(cc.x) &&
      isUnitCoord(cc.y) &&
      hb &&
      isUnitCoord(hb.leftX) &&
      isUnitCoord(hb.rightX) &&
      hb.rightX > hb.leftX &&
      isUnitCoord(hb.topY) &&
      isUnitCoord(hb.bottomY) &&
      hb.bottomY > hb.topY,
  );
}

let cachedAnchors: KurisuRigAnchors | null = null;
let anchorsPromise: Promise<KurisuRigAnchors> | null = null;

/**
 * Dynamically load anatomical `rigAnchors` from `./assets/kurisu/manifest.json`
 * with caching and safe fallback to `DEFAULT_RIG_ANCHORS`.
 */
export async function loadKurisuRigAnchors(): Promise<KurisuRigAnchors> {
  if (cachedAnchors) return cachedAnchors;
  if (anchorsPromise) return anchorsPromise;

  anchorsPromise = (async () => {
    try {
      if (typeof fetch !== 'function') {
        return DEFAULT_RIG_ANCHORS;
      }
      const res = await fetch(KURISU_MANIFEST_URL, { cache: 'no-cache' });
      if (!res.ok) return DEFAULT_RIG_ANCHORS;
      const data = (await res.json()) as { rigAnchors?: unknown };
      if (isValidRigAnchors(data?.rigAnchors)) {
        cachedAnchors = data.rigAnchors;
        return cachedAnchors;
      }
    } catch {
      // Fallback safely in offline/JSDOM environments
    }
    return DEFAULT_RIG_ANCHORS;
  })();

  return anchorsPromise;
}
