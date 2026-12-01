import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from "react";
import {useMotionRunning} from "./MotionRunning.js";
import {Activity, CircuitBoard} from "lucide-react";
import PinTiming from "./PinTiming.jsx";
import {busFrames, busPulses, busSize, drawBus, drawMode, modeFrames, modePulses, modeSize, pinKind, pinLabels} from "./CpuArtwork.js";

function useDiagramVisibility(ref, onHide) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let intersecting = typeof IntersectionObserver === "undefined";
    const update = () => {
      const showing=intersecting && !document.hidden;
      setVisible(showing);
      if(!showing) onHide?.();
    };
    const observer = intersecting ? null : new IntersectionObserver(([entry]) => {
      intersecting = entry.isIntersecting;
      update();
    });
    observer?.observe(ref.current);
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [ref,onHide]);
  return visible;
}

function pulseKeyframes(points, scaleX, scaleY) {
  let length = 0;
  const distances = points.map(([x, y], index) => {
    if (index) {
      const [previousX, previousY] = points[index - 1];
      length += Math.hypot(x - previousX, y - previousY);
    }
    return length;
  });
  return points.map(([x, y], index) => ({
    offset: distances[index] / length,
    opacity: 1,
    transform: `translate3d(${x * scaleX}px, ${y * scaleY}px, 0)`
  }));
}

function useCanvas(size, paint, pulses, revision, animate, duration) {
  const running=useMotionRunning();
  const canvas = useRef(null);
  const dots = useRef([]);
  const lastPulse = useRef(null);
  const visible = useDiagramVisibility(canvas);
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
    if (!context) return;
    context.setTransform(density, 0, 0, density, 0, 0);
    paint(context);
  }, [size, paint]);

  useLayoutEffect(() => {
    if (lastPulse.current === revision) return;
    lastPulse.current = revision;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!running || !visible || document.hidden || !animate || !pulses.length || motion.matches) return;

    const element = canvas.current;
    const {width, height} = element.getBoundingClientRect();
    const animations = pulses.map(({points}, index) => dots.current[index]?.animate?.(
      pulseKeyframes(points, width / size.width, height / size.height), {duration}
    ));
    const cancel = () => animations.forEach(animation => animation?.cancel());
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(([{contentRect}]) => {
      if (Math.abs(contentRect.width - width) > 1 || Math.abs(contentRect.height - height) > 1) cancel();
    });
    resize?.observe(element);
    motion.addEventListener?.("change", cancel);
    return () => {
      resize?.disconnect();
      motion.removeEventListener?.("change", cancel);
      cancel();
    };
  }, [size, pulses, revision, animate, duration, visible, running]);

  return {canvas, dots, visible};
}

function PulseDots({pulses, dots}) {
  return pulses.map(({id, color, radius, core}, index) => (
    <span key={id} aria-hidden="true" ref={element => { dots.current[index] = element; }} style={{
      position: "absolute", left: -radius, top: -radius, width: radius * 2, height: radius * 2,
      borderRadius: "50%", opacity: 0, pointerEvents: "none", backgroundColor: color,
      backgroundImage: core ? "radial-gradient(circle, #eef0fa 0 2px, transparent 2px)" : undefined
    }} />
  ));
}

function BusWiring({frame, revision, zoomed}) {
  const paint = useCallback(context => drawBus(context, frame), [frame]);
  const pulses = useMemo(() => busPulses(frame), [frame]);
  const {canvas, dots} = useCanvas(busSize, paint, pulses, revision, revision > 0, 850);
  // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Keyboard users can pan the enlarged wiring diagram.
  return <div tabIndex={0} className={`cpu-board-scroll${zoomed ? " zoomed" : ""}`} style={{position:"relative"}} aria-label="8088 wiring diagram">
    <figure aria-label={`${frame.title}. ${frame.why}`}><canvas className="cpu-board" ref={canvas} aria-hidden="true" /></figure>
    <PulseDots pulses={pulses} dots={dots} />
  </div>;
}

