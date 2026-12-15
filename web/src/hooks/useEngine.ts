import { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserSession, MODES, type FrameStats, type Mode } from '../engine/session';
import type { Hsv } from '../engine/pipeline';

export const SIZES = [
  { label: '640×480', width: 640, height: 480 },
  { label: '480×360', width: 480, height: 360 },
] as const;

export type Status = 'idle' | 'starting' | 'live' | 'error';

export interface SourceInfo {
  kind: 'file' | 'demo';
  label: string;
}

export interface EngineApi {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  status: Status;
  error: string;
  stats: FrameStats | null;
  fps: number;
  colour: Hsv | null;
  mode: Mode;
  sizeIndex: number;
  model: { loading: boolean; loaded: number; total: number };
  backgroundCapturing: boolean;
  backgroundFrames: number;
  source: SourceInfo | null;
  startFromFile: (file: File) => Promise<void>;
  startDemo: () => Promise<void>;
  stop: () => void;
  setMode: (mode: Mode) => void;
  setSizeIndex: (index: number) => void;
  captureBackground: () => void;
  pickAt: (x: number, y: number) => void;
  clearClones: () => void;
}

const BACKGROUND_FRAMES = 30;

export function useEngine(): EngineApi {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sessionRef = useRef<BrowserSession | null>(null);
  const runningRef = useRef(false);
  const busyRef = useRef(false);
  const sizeRef = useRef(0);
  // scratch canvas for reading the video at its own resolution when picking a colour
  const pickCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileUrlRef = useRef<string | null>(null);

  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');
  const [stats, setStats] = useState<FrameStats | null>(null);
  const [fps, setFps] = useState(0);
  const [colour, setColour] = useState<Hsv | null>(null);
  const [mode, setModeState] = useState<Mode>(MODES[0]);
  const [sizeIndex, setSizeState] = useState(0);
  const [model, setModel] = useState({ loading: false, loaded: 0, total: 0 });
  const [backgroundCapturing, setBackgroundCapturing] = useState(false);
  const [backgroundFrames, setBackgroundFrames] = useState(0);
  const [source, setSource] = useState<SourceInfo | null>(null);

  const releaseVideo = useCallback(() => {
    const video = videoRef.current;
    if (video === null) return;
    if (video.srcObject !== null) video.srcObject = null;
    if (video.src.startsWith('blob:')) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    if (fileUrlRef.current !== null) {
      URL.revokeObjectURL(fileUrlRef.current);
      fileUrlRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    runningRef.current = false;
    releaseVideo();
    setSource(null);
    setStatus('idle');
    setFps(0);
  }, [releaseVideo]);

  const loop = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const session = sessionRef.current;
    if (video === null || canvas === null || session === null) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (ctx === null) return;

    let frames = 0;
    let windowStart = performance.now();

    const tick = async (): Promise<void> => {
      if (!runningRef.current) return;
      if (busyRef.current) {
        requestAnimationFrame(() => void tick());
        return;
      }
      busyRef.current = true;
      try {
        const size = SIZES[sizeRef.current] ?? SIZES[0];
        const { out, stats: next } = await session.process(video, size.width, size.height, performance.now());
        if (canvas.width !== size.width || canvas.height !== size.height) {
          canvas.width = size.width;
          canvas.height = size.height;
        }
        const pixels = new ImageData(size.width, size.height);
        pixels.data.set(out);
        ctx.putImageData(pixels, 0, 0);
        setStats(next);
        setBackgroundCapturing(session.backgroundActive);
        setBackgroundFrames(Math.round(next.backgroundProgress * BACKGROUND_FRAMES));

        frames += 1;
        const now = performance.now();
        if (now - windowStart >= 500) {
          setFps(Math.round((frames * 1000) / (now - windowStart)));
          frames = 0;
          windowStart = now;
        }
      } catch (problem) {
        setError(problem instanceof Error ? problem.message : 'خطأ غير متوقع');
        setStatus('error');
        runningRef.current = false;
        return;
      } finally {
        busyRef.current = false;
      }
      if (runningRef.current) requestAnimationFrame(() => void tick());
    };

    void tick();
  }, []);

  const boot = useCallback(async () => {
    const video = videoRef.current;
    if (video === null) throw new Error('عنصر الفيديو مش موجود');
    const session = new BrowserSession();
    session.mode = mode;
    session.onModelProgress = (loaded, total) => setModel({ loading: loaded < total, loaded, total });
    sessionRef.current = session;
    runningRef.current = true;
    setStatus('live');
    loop();
  }, [loop, mode]);

  // the only way in: a video the user picked, played on a loop. there is no
  // camera path and the page never asks for a camera permission
  const startFromFile = useCallback(
    async (file: File, kind: 'file' | 'demo' = 'file') => {
      setStatus('starting');
      setError('');
      try {
        const video = videoRef.current;
        if (video === null) throw new Error('عنصر الفيديو مش موجود');
        releaseVideo();
        const url = URL.createObjectURL(file);
        fileUrlRef.current = url;
        video.src = url;
        video.loop = true;
        video.muted = true;
        video.playsInline = true;
        await video.play();
        setSource({ kind, label: file.name });
        await boot();
      } catch (problem) {
        const name = problem instanceof Error ? problem.name : '';
        const message =
          name === 'NotSupportedError'
            ? 'المتصفح مش قادر يفتح الفيديو ده. جرّب ملف MP4 (H.264) أو WebM.'
            : problem instanceof Error
              ? problem.message
              : 'تعذّر تشغيل الفيديو';
        setError(message);
        setStatus('error');
        releaseVideo();
      }
    },
    [boot, releaseVideo],
  );

  // the bundled clip: the same demo the team recorded, so the page can show
  // itself working before anyone owns a green cloth
  const startDemo = useCallback(async () => {
    try {
      const response = await fetch(new URL('demo/demo.mp4', document.baseURI).href);
      if (!response.ok) throw new Error(`الملف مش موجود (${response.status})`);
      const blob = await response.blob();
      await startFromFile(new File([blob], 'demo.mp4', { type: 'video/mp4' }), 'demo');
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'تعذّر تحميل الديمو');
      setStatus('error');
    }
  }, [startFromFile]);

  const setMode = useCallback((next: Mode) => {
    setModeState(next);
    if (sessionRef.current !== null) {
      sessionRef.current.mode = next;
      if (next !== 'CLOAK') setModel((current) => ({ ...current, loading: current.loaded === 0 }));
    }
  }, []);

  const setSizeIndex = useCallback((index: number) => {
    sizeRef.current = index;
    setSizeState(index);
  }, []);

  const captureBackground = useCallback(() => {
    sessionRef.current?.startBackground();
    setBackgroundCapturing(true);
    setBackgroundFrames(0);
  }, []);

  // the picker reads the video at its own resolution: the shared parts/ code
  // samples an 18 px box, and at 640×480 that box is four times wider across the
  // picture than it is on a 720p camera, so a sleeve or an arm could never be
  // picked on its own. Same box, same maths, sampled where the pixels are
  const pickAt = useCallback((x: number, y: number) => {
    const session = sessionRef.current;
    const frame = session?.lastFrame ?? null;
    if (session === null || frame === null) return;
    const size = SIZES[sizeRef.current] ?? SIZES[0];
    const video = videoRef.current;
    const vw = video?.videoWidth ?? 0;
    const vh = video?.videoHeight ?? 0;
    const scratch =
      vw > 0 && vh > 0 && (video?.readyState ?? 0) >= 2
        ? (pickCanvasRef.current ?? (pickCanvasRef.current = document.createElement('canvas')))
        : null;
    const context = scratch === null ? null : scratch.getContext('2d', { willReadFrequently: true });
    if (scratch === null || context === null || vw <= 0 || vh <= 0) {
      setColour(session.pickAt(frame, size.width, size.height, x, y));
      return;
    }
    if (scratch.width !== vw || scratch.height !== vh) {
      scratch.width = vw;
      scratch.height = vh;
    }
    context.drawImage(video!, 0, 0, vw, vh);
    const native = context.getImageData(0, 0, vw, vh).data;
    const nx = Math.min(vw - 1, Math.max(0, Math.round((x / size.width) * vw)));
    const ny = Math.min(vh - 1, Math.max(0, Math.round((y / size.height) * vh)));
    setColour(session.pickAt(native, vw, vh, nx, ny));
  }, []);

  const clearClones = useCallback(() => {
    sessionRef.current?.clearClones();
  }, []);

  useEffect(() => () => stop(), [stop]);

  return {
    videoRef,
    canvasRef,
    status,
    error,
    stats,
    fps,
    colour,
    mode,
    sizeIndex,
    model,
    backgroundCapturing,
    backgroundFrames,
    source,
    startFromFile,
    startDemo,
    stop,
    setMode,
    setSizeIndex,
    captureBackground,
    pickAt,
    clearClones,
  };
}
