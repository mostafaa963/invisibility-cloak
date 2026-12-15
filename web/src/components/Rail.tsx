import { useRef } from 'react';
import { MODES, type Mode } from '../engine/session';
import { SIZES } from '../hooks/useEngine';
import type { Hsv } from '../engine/pipeline';
import type { SourceInfo, Status } from '../hooks/useEngine';

interface RailProps {
  status: Status;
  mode: Mode;
  colour: Hsv | null;
  sizeIndex: number;
  backgroundReady: boolean;
  backgroundFrames: number;
  source: SourceInfo | null;
  frameLabel: string;
  onCamera: () => void;
  onBackground: () => void;
  onFile: (file: File) => void;
  onDemo: () => void;
  onMode: (mode: Mode) => void;
  onSize: (index: number) => void;
  onClear: () => void;
  onStop: () => void;
  onHelp: () => void;
}

const SHORTCUTS: Record<Mode, string> = {
  CLOAK: '1',
  CLONES: '2',
  'FADING CLONES': '3',
  'CLOAK + CLONES': '4',
};

const KEYS: Array<[string, string]> = [
  ['Start / Stop', 'SPACE'],
  ['Background', 'B'],
  ['Color', 'C'],
  ['Mode', '1–4'],
];

const STATUS_LABEL: Record<Status, string> = {
  idle: 'IDLE',
  starting: 'STARTING',
  live: 'LIVE',
  error: 'ERROR',
};

export function Rail(props: RailProps) {
  const { status, colour } = props;
  const live = status === 'live';
  const fileRef = useRef<HTMLInputElement | null>(null);

  const sourceKind = props.source?.kind ?? null;
  const backgroundNote = props.backgroundReady
    ? `الخلفية محفوظة · ${props.frameLabel} · ${props.backgroundFrames} frame`
    : 'صوّر الغرفة فاضية مرة واحدة — دي الصورة اللي هتاخد مكان الجسم.';

  return (
    <aside className="panel" aria-label="Controls">
      <header className="panel__head">
        <div className="panel__id">
          <h1 className="panel__title">العباءة الخفية</h1>
          <p className="panel__sub">INVISIBILITY CLOAK · v0.4</p>
        </div>
        <div className="panel__state">
          <span className={`pill pill--${status}`}>
            {STATUS_LABEL[status]}
            <span className="pill__dot" aria-hidden="true" />
          </span>
          <button type="button" className="helpbtn" onClick={props.onHelp} aria-label="Help">
            ?
          </button>
        </div>
      </header>

      <div className="panel__body">
        <section className="sec">
          <div className="sec__head">
            <h2 className="sec__title">SOURCE</h2>
            <span className="sec__hint">مين الصورة</span>
          </div>
          <div className="seg" role="group" aria-label="Source">
            <button type="button" className="seg__cell" disabled={live} onClick={props.onDemo}>
              Demo
            </button>
            <button
              type="button"
              className={`seg__cell${sourceKind === 'file' ? ' seg__cell--on' : ''}`}
              disabled={live}
              onClick={() => fileRef.current?.click()}
            >
              Video file
            </button>
            <button
              type="button"
              className={`seg__cell${sourceKind === 'camera' ? ' seg__cell--on' : ''}`}
              disabled={live}
              onClick={props.onCamera}
            >
              Camera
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
        </section>

        <section className="sec">
          <div className="sec__head">
            <h2 className="sec__title">BACKGROUND</h2>
            <span className="sec__hint">اللي بيبان مكانك</span>
          </div>
          <button
            type="button"
            className="btn btn--field"
            onClick={props.onBackground}
            disabled={!live}
          >
            <kbd>B</kbd>
            Capture background
          </button>
          <p className="sec__note">{backgroundNote}</p>
        </section>

        <section className="sec">
          <div className="sec__head">
            <h2 className="sec__title">COLOR</h2>
            <span className="sec__hint">لون الإخفاء</span>
          </div>
          <div className="colour">
            <span
              className={`colour__chip${colour === null ? ' colour__chip--empty' : ''}`}
              style={colour === null ? undefined : { background: `hsl(${colour[0] * 2} 62% 48%)` }}
              aria-hidden="true"
            />
            <span className="colour__value">
              {colour === null ? 'not picked' : `H ${colour[0]} · S ${colour[1]} · V ${colour[2]}`}
            </span>
          </div>
          <p className="sec__note">دوس على أي حاجة في الصورة تاخد لونها، أو C عشان تختار عشوائي.</p>
        </section>

        <section className="sec">
          <div className="sec__head">
            <h2 className="sec__title">MODE</h2>
            <span className="sec__hint">شكل الإخفاء</span>
          </div>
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
        </section>

        <section className="sec">
          <div className="sec__head">
            <h2 className="sec__title">RESOLUTION</h2>
            <span className="sec__hint">مقاس المعالجة</span>
          </div>
          <div className="chips" role="group" aria-label="Resolution">
            {SIZES.map((size, index) => (
              <button
                key={size.label}
                type="button"
                className={`chipbtn${props.sizeIndex === index ? ' chipbtn--on' : ''}`}
                aria-pressed={props.sizeIndex === index}
                onClick={() => props.onSize(index)}
              >
                {size.label}
              </button>
            ))}
          </div>
        </section>

        <section className="sec">
          <div className="sec__head">
            <h2 className="sec__title">SHORTCUTS</h2>
            <span className="sec__hint">من الكيبورد</span>
          </div>
          <dl className="keys">
            {KEYS.map(([label, key]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  <kbd>{key}</kbd>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <footer className="panel__foot">
        {live ? (
          <button type="button" className="action action--stop" onClick={props.onStop}>
            <kbd>SPACE</kbd>
            <span>Stop</span>
          </button>
        ) : (
          <button type="button" className="action action--go" onClick={props.onCamera}>
            <kbd>SPACE</kbd>
            <span>Start camera</span>
          </button>
        )}
        {live && (
          <button type="button" className="btn btn--ghost btn--wide" onClick={props.onClear}>
            Clear clones
          </button>
        )}
      </footer>
    </aside>
  );
}
