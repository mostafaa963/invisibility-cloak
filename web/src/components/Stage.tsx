import { useLayoutEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { Status } from '../hooks/useEngine';

interface StageProps {
  status: Status;
  error: string;
  videoRef: RefObject<HTMLVideoElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  backgroundCapturing: boolean;
  backgroundFrames: number;
  backgroundReady: boolean;
  modelLoading: boolean;
  modelPercent: number;
  onStart: () => void;
  onFile: (file: File) => void;
  onDemo: () => void;
  onPick: (x: number, y: number) => void;
}

const BACKGROUND_FRAMES = 30;

export function Stage(props: StageProps) {
  const { status, error, backgroundCapturing, backgroundReady } = props;
  const frameRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [fit, setFit] = useState<{ w: number; h: number } | null>(null);

  // the picture keeps the camera's aspect ratio and is letterboxed inside the
  // stage, so what you see is the whole frame, never a cropped centre
  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const measure = () => {
      const canvas = props.canvasRef.current;
      const ratio = canvas && canvas.width && canvas.height ? canvas.width / canvas.height : 4 / 3;
      const box = frame.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const width = Math.min(box.width, box.height * ratio);
      setFit({ w: Math.round(width), h: Math.round(width / ratio) });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [props.canvasRef]);

  useLayoutEffect(() => {
    const canvas = props.canvasRef.current;
    if (!canvas) return;
    canvas.style.width = fit ? `${fit.w}px` : '100%';
    canvas.style.height = fit ? `${fit.h}px` : '100%';
  }, [fit, props.canvasRef]);

  function handleClick(event: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = event.currentTarget;
    const box = canvas.getBoundingClientRect();
    props.onPick(
      Math.round(((event.clientX - box.left) / box.width) * canvas.width),
      Math.round(((event.clientY - box.top) / box.height) * canvas.height),
    );
  }

  return (
    <section className="stage" aria-label="Camera view">
      <video ref={props.videoRef} playsInline muted className="stage__video" />
      <div className="stage__frame" ref={frameRef}>
        <canvas
          ref={props.canvasRef}
          width={640}
          height={480}
          className="stage__canvas"
          onClick={handleClick}
        />
      </div>

      {status === 'idle' && (
        <div className="placeholder" aria-hidden="true">
          <div className="placeholder__frame">
            <span className="placeholder__label">Preview · 4:3</span>
          </div>
        </div>
      )}

      {status !== 'live' && (
        <div className={`veil${status === 'error' ? ' veil--error' : ''}`}>
          {status === 'error' ? (
            <>
              <p className="veil__title">Couldn’t start the source</p>
              <p className="veil__text">{error}</p>
              <div className="veil__actions">
                <button type="button" className="btn btn--primary" onClick={props.onStart}>
                  Camera
                </button>
                <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
                  Video file
                </button>
                <button type="button" className="btn btn--ghost" onClick={props.onDemo}>
                  Demo
                </button>
              </div>
            </>
          ) : status === 'starting' ? (
            <>
              <p className="veil__title">Waiting for the camera…</p>
              <p className="veil__text">لو المتصفح سأل عن الإذن، اختار «السماح».</p>
            </>
          ) : (
            <>
              <p className="veil__title">اللي لابس اللون اللي تختاره بيختفي من الصورة</p>
              <p className="veil__text">
                البرنامج بياخد لون القماشة اللي بتحدده، ويحط مكانها صورة الخلفية اللي سجّلتها. كل
                الحساب جوه المتصفح، مفيش frame بيتبعت لأي سيرفر.
              </p>
              <ol className="veil__steps">
                <li>
                  <span>01</span> Capture background: اضغط الزرار واخرج من الكادر ٣ ثواني.
                </li>
                <li>
                  <span>02</span> Color: ارفع القماشة واضغط عليها في الصورة.
                </li>
                <li>
                  <span>03</span> شوف نفسك شفاف: القماشة بتختفي واللي وراها بيبان.
                </li>
              </ol>
              <div className="veil__actions">
                <button type="button" className="btn btn--primary" onClick={props.onStart}>
                  Camera
                </button>
                <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
                  Video file
                </button>
                <button type="button" className="btn btn--ghost" onClick={props.onDemo}>
                  Demo
                </button>
              </div>
            </>
          )}
        </div>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="video/*"
        className="visually-hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file !== undefined) props.onFile(file);
          event.target.value = '';
        }}
      />

      {backgroundCapturing && (
        <p className="banner" role="status">
          اخرج من الكادر · {Math.min(props.backgroundFrames, BACKGROUND_FRAMES)}/{BACKGROUND_FRAMES}
        </p>
      )}

      {status === 'live' && !backgroundReady && !backgroundCapturing && (
        <p className="banner" role="status">
          ابدأ بـ Capture background عشان cloak يشتغل
        </p>
      )}

      {props.modelLoading && (
        <p className="banner banner--model" role="status">
          Loading PP-HumanSeg · {props.modelPercent}%
          <span className="banner__bar" aria-hidden="true">
            <span className="banner__fill" style={{ width: `${props.modelPercent}%` }} />
          </span>
        </p>
      )}
    </section>
  );
}
