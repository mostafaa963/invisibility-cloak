/**
 * One reading of the room, in the browser: the background, the five-frame mask
 * history and the clones, driven exactly like main.py drives them.
 *
 * The pipeline itself lives in ./pipeline (the parts/ maths) and ./model (PP-HumanSeg).
 */

import { loadSegmenter, type Segmenter } from './model';
import {
  blendCloak,
  cleanMask,
  fadeWeight,
  hsvRanges,
  maskFromRanges,
  pickColour,
  softAlpha,
  temporalAverage,
  type Hsv,
} from './pipeline';

export const MODES = ['CLOAK', 'CLONES', 'FADING CLONES', 'CLOAK + CLONES'] as const;
export type Mode = (typeof MODES)[number];

const BACKGROUND_FRAMES = 30;
const CLONE_INTERVAL = 2.5;
const MASK_SCALE = 3; // mask maths on a third of the frame
const MODEL_EVERY = 3; // PP-HumanSeg every third frame, reused in between
const MAX_CLONES = 5;

export interface FrameStats {
  /** kept as a plain array so the caller can wrap it in ImageData without copying */
  mode: Mode;
  backgroundReady: boolean;
  backgroundProgress: number;
  cloakPercent: number;
  clones: number;
  frameMs: number;
  maskMs: number;
  modelMs: number;
  /** where the cloak mask sits in the frame, 0..1, for the stage overlay */
  bbox: { x: number; y: number; w: number; h: number } | null;
}

interface Clone {
  frame: Uint8ClampedArray;
  alpha: Float32Array;
  time: number;
}

let frameAvg: number | null = null;

/** Rolling frame cost: one slow frame (the model every third frame) must not read as the norm. */
function smoothFrame(ms: number): number {
  frameAvg = frameAvg === null ? ms : frameAvg * 0.82 + ms * 0.18;
  return frameAvg;
}

export class BrowserSession {
  private background: Uint8ClampedArray | null = null;
  private backgroundRun: Uint8ClampedArray[] = [];
  private backgroundCapturing = false;
  private history: Uint8Array[] = [];
  private hsv: Hsv = [110, 170, 150];
  private clones: Clone[] = [];
  private lastCloneAt = 0;
  private segmenter: Segmenter | null = null;
  private lastProb: Float32Array | null = null;
  private modelFrame = 0;

  mode: Mode = 'CLOAK';
  onModelProgress: ((loaded: number, total: number) => void) | null = null;

  private half: HTMLCanvasElement;
  private halfCtx: CanvasRenderingContext2D;
  private full: HTMLCanvasElement;
  private fullCtx: CanvasRenderingContext2D;

  constructor() {
    this.half = document.createElement('canvas');
    const halfCtx = this.half.getContext('2d', { willReadFrequently: true });
    if (halfCtx === null) throw new Error('canvas 2D غير متاح');
    this.halfCtx = halfCtx;
    this.full = document.createElement('canvas');
    const fullCtx = this.full.getContext('2d', { willReadFrequently: true });
    if (fullCtx === null) throw new Error('canvas 2D غير متاح');
    this.fullCtx = fullCtx;
  }

  /** PP-HumanSeg is only needed for the clone modes, so it loads on first use. */
  async ensureSegmenter(): Promise<void> {
    if (this.segmenter !== null) return;
    this.segmenter = await loadSegmenter((loaded, total) => this.onModelProgress?.(loaded, total));
  }

  startBackground(): void {
    this.backgroundRun = [];
    this.backgroundCapturing = true;
  }

  get backgroundActive(): boolean {
    return this.backgroundCapturing;
  }

  clearClones(): void {
    this.clones = [];
  }

  pickAt(frame: Uint8ClampedArray, width: number, height: number, x: number, y: number): Hsv {
    this.hsv = pickColour(frame, width, height, x, y);
    this.history = [];
    return this.hsv;
  }

  /** the last full-resolution frame, for colour picking from a click */
  get lastFrame(): Uint8ClampedArray | null {
    return this.last;
  }

  private last: Uint8ClampedArray | null = null;

