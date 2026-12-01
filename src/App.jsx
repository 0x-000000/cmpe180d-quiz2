import {useEffect, useRef, useState} from 'react';
import {course, fresh, groups, lessonById, lessons, scenes, worked} from './data/index.js';
import {CpuBusDiagram, CpuModeDiagram} from './CpuDiagrams.jsx';
import {ControlLab, DecimalLab, HardwareLab} from './Labs.jsx';
import Scene from './Scene.jsx';

const navigation = [
  ['learn', 'Learn'], ['cpu', 'CPU diagram'], ['worked', 'Canvas mock'],
  ['fresh', 'New mock'], ['sources', 'Sources'],
];
const storageKey = 'cmpe180d-study-v2';
const labs = {
  unpacked: {1: {label: 'Try two different digits', Component: DecimalLab}},
  jmp: {0: {label: 'Try different jump addresses', Component: ControlLab}},
  wait: {1: {label: 'Change the memory speed', Component: HardwareLab}},
};
const schematicSteps = {
  pins: {0: {initialWaits: 0}},
  clock: {3: {initialWaits: 0}},
};

function savedProgress() {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey));
    if (value && lessonById.has(value.lesson) && Number.isInteger(value.step)) return value;
  } catch {}
  return {lesson: lessons[0].id, step: 0};
}

function readRoute(hash, saved) {
  const [page, id] = hash.slice(1).split('/');
  if (page === 'cpu' || page === 'sources') return {view: page};
  if (page === 'worked' || page === 'fresh') {
    const questions = page === 'worked' ? worked : fresh;
    const position = Number(id) - 1;
    return {
      view: page, questions,
      position: Number.isInteger(position) && position >= 0 && position < questions.length ? position : 0,
    };
  }
  const lesson = (page === 'lesson' && lessonById.get(id)) || lessonById.get(saved.lesson);
  return {view: 'learn', lesson, stage: lesson.id === saved.lesson ? saved.step : 0};
}

function ExternalLink({href, children}) {
  return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
}

function Source({href, children}) {
  return <p className="source"><ExternalLink href={href}>{children}</ExternalLink></p>;
}

function Sidebar({route}) {
  const {view, lesson, questions, position} = route;
  const isLesson = view === 'learn';
  const label = {learn: 'Topics', worked: 'Canvas mock questions', fresh: 'New mock questions'}[view];
  const activeGroup = isLesson ? lesson.group : questions[position].group;
  return (
    <aside className="index" id="index">
      <details open={window.matchMedia('(min-width: 740px)').matches}>
        <summary>{label}</summary>
        <nav aria-label={label}>
          {groups.map(group => (
            <details key={group.title} className="index-group"
              data-tone={group.tone} open={group.title === activeGroup}>
              <summary>{group.title}</summary>
              <ul>
                {isLesson
                  ? group.lessons.map(item => (
                    <li key={item.id}>
                      <a href={`#lesson/${item.id}`} aria-current={lesson.id === item.id ? 'page' : undefined}>
                        {item.short}
                      </a>
                    </li>
                  ))
                  : questions.map((item, index) => item.group === group.title ? (
                    <li key={index}>
                      <a href={`#${view}/${index + 1}`} aria-current={position === index ? 'page' : undefined}>
                        <span className="number">Q{index + 1}</span>{' '}{item.title}
                      </a>
                    </li>
                  ) : null)}
              </ul>
            </details>
          ))}
        </nav>
      </details>
    </aside>
  );
}

