import type { KurisuRigAnchors, KurisuSpriteSlot } from '../types/amadeus';
import {
  DEFAULT_RIG_ANCHORS,
  MOUTH_HALF_PEAK,
  clamp,
  deformMeshVertex,
  smoothstep,
  type Live2DParams,
} from './rigMath';

export type RigRendererBackend = 'webgl-2.5d' | 'canvas2d';

export interface RenderFrameState {
  params: Live2DParams;
  anchors: KurisuRigAnchors;
  closedSlot: KurisuSpriteSlot;
  halfSlot: KurisuSpriteSlot;
  openSlot: KurisuSpriteSlot;
  blinkSlot: KurisuSpriteSlot;
  prevClosedSlot: KurisuSpriteSlot;
  emotionMix: number; // 0..1 (1 = fully current emotion)
  useMouthMaskForHalf: boolean;
  useMouthMaskForOpen: boolean;
  useEyeMaskForBlink: boolean;
}

const GRID_COLS = 32;
const GRID_ROWS = 48;
const VERTEX_COUNT = (GRID_COLS + 1) * (GRID_ROWS + 1);
const INDEX_COUNT = GRID_COLS * GRID_ROWS * 6;
const PORTRAIT_ASPECT = 768 / 1024; // 0.75

const VERTEX_SHADER_SRC = `
attribute vec2 aPos;
attribute vec2 aUv;
varying vec2 vUv;

void main() {
  vUv = aUv;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SRC = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

varying vec2 vUv;

uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform sampler2D uTexHalf;
uniform sampler2D uTexBlink;
uniform sampler2D uTexPrev;

uniform float uMix;
uniform float uHalfMix;
uniform float uBlinkMix;
uniform float uEmotionMix;
uniform float uMouthMaskHalf;
uniform float uMouthMaskOpen;
uniform float uEyeMaskBlink;

uniform vec2 uFaceCenter;
uniform vec2 uMouthCenter;
uniform vec2 uEyeBand;

void main() {
  vec4 currClosed = texture2D(uTexA, vUv);
  vec4 prevClosed = texture2D(uTexPrev, vUv);
  vec4 baseCol = mix(prevClosed, currClosed, clamp(uEmotionMix, 0.0, 1.0));

  // Soft elliptical anatomical mask around mouthCenter so borrowed neutral lip frames
  // preserve emotion-specific blush, eyebrows, and eye expressions cleanly.
  vec2 dMouth = (vUv - uMouthCenter) / vec2(0.052, 0.030);
  float mouthMask = 1.0 - smoothstep(0.42, 1.05, length(dMouth));

  vec4 col = baseCol;

  if (uHalfMix > 0.001) {
    vec4 halfCol = texture2D(uTexHalf, vUv);
    float effHalf = uHalfMix * mix(1.0, mouthMask, uMouthMaskHalf);
    col = mix(col, halfCol, clamp(effHalf, 0.0, 1.0));
  }

  if (uMix > 0.001) {
    vec4 openCol = texture2D(uTexB, vUv);
    float effOpen = uMix * mix(1.0, mouthMask, uMouthMaskOpen);
    col = mix(col, openCol, clamp(effOpen, 0.0, 1.0));
  }

  if (uBlinkMix > 0.001) {
    vec4 blinkCol = texture2D(uTexBlink, vUv);
    float eyeMidY = 0.5 * (uEyeBand.x + uEyeBand.y);
    float eyeRadY = max(0.036, (uEyeBand.y - uEyeBand.x) * 0.95);
    vec2 dEye = (vUv - vec2(uFaceCenter.x, eyeMidY)) / vec2(0.155, eyeRadY);
    float eyeMask = 1.0 - smoothstep(0.44, 1.05, length(dEye));
    // Isolate eyelids whenever non-neutral or speaking so blinking never flickers blush/mouth
    float useEyeMask = max(uEyeMaskBlink, step(0.03, uHalfMix + uMix));
    float effBlink = uBlinkMix * mix(1.0, eyeMask, useEyeMask);
    col = mix(col, blinkCol, clamp(effBlink, 0.0, 1.0));
  }

  gl_FragColor = col;
}
`;

