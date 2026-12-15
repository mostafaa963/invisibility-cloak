import { useCallback, useEffect, useRef, useState } from 'react';
import { HelpSheet } from './components/HelpSheet';
import { Rail } from './components/Rail';
import { Stage } from './components/Stage';
import { Strip } from './components/Strip';
import { Telemetry } from './components/Telemetry';
import { MODES } from './engine/session';
import { SIZES, useEngine } from './hooks/useEngine';

const HELP_KEY = 'cloak.help.seen';

export default function App() {
  const engine = useEngine();
  const [helpOpen, setHelpOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // one picker for the whole page: the rail button, the stage buttons and SPACE
  const openPicker = useCallback(() => fileRef.current?.click(), []);

  // first visit: the sheet explains the four steps before anything else
  useEffect(() => {
    try {
      if (window.localStorage.getItem(HELP_KEY) === null) setHelpOpen(true);
    } catch {
      // storage blocked: no first-run sheet, the button is still there
    }
  }, []);

  const closeHelp = useCallback(() => {
    setHelpOpen(false);
    try {
      window.localStorage.setItem(HELP_KEY, '1');
    } catch {
      // ignore
    }
  }, []);

  const pickCentre = useCallback(() => {
    const canvas = engine.canvasRef.current;
    if (canvas === null) return;
    engine.pickAt(Math.round(canvas.width / 2), Math.round(canvas.height / 2));
  }, [engine]);

  // the same keys the desktop program uses, plus space for start / stop
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName ?? '';
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
      const key = event.key.toLowerCase();
      if (key === 'escape') {
        setHelpOpen(false);
        return;
      }
      if (key === '?' || (key === '/' && event.shiftKey)) {
        setHelpOpen((open) => !open);
        return;
      }
      if (key === ' ' && tag !== 'BUTTON') {
        event.preventDefault();
        if (engine.status === 'live') engine.stop();
        else openPicker();
        return;
      }
      if (key === 'b') engine.captureBackground();
      else if (key === 'c') pickCentre();
      else if (key === 'x') engine.clearClones();
      else if (['1', '2', '3', '4'].includes(key)) {
        const mode = MODES[Number(key) - 1];
        if (mode !== undefined) engine.setMode(mode);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [engine, openPicker, pickCentre]);

  return (
    <div className="app">
      <Rail
        status={engine.status}
        mode={engine.mode}
        colour={engine.colour}
        sizeIndex={engine.sizeIndex}
        backgroundReady={engine.stats?.backgroundReady ?? false}
        backgroundFrames={Math.round((engine.stats?.backgroundProgress ?? 0) * 30)}
        source={engine.source}
        frameLabel={(SIZES[engine.sizeIndex] ?? SIZES[0]).label}
        onPickVideo={openPicker}
        onBackground={engine.captureBackground}
        onFile={(file) => void engine.startFromFile(file)}
        onDemo={() => void engine.startDemo()}
        onMode={engine.setMode}
        onSize={engine.setSizeIndex}
        onClear={engine.clearClones}
        onStop={engine.stop}
        onHelp={() => setHelpOpen(true)}
      />

      <div className="main">
        <Strip videoRef={engine.videoRef} canvasRef={engine.canvasRef} />
        <Stage
          status={engine.status}
          error={engine.error}
          videoRef={engine.videoRef}
          canvasRef={engine.canvasRef}
          stats={engine.stats}
          backgroundCapturing={engine.backgroundCapturing}
          backgroundFrames={engine.backgroundFrames}
          backgroundReady={engine.stats?.backgroundReady ?? false}
          modelLoading={engine.model.loading}
          modelPercent={
            engine.model.total === 0 ? 0 : Math.round((engine.model.loaded / engine.model.total) * 100)
          }
          onPickVideo={openPicker}
          onDemo={() => void engine.startDemo()}
          onPick={engine.pickAt}
        />
        <Telemetry status={engine.status} fps={engine.fps} stats={engine.stats} />
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="video/*"
        className="visually-hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file !== undefined) void engine.startFromFile(file);
          event.target.value = '';
        }}
      />

      <HelpSheet open={helpOpen} onClose={closeHelp} />
    </div>
  );
}
