import { useCallback, useEffect, useRef, useState } from 'react';

const MODES = ['CLOAK', 'CLONES', 'FADING CLONES', 'CLOAK + CLONES'];
const SIZES = [
  { label: '640×480', width: 640, height: 480 },
  { label: '480×360', width: 480, height: 360 },
];
const QUALITY = 0.7;

// the frame loop reads this every iteration; the picker writes it
let frameSize = { width: 640, height: 480 };

type Status = 'idle' | 'starting' | 'live' | 'error';

interface Stats {
  mode: string;
  background_ready: boolean;
  cloak_percent: number;
  clones: number;
  server_ms: number;
  background: { active: boolean; collected: number; needed: number; seconds_left: number };
}

const EMPTY: Stats = {
  mode: MODES[0],
  background_ready: false,
  cloak_percent: 0,
  clones: 0,
  server_ms: 0,
  background: { active: false, collected: 0, needed: 30, seconds_left: 0 },
};

function useStream() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const captureRef = useRef<HTMLCanvasElement | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const pendingRef = useRef<((blob: Blob | null) => void) | null>(null);
  const runningRef = useRef(false);
  const streamRef = useRef<MediaStream | null>(null);

  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');
  const [stats, setStats] = useState<Stats>(EMPTY);
  const [fps, setFps] = useState(0);
  const [rtt, setRtt] = useState(0);
  const [colour, setColour] = useState<number[] | null>(null);
  const [sizeIndex, setSizeIndex] = useState(0);

  const sendJson = useCallback((payload: unknown) => {
    const socket = socketRef.current;
    if (socket !== null && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(payload));
  }, []);

  const loop = useCallback(async () => {
    const video = videoRef.current;
    const capture = captureRef.current;
    const canvas = canvasRef.current;
    const socket = socketRef.current;
    if (video === null || capture === null || canvas === null || socket === null) return;
    const ctx = capture.getContext('2d');
    const view = canvas.getContext('2d');
    if (ctx === null || view === null) return;

    let drawn = 0;
    let windowStart = performance.now();

    while (runningRef.current && socket.readyState === WebSocket.OPEN) {
      const { width, height } = frameSize;
      ctx.drawImage(video, 0, 0, width, height);
      const blob = await new Promise<Blob | null>((resolve) => capture.toBlob(resolve, 'image/jpeg', QUALITY));
      if (blob === null) break;

      const started = performance.now();
      const answer = await new Promise<Blob | null>((resolve) => {
        pendingRef.current = resolve;
        socket.send(blob);
        window.setTimeout(() => {
          if (pendingRef.current === resolve) {
            pendingRef.current = null;
            resolve(null);
          }
        }, 4000);
      });
      if (answer === null) {
        setMessage('السيرفر ماردّش على الفريم — أعد المحاولة');
        break;
      }
      const elapsed = performance.now() - started;
      setRtt(Math.round(elapsed));

      const bitmap = await createImageBitmap(answer);
      if (canvas.width !== bitmap.width) {
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
      }
      view.drawImage(bitmap, 0, 0);
      bitmap.close();

      drawn += 1;
      const now = performance.now();
      if (now - windowStart > 700) {
        setFps(Math.round((drawn * 1000) / (now - windowStart)));
        drawn = 0;
        windowStart = now;
      }
    }
  }, []);

  const stop = useCallback(() => {
    runningRef.current = false;
    socketRef.current?.close();
    socketRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setStatus('idle');
    setFps(0);
  }, []);

  const start = useCallback(async () => {
    setStatus('starting');
    setMessage('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (video === null) throw new Error('video element missing');
      video.srcObject = stream;
      await video.play();

      const url = `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws`;
      const socket = new WebSocket(url);
      socket.binaryType = 'blob';
      socketRef.current = socket;

      socket.onmessage = (event: MessageEvent) => {
        if (typeof event.data === 'string') {
          const data = JSON.parse(event.data) as Record<string, unknown>;
          if (data['type'] === 'stats') {
            setStats({
              mode: String(data['mode']),
              background_ready: Boolean(data['background_ready']),
              cloak_percent: Number(data['cloak_percent'] ?? 0),
              clones: Number(data['clones'] ?? 0),
              server_ms: Number(data['server_ms'] ?? 0),
              background: (data['background'] as Stats['background']) ?? EMPTY.background,
            });
          }
          if (data['type'] === 'colour') setColour((data['hsv'] as number[]) ?? null);
          if (data['type'] === 'error') setMessage(String(data['message']));
          return;
        }
        const resolve = pendingRef.current;
        pendingRef.current = null;
        if (resolve !== null) resolve(event.data as Blob);
      };

      socket.onerror = () => {
        setMessage('الاتصال بالسيرفر اتقطع');
        setStatus('error');
      };

      await new Promise<void>((resolve, reject) => {
        socket.onopen = () => resolve();
        socket.onclose = () => reject(new Error('closed'));
      });

      runningRef.current = true;
      setStatus('live');
      void loop();
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : 'تعذّر تشغيل الكاميرا');
      streamRef.current?.getTracks().forEach((track) => track.stop());
    }
  }, [loop]);

  useEffect(() => () => stop(), [stop]);

  return {
    sizeIndex,
    setSizeIndex,
    videoRef,
    canvasRef,
    captureRef,
    status,
    message,
    stats,
    fps,
    rtt,
    colour,
    start,
    stop,
    sendJson,
  };
}

