import { IconHelp } from './icons';
import type { Status } from '../hooks/useEngine';

interface HeaderProps {
  status: Status;
  fps: number;
  frameMs: number | null;
  onHelp: () => void;
}

const LABELS: Record<Status, string> = {
  idle: 'Idle',
  starting: 'Starting',
  live: 'Live',
  error: 'Error',
};

export function Header({ status, fps, frameMs, onHelp }: HeaderProps) {
  return (
    <header className="bar">
      <div className="bar__id">
        <h1 className="bar__name">العباءة الخفية</h1>
        <p className="bar__sub">Invisibility Cloak · PP-HumanSeg · onnxruntime-web</p>
      </div>

      <div className="bar__state">
        <span className={`pill pill--${status}`}>
          <span className="pill__dot" aria-hidden="true" />
          {LABELS[status]}
        </span>
        <dl className="hud">
          <div>
            <dt>FPS</dt>
            <dd>{status === 'live' ? fps : '—'}</dd>
          </div>
          <div>
            <dt>Frame</dt>
            <dd>{frameMs === null ? '—' : `${Math.round(frameMs)} ms`}</dd>
          </div>
        </dl>
        <button type="button" className="iconbtn" onClick={onHelp} aria-label="Help">
          <IconHelp />
        </button>
      </div>
    </header>
  );
}