  async process(source: CanvasImageSource, width: number, height: number, now: number): Promise<{ out: Uint8ClampedArray; stats: FrameStats }> {
    const started = performance.now();
    const mw = Math.floor(width / MASK_SCALE);
    const mh = Math.floor(height / MASK_SCALE);

    // the mask maths runs at half resolution; the blend happens at full resolution
    if (this.half.width !== mw || this.half.height !== mh) {
      this.half.width = mw;
      this.half.height = mh;
    }
    this.halfCtx.drawImage(source, 0, 0, mw, mh);
    const small = this.halfCtx.getImageData(0, 0, mw, mh).data;

    if (this.full.width !== width || this.full.height !== height) {
      this.full.width = width;
      this.full.height = height;
    }
    this.fullCtx.drawImage(source, 0, 0, width, height);
    const frame = this.fullCtx.getImageData(0, 0, width, height).data;
    this.last = frame;

    const raw = maskFromRanges(small, mw, mh, hsvRanges(this.hsv));
    const steady = temporalAverage(this.history, raw);
    const clean = cleanMask(steady, mw, mh);
    const alpha = softAlpha(clean, mw, mh);
    const maskMs = performance.now() - started;

    let covered = 0;
    let minX = mw;
    let minY = mh;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < mh; y += 1) {
      const row = y * mw;
      for (let x = 0; x < mw; x += 1) {
        if ((clean[row + x] ?? 0) === 0) continue;
        covered += 1;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    const cloakPercent = Math.round((covered / clean.length) * 10000) / 100;
    const bbox =
      maxX >= 0
        ? {
            x: minX / mw,
            y: minY / mh,
            w: (maxX - minX + 1) / mw,
            h: (maxY - minY + 1) / mh,
          }
        : null;

    if (this.backgroundCapturing) {
      this.backgroundRun.push(new Uint8ClampedArray(frame));
      if (this.backgroundRun.length >= BACKGROUND_FRAMES) {
        this.background = averageFrames(this.backgroundRun, frame.length);
        this.backgroundRun = [];
        this.backgroundCapturing = false;
        this.history = [];
      }
      return {
        out: new Uint8ClampedArray(frame),
        stats: {
          mode: this.mode,
          backgroundReady: this.background !== null,
          backgroundProgress: this.backgroundCapturing ? this.backgroundRun.length / BACKGROUND_FRAMES : 0,
          cloakPercent,
          clones: this.clones.length,
          frameMs: smoothFrame(performance.now() - started),
          maskMs,
          modelMs: 0,
          bbox,
        },
      };
    }

    if (this.background === null) {
      return {
        out: new Uint8ClampedArray(frame),
        stats: {
          mode: this.mode,
          backgroundReady: false,
          backgroundProgress: 0,
          cloakPercent,
          clones: 0,
          frameMs: smoothFrame(performance.now() - started),
          maskMs,
          modelMs: 0,
          bbox,
        },
      };
    }

    const cloak = blendCloak(frame, this.background, alpha, width, height, MASK_SCALE);
    let out = cloak;
    let modelMs = 0;
    let clones = this.clones.length;

    if (this.mode !== 'CLOAK') {
      await this.ensureSegmenter();
      // the segmentation net costs about three frames of budget, so it runs every
      // third frame and the clones reuse the last mask in between
      this.modelFrame += 1;
      if (this.lastProb === null || this.modelFrame % MODEL_EVERY === 0) {
        const modelStart = performance.now();
        this.lastProb = await this.segmenter!.probability(frame, width, height);
        modelMs = performance.now() - modelStart;
      }
      const prob = this.lastProb;

      // part05: a clone every 2.5 s while a person is in frame, five at most
      let present = 0;
      for (let p = 0; p < prob.length; p += 1) if ((prob[p] ?? 0) > 0.4) present += 1;
      if (present / prob.length >= 0.02 && now - this.lastCloneAt >= CLONE_INTERVAL * 1000) {
        this.clones.push({ frame: new Uint8ClampedArray(frame), alpha: prob, time: now });
        if (this.clones.length > MAX_CLONES) this.clones.shift();
        this.lastCloneAt = now;
      }

      // part06: linear fade, dropping the ones that are gone
      const fading = this.mode !== 'CLONES';
      this.clones = this.clones.filter((clone) => !fading || fadeWeight((now - clone.time) / 1000) > 0.02);
      clones = this.clones.length;

      out = this.composite(frame, cloak, alpha, prob, fading, now);
    }

    return {
      out,
      stats: {
        mode: this.mode,
        backgroundReady: true,
        backgroundProgress: 1,
        cloakPercent,
        clones,
        frameMs: smoothFrame(performance.now() - started),
        maskMs,
        modelMs,
        bbox,
      },
    };
  }

  /** part05 draw order: oldest clone first, the live player on top. */
  private composite(
    frame: Uint8ClampedArray,
    cloak: Uint8ClampedArray,
    alpha: Float32Array,
    prob: Float32Array,
    fading: boolean,
    now: number,
  ): Uint8ClampedArray {
    const base = this.mode === 'CLOAK + CLONES' ? cloak : frame;
    const out = new Uint8ClampedArray(base);

    for (const clone of this.clones) {
      const weight = fading ? fadeWeight((now - clone.time) / 1000) : 1;
      const source = clone.frame;
      for (let p = 0, i = 0; p < prob.length; p += 1, i += 4) {
        const a = (clone.alpha[p] ?? 0) * weight;
        if (a <= 0.002) continue;
        out[i] = (source[i] ?? 0) * a + (out[i] ?? 0) * (1 - a);
        out[i + 1] = (source[i + 1] ?? 0) * a + (out[i + 1] ?? 0) * (1 - a);
        out[i + 2] = (source[i + 2] ?? 0) * a + (out[i + 2] ?? 0) * (1 - a);
      }
    }

    // the live player on top, with the cloak taken out of the weight in CLOAK + CLONES
    const cloakMode = this.mode === 'CLOAK + CLONES';
    for (let i = 0; i < out.length; i += 4) {
      const p = i >> 2;
      const a = (prob[p] ?? 0) * (cloakMode ? 1 - (alpha[p] ?? 0) : 1);
      if (a <= 0.002) continue;
      out[i] = (frame[i] ?? 0) * a + (out[i] ?? 0) * (1 - a);
      out[i + 1] = (frame[i + 1] ?? 0) * a + (out[i + 1] ?? 0) * (1 - a);
      out[i + 2] = (frame[i + 2] ?? 0) * a + (out[i + 2] ?? 0) * (1 - a);
    }
    return out;
  }
}

function averageFrames(frames: Uint8ClampedArray[], length: number): Uint8ClampedArray {
  const out = new Float32Array(length);
  for (const frame of frames) {
    for (let i = 0; i < length; i += 1) out[i] = (out[i] ?? 0) + (frame[i] ?? 0);
  }
  const result = new Uint8ClampedArray(length);
  for (let i = 0; i < length; i += 1) result[i] = (out[i] ?? 0) / frames.length;
  return result;
}
