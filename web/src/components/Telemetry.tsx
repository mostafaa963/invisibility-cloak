import { THREADS } from '../engine/model';
import type { FrameStats } from '../engine/session';
import type { Status } from '../hooks/useEngine';

interface TelemetryProps {
  status: Status;
  fps: number;
  stats: FrameStats | null;
}

export function Telemetry({ status, fps, stats }: TelemetryProps) {
  const live = status === 'live';
  const value = (text: string) => (live && stats !== null ? text : '—');

  return (
    <div className="telemetry">
      <span className="telemetry__id">
        PP-HumanSeg · wasm · {THREADS} {THREADS === 1 ? 'thread' : 'threads'}
      </span>
      <dl className="telemetry__cells">
        <div>
          <dt>CLOAK</dt>
          <dd>{value(`${stats?.cloakPercent ?? 0}%`)}</dd>
        </div>
        <div>
          <dt>CLONES</dt>
          <dd>{value(String(stats?.clones ?? 0))}</dd>
        </div>
        <div>
          <dt>MASK</dt>
          <dd>{value(`${Math.round(stats?.maskMs ?? 0)} ms`)}</dd>
        </div>
        <div>
          <dt>FRAME</dt>
          <dd>{value(`${Math.round(stats?.frameMs ?? 0)} ms`)}</dd>
        </div>
        <div>
          <dt>FPS</dt>
          <dd>{live ? String(fps) : '—'}</dd>
        </div>
      </dl>
    </div>
  );
}