interface GlUniformLocations {
  uTexA: WebGLUniformLocation | null;
  uTexB: WebGLUniformLocation | null;
  uTexHalf: WebGLUniformLocation | null;
  uTexBlink: WebGLUniformLocation | null;
  uTexPrev: WebGLUniformLocation | null;
  uMix: WebGLUniformLocation | null;
  uHalfMix: WebGLUniformLocation | null;
  uBlinkMix: WebGLUniformLocation | null;
  uEmotionMix: WebGLUniformLocation | null;
  uMouthMaskHalf: WebGLUniformLocation | null;
  uMouthMaskOpen: WebGLUniformLocation | null;
  uEyeMaskBlink: WebGLUniformLocation | null;
  uFaceCenter: WebGLUniformLocation | null;
  uMouthCenter: WebGLUniformLocation | null;
  uEyeBand: WebGLUniformLocation | null;
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function computePortraitRect(
  canvasW: number,
  canvasH: number,
): { left: number; top: number; width: number; height: number } {
  // Fit 768x1024 portrait cleanly inside viewport, anchored at bottom-center.
  // Since the huke sprite includes ~13% transparent headroom above hair, 1.04x height
  // gives a full commanding bust/waist framing while keeping ~8% clean top margin.
  const maxH = Math.max(1, canvasH * 1.04);
  const maxW = Math.max(1, canvasW * 0.96);
  let height = maxH;
  let width = height * PORTRAIT_ASPECT;
  if (width > maxW) {
    width = maxW;
    height = width / PORTRAIT_ASPECT;
  }
  const left = (canvasW - width) * 0.5;
  const top = canvasH - height;
  return { left, top, width, height };
}

/**
 * Lightweight 60fps WebGL 2.5D Mesh Deformation & Dual-Texture Crossfade Renderer
 * with automatic Canvas2D fallback when WebGL context cannot be created.
 */
export class KurisuLive2DRenderer {
  private readonly canvas: HTMLCanvasElement;
  private backend: RigRendererBackend = 'canvas2d';
  private gl: WebGLRenderingContext | null = null;
  private ctx2d: CanvasRenderingContext2D | null = null;
  private program: WebGLProgram | null = null;
  private posBuffer: WebGLBuffer | null = null;
  private uvBuffer: WebGLBuffer | null = null;
  private indexBuffer: WebGLBuffer | null = null;
  private posLoc = -1;
  private uvLoc = -1;
  private uniforms: GlUniformLocations | null = null;

  // Pre-allocated mesh buffers (zero per-frame GC allocations)
  private readonly baseUvs = new Float32Array(VERTEX_COUNT * 2);
  private readonly deformedPositions = new Float32Array(VERTEX_COUNT * 2);
  private readonly indices = new Uint16Array(INDEX_COUNT);

  // Loaded images & GPU textures keyed by sprite slot
  private readonly images = new Map<KurisuSpriteSlot, HTMLImageElement>();
  private readonly textures = new Map<KurisuSpriteSlot, WebGLTexture>();

  private cssWidth = 360;
  private cssHeight = 480;
  private dpr = 1;
  private disposed = false;

  private readonly handleContextLost = (e: Event) => {
    e.preventDefault();
    this.fallbackToCanvas2D();
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.buildBaseMesh();
    this.initBackend();
  }

