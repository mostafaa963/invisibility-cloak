/**
 * The team's pipeline, in the browser.
 *
 * Every step here mirrors a file in parts/, with the same numbers:
 *  - part02: HSV colour from a centre box, median, red wrapping around 0/179
 *  - part03: inRange over one or two ranges, then a five-frame temporal average
 *  - part04: open(5×5) → close(11×11, twice) → dilate(3×3), soft alpha by blurring
 *  - part06: linear fade over eight seconds
 *
 * Two things are done differently, both for speed, and both are documented where
 * they happen: the mask work runs at half resolution and is upsampled before the
 * blend, and the Gaussian blur is a three-pass box blur (the same smoothing, no
 * per-pixel Gaussian weights).
 */

export type Hsv = [number, number, number];
export type Range = [number, number, number, number, number, number]; // h0,s0,v0,h1,s1,v1

export const MASK_SCALE = 2; // mask maths at half width/height

/** part02: median HSV of a box around (x, y), red handled across the wrap. */
export function pickColour(data: Uint8ClampedArray, width: number, height: number, x: number, y: number, box = 18): Hsv {
  const h: number[] = [];
  const s: number[] = [];
  const v: number[] = [];
  const x0 = Math.max(0, x - box);
  const x1 = Math.min(width - 1, x + box);
  const y0 = Math.max(0, y - box);
  const y1 = Math.min(height - 1, y + box);
  for (let py = y0; py <= y1; py += 1) {
    for (let px = x0; px <= x1; px += 1) {
      const i = (py * width + px) * 4;
      const [hh, ss, vv] = rgbToHsv(data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0);
      h.push(hh);
      s.push(ss);
      v.push(vv);
    }
  }
  if (h.length === 0) return [110, 170, 150];
  const hMin = Math.min(...h);
  const hMax = Math.max(...h);
  const hue =
    hMax - hMin > 90
      ? (((median(h.map((value) => (value + 90) % 180)) ?? 0) - 90) + 180) % 180
      : (median(h) ?? 0);
  return [Math.round(hue), Math.round(median(s) ?? 0), Math.round(median(v) ?? 0)];
}

/** part02: the tolerance ranges around the picked colour. */
export function hsvRanges(picked: Hsv, th = 15, ts = 65, tv = 65): Range[] {
  const [h, s, v] = picked;
  const ls = Math.max(40, s - ts);
  const hs = Math.min(255, s + ts);
  const lv = Math.max(35, v - tv);
  const hv = Math.min(255, v + tv);
  if (h - th < 0) {
    return [
      [0, ls, lv, h + th, hs, hv],
      [180 + h - th, ls, lv, 179, hs, hv],
    ];
  }
  if (h + th > 179) {
    return [
      [h - th, ls, lv, 179, hs, hv],
      [0, ls, lv, h + th - 180, hs, hv],
    ];
  }
  return [[h - th, ls, lv, h + th, hs, hv]];
}

/** part03: raw cloak mask, one byte per pixel (0 or 255). */
export function maskFromRanges(data: Uint8ClampedArray, width: number, height: number, ranges: Range[]): Uint8Array {
  const mask = new Uint8Array(width * height);
  for (let p = 0, i = 0; p < mask.length; p += 1, i += 4) {
    const [h, s, v] = rgbToHsv(data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0);
    for (const [h0, s0, v0, h1, s1, v1] of ranges) {
      if (h >= h0 && h <= h1 && s >= s0 && s <= s1 && v >= v0 && v <= v1) {
        mask[p] = 255;
        break;
      }
    }
  }
  return mask;
}

/** part03: average the last five frames so a shaky mask settles. */
export function temporalAverage(history: Uint8Array[], mask: Uint8Array): Uint8Array {
  history.push(mask);
  if (history.length > 5) history.shift();
  const out = new Uint8Array(mask.length);
  const need = history.length / 2;
  for (let p = 0; p < mask.length; p += 1) {
    let votes = 0;
    for (const frame of history) if (frame[p] !== 0) votes += 1;
    out[p] = votes >= need ? 255 : 0;
  }
  return out;
}

/** part04: open, close twice, then dilate — on a separable rectangular kernel. */
export function cleanMask(mask: Uint8Array, width: number, height: number): Uint8Array {
  let out = mask;
  out = erode(out, width, height, 2); // 5×5 ellipse ≈ a 5-wide window
  out = dilate(out, width, height, 2);
  out = dilate(out, width, height, 5); // 11×11
  out = erode(out, width, height, 5);
  out = dilate(out, width, height, 5);
  out = erode(out, width, height, 5);
  out = dilate(out, width, height, 1); // 3×3
  return out;
}

/** part04: blur the binary mask into [0, 1] so the cloak edge is soft. */
export function softAlpha(mask: Uint8Array, width: number, height: number, radius = 4): Float32Array {
  const alpha = new Float32Array(mask.length);
  for (let p = 0; p < mask.length; p += 1) alpha[p] = mask[p] === 0 ? 0 : 1;
  // three box passes ≈ one Gaussian of the same radius
  let buffer: Float32Array = alpha;
  for (let pass = 0; pass < 3; pass += 1) {
    buffer = boxBlur(buffer, width, height, radius);
  }
  return buffer;
}

