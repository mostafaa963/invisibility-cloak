import { useRef } from 'react';
import { MODES, type Mode } from '../engine/session';
import type { FrameStats } from '../engine/session';
import { SIZES } from '../hooks/useEngine';
import type { Hsv } from '../engine/pipeline';
import type { SourceInfo, Status } from '../hooks/useEngine';
import { IconCamera, IconDroplet, IconLayers, IconSliders, IconSquare } from './icons';

interface RailProps {
  status: Status;
  mode: Mode;
  colour: Hsv | null;
  stats: FrameStats | null;
  fps: number;
  sizeIndex: number;
  backgroundReady: boolean;
  source: SourceInfo | null;
  onBackground: () => void;
  onFile: (file: File) => void;
  onDemo: () => void;
  onMode: (mode: Mode) => void;
  onSize: (index: number) => void;
  onClear: () => void;
  onStop: () => void;
}

const SHORTCUTS: Record<Mode, string> = {
  CLOAK: '1',
  CLONES: '2',
  'FADING CLONES': '3',
  'CLOAK + CLONES': '4',
};

export function Rail(props: RailProps) {
  const { status, stats, colour } = props;
  const live = status === 'live';
  const fileRef = useRef<HTMLInputElement | null>(null);

  return (
    <aside className="rail" aria-label="لوحة التحكم">
      <section className="block">
        <h2 className="block__title">
          <IconCamera size={16} />
          المصدر
          <span className="block__en">source</span>
        </h2>
        <div className="tools">
          <button type="button" className="btn" disabled={live} onClick={() => fileRef.current?.click()}>
            شغّل من فيديو
          </button>
          <button type="button" className="btn" disabled={live} onClick={props.onDemo}>
            جرّب الديمو
          </button>
        </div>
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
        <p className="hint">
          {props.source === null
            ? 'كاميرا الجهاز أو ملف فيديو من جهازك — الاتنين بيمشّوا في نفس الخطوات'
            : props.source.kind === 'file'
              ? `شغال من الفيديو: ${props.source.label} · بيلف لوحده`
              : 'شغال من كاميرا الجهاز'}
        </p>
      </section>

      <section className="block">
        <h2 className="block__title">
          <IconCamera size={16} />
          الخلفية
          <span className="block__en">background</span>
        </h2>
        <button type="button" className="btn btn--wide" onClick={props.onBackground} disabled={!live}>
          التقاط الخلفية <kbd>B</kbd>
        </button>
        <p className="hint">
          {props.backgroundReady
            ? 'الخلفية متسجّلة — الخفاء شغال'
            : 'متسجّلة؟ لأ · ٣٠ فريم متوسط من غيرك في الكادر'}
        </p>
      </section>

      <section className="block">
        <h2 className="block__title">
          <IconDroplet size={16} />
          اللون
          <span className="block__en">colour</span>
        </h2>
        <div className="colour">
          <span
            className="colour__chip"
            style={{ background: colour === null ? 'transparent' : `hsl(${colour[0] * 2} 58% 46%)` }}
            aria-hidden="true"
          />
          <span className="colour__hsv">
            {colour === null ? 'لسه ما اتختارش' : `H ${colour[0]} · S ${colour[1]} · V ${colour[2]}`}
          </span>
        </div>
        <p className="hint">اضغط على القماشة في الصورة تختار لونها · أو <kbd>C</kbd> ياخد اللي في النص</p>
      </section>

      <section className="block">
        <h2 className="block__title">
          <IconLayers size={16} />
          الوضع
          <span className="block__en">mode</span>
        </h2>
        <div className="modes" role="group" aria-label="وضع العرض">
          {MODES.map((mode) => (
            <button
              key={mode}
              type="button"
              className={`mode${props.mode === mode ? ' mode--on' : ''}`}
              aria-pressed={props.mode === mode}
              onClick={() => props.onMode(mode)}
              disabled={!live}
            >
              <span className="mode__key">{SHORTCUTS[mode]}</span>
              {mode}
            </button>
          ))}
        </div>
      </section>

      <section className="block">
        <h2 className="block__title">
          <IconSliders size={16} />
          أدوات
          <span className="block__en">controls</span>
        </h2>
        <div className="sizes" role="group" aria-label="دقة الإرسال">
          <span className="sizes__label">الدقة</span>
          {SIZES.map((size, index) => (
            <button
              key={size.label}
              type="button"
              className={`size${props.sizeIndex === index ? ' size--on' : ''}`}
              aria-pressed={props.sizeIndex === index}
              onClick={() => props.onSize(index)}
            >
              {size.label}
            </button>
          ))}
        </div>
        <div className="tools">
          <button type="button" className="btn" onClick={props.onClear} disabled={!live}>
            مسح الكلونات <kbd>X</kbd>
          </button>
          <button type="button" className="btn" onClick={props.onStop} disabled={!live}>
            <IconSquare size={14} /> إيقاف
          </button>
        </div>
      </section>

      <section className="block block--read">
        <h2 className="block__title">
          قراءات
          <span className="block__en">readouts</span>
        </h2>
        <dl className="read">
          <div>
            <dt>fps</dt>
            <dd>{live ? props.fps : '—'}</dd>
          </div>
          <div>
            <dt>frame</dt>
            <dd>{stats === null ? '—' : `${Math.round(stats.frameMs)} ms`}</dd>
          </div>
          <div>
            <dt>mask</dt>
            <dd>{stats === null ? '—' : `${Math.round(stats.maskMs)} ms`}</dd>
          </div>
          <div>
            <dt>model</dt>
            <dd>{stats === null || stats.modelMs === 0 ? '—' : `${Math.round(stats.modelMs)} ms`}</dd>
          </div>
          <div>
            <dt>cloak</dt>
            <dd>{stats === null ? '—' : `${stats.cloakPercent}%`}</dd>
          </div>
          <div>
            <dt>clones</dt>
            <dd>{stats === null ? '—' : stats.clones}</dd>
          </div>
        </dl>
      </section>
    </aside>
  );
}
