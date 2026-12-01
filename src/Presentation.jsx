import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Grid2X2,
  Maximize,
  Minimize,
  Pause,
  Play,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { MotionRunning, useSystemReducedMotion } from "./MotionRunning.js";
import { chapters } from "./deck.js";

function IconButton({ label, children, ...props }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="icon-button"
          aria-label={label}
          {...props}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export default function Presentation({ slide, routeKey, title, children }) {
  const chapter = Math.max(
    0,
    chapters.findIndex((item) => item.id === slide),
  );
  const [direction, setDirection] = useState(1);
  const [overview, setOverview] = useState(false);
  const [help, setHelp] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);
  const [fullscreen, setFullscreen] = useState(false);
  const stage = useRef();
  const returnFocus = useRef();
  const reduced = useSystemReducedMotion();
  const running = !paused && !reduced && !hidden && !overview && !help;

  const restoreFocus = (event) => {
    event.preventDefault();
    const target = returnFocus.current;

    if (target && target !== document.body && document.contains(target)) {
      target.focus();
    } else {
      stage.current?.focus();
    }
  };

  const goTo = useCallback(
    (index) => {
      if (index < 0 || index >= chapters.length) return;

      setDirection(index >= chapter ? 1 : -1);
      setOverview(false);
      window.location.hash = chapters[index].id;
    },
    [chapter],
  );

  const toggleFullscreen = useCallback(() => {
    if (!document.documentElement.requestFullscreen) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      document.documentElement
        .requestFullscreen()
        .catch(() => setFullscreen(false));
    }
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.defaultPrevented ||
        document.querySelector('[data-slot="dialog-content"]')
      )
        return;

      const control = event.target.closest(
        "input, textarea, select, [contenteditable=true], [role=slider], [role=tablist]",
      );

      if (control) return;

      if (
        event.key === "ArrowRight" ||
        event.key === "PageDown" ||
        (event.code === "Space" && !event.target.closest("button,a,summary"))
      ) {
        event.preventDefault();
        goTo(chapter + 1);
      } else if (event.key === "ArrowLeft" || event.key === "PageUp") {
        event.preventDefault();
        goTo(chapter - 1);
      } else if (event.key.toLowerCase() === "f") {
        toggleFullscreen();
      } else if (event.key.toLowerCase() === "o") {
        returnFocus.current = document.activeElement;
        setOverview(true);
      } else if (event.key === "?") {
        returnFocus.current = document.activeElement;
        setHelp(true);
      }
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [chapter, goTo, toggleFullscreen]);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    const onFullscreen = () =>
      setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("fullscreenchange", onFullscreen);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("fullscreenchange", onFullscreen);
    };
  }, []);

  useEffect(() => {
    document.title = title + " · CMPE 180D";
    stage.current.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: "instant" });
    if (location.hash && document.activeElement !== document.body)
      stage.current.focus({ preventScroll: true });
  }, [routeKey, title]);

  return (
    <MotionRunning.Provider value={running}>
      <MotionConfig reducedMotion={running ? "user" : "always"}>
        <TooltipProvider delayDuration={350}>
          <div className="presentation" data-motion={running ? "on" : "off"}>
            <a
              className="skip-link"
              href="#presentation-content"
              onClick={(event) => {
                event.preventDefault();
                stage.current?.focus();
              }}
            >
              Skip to presentation
            </a>
            <header className="topbar">
              <a
                href="#intro"
                className="course-lockup"
                onClick={(event) => {
                  if (
                    event.metaKey ||
                    event.ctrlKey ||
                    event.shiftKey ||
                    event.altKey
                  )
                    return;
                  event.preventDefault();
                  goTo(0);
                }}
              >
                <strong>CMPE 180D</strong>
                <span className="lockup-divider" />
                <span>Quiz 2</span>
              </a>
              <div className="topbar-actions">
                <IconButton
                  label="Slides"
                  onClick={(event) => {
                    returnFocus.current = event.currentTarget;
                    setOverview(true);
                  }}
                >
                  <Grid2X2 size={17} aria-hidden="true" />
                </IconButton>
                <span className="action-divider" />
                <IconButton
                  label={
                    reduced
                      ? "Reduced motion enabled"
                      : paused
                        ? "Resume animations"
                        : "Pause animations"
                  }
                  disabled={Boolean(reduced)}
                  onClick={() => setPaused((value) => !value)}
                >
                  {paused || reduced ? (
                    <Play size={17} aria-hidden="true" />
                  ) : (
                    <Pause size={17} aria-hidden="true" />
                  )}
                </IconButton>
                <IconButton
                  label={fullscreen ? "Exit full screen" : "Enter full screen"}
                  onClick={toggleFullscreen}
                >
                  {fullscreen ? (
                    <Minimize size={17} aria-hidden="true" />
                  ) : (
                    <Maximize size={17} aria-hidden="true" />
                  )}
                </IconButton>
              </div>
            </header>

            <main
              ref={stage}
              id="presentation-content"
              className="stage"
              tabIndex={-1}
            >
              <AnimatePresence mode="wait" custom={direction}>
                <motion.div
                  className="chapter-frame"
                  key={chapter}
                  custom={direction}
                  variants={{
                    enter: (d) => ({ opacity: 0, x: !running ? 0 : d * 22 }),
                    active: { opacity: 1, x: 0 },
                    exit: (d) => ({ opacity: 0, x: !running ? 0 : -d * 16 }),
                  }}
                  initial="enter"
                  animate="active"
                  exit="exit"
                  transition={{
                    duration: running ? 0.22 : 0,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  {children}
                </motion.div>
              </AnimatePresence>
            </main>

            <footer className="deck-footer">
              <div className="footer-row">
                <div className="chapter-position">
                  <span>
                    {String(chapter + 1).padStart(2, "0")}
                    <small> / {chapters.length}</small>
                  </span>
                  <strong>{chapters[chapter].name}</strong>
                </div>
                <div className="direction-actions">
                  <Button
                    variant="ghost"
                    className="previous-button"
                    aria-label="Previous slide"
                    disabled={chapter === 0}
                    onClick={() => goTo(chapter - 1)}
                  >
                    <ArrowLeft size={18} aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    className="next-button"
                    aria-label={
                      chapter < chapters.length - 1
                        ? `Next slide: ${chapters[chapter + 1].name}`
                        : "End of presentation"
                    }
                    disabled={chapter === chapters.length - 1}
                    onClick={() => goTo(chapter + 1)}
                  >
                    <span>
                      {chapter < chapters.length - 1
                        ? chapters[chapter + 1].name
                        : "End of presentation"}
                    </span>
                    <ArrowRight size={18} aria-hidden="true" />
                  </Button>
                </div>
              </div>
              <nav className="chapter-rail" aria-label="Presentation slides">
                {chapters.map((item, i) => (
                  <Tooltip key={item.id}>
                    <TooltipTrigger asChild>
                      <a
                        href={`#${item.id}`}
                        aria-label={`Slide ${i + 1}: ${item.name}`}
                        aria-current={chapter === i ? "step" : undefined}
                        className={i < chapter ? "complete" : ""}
                        onClick={(event) => {
                          if (
                            event.metaKey ||
                            event.ctrlKey ||
                            event.shiftKey ||
                            event.altKey
                          )
                            return;
                          event.preventDefault();
                          goTo(i);
                        }}
                      >
                        <span />
                      </a>
                    </TooltipTrigger>
                    <TooltipContent>
                      {String(i + 1).padStart(2, "0")} {item.name}
                    </TooltipContent>
                  </Tooltip>
                ))}
              </nav>
              <div className="mobile-rail" aria-hidden="true">
                {chapters.map((item, i) => (
                  <span
                    key={item.id}
                    data-state={
                      i === chapter
                        ? "current"
                        : i < chapter
                          ? "complete"
                          : "upcoming"
                    }
                  />
                ))}
              </div>
            </footer>
            <div className="sr-only" aria-live="polite">
              Slide {chapter + 1}: {chapters[chapter].name}
            </div>

            <Dialog open={overview} onOpenChange={setOverview}>
              <DialogContent
                className="overview-dialog"
                onCloseAutoFocus={restoreFocus}
              >
                <DialogHeader>
                  <DialogTitle>Slides</DialogTitle>
                  <DialogDescription>
                    Choose an experiment, a lesson, or a mock question set.
                  </DialogDescription>
                </DialogHeader>
                <div className="overview-list">
                  {chapters.map((item, i) => (
                    <button
                      key={item.id}
                      onClick={() => goTo(i)}
                      aria-current={chapter === i ? "step" : undefined}
                    >
                      <span className="overview-index">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <div>
                        <strong>{item.name}</strong>
                        <p>{item.description}</p>
                      </div>
                      <ArrowRight size={17} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </DialogContent>
            </Dialog>
            <Dialog open={help} onOpenChange={setHelp}>
              <DialogContent
                className="help-dialog"
                onCloseAutoFocus={restoreFocus}
              >
                <DialogHeader>
                  <DialogTitle>Presentation controls</DialogTitle>
                  <DialogDescription>
                    Use the arrow keys to move through the presentation.
                  </DialogDescription>
                </DialogHeader>
                <dl className="shortcuts">
                  <div>
                    <dt>Next / previous</dt>
                    <dd>
                      <kbd>→</kbd>
                      <kbd>←</kbd>
                    </dd>
                  </div>
                  <div>
                    <dt>Next slide</dt>
                    <dd>
                      <kbd>Space</kbd>
                    </dd>
                  </div>
                  <div>
                    <dt>Slide overview</dt>
                    <dd>
                      <kbd>O</kbd>
                    </dd>
                  </div>
                  <div>
                    <dt>Full screen</dt>
                    <dd>
                      <kbd>F</kbd>
                    </dd>
                  </div>
                  <div>
                    <dt>Close a dialog</dt>
                    <dd>
                      <kbd>Esc</kbd>
                    </dd>
                  </div>
                </dl>
              </DialogContent>
            </Dialog>
          </div>
        </TooltipProvider>
      </MotionConfig>
    </MotionRunning.Provider>
  );
}