const traceTokens = /(?<number>\b(?:[0-9][0-9A-F]*h|[01]{4,8})\b)|(?<signal>\b(?:ALE|READY|BHE|RD|WR|INTR|INTA|NMI|HOLD|HLDA|CLK|PCLK|OSC|AF|CF|ZF|OF|SF|CS|IP|SP|SS|AX|AH|AL|BX|BL|CX|SI|T[1-4]|Tw)\b#?)|(?<op>\b(?:AAA|AAS|DAA|DAS|AAM|AAD|ADD|SUB|CMP|MUL|DIV|CALL|RET|RETF|JMP|JNZ|JG|JA|JNE|JB|JL|LOOPNE|LOOP|JCXZ|MOV|INC|DEC|XOR|OR)\b)/g;

function Diagram({value}) {
  const parts = [];
  let start = 0;
  for (const match of value.matchAll(traceTokens)) {
    const group = Object.keys(match.groups).find(name => match.groups[name]);
    parts.push(value.slice(start, match.index), <span key={match.index} className={`token-${group}`}>{match[0]}</span>);
    start = match.index + match[0].length;
  }
  parts.push(value.slice(start));
  return <pre className="diagram" tabIndex={value.split('\n').some(line => line.length > 42) ? 0 : undefined}>{parts}</pre>;
}

function Trace({step}) {
  return <>{step.visual ? <Diagram value={step.visual} /> : null}{step.note ? <p className="note">{step.note}</p> : null}</>;
}

function Schematic({lessonId, stage}) {
  if (lessonId === 'mode') return <CpuModeDiagram />;
  const options = lessonId === 'wait' ? {initialWaits: stage === 1 ? 2 : 1} : schematicSteps[lessonId][stage];
  return <CpuBusDiagram {...options} />;
}

function isSchematicStep(lessonId, stage) {
  return lessonId === 'wait' || (lessonId === 'mode' && stage === 0) || Boolean(schematicSteps[lessonId]?.[stage]);
}

function Step({step, stage, count, titleRef, lessonId, scene, lab}) {
  const hasSchematic = isSchematicStep(lessonId, stage);
  const interactive = scene || hasSchematic;
  return (
    <>
      <div className="step-title">
        <h2 ref={titleRef} className="focus" tabIndex={-1}>{step.label}</h2>
        <span className="step-count">{stage + 1} / {count}</span>
      </div>
      {hasSchematic ? <Schematic lessonId={lessonId} stage={stage} /> : null}
      {scene ? (
        hasSchematic
          ? <details className="trace-reference"><summary>Show the timing trace</summary><Scene scene={scene} /></details>
          : <Scene scene={scene} />
      ) : null}
      {lab ? (
        <details className="live-lab">
          <summary>{lab.label}</summary>
          <div className="lab-body"><lab.Component /></div>
        </details>
      ) : null}
      {interactive
        ? <details className="trace-reference"><summary>Show the trace as text</summary><Trace step={step} /></details>
        : <Trace step={step} />}
    </>
  );
}

function Question({question, titleRef}) {
  const [choice, setChoice] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const correct = choice === question.correct;
  const feedback = choice === null ? '' : correct
    ? `${revealed ? 'Answer' : 'Correct'} · ${question.why}`
    : question.hints?.[choice] || 'Try another answer or reveal the working.';
  return (
    <>
      <h2 className="focus" ref={titleRef} tabIndex={-1}>{question.prompt}</h2>
      <div className="options" role="group" aria-label="Answers">
        {question.options.map((value, index) => (
          <button key={value} type="button" className={`btn option${choice === index && !correct ? ' wrong' : ''}`}
            aria-pressed={choice === index} onClick={() => { setChoice(index); setRevealed(false); }}>
            {value}
          </button>
        ))}
      </div>
      <p className={`feedback${choice !== null && !correct ? ' wrong' : ''}`} role="status">{feedback}</p>
      <div className="actions">
        <button type="button" className="btn" onClick={() => { setChoice(question.correct); setRevealed(true); }}>
          Show working
        </button>
      </div>
    </>
  );
}

function Drill({item}) {
  return (
    <details className="drill">
      <summary>One more on paper</summary>
      <p className="note">{item.prompt}</p>
      <details><summary>Show answer</summary><p className="note">{item.answer}</p></details>
    </details>
  );
}

function useStepFocus(value) {
  const ref = useRef(null);
  const shouldFocus = useRef(false);
  useEffect(() => {
    const item = ref.current;
    if (!shouldFocus.current || !item) return;
    shouldFocus.current = false;
    item.focus({preventScroll: true});
    const bounds = item.getBoundingClientRect();
    if (bounds.top < 12 || bounds.bottom > window.innerHeight - 30) item.scrollIntoView({block: 'start'});
  }, [value]);
  return [ref, () => { shouldFocus.current = true; }];
}

function Lesson({lesson, initialStage, remember}) {
  const count = lesson.steps.length;
  const [stage, setStage] = useState(() => Math.min(Math.max(0, initialStage), count));
  const [titleRef, requestFocus] = useStepFocus(stage);
  const checking = stage === count;
  const scene = scenes[lesson.id]?.[stage];
  const visual = !checking && Boolean(scene || isSchematicStep(lesson.id, stage));
  const next = lessons[lessons.indexOf(lesson) + 1];

  useEffect(() => remember(lesson.id, stage), [lesson.id, stage, remember]);

  function go(nextStage) {
    requestFocus();
    setStage(nextStage);
  }

  return (
    <>
      <p className="context" data-tone={lesson.tone}>{lesson.group}</p>
      <h1 tabIndex={-1} className="focus">{lesson.title}</h1>
      {stage === 0 && lesson.concept ? <p className="lead">{lesson.concept}</p> : null}
      <article className={visual ? 'panel panel-visual' : 'panel'} key={stage}>
        {checking
          ? <><Question question={lesson.question} titleRef={titleRef} />{lesson.drill ? <Drill item={lesson.drill} /> : null}</>
          : <Step step={lesson.steps[stage]} stage={stage} count={count} titleRef={titleRef}
              lessonId={lesson.id} scene={scene} lab={labs[lesson.id]?.[stage]} />}
        <div className={visual ? 'actions lesson-actions' : 'actions'}>
          {stage > 0 ? <button type="button" className="btn" onClick={() => go(stage - 1)}>
            {visual ? 'Previous lesson step' : '← Back a step'}
          </button> : null}
          {checking
            ? <a href={next ? `#lesson/${next.id}` : '#worked'} className="btn primary">{next ? `Next · ${next.short} →` : 'Work through the Canvas mock →'}</a>
            : <button type="button" className={visual ? 'btn lesson-next' : 'btn primary'} onClick={() => go(stage + 1)}>
                {stage === count - 1 ? 'Try a question →' : visual ? 'Next lesson step' : 'Continue lesson →'}
              </button>}
        </div>
      </article>
      {lesson.source
        ? <Source href={lesson.sourceHref || (lesson.source.startsWith('Mock') ? course.mock : course.review)}>{lesson.source}</Source>
        : null}
    </>
  );
}

function Mock({view, questions, position}) {
  const original = view === 'worked';
  const item = questions[position];
  const [stage, setStage] = useState(original ? 0 : null);
  const [titleRef, requestFocus] = useStepFocus(stage);
  const count = item.steps.length;
  function go(next) { requestFocus(); setStage(next); }
  return (
    <>
      <p className="context">{original ? 'Canvas mock · Worked solution' : 'New mock'} · {item.group}</p>
      <h1 tabIndex={-1} className="focus">Q{position + 1}. {item.title}</h1>
      <div className="prompt">{item.prompt}</div>
      <section className="panel">
        {stage === null
          ? <button type="button" className="btn" onClick={() => go(0)}>Show solution</button>
          : <>
              <Step step={item.steps[stage]} stage={stage} count={count} titleRef={titleRef} />
              <div className="actions">
                {stage > 0 ? <button type="button" className="btn" onClick={() => go(stage - 1)}>← Back a step</button> : null}
                {stage + 1 < count ? <button type="button" className="btn primary" onClick={() => go(stage + 1)}>Next solution step →</button> : null}
              </div>
            </>}
      </section>
      <nav className="question-nav" aria-label="Move between mock questions">
        {position > 0 ? <a href={`#${view}/${position}`} className="btn">← Q{position}</a> : null}
        {position + 1 < questions.length
          ? <a href={`#${view}/${position + 2}`} className="btn primary">Next question · Q{position + 2} →</a>
          : original ? <a href="#fresh" className="btn primary">Try the new mock →</a> : null}
      </nav>
      {original ? <Source href={course.mock}>Open the original Canvas questions</Source> : null}
    </>
  );
}

function Cpu() {
  return (
    <>
      <h1 tabIndex={-1} className="focus">Watch the CPU pins</h1>
      <p className="lead">Follow a byte between the 8088 and RAM. Change read to write, or add a wait and watch which pins stay active.</p>
      <section className="cpu-panel"><CpuBusDiagram /></section>
      <details className="cpu-mode-section">
        <summary>See how 8086 minimum and maximum mode are wired</summary>
        <CpuModeDiagram />
      </details>
      <Source href={course.review}>Quiz 2 review · Chapter 9, Figs. 9–9, 9–10, 9–14 and 9–18</Source>
    </>
  );
}

function Sources() {
  return (
    <>
      <h1 tabIndex={-1} className="focus">Canvas sources</h1>
      <ul className="resource-list">
        {course.resources.map(entry => <li key={entry.title}>
          <ExternalLink href={entry.href}>{entry.title}</ExternalLink>
          {entry.detail ? <p>{entry.detail}</p> : null}
        </li>)}
      </ul>
    </>
  );
}

export default function App() {
  const [hash, setHash] = useState(() => window.location.hash);
  const saved = useRef(null);
  const content = useRef(null);
  const firstView = useRef(true);
  if (!saved.current) saved.current = savedProgress();
  const route = readRoute(hash, saved.current);
  const {view} = route;
  const standalone = view === 'cpu' || view === 'sources';

  useEffect(() => {
    const onHash = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (firstView.current) { firstView.current = false; return; }
    window.scrollTo(0, 0);
    content.current.querySelector('h1')?.focus({preventScroll: true});
  }, [hash]);

  function remember(lesson, step) {
    saved.current = {lesson, step};
    try { localStorage.setItem(storageKey, JSON.stringify(saved.current)); } catch {}
  }

  return (
    <>
      <a className="skip" href="#content" onClick={event => { event.preventDefault(); content.current.focus(); }}>Skip to content</a>
      <header className="top">
        <div className="frame"><nav aria-label="Study views">
          {navigation.map(([page, text]) => <a key={page} href={`#${page}`} aria-current={view === page ? 'page' : undefined}>{text}</a>)}
        </nav></div>
      </header>
      <div className={`frame workspace${standalone ? ' no-index' : ''}`}>
        {standalone ? null : <Sidebar key={hash} route={route} />}
        <main id="content" tabIndex={-1} ref={content}>
          {view === 'learn'
            ? <Lesson key={route.lesson.id} lesson={route.lesson} initialStage={route.stage} remember={remember} />
            : view === 'cpu' ? <Cpu /> : view === 'sources' ? <Sources />
            : <Mock key={`${view}/${route.position}`} {...route} />}
        </main>
      </div>
    </>
  );
}
