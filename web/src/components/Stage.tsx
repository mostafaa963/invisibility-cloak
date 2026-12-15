import { useLayoutEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { FrameStats } from '../engine/session';
import type { Status } from '../hooks/useEngine';

interface StageProps {
  status: Status;
  error: string;
  videoRef: RefObject<HTMLVideoElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  stats: FrameStats | null;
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
  const { status, error, backgroundCapturing, backgroundReady, stats } = props;
  const frameRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [fit, setFit] = useState<{ w: number; h: number } | null>(null);
  const [size, setSize] = useState({ w: 640, h: 480 });

  // the picture keeps the source's aspect ratio and is letterboxed inside the
  // stage, so what you see is the whole frame, never a cropped centre
  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const measure = () => {
      const canvas = props.canvasRef.current;
      const ratio = canvas && canvas.width && canvas.height ? canvas.width / canvas.height : 4 / 3;
      if (canvas !== null) setSize({ w: canvas.width, h: canvas.height });
      const box = frame.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const width = Math.min(box.width, box.height * ratio);
      setFit({ w: Math.round(width), h: Math.round(width / ratio) });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    const id = window.setInterval(measure, 800);
    return () => {
      observer.disconnect();
      window.clearInterval(id);
    };
  }, [props.canvasRef]);

  function handleClick(event: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = event.currentTarget;
    const box = canvas.getBoundingClientRect();
    props.onPick(
      Math.round(((event.clientX - box.left) / box.width) * canvas.width),
      Math.round(((event.clientY - box.top) / box.height) * canvas.height),
    );
  }

  const bbox = status === 'live' ? stats?.bbox ?? null : null;
  const showBox = bbox !== null && (stats?.cloakPercent ?? 0) > 0.4;

  return (
    <section className="stage" aria-label="Camera view">
      <video ref={props.videoRef} playsInline muted className="stage__video" />
      <div className="stage__frame" ref={frameRef}>
        <div className="frame" style={{ width: fit?.w, height: fit?.h }}>
          <img className="frame__poster" src="demo/poster.jpg" alt="" aria-hidden="true" />
          <canvas
            ref={props.canvasRef}
            width={640}
            height={480}
            className="frame__canvas"
            onClick={handleClick}
          />

          {status === 'live' && (
            <span className="chip chip--live">
              <span className="chip__dot" aria-hidden="true" />
              LIVE
            </span>
          )}

          <span className="chip chip--size">
            {size.w}×{size.h}
          </span>

          {showBox && bbox !== null && (
            <div
              className="track"
              style={{
                insetInlineStart: `${bbox.x * 100}%`,
                insetBlockStart: `${bbox.y * 100}%`,
                width: `${bbox.w * 100}%`,
                height: `${bbox.h * 100}%`,
              }}
            >
              <span className="track__chip">MASK · {Math.round(stats?.maskMs ?? 0)} ms</span>
            </div>
          )}
        </div>
      </div>

      {status === 'idle' && (
        <div className="intro">
          <h2 className="intro__title">اللون اللي على القماش هو اللي بيختفي</h2>
          <p className="intro__text">
            صوّر مرة واحدة، اختار لون، وبعدها أي حاجة بنفس اللون هتختفي من الصورة، وتظهر مكانها
            الخلفية.
          </p>
          <ol className="intro__steps">
            <li>
              <span>01</span> افتح Camera أو Video file واختار مصدر الصورة.
            </li>
            <li>
              <span>02</span> دوس Capture background والغرفة فاضية.
            </li>
            <li>
              <span>03</span> دوس على اللون في الصورة، وبعدها اختار Mode.
            </li>
          </ol>
          <div className="intro__actions">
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
        </div>
      )}

      {status === 'starting' && (
        <div className="intro intro--slim">
          <h2 className="intro__title">Waiting for the camera…</h2>
          <p className="intro__text">لو المتصفح سأل عن الإذن، اختار «السماح».</p>
        </div>
      )}

      {status === 'error' && (
        <div className="intro intro--slim intro--error">
          <h2 className="intro__title">Couldn’t start the source</h2>
          <p className="intro__text">{error}</p>
          <div className="intro__actions">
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
        <p className="stage__banner" role="status">
          اخرج من الكادر · {Math.min(props.backgroundFrames, BACKGROUND_FRAMES)}/{BACKGROUND_FRAMES}
        </p>
      )}

      {status === 'live' && !backgroundReady && !backgroundCapturing && (
        <p className="stage__banner" role="status">
          ابدأ بـ Capture background عشان cloak يشتغل
        </p>
      )}

      {props.modelLoading && (
        <p className="stage__banner stage__banner--model" role="status">
          Loading PP-HumanSeg · {props.modelPercent}%
          <span className="banner__bar" aria-hidden="true">
            <span className="banner__fill" style={{ width: `${props.modelPercent}%` }} />
          </span>
        </p>
      )}
    </section>
  );
}