/** part04: a * bg + (1 - a) * frame, at full resolution. */
export function blendCloak(
  frame: Uint8ClampedArray,
  background: Uint8ClampedArray,
  alpha: Float32Array,
  width: number,
  height: number,
  scale: number,
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(frame.length);
  const mw = Math.floor(width / scale);
  for (let y = 0; y < height; y += 1) {
    const my = Math.min(height / scale - 1, Math.floor(y / scale));
    for (let x = 0; x < width; x += 1) {
      const mx = Math.min(mw - 1, Math.floor(x / scale));
      const a = alpha[my * mw + mx] ?? 0;
      const i = (y * width + x) * 4;
      out[i] = (background[i] ?? 0) * a + (frame[i] ?? 0) * (1 - a);
      out[i + 1] = (background[i + 1] ?? 0) * a + (frame[i + 1] ?? 0) * (1 - a);
      out[i + 2] = (background[i + 2] ?? 0) * a + (frame[i + 2] ?? 0) * (1 - a);
      out[i + 3] = 255;
    }
  }
  return out;
}

/** part06: linear fade over eight seconds, clamped to [0, 1]. */
export function fadeWeight(ageSeconds: number, fadeSeconds = 8): number {
  if (fadeSeconds <= 0) return 0;
  return Math.max(0, Math.min(1, 1 - ageSeconds / fadeSeconds));
}

// ---------- helpers ----------

export function rgbToHsv(r: number, g: number, b: number): Hsv {
  const rr = r / 255;
  const gg = g / 255;
  const bb = b / 255;
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rr) h = ((gg - bb) / d) % 6;
    else if (max === gg) h = (bb - rr) / d + 2;
    else h = (rr - gg) / d + 4;
    h *= 30;
    if (h < 0) h += 180;
  }
  const s = max === 0 ? 0 : (d / max) * 255;
  return [h, s, max * 255];
}

function median(values: number[]): number | undefined {
  if (values.length === 0) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function dilate(mask: Uint8Array, width: number, height: number, radius: number): Uint8Array {
  return morph(mask, width, height, radius, true);
}

function erode(mask: Uint8Array, width: number, height: number, radius: number): Uint8Array {
  return morph(mask, width, height, radius, false);
}

/** one pass each way: horizontal then vertical, which is what makes this cheap */
function morph(mask: Uint8Array, width: number, height: number, radius: number, takeMax: boolean): Uint8Array {
  const mid = new Uint8Array(mask.length);
  for (let y = 0; y < height; y += 1) {
    const row = y * width;
    for (let x = 0; x < width; x += 1) {
      let value = takeMax ? 0 : 255;
      const from = Math.max(0, x - radius);
      const to = Math.min(width - 1, x + radius);
      for (let xx = from; xx <= to; xx += 1) {
        const sample = mask[row + xx] ?? 0;
        if (takeMax ? sample > value : sample < value) value = sample;
      }
      mid[row + x] = value;
    }
  }
  const out = new Uint8Array(mask.length);
  for (let y = 0; y < height; y += 1) {
    const from = Math.max(0, y - radius);
    const to = Math.min(height - 1, y + radius);
    for (let x = 0; x < width; x += 1) {
      let value = takeMax ? 0 : 255;
      for (let yy = from; yy <= to; yy += 1) {
        const sample = mid[yy * width + x] ?? 0;
        if (takeMax ? sample > value : sample < value) value = sample;
      }
      out[y * width + x] = value;
    }
  }
  return out;
}

function boxBlur(source: Float32Array, width: number, height: number, radius: number): Float32Array {
  const mid = new Float32Array(source.length);
  const out = new Float32Array(source.length);
  const span = radius * 2 + 1;
  for (let y = 0; y < height; y += 1) {
    const row = y * width;
    let sum = 0;
    for (let x = -radius; x <= radius; x += 1) sum += source[row + Math.min(width - 1, Math.max(0, x))] ?? 0;
    for (let x = 0; x < width; x += 1) {
      mid[row + x] = sum / span;
      const add = source[row + Math.min(width - 1, x + radius + 1)] ?? 0;
      const drop = source[row + Math.max(0, x - radius)] ?? 0;
      sum += add - drop;
    }
  }
  for (let x = 0; x < width; x += 1) {
    let sum = 0;
    for (let y = -radius; y <= radius; y += 1) sum += mid[Math.min(height - 1, Math.max(0, y)) * width + x] ?? 0;
    for (let y = 0; y < height; y += 1) {
      out[y * width + x] = sum / span;
      const add = mid[Math.min(height - 1, y + radius + 1) * width + x] ?? 0;
      const drop = mid[Math.max(0, y - radius) * width + x] ?? 0;
      sum += add - drop;
    }
  }
  return out;
}
