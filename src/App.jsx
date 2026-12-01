import {useCallback, useEffect, useRef, useState} from 'react';
import {course, fresh, lessonById, lessons, scenes, worked} from './data/index.js';
import {CpuBusDiagram, CpuModeDiagram} from './CpuDiagrams.jsx';
import {ControlLab, DecimalLab, HardwareLab} from './Labs.jsx';
import Scene from './Scene.jsx';
import Workbench from './Workbench.jsx';
import StudyIndex from './StudyIndex.jsx';
import {WorkedFigure} from './WorkedFigures.jsx';
import {experimentById, experiments, mockLinks} from './data/workbench.js';
import {readSaved, writeSaved} from './progress.js';
import {ArrowRight, BookOpen} from 'lucide-react';
import Presentation from './Presentation.jsx';
import Cover from './Cover.jsx';
import {chapters,chapterFor} from './deck.js';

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
  const [page, id, action] = hash.slice(1).split('/');
  if (!page || page === 'intro') return {view:'intro'};
  if (page === 'lab') {
    const item = experimentById.get(id || readSaved('cmpe180d-last-bench')) || experiments[0];
    return {view: 'lab', item};
  }
  if (page === 'cpu' || page === 'sources') return {view: page};
  if (page === 'worked' || page === 'fresh') {
    const questions = page === 'worked' ? worked : fresh;
    const position = (id ? Number(id) : readSaved('cmpe180d-last-'+page, 1)) - 1;
    return {
      view: page, questions, blind: page === 'fresh' && action === 'try',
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
  // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Long code lines scroll horizontally with the keyboard.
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
      <fieldset className="options" aria-label="Answers">
        {question.options.map((value, index) => (
          <button key={value} type="button" className={`btn option${choice === index && !correct ? ' wrong' : ''}`}
            aria-pressed={choice === index} onClick={() => { setChoice(index); setRevealed(false); }}>
            {value}
          </button>
        ))}
      </fieldset>
      <p className={`feedback${choice !== null && !correct ? ' wrong' : ''}`} aria-live="polite" aria-atomic="true">{feedback}</p>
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

function Lesson({lesson, initialStage, remember, next}) {
  const count = lesson.steps.length;
  const [stage, setStage] = useState(() => Math.min(Math.max(0, initialStage), count));
  const [titleRef, requestFocus] = useStepFocus(stage);
  const checking = stage === count;
  const scene = scenes[lesson.id]?.[stage];
  const visual = !checking && Boolean(scene || isSchematicStep(lesson.id, stage));
  const lessonOrder=chapters.filter(item=>item.id.startsWith('lesson/'));

  useEffect(() => remember(lesson.id, stage), [lesson.id, stage, remember]);

  function go(nextStage) {
    requestFocus();
    setStage(nextStage);
  }

  return (
    <>
      <div className="study-meta"><p className="context" data-tone={lesson.tone}>{lesson.group} <span>Lesson {lessonOrder.findIndex(item=>item.id==='lesson/'+lesson.id)+1} of {lessons.length}</span></p>
        <StudyIndex view="learn" lesson={lesson}/></div>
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
            ? <a href={next ? '#'+next.id : '#worked'} className="btn primary">{next ? `Next · ${next.name} →` : 'Work through the Canvas mock →'}</a>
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

function Mock({view, questions, position, blind}) {
  const original = view === 'worked';
  const number = position + 1;
  const item = questions[position];
  const count = item.steps.length;
  const key = 'cmpe180d-'+view+'-step-'+number;
  const [stage, setStage] = useState(() => {
    const saved = blind ? null : readSaved(key);
    return Number.isInteger(saved) ? Math.max(0,Math.min(count-1,saved)) : original ? 0 : null;
  });
  const [titleRef, requestFocus] = useStepFocus(stage);
  const {lesson,paired}=mockLinks(position,original);
  const hasFigure=original && [2,9,17].includes(number);
  const lastStep=stage===count-1;

  useEffect(() => {
    writeSaved(key,stage);
    writeSaved('cmpe180d-last-'+view,number);
    if (blind && window.location.hash.endsWith('/try')) window.history.replaceState(null,'','#fresh/'+number);
  },[key,stage,view,number,blind]);

  function go(next) { requestFocus(); setStage(next); }
  return <>
    <div className="study-meta"><p className="context">{original?'Canvas mock':'Practice'} <span>{item.group}</span></p>
      <StudyIndex view={view} questions={questions} position={position}/></div>
    <h1 tabIndex={-1} className="focus">Q{number}. {item.title}</h1>
    <div className="prompt">{item.prompt}</div>
    <section className={'panel mock-panel'+(stage===null?' unopened':'')}>
      {stage===null ? <button type="button" className="btn primary" onClick={()=>go(0)}>Show solution</button> : <>
        {hasFigure ? <>
          <div className="step-title"><h2 ref={titleRef} className="focus" tabIndex={-1}>{item.steps[stage].label}</h2>
            <span className="step-count">{stage+1} / {count}</span></div>
          <div className="worked-figure"><WorkedFigure number={number} stage={stage}/></div>
          <p className="note">{item.steps[stage].note}</p>
          <details className="trace-reference"><summary>See the arithmetic</summary><Diagram value={item.steps[stage].visual}/></details>
        </> : <Step step={item.steps[stage]} stage={stage} count={count} titleRef={titleRef}/>}
        <div className="actions mock-actions">
          {stage>0 ? <button type="button" className="btn" onClick={()=>go(stage-1)}>Back a step</button> : null}
          {!original ? <button type="button" className="quiet-link" onClick={()=>go(null)}>Hide solution</button> : null}
          {!lastStep ? <button type="button" className="btn primary" onClick={()=>go(stage+1)}>Next solution step <ArrowRight size={15}/></button>
            : original ? <a className="btn primary" href={'#fresh/'+paired+'/try'}>Try practice Q{paired} <ArrowRight size={15}/></a>
            : number<questions.length ? <a className="btn primary" href={'#fresh/'+(number+1)+'/try'}>Next practice question <ArrowRight size={15}/></a>
            : <a className="btn primary" href="#lab">Return to the visual lab</a>}
        </div>
      </>}
    </section>
    <nav className="question-nav" aria-label="Move between mock questions">
      <a className="quiet-link" href={'#lesson/'+lesson}><BookOpen size={15}/> Review {lessonById.get(lesson).short}</a>
      <div>{number>1 ? <a className="quiet-link" href={'#'+view+'/'+(number-1)}>Previous question</a> : null}
      {number<questions.length && (original || !lastStep) ? <a className="quiet-link" href={'#'+view+'/'+(number+1)}>Next question</a> : null}</div>
    </nav>
    {original ? <Source href={course.mock}>Open the original Canvas questions</Source> : null}
  </>;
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

function pageAtLocation() {
  return {hash:location.hash,route:readRoute(location.hash,savedProgress())};
}

export default function App() {
  const [{hash,route},setLocation]=useState(pageAtLocation);
  const {view}=route;
  const slide=chapterFor(route);
  const chapter=chapters.findIndex(entry=>entry.id===slide);
  const title=view==='worked'||view==='fresh' ? chapters[chapter].name+' Q'+(route.position+1) : chapters[chapter].name;
  const resume=readSaved('cmpe180d-deck-bookmark');
  const bookmark=resume&&chapters.some(entry=>entry.id===resume.slide)&&typeof resume.path==='string' ? resume:null;
  useEffect(()=>{
    const onHash=()=>setLocation(pageAtLocation());
    window.addEventListener('hashchange',onHash);
    return ()=>window.removeEventListener('hashchange',onHash);
  },[]);
  useEffect(()=>{
    if(view==='intro'||view==='sources') return;
    const path=view==='worked'||view==='fresh'?view+'/'+(route.position+1):slide;
    writeSaved('cmpe180d-deck-bookmark',{slide,path,name:title});
  },[view,slide,title,route.position]);
  const remember=useCallback((lesson,step)=>writeSaved(storageKey,{lesson,step}),[]);
  let content;
  if(view==='intro') content=<Cover resume={bookmark}/>;
  else if(view==='lab') content=<Workbench key={route.item.id} item={route.item}/>;
  else {
    const detail=view==='learn'
      ? <Lesson key={route.lesson.id} lesson={route.lesson} initialStage={route.stage} remember={remember} next={chapters[chapter+1]}/>
      : view==='cpu'?<Cpu/>:view==='sources'?<Sources/>
      : <Mock key={view+'/'+route.position+'/'+route.blind} {...route}/>;
    content=<article className="study-chapter">{detail}</article>;
  }
  return <Presentation slide={slide} routeKey={hash} title={title}>{content}</Presentation>;
}
