const signals = [
  ["ale", "ALE", "lime"],
  ["rd", "RD#", "lavender"],
  ["wr", "WR#", "lavender"],
  ["ready", "READY", "cyan"],
];

function wavePath(frames, signal) {
  return frames
    .map(
      (frame, i) =>
        (i ? "V" : "M0 ") + (frame[signal] ? 9 : 30) + "H" + (i + 1) * 100,
    )
    .join("");
}

export default function PinTiming({ frames, step, show }) {
  const width = 100 * frames.length;
  const band = {
    width: 100 / frames.length + "%",
    transform: `translateX(${step * 100}%)`,
  };
  return (
    <div className="timing" aria-label="Pin timing diagram">
      <div className="timing-row">
        <span className="timing-label">Phase</span>
        <div className="timing-phases" aria-label="Select a bus phase">
          {frames.map((f, i) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={i === step}
              onClick={() => show(i)}
            >
              {f.id}
            </button>
          ))}
        </div>
      </div>
      {signals.map(([id, label, tone]) => (
        <div key={id} className="timing-row" data-ink={tone}>
          <span className="timing-label">
            {label}
            <b>{frames[step][id]}</b>
          </span>
          <div className="wave">
            <i className="wave-band" style={band} />
            <svg
              viewBox={`0 0 ${width} 39`}
              preserveAspectRatio="none"
              role="img"
              aria-label={
                label +
                " levels: " +
                frames.map((f) => f.id + " " + f[id]).join(", ")
              }
            >
              {frames.slice(1).map((f, i) => (
                <path
                  key={f.id}
                  d={`M${(i + 1) * 100} 0v39`}
                  className="wave-divider"
                />
              ))}
              <path d={wavePath(frames, id)} className="wave-trace" />
            </svg>
          </div>
        </div>
      ))}
      <div className="timing-row">
        <span className="timing-label">AD7–0</span>
        <div className="wave-data">
          {frames.map((f, i) => (
            <span key={f.id} data-selected={i === step}>
              {f.ad || "—"}
            </span>
          ))}
        </div>
      </div>
      <p>
        High is 1. Low is 0. Each column shows one clock phase. Edges are
        schematic.
      </p>
    </div>
  );
}
