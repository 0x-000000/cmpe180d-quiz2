import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import {useMotionRunning} from "./MotionRunning.js";

function sceneFrames(scene) {
  const defaults = Object.fromEntries(
    scene.tracks.flatMap(track => track.cells.map(cell => [cell.id, cell.value ?? "—"]))
  );
  let values = defaults;
  return scene.frames.map(frame => {
    values = { ...values, ...frame.values };
    return { ...frame, values, active: new Set(frame.active) };
  });
}

export default function Scene({scene}) {
  const running=useMotionRunning();
  const frames = useMemo(() => sceneFrames(scene), [scene]);
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [choice, setChoice] = useState(null);
  const [visible, setVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const board = useRef(null);
  const dot = useRef(null);
  const prediction = useRef(null);
  const previous = useRef(0);
  const inView = useRef(true);
  const guess = scene.predict;
  const last = frames.length - 1;
  const frame = frames[position];
  const prior = frames[position - 1];
  const nextAction = frames[position + 1]?.action;
  const pauseAt = choice === null ? guess?.at : undefined;

  function seek(target, play = false) {
    setPosition(target);
    setPlaying(play && visible && target < last && target !== pauseAt);
  }

  function playOrPause() {
    if (playing) setPlaying(false);
    else if (position === last) {
      setChoice(null);
      setPosition(0);
      setPlaying(visible && guess?.at !== 0 && last > 0);
    } else if (position === pauseAt) prediction.current?.querySelector("button")?.focus();
    else seek(position + 1, true);
  }

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const applyPreference = () => setReducedMotion(preference.matches);
    const applyVisibility = () => {
      const showing = inView.current && !document.hidden;
      setVisible(showing);
      if (!showing) setPlaying(false);
    };
    const observer = typeof IntersectionObserver === "function" ? new IntersectionObserver(([entry]) => {
      inView.current = entry.intersectionRatio > 0;
      applyVisibility();
    }) : null;
    if (board.current) observer?.observe(board.current);
    applyPreference();
    applyVisibility();
    preference.addEventListener("change", applyPreference);
    document.addEventListener("visibilitychange", applyVisibility);
    return () => {
      observer?.disconnect();
      preference.removeEventListener("change", applyPreference);
      document.removeEventListener("visibilitychange", applyVisibility);
    };
  }, []);

  useEffect(() => {
    if (!playing || !visible || !running) return undefined;
    const timer = window.setTimeout(() => {
      if (!inView.current || document.hidden) {
        setPlaying(false);
        return;
      }
      const target = position + 1;
      setPosition(target);
      if (target >= last || target === pauseAt) setPlaying(false);
    }, 1900);
    return () => window.clearTimeout(timer);
  }, [last, pauseAt, playing, position, visible, running]);

  useLayoutEffect(() => {
    const oldPosition = previous.current;
    previous.current = position;
    const element = board.current;
    if (!running || oldPosition === position || !visible || reducedMotion || document.hidden || !element?.animate) return undefined;

    const tiles = new Map([...element.querySelectorAll("[data-cell-id]")].map(tile => [tile.dataset.cellId, tile]));
    const pulses = element.querySelectorAll('.scene-connector[data-active="true"] .scene-pulse');
    let transfer = null;
    if (position > oldPosition && frame.transfer) {
      const bounds = element.getBoundingClientRect();
      const points = frame.transfer.map(id => {
        const {left, right, top, bottom} = tiles.get(id).getBoundingClientRect();
        return {x: (left + right) / 2 - bounds.left, y: (top + bottom) / 2 - bounds.top};
      });
      if (points.every(point => point.x >= 0 && point.x <= bounds.width)) transfer = points;
    }

    const animations = [];
    for (const [id, tile] of tiles) {
      if (frame.values[id] !== frames[oldPosition].values[id]) {
        animations.push(tile.lastElementChild.animate([
          {opacity: .35, transform: "translateY(6px)"}, {opacity: 1, transform: "translateY(0)"}
        ], {duration: 260, easing: "cubic-bezier(.2,.8,.2,1)"}));
      }
    }

    for (const pulse of pulses) {
      animations.push(pulse.animate([
        {transform: "translateX(-2px)", opacity: .2},
        {offset: .2, opacity: 1},
        {offset: .82, opacity: 1},
        {transform: "translateX(17px)", opacity: 0}
      ], {duration: 680, easing: "ease-out"}));
    }
    if (transfer) {
      const [from, to] = transfer;
      animations.push(dot.current.animate([
        {offset: 0, transform: `translate(${from.x}px, ${from.y}px) scale(.65)`, opacity: 0},
        {offset: .17, opacity: 1},
        {offset: .83, opacity: 1},
        {offset: 1, transform: `translate(${to.x}px, ${to.y}px) scale(1.3)`, opacity: 0}
      ], {duration: 680, easing: "cubic-bezier(.23,.65,.35,1)"}));
    }

    return () => animations.forEach(animation => animation.cancel());
  }, [frame, frames, position, reducedMotion, visible, running]);

  const stack = scene.tracks.some(track => track.style === "stack");
  return <section className="scene" aria-label={scene.title}>
    <header className="scene-top">
      <span className="scene-count">Frame {position + 1} of {frames.length}</span>
      <div className="scene-controls">
        <button type="button" className="btn play" disabled={!running} onClick={playOrPause}>{playing ? "Ⅱ Pause" : position === last ? "↻ Replay" : "▶ Play"}</button>
        <button type="button" className="btn" aria-disabled={position === 0} onClick={() => seek(Math.max(0, position - 1))}>← Back</button>
        <button type="button" className="btn advance" title={nextAction} aria-disabled={position === last} onClick={() => seek(Math.min(last, position + 1))}>
          {nextAction && nextAction.length <= 27 ? `${nextAction} →` : "Next frame →"}
        </button>
      </div>
    </header>
    <div ref={board} className={stack ? "scene-board has-stack" : "scene-board"}>
      {scene.tracks.map(track => {
        const connected = track.style === "flow" || track.style === "timeline";
        const scrollable = track.cells.length >= 4 && track.style !== "stack";
        return <section className="scene-track" data-tone={track.tone} key={track.label}>
          <h3 className="scene-track-title">{track.label}</h3>
          {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Wide register rows support keyboard scrolling. */}
          <div className="track-scroll" tabIndex={scrollable ? 0 : undefined} aria-label={scrollable ? `${track.label} (scroll for more)` : undefined}>
            <div className={`scene-cells ${track.style}`}>
              {track.cells.map((cell, index) => {
                const from = track.cells[index - 1]?.id;
                const transfer = Boolean(prior && frame.active.has(cell.id) && (frame.active.has(from) || prior.active.has(from)));
                return <Fragment key={cell.id}>
                  {connected && index > 0 ? <span className="scene-connector" data-active={transfer} aria-hidden="true">{transfer ? <i className="scene-pulse" /> : null}</span> : null}
                  <div className="scene-cell" data-cell-id={cell.id} data-tone={cell.tone} data-active={frame.active.has(cell.id)}>
                    <span className="scene-cell-label">{cell.label}</span>
                    <div className="scene-cell-value">{frame.values[cell.id]}</div>
                  </div>
                </Fragment>;
              })}
            </div>
          </div>
        </section>;
      })}
      <span ref={dot} className="moving-dot" aria-hidden="true" style={{opacity: 0}} />
    </div>
    <div className="scene-annotation" aria-live="polite" aria-atomic="true">
      <p className="scene-action">{frame.action}</p>
      <p className="scene-explain">{frame.say}</p>
    </div>
    {guess?.at === position ? <section className="scene-predict" ref={prediction}>
      <p className="tag">Predict the next step</p>
      <h3>{guess.prompt}</h3>
      <div className="options">
        {guess.options.map((option, index) => <button type="button" key={option} aria-pressed={choice === index}
          className={`btn option${choice === index && choice !== guess.correct ? " wrong" : ""}`} onClick={() => setChoice(index)}>{option}</button>)}
      </div>
      <p className={`feedback${choice !== null && choice !== guess.correct ? " wrong" : ""}`} aria-live="polite" aria-atomic="true">
        {choice !== null ? `${choice === guess.correct ? "Correct" : "Check the reasoning"} · ${guess.why}` : null}
      </p>
    </section> : null}
  </section>;
}