  private buildBaseMesh(): void {
    let vIdx = 0;
    for (let r = 0; r <= GRID_ROWS; r++) {
      const v = r / GRID_ROWS;
      for (let c = 0; c <= GRID_COLS; c++) {
        const u = c / GRID_COLS;
        this.baseUvs[vIdx * 2] = u;
        this.baseUvs[vIdx * 2 + 1] = v;
        vIdx++;
      }
    }

    const rowStride = GRID_COLS + 1;
    let iIdx = 0;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const tl = r * rowStride + c;
        const tr = tl + 1;
        const bl = tl + rowStride;
        const br = bl + 1;
        this.indices[iIdx++] = tl;
        this.indices[iIdx++] = bl;
        this.indices[iIdx++] = tr;
        this.indices[iIdx++] = tr;
        this.indices[iIdx++] = bl;
        this.indices[iIdx++] = br;
      }
    }
  }

  private initBackend(): void {
    const contextAttrs: WebGLContextAttributes = {
      alpha: true,
      antialias: true,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'default',
    };

    let gl: WebGLRenderingContext | null = null;
    try {
      gl =
        (this.canvas.getContext('webgl2', contextAttrs) as WebGLRenderingContext | null) ||
        (this.canvas.getContext('webgl', contextAttrs) as WebGLRenderingContext | null);
    } catch {
      gl = null;
    }

    if (gl && this.initWebGLResources(gl)) {
      this.gl = gl;
      this.backend = 'webgl-2.5d';
      this.canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
      return;
    }

    this.fallbackToCanvas2D();
  }

  private initWebGLResources(gl: WebGLRenderingContext): boolean {
    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return false;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return false;
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return false;
    }

    const posBuffer = gl.createBuffer();
    const uvBuffer = gl.createBuffer();
    const indexBuffer = gl.createBuffer();
    if (!posBuffer || !uvBuffer || !indexBuffer) {
      if (posBuffer) gl.deleteBuffer(posBuffer);
      if (uvBuffer) gl.deleteBuffer(uvBuffer);
      if (indexBuffer) gl.deleteBuffer(indexBuffer);
      gl.deleteProgram(program);
      return false;
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.baseUvs, gl.STATIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.deformedPositions, gl.DYNAMIC_DRAW);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.indices, gl.STATIC_DRAW);

    this.program = program;
    this.posBuffer = posBuffer;
    this.uvBuffer = uvBuffer;
    this.indexBuffer = indexBuffer;
    this.posLoc = gl.getAttribLocation(program, 'aPos');
    this.uvLoc = gl.getAttribLocation(program, 'aUv');
    this.uniforms = {
      uTexA: gl.getUniformLocation(program, 'uTexA'),
      uTexB: gl.getUniformLocation(program, 'uTexB'),
      uTexHalf: gl.getUniformLocation(program, 'uTexHalf'),
      uTexBlink: gl.getUniformLocation(program, 'uTexBlink'),
      uTexPrev: gl.getUniformLocation(program, 'uTexPrev'),
      uMix: gl.getUniformLocation(program, 'uMix'),
      uHalfMix: gl.getUniformLocation(program, 'uHalfMix'),
      uBlinkMix: gl.getUniformLocation(program, 'uBlinkMix'),
      uEmotionMix: gl.getUniformLocation(program, 'uEmotionMix'),
      uMouthMaskHalf: gl.getUniformLocation(program, 'uMouthMaskHalf'),
      uMouthMaskOpen: gl.getUniformLocation(program, 'uMouthMaskOpen'),
      uEyeMaskBlink: gl.getUniformLocation(program, 'uEyeMaskBlink'),
      uFaceCenter: gl.getUniformLocation(program, 'uFaceCenter'),
      uMouthCenter: gl.getUniformLocation(program, 'uMouthCenter'),
      uEyeBand: gl.getUniformLocation(program, 'uEyeBand'),
    };

    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    // Premultiplied alpha blending prevents dark fringes on fine semi-transparent hair strands
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    return true;
  }

  private fallbackToCanvas2D(): void {
    this.gl = null;
    this.program = null;
    this.textures.clear();
    this.backend = 'canvas2d';
    try {
      this.ctx2d = this.canvas.getContext('2d');
    } catch {
      this.ctx2d = null;
    }
  }

  getBackend(): RigRendererBackend {
    return this.backend;
  }

  resize(cssWidth: number, cssHeight: number, devicePixelRatio = 1): void {
    const safeW = Math.max(1, Math.round(cssWidth));
    const safeH = Math.max(1, Math.round(cssHeight));
    const safeDpr = clamp(devicePixelRatio || 1, 1, 2.5);

    this.cssWidth = safeW;
    this.cssHeight = safeH;
    this.dpr = safeDpr;

    const pixelW = Math.max(1, Math.round(safeW * safeDpr));
    const pixelH = Math.max(1, Math.round(safeH * safeDpr));

    if (this.canvas.width !== pixelW || this.canvas.height !== pixelH) {
      this.canvas.width = pixelW;
      this.canvas.height = pixelH;
    }
    if (this.gl) {
      this.gl.viewport(0, 0, pixelW, pixelH);
    }
  }

  uploadTexture(slot: KurisuSpriteSlot, img: HTMLImageElement): void {
    if (this.disposed || !img.complete || img.naturalWidth === 0) return;
    this.images.set(slot, img);

    const gl = this.gl;
    if (!gl) return;

    let tex = this.textures.get(slot);
    if (!tex) {
      const created = gl.createTexture();
      if (!created) return;
      tex = created;
      this.textures.set(slot, tex);
    }

    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  }

  clearTextures(): void {
    if (this.gl) {
      for (const tex of this.textures.values()) {
        this.gl.deleteTexture(tex);
      }
    }
    this.textures.clear();
    this.images.clear();
  }

  hasAnyTexture(): boolean {
    return this.images.size > 0;
  }

  private resolveGlTexture(
    preferred: KurisuSpriteSlot,
    fallback: KurisuSpriteSlot,
  ): WebGLTexture | null {
    return (
      this.textures.get(preferred) ??
      this.textures.get(fallback) ??
      this.textures.get('neutral') ??
      this.textures.values().next().value ??
      null
    );
  }

  private resolveImage(
    preferred: KurisuSpriteSlot,
    fallback: KurisuSpriteSlot,
  ): HTMLImageElement | null {
    return (
      this.images.get(preferred) ??
      this.images.get(fallback) ??
      this.images.get('neutral') ??
      this.images.values().next().value ??
      null
    );
  }

  render(state: RenderFrameState): void {
    if (this.disposed) return;

    const anchors = state.anchors ?? DEFAULT_RIG_ANCHORS;
    const { params } = state;

    // Split continuous mouthOpenY (0..1) into smooth C0 halfMix and openMix curves
    const openY = clamp(params.mouthOpenY, 0, 1);
    const halfMix =
      openY <= MOUTH_HALF_PEAK ? smoothstep(0.035, MOUTH_HALF_PEAK, openY) : 1.0;
    const openMix = openY > MOUTH_HALF_PEAK ? smoothstep(MOUTH_HALF_PEAK, 0.86, openY) : 0.0;
    const blinkMix = clamp(1.0 - params.eyeOpen, 0, 1);

    if (this.backend === 'webgl-2.5d' && this.gl && this.program && this.uniforms) {
      this.renderWebGL(state, anchors, halfMix, openMix, blinkMix);
    } else if (this.ctx2d) {
      this.renderCanvas2D(state, anchors, halfMix, openMix, blinkMix);
    }
  }

  private renderWebGL(
    state: RenderFrameState,
    anchors: KurisuRigAnchors,
    halfMix: number,
    openMix: number,
    blinkMix: number,
  ): void {
    const gl = this.gl!;
    const u = this.uniforms!;
    const texA = this.resolveGlTexture(state.closedSlot, 'neutral');
    if (!texA) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      return;
    }

    const texPrev = this.resolveGlTexture(state.prevClosedSlot, state.closedSlot) ?? texA;
    const texHalf = this.resolveGlTexture(state.halfSlot, state.closedSlot) ?? texA;
    const texB = this.resolveGlTexture(state.openSlot, state.closedSlot) ?? texA;
    const texBlink = this.resolveGlTexture(state.blinkSlot, state.closedSlot) ?? texA;

    const rect = computePortraitRect(this.cssWidth, this.cssHeight);
    const invW = 2.0 / this.cssWidth;
    const invH = 2.0 / this.cssHeight;

    // Deform 32x48 mesh vertices in normalized UV space -> NDC clip coordinates
    for (let i = 0; i < VERTEX_COUNT; i++) {
      const uCoord = this.baseUvs[i * 2];
      const vCoord = this.baseUvs[i * 2 + 1];
      const deformed = deformMeshVertex(uCoord, vCoord, state.params, anchors);
      const px = rect.left + deformed.x * rect.width;
      const py = rect.top + deformed.y * rect.height;
      this.deformedPositions[i * 2] = px * invW - 1.0;
      this.deformedPositions[i * 2 + 1] = 1.0 - py * invH;
    }

    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program);

    // Upload deformed vertex positions
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.deformedPositions);
    gl.enableVertexAttribArray(this.posLoc);
    gl.vertexAttribPointer(this.posLoc, 2, gl.FLOAT, false, 0, 0);

    // Bind static base UVs
    gl.bindBuffer(gl.ARRAY_BUFFER, this.uvBuffer);
    gl.enableVertexAttribArray(this.uvLoc);
    gl.vertexAttribPointer(this.uvLoc, 2, gl.FLOAT, false, 0, 0);

    // Bind texture units 0..4
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texA);
    gl.uniform1i(u.uTexA, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, texB);
    gl.uniform1i(u.uTexB, 1);

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, texHalf);
    gl.uniform1i(u.uTexHalf, 2);

    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, texBlink);
    gl.uniform1i(u.uTexBlink, 3);

    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, texPrev);
    gl.uniform1i(u.uTexPrev, 4);

    // Blending & anatomical mask uniforms
    gl.uniform1f(u.uMix, openMix);
    gl.uniform1f(u.uHalfMix, halfMix);
    gl.uniform1f(u.uBlinkMix, blinkMix);
    gl.uniform1f(u.uEmotionMix, clamp(state.emotionMix, 0, 1));
    gl.uniform1f(u.uMouthMaskHalf, state.useMouthMaskForHalf ? 1.0 : 0.0);
    gl.uniform1f(u.uMouthMaskOpen, state.useMouthMaskForOpen ? 1.0 : 0.0);
    gl.uniform1f(u.uEyeMaskBlink, state.useEyeMaskForBlink ? 1.0 : 0.0);

    gl.uniform2f(u.uFaceCenter, anchors.faceCenter.x, anchors.faceCenter.y);
    gl.uniform2f(u.uMouthCenter, anchors.mouthCenter.x, anchors.mouthCenter.y);
    gl.uniform2f(u.uEyeBand, anchors.eyeBandY.top, anchors.eyeBandY.bottom);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
    gl.drawElements(gl.TRIANGLES, INDEX_COUNT, gl.UNSIGNED_SHORT, 0);
  }

  private renderCanvas2D(
    state: RenderFrameState,
    anchors: KurisuRigAnchors,
    halfMix: number,
    openMix: number,
    blinkMix: number,
  ): void {
    const ctx = this.ctx2d;
    if (!ctx) return;

    const closedImg = this.resolveImage(state.closedSlot, 'neutral');
    if (!closedImg) {
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      return;
    }

    const halfImg = this.resolveImage(state.halfSlot, state.closedSlot) ?? closedImg;
    const openImg = this.resolveImage(state.openSlot, state.closedSlot) ?? closedImg;
    const blinkImg = this.resolveImage(state.blinkSlot, state.closedSlot) ?? closedImg;
    const prevImg = this.resolveImage(state.prevClosedSlot, state.closedSlot) ?? closedImg;

    const rect = computePortraitRect(this.cssWidth, this.cssHeight);
    const { params } = state;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.cssWidth, this.cssHeight);

    // Anchor bottom-center so shoulders never detach from frame bottom
    const anchorX = rect.left + rect.width * 0.5;
    const anchorY = rect.top + rect.height;

    const shiftX = (params.angleX / 16) * rect.width * 0.02 + params.hairSwayX * rect.width * 0.008;
    const shiftY =
      -(params.angleY / 12) * rect.height * 0.015 -
      params.breath * rect.height * 0.008 +
      params.recoilY * rect.height * 0.018;
    const tiltRad = ((params.angleZ * 0.45 + params.bodyAngleX * 0.35) * Math.PI) / 180;
    const breathScaleX = params.scale * (1 + params.breath * 0.007);
    const breathScaleY = params.scale * (1 + params.breath * 0.009);

    ctx.translate(anchorX + shiftX, anchorY + shiftY);
    ctx.rotate(tiltRad);
    ctx.scale(breathScaleX, breathScaleY);

    const drawX = -rect.width * 0.5;
    const drawY = -rect.height;

    // Base emotion + smooth transition
    const emoMix = clamp(state.emotionMix, 0, 1);
    if (emoMix < 0.99 && prevImg !== closedImg) {
      ctx.globalAlpha = 1;
      ctx.drawImage(prevImg, drawX, drawY, rect.width, rect.height);
      ctx.globalAlpha = emoMix;
      ctx.drawImage(closedImg, drawX, drawY, rect.width, rect.height);
    } else {
      ctx.globalAlpha = 1;
      ctx.drawImage(closedImg, drawX, drawY, rect.width, rect.height);
    }

    // Smooth 3-stage lip-sync overlay
    if (halfMix > 0.02 && halfImg !== closedImg) {
      ctx.save();
      if (state.useMouthMaskForHalf) {
        const mx = drawX + anchors.mouthCenter.x * rect.width;
        const my = drawY + anchors.mouthCenter.y * rect.height;
        ctx.beginPath();
        ctx.ellipse(mx, my, rect.width * 0.055, rect.height * 0.032, 0, 0, Math.PI * 2);
        ctx.clip();
      }
      ctx.globalAlpha = halfMix;
      ctx.drawImage(halfImg, drawX, drawY, rect.width, rect.height);
      ctx.restore();
    }

    if (openMix > 0.02 && openImg !== closedImg) {
      ctx.save();
      if (state.useMouthMaskForOpen) {
        const mx = drawX + anchors.mouthCenter.x * rect.width;
        const my = drawY + anchors.mouthCenter.y * rect.height;
        ctx.beginPath();
        ctx.ellipse(mx, my, rect.width * 0.058, rect.height * 0.035, 0, 0, Math.PI * 2);
        ctx.clip();
      }
      ctx.globalAlpha = openMix;
      ctx.drawImage(openImg, drawX, drawY, rect.width, rect.height);
      ctx.restore();
    }

    // Natural blink overlay clipped cleanly to eye band when speaking or non-neutral
    if (blinkMix > 0.02 && blinkImg !== closedImg) {
      ctx.save();
      if (state.useEyeMaskForBlink || halfMix > 0.05 || openMix > 0.05) {
        const ex = drawX + anchors.faceCenter.x * rect.width;
        const ey = drawY + ((anchors.eyeBandY.top + anchors.eyeBandY.bottom) * 0.5) * rect.height;
        const eyRad = Math.max(
          rect.height * 0.04,
          (anchors.eyeBandY.bottom - anchors.eyeBandY.top) * rect.height * 0.95,
        );
        ctx.beginPath();
        ctx.ellipse(ex, ey, rect.width * 0.17, eyRad, 0, 0, Math.PI * 2);
        ctx.clip();
      }
      ctx.globalAlpha = blinkMix;
      ctx.drawImage(blinkImg, drawX, drawY, rect.width, rect.height);
      ctx.restore();
    }

    ctx.restore();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost, false);

    if (this.gl) {
      for (const tex of this.textures.values()) {
        this.gl.deleteTexture(tex);
      }
      if (this.posBuffer) this.gl.deleteBuffer(this.posBuffer);
      if (this.uvBuffer) this.gl.deleteBuffer(this.uvBuffer);
      if (this.indexBuffer) this.gl.deleteBuffer(this.indexBuffer);
      if (this.program) this.gl.deleteProgram(this.program);
    }

    this.textures.clear();
    this.images.clear();
    this.gl = null;
    this.ctx2d = null;
  }
}
