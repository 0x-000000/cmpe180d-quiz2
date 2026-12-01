import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronRight, RotateCcw } from "lucide-react";
import { experimentSteps } from "./data/workbench.js";
import { MemoryFigure, DigitFigure, JumpFigure } from "./BenchFigures.jsx";
import { readSaved, writeSaved } from "./progress.js";
import { Button } from "@/components/ui/button";

const instruments = {
  bus: MemoryFigure,
  digits: DigitFigure,
  jump: JumpFigure,
};
const progressKey = (id) => "cmpe180d-bench-" + id;
const initialState = { variant: 0, index: 0, choice: null };

function loadExperiment(item) {
  const saved = readSaved(progressKey(item.id));
  if (
    !saved ||
    !Number.isInteger(saved.variant) ||
    !item.variants[saved.variant]
  )
    return initialState;
  const length = experimentSteps(item.id, saved.variant).length;
  return {
    variant: saved.variant,
    index: Number.isInteger(saved.index)
      ? Math.max(0, Math.min(length, saved.index))
      : 0,
    choice:
      Number.isInteger(saved.choice) && item.choices[saved.choice]
        ? saved.choice
        : null,
  };
}

export default function Workbench({ item }) {
  const [{ variant, index, choice }, setState] = useState(() =>
    loadExperiment(item),
  );
  const steps = experimentSteps(item.id, variant);
  const check = index === steps.length;
  const shown = check ? index - 1 : index;
  const current = steps[shown];
  const Figure = instruments[item.id];
  const isCorrect = choice === item.answer;

  useEffect(() => {
    writeSaved(progressKey(item.id), { variant, index, choice });
    writeSaved("cmpe180d-last-bench", item.id);
  }, [item.id, variant, index, choice]);

  const go = (next) => setState((old) => ({ ...old, index: next }));
  const restart = () => setState({ variant, index: 0, choice: null });
  return (
    <article className="chapter exercise-chapter">
      <header className="chapter-heading">
        <div>
          <h1 tabIndex={-1} className="focus">
            {item.title}
          </h1>
          <p>{item.intro}</p>
        </div>
        <fieldset className="control-group">
          <legend className="control-label">{item.setting}</legend>
          <div className="choices">
            {item.variants.map((label, i) => (
              <Button
                key={label}
                variant="ghost"
                className="choice-button"
                type="button"
                aria-pressed={i === variant}
                onClick={() => {
                  if (i !== variant)
                    setState({ variant: i, index: 0, choice: null });
                }}
              >
                {label}
              </Button>
            ))}
          </div>
        </fieldset>
      </header>
      <div className={"exercise-content" + (check ? " recall-content" : "")}>
        {check ? (
          <details className="peek-figure">
            <summary>Look back at the diagram</summary>
            <Figure step={current} index={shown} />
          </details>
        ) : (
          <figure className="instrument">
            <Figure step={current} index={shown} />
            <figcaption className="sr-only">
              {current.name}. {current.note}
            </figcaption>
          </figure>
        )}
        <div className="bench-teaching">
          {check ? (
            <>
              <div className="bench-caption">
                <span className="phase-badge">Recall</span>
                <span>Try it from memory</span>
              </div>
              <h2 className="recall-prompt">{item.check}</h2>
              <div className="bench-choices">
                {item.choices.map((label, i) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={choice === i}
                    className="btn"
                    onClick={() => setState((old) => ({ ...old, choice: i }))}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {choice !== null ? (
                <p className="bench-feedback" aria-live="polite">
                  {item.feedback[choice]}
                </p>
              ) : null}
              <div className="bench-buttons">
                <Button asChild size="lg" className="bench-primary">
                  <a href={"#worked/" + item.question}>
                    Work Canvas Q{item.question} <ArrowRight size={16} />
                  </a>
                </Button>
                {isCorrect ? (
                  <a
                    className="quiet-link"
                    href={"#fresh/" + item.practice + "/try"}
                  >
                    Try practice Q{item.practice}
                  </a>
                ) : null}
                <button
                  className="quiet-link"
                  aria-label="Replay this experiment"
                  onClick={restart}
                >
                  <RotateCcw size={15} />
                </button>
              </div>
            </>
          ) : (
            <>
              <div aria-live="polite" aria-atomic="true">
                <div className="bench-caption">
                  <span className="phase-badge">{current.tag}</span>
                  <h2>{current.name}</h2>
                </div>
                <p className="bench-reason">{current.note}</p>
              </div>
              <div className="bench-buttons">
                <Button
                  type="button"
                  className="bench-primary"
                  size="lg"
                  onClick={() => go(index + 1)}
                >
                  {current.action || "Test yourself"}{" "}
                  <ArrowRight size={17} aria-hidden="true" />
                </Button>
                {index > 0 ? (
                  <button
                    type="button"
                    className="back-control"
                    onClick={() => go(index - 1)}
                    aria-label="Previous step"
                  >
                    <ArrowLeft size={17} aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>
      <div className="bench-footer">
        <nav className="filmstrip" aria-label="Experiment steps">
          {[...steps.map((step) => step.tag), "Recall"].map((tag, i) => (
            <button
              type="button"
              key={tag}
              aria-label={"Step " + (i + 1) + ", " + tag}
              aria-current={index === i ? "step" : undefined}
              data-seen={i < index}
              onClick={() => go(i)}
            >
              <i />
              <span>{tag}</span>
            </button>
          ))}
        </nav>
        <a
          className="quiet-link explore-link"
          href={item.id === "bus" ? "#cpu" : "#lesson/" + item.lesson}
        >
          {item.id === "bus"
            ? "Explore CPU pins"
            : item.id === "digits"
              ? "Explore ASCII adjustment"
              : "Explore jump instructions"}{" "}
          <ChevronRight size={15} />
        </a>
      </div>
    </article>
  );
}
