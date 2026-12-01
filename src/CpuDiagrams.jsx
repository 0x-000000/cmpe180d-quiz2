import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from "react";
import {busFrames, busSize, drawBus, drawMode, modeFrames, modeSize, pinKind, pinLabels} from "./CpuArtwork.js";

function useCanvas(size, paint, revision, animate, duration) {
  const canvas = useRef(null);
  useLayoutEffect(() => {
    const element = canvas.current;
    const density = size.density ?? Math.min(2, window.devicePixelRatio || 1);
    const width = Math.round(size.width * density);
    const height = Math.round(size.height * density);
    if (element.width !== width || element.height !== height) {
      element.width = width;
      element.height = height;
    }
    const context = element.getContext("2d");
    if (!context) return undefined;
    context.setTransform(density, 0, 0, density, 0, 0);
    paint(context);
    if (!animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    let started;
    let request = window.requestAnimationFrame(function tick(now) {
      started ??= now;
      const progress = Math.min(1, (now - started) / duration);
      paint(context, progress);
      if (progress < 1) request = window.requestAnimationFrame(tick);
    });
    return () => window.cancelAnimationFrame(request);
  }, [size, paint, revision, animate, duration]);
  return canvas;
}

function BusDiagram({initialMode, initialWaits}) {
  const [operation, setOperation] = useState(initialMode);
  const [waits, setWaits] = useState(initialWaits);
  const [zoomed, setZoomed] = useState(false);
  const [cycle, setCycle] = useState({step: 0, playing: false, revision: 0});
  const frames = useMemo(() => busFrames(operation, waits), [operation, waits]);
  const {step, playing, revision} = cycle;
  const frame = frames[step];
  const last = frames.length - 1;
  const paint = useCallback((context, progress) => drawBus(context, frame, progress), [frame]);
  const canvas = useCanvas(busSize, paint, revision, revision > 0 && frame.flow.length > 0, 850);

  function show(next, play = false) {
    setCycle(previous => ({step: next, playing: play, revision: previous.revision + 1}));
  }

  function togglePlay() {
    if (playing) {
      setCycle(previous => ({...previous, playing: false}));
      return;
    }
    const next = step === last ? 0 : step + 1;
    show(next, next < last);
  }

  useEffect(() => {
    if (!playing) return undefined;
    const timeout = window.setTimeout(() => {
      if (document.hidden) setCycle(previous => ({...previous, playing: false}));
      else setCycle(previous => ({
        step: previous.step + 1,
        playing: previous.step + 1 < last,
        revision: previous.revision + 1
      }));
    }, 2350);
    return () => window.clearTimeout(timeout);
  }, [playing, step, last]);

  return (
    <section className="cpu-visual" aria-label="Animated 8088 pin states">
      <div className="cpu-settings">
        <div className="cpu-switch" role="group" aria-label="Memory operation">
          {["read", "write"].map(mode => (
            <button type="button" className="btn" key={mode} aria-pressed={operation === mode}
              onClick={() => { setOperation(mode); show(0); }}>
              {mode === "read" ? "Read" : "Write"}
            </button>
          ))}
        </div>
        <label className="cpu-waits">
          Wait states
          <select value={waits} onChange={event => { setWaits(Number(event.target.value)); show(0); }}>
            {[0, 1, 2].map(value => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <div className="cpu-controls">
          <button type="button" className="btn" onClick={togglePlay}>
            {playing ? "Ⅱ Pause" : step === last ? "↻ Replay" : "▶ Play cycle"}
          </button>
          <button type="button" className="btn" aria-disabled={step === 0 || undefined}
            onClick={() => { if (step > 0) show(step - 1); }}>
            Back
          </button>
          <button type="button" className="btn primary" onClick={() => show(step === last ? 0 : step + 1)}>
            {step === last ? "Start over" : `Step to ${frames[step + 1].id}`}
          </button>
        </div>
        <button type="button" className="btn cpu-zoom" aria-pressed={zoomed} onClick={() => setZoomed(!zoomed)}>
          {zoomed ? "Fit diagram" : "Zoom diagram"}
        </button>
      </div>
      <div className={`cpu-board-scroll${zoomed ? " zoomed" : ""}`} tabIndex={0} aria-label="8088 wiring diagram">
        <canvas className="cpu-board" ref={canvas} role="img" aria-label={`${frame.title}. ${frame.why}`} />
      </div>
      <div className="cpu-rail" aria-label="Bus cycle states">
        {frames.map(({id}, index) => (
          <button type="button" className="cpu-phase" key={id} data-wait={id.startsWith("Tw") || undefined}
            aria-pressed={index === step} onClick={() => show(index)}>{id}</button>
        ))}
      </div>
      <div className="cpu-levels" aria-label="Current pin levels">
        {pinLabels.map(([id, label]) => (
          <div className="cpu-level" key={id} data-level={pinKind(id, frame)}>
            <span className="cpu-level-label">{label}</span>
            <strong>{id === "ad" ? (frame.ad ? `${frame.ad} · ${frame.owner} drives` : "No valid byte") :
              frame[id] ? "1 · high" : "0 · low"}</strong>
          </div>
        ))}
      </div>
      <p className="cpu-key">RD# and WR# are active-low. A 0 turns them on.</p>
      <div className="cpu-summary" role="status">
        <p className="cpu-action">{frame.title}</p>
        <p className="cpu-reason">{frame.why}</p>
      </div>
    </section>
  );
}

export function CpuBusDiagram({initialMode = "read", initialWaits = 1}) {
  return <BusDiagram key={`${initialMode}-${initialWaits}`} initialMode={initialMode} initialWaits={initialWaits} />;
}

export function CpuModeDiagram() {
  const [mode, setMode] = useState("min");
  const [step, setStep] = useState(0);
  const frames = modeFrames[mode];
  const frame = frames[step];
  const paint = useCallback((context, progress) => drawMode(context, mode, frame, progress), [mode, frame]);
  const canvas = useCanvas(modeSize, paint, step, Boolean(frame.route), 700);

  return (
    <section className="scene cpu-mode-diagram" aria-label="8086 minimum and maximum mode wiring">
      <div className="scene-top">
        <div className="cpu-mode-options" role="group" aria-label="8086 operating mode">
          {["min", "max"].map(option => (
            <button type="button" className="btn" key={option} aria-pressed={option === mode}
              onClick={() => { if (option !== mode) { setMode(option); setStep(0); } }}>
              {option === "min" ? "Minimum" : "Maximum"}
            </button>
          ))}
        </div>
      </div>
      <div className="cpu-schematic-scroll">
        <canvas className="cpu-schematic" ref={canvas} role="img" aria-label="Simplified 8086 wiring to memory in minimum and maximum mode">
          The current signal path is described below.
        </canvas>
      </div>
      <div className="scene-annotation" role="status">
        <p className="scene-action">{frame.action}</p>
        <p className="scene-explain">{frame.why}</p>
      </div>
      <div className="scene-controls">
        <button type="button" className="btn advance" onClick={() => setStep((step + 1) % frames.length)}>
          {frame.next}
        </button>
      </div>
    </section>
  );
}
