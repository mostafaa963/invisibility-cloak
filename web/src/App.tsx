import { useCallback, useEffect, useState } from 'react';
import { Header } from './components/Header';
import { HelpSheet } from './components/HelpSheet';
import { Rail } from './components/Rail';
import { Stage } from './components/Stage';
import { MODES } from './engine/session';
import { useEngine } from './hooks/useEngine';

const HELP_KEY = 'cloak.help.seen';

export default function App() {
  const engine = useEngine();
  const [helpOpen, setHelpOpen] = useState(false);

  // first visit: the sheet explains the three steps before anything else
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

  // keyboard shortcuts, the same keys the desktop program uses
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target !== null && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      const key = event.key.toLowerCase();
      if (key === 'escape') {
        setHelpOpen(false);
        return;
      }
      if (key === '?' || (key === '/' && event.shiftKey)) {
        setHelpOpen((open) => !open);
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
  }, [engine, pickCentre]);

  const backgroundReady = engine.stats?.backgroundReady ?? false;

  return (
    <div className="shell">
      <Header
        status={engine.status}
        fps={engine.fps}
        frameMs={engine.stats?.frameMs ?? null}
        onHelp={() => setHelpOpen(true)}
      />

      <main className="layout">
        <Stage
          status={engine.status}
          error={engine.error}
          videoRef={engine.videoRef}
          canvasRef={engine.canvasRef}
          backgroundCapturing={engine.backgroundCapturing}
          backgroundFrames={engine.backgroundFrames}
          backgroundReady={backgroundReady}
          modelLoading={engine.model.loading}
          modelPercent={
            engine.model.total === 0 ? 0 : Math.round((engine.model.loaded / engine.model.total) * 100)
          }
          onStart={() => void engine.start()}
          onFile={(file) => void engine.startFromFile(file)}
          onDemo={() => void engine.startDemo()}
          onPick={engine.pickAt}
        />

        <Rail
          status={engine.status}
          mode={engine.mode}
          colour={engine.colour}
          stats={engine.stats}
          fps={engine.fps}
          sizeIndex={engine.sizeIndex}
          backgroundReady={backgroundReady}
          source={engine.source}
          onCamera={() => void engine.start()}
          onBackground={engine.captureBackground}
          onFile={(file) => void engine.startFromFile(file)}
          onDemo={() => void engine.startDemo()}
          onMode={engine.setMode}
          onSize={engine.setSizeIndex}
          onClear={engine.clearClones}
          onStop={engine.stop}
        />
      </main>

      <footer className="foot">
        <span>
          مشروع التخرج · Computational Perception — نفس خطوات <code>parts/</code> منفّذة في المتصفح.
        </span>
        <span className="foot__en">PP-HumanSeg · onnxruntime-web · wasm</span>
      </footer>

      <HelpSheet open={helpOpen} onClose={closeHelp} />
    </div>
  );
}
