import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  ink as C,
  nets,
  outline as contactPath,
  parts,
  project,
  routes,
} from "./boardGeometry.js";
import { useMotionRunning } from "./MotionRunning.js";
import { hex } from "./data/workbench.js";

const points = (path, height = 0) =>
  path.map((p) => project(p, height).join(",")).join(" ");
const corners = (x, y, w, d) => [
  [x, y],
  [x + w, y],
  [x + w, y + d],
  [x, y + d],
];
function Package({ x, y, w, d, height = 12, pins, name, color }) {
  const top = corners(x, y, w, d);
  const p = (i, z) => project(top[i], z).join(",");
  return (
    <g>
      {[0, 1].map((side) =>
        Array.from({ length: pins }, (_, i) => {
          const px = x + 5 + ((w - 10) * (i + 0.5)) / pins;
          const py = side ? y + d : y;
          const reach = side ? 7 : -7;
          return (
            <polyline
              key={i}
              points={[
                project([px, py + reach]),
                project([px, py + reach * 0.5], 1),
                project([px, py], 5),
              ]
                .map((p) => p.join(","))
                .join(" ")}
              fill="none"
              stroke="#a1a1aa"
              strokeWidth="2.15"
              strokeLinejoin="round"
            />
          );
        }),
      )}
      <polygon
        points={[p(3, height), p(2, height), p(2, 0), p(3, 0)].join(" ")}
        fill="#303037"
        stroke="#62626c"
      />
      <polygon
        points={[p(1, height), p(2, height), p(2, 0), p(1, 0)].join(" ")}
        fill="#242428"
        stroke="#62626c"
      />
      <polygon
        points={points(top, height)}
        fill="#303037"
        stroke={color}
        strokeWidth="1.5"
      />
      <polygon
        points={points(corners(x + 3, y + 3, w - 6, d - 6), height + 0.3)}
        fill="none"
        stroke="#62626c"
        strokeWidth=".75"
      />
      <g
        transform={`matrix(.99 .30 -.73 .54 ${project([x, y], height + 0.6).join(" ")})`}
      >
        <circle cx="8" cy="8" r="2.6" fill={color} />
        <path
          d={`M0 ${d / 2 - 5} a5 5 0 0 1 0 10`}
          fill="none"
          stroke="#a1a1aa"
          strokeWidth="1.4"
        />
        <text
          x={w / 2 + 2}
          y={d / 2 + 5}
          fill={color}
          textAnchor="middle"
          fontSize={name.length > 4 ? 13 : 20}
          fontWeight="680"
          fontFamily="ui-monospace, monospace"
        >
          {name}
        </text>
      </g>
    </g>
  );
}

function useSignalTravel(ref, path, revision) {
  const running = useMotionRunning();
  useEffect(() => {
    const element = ref.current;
    if (!running || !element || !path || !element.animate || document.hidden)
      return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;
    const board = element.ownerSVGElement;
    const { top, bottom } = board.getBoundingClientRect();
    if (bottom <= 0 || top >= window.innerHeight) return;
    let length = 0;
    const distances = path.map(([x, y], i) => {
      if (i) length += Math.hypot(x - path[i - 1][0], y - path[i - 1][1]);
      return length;
    });
    const animation = element.animate(
      path.map(([x, y], i) => ({
        transform: `translate(${x}px, ${y}px)`,
        offset: distances[i] / length,
        opacity: i === 0 || i === path.length - 1 ? 0 : 1,
      })),
      { duration: 760, easing: "ease-in-out" },
    );
    const stop = () => animation.cancel();
    const onVisibility = () => {
      if (document.hidden) stop();
    };
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) stop();
          });
    observer?.observe(board);
    media.addEventListener("change", stop);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      observer?.disconnect();
      media.removeEventListener("change", stop);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [ref, path, revision, running]);
}

const travels = Object.fromEntries(
  Object.entries(routes).map(([id, route]) => {
    const path = nets[route.net].map((p) => project(p, 1));
    return [id, route.reverse ? path.reverse() : path];
  }),
);

const ThreeBoard = lazy(() => import("./ThreeBoard.jsx"));