function BusDiagram({initialMode, initialWaits}) {
  const running=useMotionRunning();
  const [operation, setOperation] = useState(initialMode);
  const [waits, setWaits] = useState(initialWaits);
  const [zoomed, setZoomed] = useState(false);
  const [cycle, setCycle] = useState({step: 0, playing: false, revision: 0});
  const frames = useMemo(() => busFrames(operation, waits), [operation, waits]);
  const {step, playing, revision} = cycle;
  const frame = frames[step];
  const last = frames.length - 1;
  const [display, setDisplay] = useState('wiring');
  const stage = useRef(null);
  const stopPlayback=useCallback(()=>setCycle(old=>old.playing?{...old,playing:false}:old),[]);
  const visible=useDiagramVisibility(stage,stopPlayback);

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
    if (!playing || !visible || !running) return undefined;
    const timeout = window.setTimeout(() => {
      if (!document.hidden) setCycle(previous => ({
        step: previous.step + 1,
        playing: previous.step + 1 < last,
        revision: previous.revision + 1
      }));
    }, 2350);
    return () => window.clearTimeout(timeout);
  }, [playing, step, last, visible, running]);

  return (
    <section className="cpu-visual" aria-label="Animated 8088 pin states">
      <div className="cpu-settings">
        <fieldset className="cpu-switch" aria-label="Memory operation">
          {["read", "write"].map(mode => (
            <button type="button" className="btn" key={mode} aria-pressed={operation === mode}
              onClick={() => { setOperation(mode); show(0); }}>
              {mode === "read" ? "Read" : "Write"}
            </button>
          ))}
        </fieldset>
        <label className="cpu-waits">
          Wait states
          <select value={waits} onChange={event => { setWaits(Number(event.target.value)); show(0); }}>
            {[0, 1, 2].map(value => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <div className="cpu-controls">
          <button type="button" className="btn" disabled={!running} onClick={togglePlay}>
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
      </div>
      <fieldset className="cpu-display" aria-label="Diagram view">
        <button type="button" aria-pressed={display === 'wiring'} onClick={() => setDisplay('wiring')}><CircuitBoard size={16}/> Chip wiring</button>
        <button type="button" aria-pressed={display === 'timing'} onClick={() => setDisplay('timing')}><Activity size={16}/> Pin timing</button>
      </fieldset>
      <div className="cpu-stage" ref={stage}>
        {display === 'timing'
          ? <PinTiming frames={frames} step={step} show={show} />
          : <><BusWiring frame={frame} revision={revision} zoomed={zoomed} />
      <div className="cpu-rail" aria-label="Bus cycle states">
        {frames.map(({id}, index) => (
          <button type="button" className="cpu-phase" key={id} data-wait={id.startsWith("Tw") || undefined}
            aria-pressed={index === step} onClick={() => show(index)}>{id}</button>
        ))}
        <button type="button" className="btn cpu-zoom" aria-pressed={zoomed} onClick={() => setZoomed(!zoomed)}>
          {zoomed ? "Fit diagram" : "Zoom diagram"}
        </button>
      </div></>}
      </div>
      <aside className="cpu-inspector" aria-label="Selected phase">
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
      <div className="cpu-summary" aria-live="polite" aria-atomic="true">
        <p className="cpu-action">{frame.title}</p>
        <p className="cpu-reason">{frame.why}</p>
      </div>
      </aside>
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
  const paint = useCallback(context => drawMode(context, mode, frame), [mode, frame]);
  const pulses = useMemo(() => modePulses(frame), [frame]);
  const {canvas, dots} = useCanvas(modeSize, paint, pulses, `${mode}:${step}`, Boolean(frame.route), 700);

  return (
    <section className="scene cpu-mode-diagram" aria-label="8086 minimum and maximum mode wiring">
      <div className="scene-top">
        <fieldset className="cpu-mode-options" aria-label="8086 operating mode">
          {["min", "max"].map(option => (
            <button type="button" className="btn" key={option} aria-pressed={option === mode}
              onClick={() => { if (option !== mode) { setMode(option); setStep(0); } }}>
              {option === "min" ? "Minimum" : "Maximum"}
            </button>
          ))}
        </fieldset>
        <div className="scene-controls">
          <button type="button" className="btn advance" onClick={() => setStep((step + 1) % frames.length)}>
            {frame.next}
          </button>
        </div>
      </div>
      <div className="cpu-schematic-scroll" style={{position: "relative"}}>
        <figure aria-label="Simplified 8086 wiring to memory in minimum and maximum mode"><canvas className="cpu-schematic" ref={canvas} aria-hidden="true">
          The current signal path is described below.
        </canvas></figure>
        <PulseDots pulses={pulses} dots={dots} />
      </div>
      <div className="scene-annotation" aria-live="polite" aria-atomic="true">
        <p className="scene-action">{frame.action}</p>
        <p className="scene-explain">{frame.why}</p>
      </div>
    </section>
  );
}
