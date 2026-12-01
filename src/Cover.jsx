import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Board } from "./BenchFigures.jsx";
import { busFrames } from "./CpuArtwork.js";
import { useMotionRunning } from "./MotionRunning.js";

const cycle = busFrames("read", 0);
const captions = [
  ["8088 CPU", "34h address", "Address latch"],
  ["8088 CPU", "RD# goes low", "RAM"],
  ["RAM", "A7h data", "8088 CPU"],
  ["RAM", "RD# goes high", "Bus released"],
];

export default function Cover({ resume }) {
  const running = useMotionRunning();
  const board = useRef(null);
  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(board.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!running || !visible) return;
    const timer = window.setInterval(
      () => setIndex((i) => (i + 1) % cycle.length),
      2400,
    );
    return () => window.clearInterval(timer);
  }, [running, visible]);
  const [from, signal, to] = captions[index];
  return (
    <article className="cover">
      <div className="cover-copy">
        <h1 aria-label="8086 and 8088 systems">
          {["8086", "and 8088", "systems."].map((line, i) => (
            <span className="title-line" key={line}>
              <motion.span
                initial={running ? { y: "105%" } : false}
                animate={{ y: 0 }}
                transition={{
                  delay: running ? i * 0.08 : 0,
                  duration: running ? 0.65 : 0,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                {line}
              </motion.span>
            </span>
          ))}
        </h1>
        <p>
          Follow a byte from RAM to the CPU.
          <br />
          Trace the pins, registers, and jumps on Quiz 2.
        </p>
        <Button asChild className="start-button">
          <a href={"#" + (resume?.path || "lab/bus")}>
            {resume ? "Resume " + resume.name : "Start studying"}{" "}
            <ArrowRight size={18} aria-hidden="true" />
          </a>
        </Button>
        <div className="presenter-credit">
          <a href="#worked">Canvas mock · 20 worked questions</a>
          <a href="#fresh">Practice · 20 new questions</a>
        </div>
      </div>
      <div className="cover-visual" ref={board}>
        <figure className="scene-wrap cover-board">
          <Board frame={cycle[index]} />
        </figure>
        <div className="cover-network-caption">
          <span>{from}</span>
          <i className="network-caption-link" />
          <strong>{signal}</strong>
          <i className="network-caption-link" />
          <span>{to}</span>
        </div>
        <div className="legend">
          {[
            ["Address / data", "cyan"],
            ["Read command", "lavender"],
            ["READY", "lime"],
          ].map(([label, color]) => (
            <span key={color}>
              <i style={{ backgroundColor: `var(--${color})` }} />
              {label}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}