export function Board({ frame }) {
  const [ready, setReady] = useState(false);
  const dot = useRef(null);
  const route = routes[frame.id];
  useSignalTravel(dot, travels[frame.id], frame.id);
  return (
    <div className="board-stack" data-renderer={ready ? "three" : "vector"}>
      <Suspense fallback={null}>
        <ThreeBoard phase={frame.id} onReady={setReady} />
      </Suspense>
      <svg
        className="board-art"
        viewBox="0 0 584 272"
        role="img"
        aria-label={`8088, address latch and RAM. ${frame.title}. ${frame.why}`}
      >
        <g className="vector-board">
          <polygon
            points={points(contactPath, -4)}
            fill="#242428"
            stroke="#52525b"
          />
          <polygon
            points={points(contactPath)}
            fill="#202024"
            stroke="#52525b"
            strokeWidth="1.4"
          />
          {[
            [9, 13],
            [358, 13],
            [9, 189],
            [358, 189],
          ].map(([x, y]) => {
            const [cx, cy] = project([x, y]);
            return (
              <g key={x + "-" + y}>
                <ellipse
                  cx={cx}
                  cy={cy}
                  rx="5.5"
                  ry="3.2"
                  fill="#101315"
                  stroke="#81818a"
                />
                <ellipse cx={cx} cy={cy} rx="2.2" ry="1.2" fill="#52525b" />
              </g>
            );
          })}
          <g fill="none" strokeWidth="1">
            {[-8, -4, 0, 4, 8].map((offset) => (
              <polyline
                key={offset}
                points={points(nets.data.map(([x, y]) => [x, y + offset]))}
                stroke={frame.id === "T3" ? "#81818a" : "#41414a"}
              />
            ))}
            {[18, 26, 34, 42].map((offset) => (
              <polyline
                key={offset}
                points={points([
                  [17, offset],
                  [63, offset],
                  [79, offset + 16],
                  [101, offset + 16],
                  [116, offset + 31],
                ])}
                stroke="#41414a"
              />
            ))}
            {[0, 1, 2].map((i) => (
              <polyline
                key={i}
                points={points([
                  [221, 151 + i * 6],
                  [253, 151 + i * 6],
                  [272, 132 + i * 6],
                  [339, 132 + i * 6],
                ])}
                stroke="#41414a"
              />
            ))}
            {Object.entries(nets).map(([id, path]) => {
              const carrying = id === route?.net;
              const latched = id === "held" && frame.id !== "T1";
              const line = carrying
                ? route.tone
                : latched
                  ? "#a1a1aa"
                  : "#52525b";
              return (
                <g key={id} stroke={line}>
                  <polyline
                    points={points(path, 1)}
                    strokeWidth={carrying ? 2.8 : 1.5}
                    strokeLinejoin="round"
                  />
                  {[path[0], path.at(-1)].map(([x, y]) => {
                    const [cx, cy] = project([x, y], 1);
                    return (
                      <circle key={x} cx={cx} cy={cy} r="2.3" fill={line} />
                    );
                  })}
                </g>
              );
            })}
          </g>
          {parts.map((part) => (
            <Package key={part.name} {...part} />
          ))}
        </g>
        <g fill="none" stroke="#81818a" strokeWidth="1.1">
          <path d="M150 158 123 192H65" />
          <path d="M341 84 365 38h76" />
          <path d="M422 189 452 219h63" />
        </g>
        <g className="board-callout">
          <text x="65" y="211">
            8088 CPU
          </text>
          <text x="365" y="31">
            Address latch
          </text>
          <text x="452" y="239">
            RAM
          </text>
        </g>
        <g ref={dot} opacity="0" pointerEvents="none">
          <circle r="4" fill={route?.tone || C.cyan} />
          <text
            x="0"
            y="-9"
            textAnchor="middle"
            fontSize="14"
            fontWeight="650"
            fill={route?.tone || C.cyan}
            stroke="#09090b"
            strokeWidth="3.5"
            paintOrder="stroke"
          >
            {frame.id === "T1"
              ? "34h"
              : frame.id === "T3"
                ? "A7h"
                : frame.id === "T2"
                  ? "RD#"
                  : "READY"}
          </text>
        </g>
      </svg>
    </div>
  );
}

