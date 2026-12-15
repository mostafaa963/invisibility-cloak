import { useRef, useState } from 'react';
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
  onCamera: () => void;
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

const TABS = ['Setup', 'Mode', 'Readouts'] as const;
type Tab = (typeof TABS)[number];

export function Rail(props: RailProps) {
  const { status, stats, colour } = props;
  const live = status === 'live';
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<Tab>('Setup');

  const sourceLabel =
    props.source === null
      ? null
      : props.source.kind === 'file'
        ? `${props.source.label} · loop`
        : 'device camera';

  return (
    <aside className="rail" aria-label="Panels">
      <div className="tabs" role="tablist" aria-label="Panels">
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={tab === name}
            className={`tab${tab === name ? ' tab--on' : ''}`}
            onClick={() => setTab(name)}
          >
            {name}
          </button>
        ))}
      </div>

      <div className={`rail__body${tab === 'Readouts' ? ' rail__body--hidden' : ''}`}>
        <div className={`group${tab === 'Setup' ? ' group--on' : ''}`} role="tabpanel" aria-label="Setup">
          <section className="section steps-inline">
            <h2 className="section__title">How it works</h2>
            <ol className="steps">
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
          </section>

          <section className="section">
            <h2 className="section__title">
              <IconCamera size={13} />
              Source
            </h2>
            <div className="row">
              <button type="button" className="btn" disabled={live} onClick={props.onCamera}>
                Camera
              </button>
              <button
                type="button"
                className="btn"
                disabled={live}
                onClick={() => fileRef.current?.click()}
              >
                Video file
              </button>
            </div>
            <div className="row row--one">
              <button type="button" className="btn btn--ghost" disabled={live} onClick={props.onDemo}>
                Demo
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
            {sourceLabel !== null && (
              <p className="source-state">
                <span className="source-state__dot" aria-hidden="true" />
                {sourceLabel}
              </p>
            )}
            <p className="section__note">
              الكاميرا أو ملف فيديو من جهازك — الاتنين بيمشّوا في نفس الخطوات.
            </p>
          </section>

          <section className="section">
            <h2 className="section__title">
              <IconCamera size={13} />
              Background
            </h2>
            <button
              type="button"
              className="btn btn--wide"
              onClick={props.onBackground}
              disabled={!live}
            >
              Capture background <kbd>B</kbd>
            </button>
            <p className="section__note">
              {props.backgroundReady
                ? 'الخلفية متسجّلة — cloak شغال.'
                : 'لسه متسجّلتش: ٣٠ frame متوسط من غيرك في الكادر.'}
            </p>
          </section>

          <section className="section">
            <h2 className="section__title">
              <IconDroplet size={13} />
              Color
            </h2>
            <div className="colour">
              <span
                className={`colour__chip${colour === null ? ' colour__chip--empty' : ''}`}
                style={
                  colour === null ? undefined : { background: `hsl(${colour[0] * 2} 62% 48%)` }
                }
                aria-hidden="true"
              />
              <span className="colour__values">
                {colour === null ? (
                  <span>not picked</span>
                ) : (
                  <>
                    H {colour[0]} · S {colour[1]} · V {colour[2]}
                  </>
                )}
              </span>
            </div>
            <p className="section__note">
              اضغط على القماشة في الصورة تختار لونها، أو <kbd>C</kbd> ياخد اللي في النص.
            </p>
          </section>
        </div>

        <div className={`group${tab === 'Mode' ? ' group--on' : ''}`} role="tabpanel" aria-label="Mode">
          <section className="section">
            <h2 className="section__title">
              <IconLayers size={13} />
              Mode
            </h2>
            <div className="modes" role="group" aria-label="Mode">
              {MODES.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={`mode${props.mode === mode ? ' mode--on' : ''}`}
                  aria-pressed={props.mode === mode}
                  onClick={() => props.onMode(mode)}
                  disabled={!live}
                >
                  {mode}
                  <span className="mode__key">{SHORTCUTS[mode]}</span>
                </button>
              ))}
            </div>
            <div className="row" style={{ marginBlockStart: 'var(--sp-3)' }}>
              <button type="button" className="btn" onClick={props.onClear} disabled={!live}>
                Clear clones <kbd>X</kbd>
              </button>
              <button type="button" className="btn" onClick={props.onStop} disabled={!live}>
                <IconSquare size={12} /> Stop
              </button>
            </div>
          </section>

          <section className="section">
            <h2 className="section__title">
              <IconSliders size={13} />
              Controls
            </h2>
            <div className="sizes" role="group" aria-label="Resolution">
              <span className="sizes__label">Resolution</span>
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
          </section>
        </div>


      </div>
      <div className={`rail__read${tab === 'Readouts' ? ' rail__read--on' : ''}`}>
        <section className="section">
          <h2 className="section__title">Readouts</h2>
          <dl className="read">
            <div>
              <dt>FPS</dt>
              <dd>{live ? props.fps : '—'}</dd>
            </div>
            <div>
              <dt>Frame</dt>
              <dd>{stats === null ? '—' : `${Math.round(stats.frameMs)} ms`}</dd>
            </div>
            <div>
              <dt>Mask</dt>
              <dd>{stats === null ? '—' : `${Math.round(stats.maskMs)} ms`}</dd>
            </div>
            <div>
              <dt>Model</dt>
              <dd>{stats === null || stats.modelMs === 0 ? '—' : `${Math.round(stats.modelMs)} ms`}</dd>
            </div>
            <div>
              <dt>Cloak</dt>
              <dd>{stats === null ? '—' : `${stats.cloakPercent}%`}</dd>
            </div>
            <div>
              <dt>Clones</dt>
              <dd>{stats === null ? '—' : stats.clones}</dd>
            </div>
          </dl>
        </section>
      </div>
    </aside>
  );
}
