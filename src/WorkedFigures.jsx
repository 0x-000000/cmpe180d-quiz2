import { useState } from "react";
import { DigitFigure, JumpFigure } from "./BenchFigures.jsx";
import { experimentSteps } from "./data/workbench.js";

const speeds = [250, 450, 600, 750];
const budget = (waits) => 3 * 200 - 110 - 30 + waits * 200;

function MemoryBudget({ stage }) {
  const [speed, setSpeed] = useState(600);
  const waits =
    stage === 0 ? 0 : Math.max(0, Math.ceil((speed - budget(0)) / 200));
  const available = budget(waits);
  const deadline = 200 * (3 + waits);
  return (
    <div className="budget-art">
      <div className="budget-heading">
        <h3>Time available to RAM</h3>
        <strong>{available} ns</strong>
      </div>
      <svg
        className="budget-scale"
        role="img"
        viewBox={`0 0 1000 ${stage ? 36 : 18}`}
        preserveAspectRatio="none"
        aria-label={`Sample at ${deadline} ns. Address delay 110 ns, read window ${available} ns, data setup 30 ns.`}
      >
        <rect width="1000" height="16" fill="var(--surface-2)" />
        <rect width="110" height="16" fill="var(--lavender)" />
        <rect x="110" width={available} height="16" fill="var(--lime)" />
        <rect x={110 + available} width="30" height="16" fill="var(--cyan)" />
        {stage > 0 ? (
          <rect
            x="110"
            y="23"
            width={speed}
            height="10"
            fill="var(--foreground)"
          />
        ) : null}
      </svg>
      <div className="budget-key">
        <span>
          Address delay <b>110 ns</b>
        </span>
        <span>
          Read window <b>{available} ns</b>
        </span>
        <span>
          Setup <b>30 ns</b>
        </span>
      </div>
      {stage > 0 ? (
        <>
          <div className="speed-choices">
            <span>White bar · memory access time</span>
            {speeds.map((ns) => (
              <button
                key={ns}
                type="button"
                aria-pressed={ns === speed}
                onClick={() => setSpeed(ns)}
              >
                {ns} ns
              </button>
            ))}
          </div>
          <p aria-live="polite">
            {waits
              ? `${budget(waits - 1)} ns is too short for this chip. ${waits} extra clock${waits === 1 ? "" : "s"} gives ${available} ns.`
              : `The chip finishes within 460 ns. It needs 0 waits.`}
          </p>
        </>
      ) : (
        <p>
          Three 200 ns clocks reach the sample point. Subtract the time before
          the address is valid and the setup time the CPU needs at the end.
        </p>
      )}
    </div>
  );
}

export function WorkedFigure({ number, stage }) {
  if (number === 2)
    return <DigitFigure step={experimentSteps("digits", 0)[stage + 1]} />;
  if (number === 9) {
    const index = stage === 1 ? 2 : 3;
    return (
      <JumpFigure
        step={experimentSteps("jump", stage === 0 ? 0 : 1)[index]}
        index={index}
      />
    );
  }
  return <MemoryBudget stage={stage} />;
}
