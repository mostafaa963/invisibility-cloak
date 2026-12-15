import { useEffect, useState } from 'react';
import type { RefObject } from 'react';
import { THREADS } from '../engine/model';

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

// the stage letterboxes the source, so the honest label is the source's own
// ratio: 960x720 reads 4:3, 1280x720 reads 16:9, odd sizes fall back to x:1
export function ratioLabel(width: number, height: number): string {
  if (width <= 0 || height <= 0) return '—';
  const divisor = gcd(Math.round(width), Math.round(height));
  const w = Math.round(width) / divisor;
  const h = Math.round(height) / divisor;
  if (w <= 40 && h <= 40) return `${w}:${h}`;
  return `${(width / height).toFixed(2)}:1`;
}

interface StripProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
}

export function Strip({ videoRef, canvasRef }: StripProps) {
  const [label, setLabel] = useState('4:3');

  useEffect(() => {
    const video = videoRef.current;
    if (video === null) return;
    const read = () => {
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        setLabel(ratioLabel(video.videoWidth, video.videoHeight));
        return;
      }
      const canvas = canvasRef.current;
      setLabel(canvas && canvas.width > 0 && canvas.height > 0 ? ratioLabel(canvas.width, canvas.height) : '—');
    };
    read();
    const events = ['loadedmetadata', 'resize', 'emptied', 'loadeddata'];
    for (const name of events) video.addEventListener(name, read);
    return () => {
      for (const name of events) video.removeEventListener(name, read);
    };
  }, [videoRef, canvasRef]);

  return (
    <div className="strip">
      <span className="strip__id">PP-HumanSeg · onnxruntime-web · wasm</span>
      <span className="strip__meta" title="aspect ratio of the loaded video">
        PREVIEW · {label}
      </span>
    </div>
  );
}

export { THREADS };