export default function App() {
  const stream = useStream();
  const { status, stats, fps, rtt } = stream;
  const live = status === 'live';

  function pickColour(event: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = event.currentTarget;
    const box = canvas.getBoundingClientRect();
    const size = SIZES[stream.sizeIndex] ?? SIZES[0];
    const x = Math.round(((event.clientX - box.left) / box.width) * size.width);
    const y = Math.round(((event.clientY - box.top) / box.height) * size.height);
    stream.sendJson({ type: 'colour', x, y });
  }

  const countdown = stats.background.active
    ? `${stats.background.collected}/${stats.background.needed} · ${stats.background.seconds_left.toFixed(1)}s`
    : null;

  return (
    <div className="shell">
      <header className="bar">
        <div className="bar__id">
          <span className="bar__name">العباءة الخفية</span>
          <span className="bar__sub">Invisibility Cloak · OpenCV + PP-HumanSeg · FastAPI</span>
        </div>
        <div className="bar__state">
          <span className={`dot dot--${status}`} aria-hidden="true" />
          <span className="bar__status">
            {status === 'live' ? 'live' : status === 'starting' ? 'starting' : status === 'error' ? 'error' : 'idle'}
          </span>
          <span className="bar__num">{fps} fps</span>
          <span className="bar__num">{rtt} ms</span>
        </div>
      </header>

      <main className="stage">
        <div className="viewport">
          <video ref={stream.videoRef} playsInline muted className="viewport__video" />
          <canvas
            ref={stream.canvasRef}
            width={SIZES[stream.sizeIndex]?.width ?? 640}
            height={SIZES[stream.sizeIndex]?.height ?? 480}
            className="viewport__canvas"
            onClick={pickColour}
          />
          <canvas
            ref={stream.captureRef}
            width={SIZES[stream.sizeIndex]?.width ?? 640}
            height={SIZES[stream.sizeIndex]?.height ?? 480}
            className="viewport__capture"
          />
          {!live && (
            <div className="veil">
              <p className="veil__title">الكاميرا لسه مقفولة</p>
              <p className="veil__text">
                اضغط «تشغيل» واسمح بالكاميرا. بعدها اضغط «التقاط الخلفية» واخرج من الكادر ٣ ثواني، وبعدها ارفع
                قماشة بأي لون واختار اللون بالضغط عليها في الصورة.
              </p>
              <button type="button" className="btn btn--go" onClick={() => void stream.start()} disabled={status === 'starting'}>
                {status === 'starting' ? 'بيجهّز…' : 'تشغيل'}
              </button>
            </div>
          )}
          {live && countdown !== null && <div className="banner">اخرج من الكادر · {countdown}</div>}
          {live && !stats.background_ready && countdown === null && (
            <div className="banner banner--quiet">ابدأ بالتقاط الخلفية عشان الخفاء يشتغل</div>
          )}
        </div>

        <aside className="rail">
          <section className="block">
            <h2 className="block__title">
              الخلفية <span className="block__en">Background</span>
            </h2>
            <button
              type="button"
              className="btn"
              onClick={() => stream.sendJson({ type: 'background' })}
              disabled={!live}
            >
              التقاط الخلفية
            </button>
            <p className="hint">
              {stats.background_ready ? 'الخلفية متسجّلة' : 'مش متسجّلة'} · 30 فريم متوسط
            </p>
          </section>

          <section className="block">
            <h2 className="block__title">
              اللون <span className="block__en">Colour</span>
            </h2>
            <div className="colour">
              <span
                className="colour__chip"
                style={{ background: stream.colour === null ? '#2A3032' : `hsl(${stream.colour[0] * 2} 55% 45%)` }}
                aria-hidden="true"
              />
              <span className="colour__hsv">
                {stream.colour === null ? 'لسه ما اتختارش' : `H ${stream.colour[0]} · S ${stream.colour[1]} · V ${stream.colour[2]}`}
              </span>
            </div>
            <p className="hint">اضغط على القماشة في الصورة تختار لونها</p>
          </section>

          <section className="block">
            <h2 className="block__title">
              الوضع <span className="block__en">Mode</span>
            </h2>
            <div className="modes">
              {MODES.map((mode, index) => (
                <button
                  key={mode}
                  type="button"
                  className={`mode${stats.mode === mode ? ' mode--on' : ''}`}
                  onClick={() => stream.sendJson({ type: 'mode', index })}
                  disabled={!live}
                >
                  {mode}
                </button>
              ))}
            </div>
          </section>

          <section className="block">
            <h2 className="block__title">
              أدوات <span className="block__en">Controls</span>
            </h2>
            <div className="sizes">
              <span className="sizes__label">المقاس</span>
              {SIZES.map((size, index) => (
                <button
                  key={size.label}
                  type="button"
                  className={`size${stream.sizeIndex === index ? ' size--on' : ''}`}
                  onClick={() => {
                    stream.setSizeIndex(index);
                    frameSize = size;
                    const capture = stream.captureRef.current;
                    if (capture !== null) {
                      capture.width = size.width;
                      capture.height = size.height;
                    }
                  }}
                >
                  {size.label}
                </button>
              ))}
            </div>
            <div className="tools">
              <button type="button" className="btn" onClick={() => stream.sendJson({ type: 'clear' })} disabled={!live}>
                مسح الكلونات
              </button>
              <button type="button" className="btn" onClick={() => stream.stop()} disabled={!live}>
                إيقاف
              </button>
            </div>
          </section>

          <section className="block block--read">
            <h2 className="block__title">
              قراءات <span className="block__en">Readouts</span>
            </h2>
            <dl className="read">
              <div>
                <dt>server</dt>
                <dd>{stats.server_ms} ms</dd>
              </div>
              <div>
                <dt>round trip</dt>
                <dd>{rtt} ms</dd>
              </div>
              <div>
                <dt>client fps</dt>
                <dd>{fps}</dd>
              </div>
              <div>
                <dt>cloak</dt>
                <dd>{stats.cloak_percent}%</dd>
              </div>
              <div>
                <dt>clones</dt>
                <dd>{stats.clones}</dd>
              </div>
              <div>
                <dt>mode</dt>
                <dd>{stats.mode}</dd>
              </div>
            </dl>
            {stream.message !== '' && <p className="error">{stream.message}</p>}
          </section>
        </aside>
      </main>

      <footer className="foot">
        <span>10 أجزاء، نفس ترتيب التنفيذ في parts/ — السيرفر بيشغّل نفس الكود.</span>
        <span className="foot__en">PP-HumanSeg onnx · 640×480 · JPEG q70</span>
      </footer>
    </div>
  );
}
