import { useEffect, useLayoutEffect, useRef, useState } from 'react';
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
  onPick: (x: number, y: number) => void;
}

const BACKGROUND_FRAMES = 30;

export function Stage(props: StageProps) {
  const { status, error, backgroundCapturing, backgroundReady } = props;
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [fit, setFit] = useState<{ w: number; h: number } | null>(null);

  // The frame is drawn at the camera's aspect ratio and letterboxed inside the
  // stage, so what you see is the whole picture, never a cropped centre.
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

  useEffect(() => {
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
    <section className="stage" aria-label="صورة الكاميرا">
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

      {status !== 'live' && (
        <div className="veil">
          {status === 'error' ? (
            <>
              <p className="veil__title">مش قادر أشغّل الكاميرا</p>
              <p className="veil__text">{error}</p>
              <button type="button" className="btn btn--go" onClick={props.onStart}>
                حاول تاني
              </button>
            </>
          ) : status === 'starting' ? (
            <>
              <p className="veil__title">بستنى إذن الكاميرا…</p>
              <p className="veil__text">لو المتصفح سأل، اختار «السماح».</p>
            </>
          ) : (
            <>
              <p className="veil__title">كل حاجة بتشتغل جوه المتصفح</p>
              <p className="veil__text">
                الكاميرا بتفتح محليًا، والمعالجة كلها على جهازك — مفيش فريم بيتبعت لأي سيرفر. الموديل
                (PP-HumanSeg) بيتحمّل مرة واحدة بس.
              </p>
              <button type="button" className="btn btn--go" onClick={props.onStart}>
                تشغيل الكاميرا
              </button>
            </>
          )}
        </div>
      )}

      {backgroundCapturing && (
        <p className="banner banner--live" role="status">
          اخرج من الكادر · {Math.min(props.backgroundFrames, BACKGROUND_FRAMES)}/{BACKGROUND_FRAMES}
        </p>
      )}

      {status === 'live' && !backgroundReady && !backgroundCapturing && (
        <p className="banner" role="status">
          ابدأ بـ«التقاط الخلفية» عشان الخفاء يشتغل
        </p>
      )}

      {props.modelLoading && (
        <p className="banner banner--model" role="status">
          بتحميل موديل PP-HumanSeg · {props.modelPercent}%
          <span className="banner__bar" aria-hidden="true">
            <span className="banner__fill" style={{ width: `${props.modelPercent}%` }} />
          </span>
        </p>
      )}
    </section>
  );
}
