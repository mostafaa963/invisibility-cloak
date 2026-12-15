/**
 * PP-HumanSeg in the browser.
 *
 * The same model file the desktop program uses (models/pphumanseg.onnx, copied to
 * public/models/) runs here through onnxruntime-web's WASM backend. The desktop code
 * feeds it a 192×192 RGB frame scaled to [-1, 1] and reads channel 1 of the output
 * (parts/part05); this does exactly that.
 *
 * The runtime's own wasm binaries are fetched from the CDN that matches the installed
 * package version, because shipping them in the repo would add ~43 MB to the site for
 * files the browser caches after the first visit.
 */

import * as ort from 'onnxruntime-web';

const VERSION = '1.31.1';
ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${VERSION}/dist/`;
// GitHub Pages cannot send COOP/COEP, so threads are not available: one thread it is.
export const THREADS = 1;
ort.env.wasm.numThreads = THREADS;

const MODEL_URL = 'models/pphumanseg.onnx';
const INPUT = 192;

export type Progress = (loaded: number, total: number) => void;

export interface Segmenter {
  /** [0, 1] person probability, one float per pixel, at the size asked for */
  probability(rgb: Uint8ClampedArray, width: number, height: number): Promise<Float32Array>;
}

/** Fetch the model with real progress, then hand back a segmenter. */
export async function loadSegmenter(onProgress: Progress): Promise<Segmenter> {
  const response = await fetch(MODEL_URL);
  if (!response.ok) throw new Error(`تعذّر تحميل الموديل (${response.status})`);
  const total = Number(response.headers.get('content-length') ?? 0);
  const reader = response.body?.getReader();
  if (reader === undefined) throw new Error('المتصفح مش بيدعم قراءة التحميل');

  const chunks: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value !== undefined) {
      chunks.push(value);
      loaded += value.byteLength;
      onProgress(loaded, total);
    }
  }
  const bytes = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const session = await ort.InferenceSession.create(bytes.buffer, {
    executionProviders: ['wasm'],
    graphOptimizationLevel: 'all',
  });

  const input = new Float32Array(3 * INPUT * INPUT);
  const canvas = document.createElement('canvas');
  canvas.width = INPUT;
  canvas.height = INPUT;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (ctx === null) throw new Error('canvas 2D غير متاح');

  return {
    async probability(rgb: Uint8ClampedArray, width: number, height: number): Promise<Float32Array> {
      const source = new ImageData(new Uint8ClampedArray(rgb), width, height);
      const scale = Math.max(INPUT / width, INPUT / height);
      const dw = Math.round(width * scale);
      const dh = Math.round(height * scale);
      ctx.clearRect(0, 0, INPUT, INPUT);
      ctx.drawImage(await createImageBitmap(source), (INPUT - dw) / 2, (INPUT - dh) / 2, dw, dh);
      const small = ctx.getImageData(0, 0, INPUT, INPUT).data;

      const plane = INPUT * INPUT;
      for (let i = 0, p = 0; i < small.length; i += 4, p += 1) {
        input[p] = ((small[i] ?? 0) / 255 - 0.5) / 0.5;
        input[plane + p] = ((small[i + 1] ?? 0) / 255 - 0.5) / 0.5;
        input[2 * plane + p] = ((small[i + 2] ?? 0) / 255 - 0.5) / 0.5;
      }

      const feeds: Record<string, ort.Tensor> = {};
      feeds[session.inputNames[0] ?? 'input'] = new ort.Tensor('float32', input, [1, 3, INPUT, INPUT]);
      const output = await session.run(feeds);
      const first = output[session.outputNames[0] ?? 'output'];
      const data = first?.data as Float32Array | undefined;
      if (data === undefined) throw new Error('الموديل مارجّعش نتيجة');

      // channel 1 of [1, 2, 192, 192] is the person, then back up to the frame size
      const result = new Float32Array(width * height);
      for (let y = 0; y < height; y += 1) {
        const sy = Math.min(INPUT - 1, Math.floor((y * INPUT) / height));
        for (let x = 0; x < width; x += 1) {
          const sx = Math.min(INPUT - 1, Math.floor((x * INPUT) / width));
          const value = data[plane + sy * INPUT + sx] ?? 0;
          result[y * width + x] = value < 0 ? 0 : value > 1 ? 1 : value;
        }
      }
      return result;
    },
  };
}