function Readout({ items }) {
  return (
    <dl className="bench-readout">
      {items.map(([label, value, tone]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd data-ink={tone}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function MemoryFigure({ step }) {
  const f = step.frame;
  return (
    <>
      <Board frame={f} />
      <Readout
        items={[
          [
            "AD7–AD0",
            f.ad ? f.ad + " · " + (f.ale ? "address" : "data") : "Released",
            "cyan",
          ],
          ["Address latch", f.ale ? "Follows 34h" : "Holds 34h", "lavender"],
          ["RD#", f.rd ? "1 · idle" : "0 · read", "lime"],
        ]}
      />
    </>
  );
}

function Byte({ label, value, tone }) {
  const running = useMotionRunning();
  const reduced = !running;
  const binary = value.toString(2).padStart(8, "0");
  return (
    <div className="register-byte" data-ink={tone}>
      <div className="byte-header">
        <span>{label}</span>
        <motion.strong
          key={value}
          initial={reduced ? false : { y: 4, opacity: 0.55 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.18 }}
        >
          {hex(value)}
          <small>h</small>
        </motion.strong>
      </div>
      <div className="byte-bits" aria-label={`${label} in binary ${binary}`}>
        {binary.split("").map((bit, i) => (
          <span key={i} data-on={bit === "1"}>
            {bit}
          </span>
        ))}
      </div>
    </div>
  );
}

export function DigitFigure({ step }) {
  const display = step.tag === "OR";
  return (
    <>
      <div className="register-art">
        <div className="register-enclosure">
          <div className="register-legend">
            <strong>AX</strong>
            <span>16-bit register</span>
          </div>
          <div className="register-pair">
            <Byte label="AH · high byte" value={step.ah} tone="lavender" />
            <Byte label="AL · low byte" value={step.al} tone="cyan" />
          </div>
        </div>
        <div className="register-baseline">
          <span>bit 15</span>
          <i />
          <span>bit 0</span>
        </div>
      </div>
      <Readout
        items={[
          ["Instruction", step.equation, "cyan"],
          ["AX", hex(step.ah) + hex(step.al) + "h", "lavender"],
          display
            ? [
                "Characters",
                `‘${String.fromCharCode(step.ah)}’ ‘${String.fromCharCode(step.al)}’`,
                "lime",
              ]
            : step.flags
              ? ["Flags", `AF ${step.flags.af} · CF ${step.flags.cf}`, "lime"]
              : ["Input", `‘${step.a}’ + ‘${step.b}’`, "lime"],
        ]}
      />
    </>
  );
}

export function JumpFigure({ step, index }) {
  const running = useMotionRunning();
  const reduced = !running;
  const back = step.distance < 0;
  const start = back ? 278 : 70;
  const target = back ? 70 : 448;
  const next = start + 130;
  const passed = index >= 1;
  const measured = index >= 2;
  const targetColor = measured ? (step.fits ? C.violet : "#f3a8b8") : "#62626c";
  const pointsOnTape = [
    [start, hex(step.origin, 4), "Opcode"],
    [start + 64, hex(step.origin + 1, 4), "Operand"],
    [next, hex(step.next, 4), "Next IP"],
    [target, hex(step.target, 4), "Target"],
  ];
  const ip = passed ? next : start;
  return (
    <>
      <svg
        className="jump-art"
        viewBox="0 0 548 225"
        role="img"
        aria-label={`${step.name}. ${step.note}`}
      >
        <path d="M27 123H522" stroke="#52525b" strokeWidth="2" />
        {Array.from({ length: 48 }, (_, i) => (
          <path key={i} d={`M${32 + i * 10.2} 118v10`} stroke="#62626c" />
        ))}
        <path
          d={`M${next} 106V78Q${next} 67 ${next + (back ? -12 : 12)} 67H${target + (back ? 12 : -12)}Q${target} 67 ${target} 79V104`}
          fill="none"
          stroke={targetColor}
          strokeDasharray={measured ? undefined : "3 5"}
          strokeWidth={measured ? 2.8 : 1.6}
        />
        <path
          d={`m${target - 5} 99 5 7 5-7`}
          fill="none"
          stroke={targetColor}
          strokeWidth="2"
        />
        <text
          x={(next + target) / 2}
          y="51"
          textAnchor="middle"
          fill={targetColor}
          fontSize="18"
          fontFamily="ui-monospace, monospace"
        >
          {measured ? step.signed + " bytes" : "distance?"}
        </text>
        {pointsOnTape.map(([x, address, label]) => (
          <g key={address}>
            <rect
              x={x - 29}
              y="109"
              width="58"
              height="28"
              rx="4"
              fill={x === ip ? "#303037" : "#202024"}
              stroke={x === ip ? C.cyan : "#52525b"}
            />
            <text
              x={x}
              y="128"
              textAnchor="middle"
              fontFamily="ui-monospace, monospace"
              fill={x === ip ? C.cyan : "#d4d4d8"}
              fontSize="16"
            >
              {address}
            </text>
            <text
              x={x}
              y="160"
              textAnchor="middle"
              fill="#b9b9c2"
              fontSize="14"
            >
              {label}
            </text>
          </g>
        ))}
        <motion.g
          className="ip-cursor"
          initial={false}
          animate={{ x: ip }}
          transition={{ duration: reduced ? 0 : 0.32, ease: "easeOut" }}
          fill={C.lime}
        >
          <path d="M0 170l-5 7h10z" />
          <text
            x="0"
            y="196"
            textAnchor="middle"
            fontSize="15"
            fontWeight="650"
          >
            IP
          </text>
        </motion.g>
      </svg>
      <Readout
        items={[
          ["Instruction", step.op + " SHORT", "cyan"],
          ["Next IP", passed ? hex(step.next, 4) + "h" : "—", "lime"],
          [
            "Machine bytes",
            index === 3
              ? step.fits
                ? step.opcode + " " + step.encoded
                : "Out of reach"
              : step.opcode + " ??",
            "lavender",
          ],
        ]}
      />
    </>
  );
}
