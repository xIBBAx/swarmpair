import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  Check,
  ChevronDown,
  FastForward,
  FileCheck2,
  Globe,
  Hand,
  ListChecks,
  NotebookPen,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { TerminalStudio } from './TerminalStudio';
import { BotConsole, type BotFace } from './BotConsole';
import { PracticeOutput } from './PracticeOutput';
import { PRACTICE_TASKS, type PracticeId } from '../data/practice';
import { OVERSIGHT, type BotReaction, type Oversight } from '../data/workbench';
import type {
  EnrichedPairing,
  ModelSpec,
  WorkloadAssumptions,
} from '../types/swarmpair';
import '../studio.css';

const icons = { website: Globe, report: NotebookPen, cleanup: ListChecks };
type Beat =
  | 'planning'
  | 'paused'
  | 'sending'
  | 'working'
  | 'edit'
  | 'finishing'
  | 'done'
  | 'reviewed';
type Mode = 'watch' | 'guide';
interface Session {
  pairId: string;
  taskId: PracticeId;
  mode: Mode;
  beat: Beat;
  paused: boolean;
  editing: boolean;
}

const beatTitles: Record<Beat, string> = {
  planning: 'Main sketches the plan',
  paused: 'Paused for you',
  sending: 'Passing the plan',
  working: 'Helper applies the plan',
  edit: 'Review the big edit',
  finishing: 'Helper finishes the edit',
  done: 'Ready for your final check',
  reviewed: 'Final check complete',
};
const motionPreference = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)');

function statusTitle(beat: Beat, mode: Mode, paused: boolean) {
  if (paused) return 'Playback paused';
  if (mode === 'watch') {
    if (beat === 'paused') return 'Where you can review the plan';
    if (beat === 'edit') return 'An edit you could review';
    if (beat === 'done') return 'Example ready';
  }
  return beatTitles[beat];
}

function nextBeat(
  beat: Beat,
  mode: Mode,
  level: Oversight,
): { beat: Beat; after: number } | null {
  switch (beat) {
    case 'planning':
      return {
        beat: level === 'light-touch' ? 'sending' : 'paused',
        after: 620,
      };
    case 'paused':
      return mode === 'watch' || level === 'light-touch'
        ? { beat: 'sending', after: mode === 'watch' ? 1150 : 200 }
        : null;
    case 'sending':
      return { beat: 'working', after: 330 };
    case 'working':
      return { beat: level === 'hands-on' ? 'edit' : 'done', after: 820 };
    case 'edit':
      return mode === 'watch' ? { beat: 'finishing', after: 1150 } : null;
    case 'finishing':
      return { beat: 'done', after: 380 };
    default:
      return null;
  }
}

interface HeroProps {
  main: ModelSpec;
  pair: EnrichedPairing | null;
  assumptions: WorkloadAssumptions;
  oversight: Oversight;
  onOversight: (level: Oversight) => void;
  reaction: BotReaction;
  onReaction: (reaction: NonNullable<BotReaction>) => void;
}

export function PairingLabHero({
  main,
  pair,
  assumptions,
  oversight,
  onOversight,
  reaction,
  onReaction,
}: HeroProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [lastTask, setLastTask] = useState<PracticeId>('website');
  const [directions, setDirections] = useState<
    Partial<Record<PracticeId, boolean>>
  >({});
  const [reducedMotion, setReducedMotion] = useState(
    () => motionPreference().matches,
  );
  const trigger = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const panel = useRef<HTMLElement>(null);
  const pairId = pair?.pairing.id;
  const open = Boolean(session && session.pairId === pairId);
  const taskId = session?.taskId ?? lastTask;
  const task = PRACTICE_TASKS[taskId];
  const alternate = directions[taskId] ?? false;
  const mode = session?.mode ?? 'watch';
  const beat = session?.beat ?? 'planning';
  const paused = session?.paused ?? false;
  const watch = mode === 'watch';
  const finished = beat === 'done' || beat === 'reviewed';
  const busy = beat === 'working' || beat === 'finishing';
  const isGate = beat === 'paused' || beat === 'edit';
  const canApprove = !watch && (isGate || beat === 'done');
  const mainShare = Math.round(assumptions.orchestratorShare * 100);
  const mainFace: BotFace = finished
    ? 'happy'
    : beat === 'planning' || beat === 'paused'
      ? 'planning'
      : 'ready';
  const helperFace: BotFace = finished
    ? 'happy'
    : busy || beat === 'sending'
      ? 'working'
      : 'idle';
  const title = statusTitle(beat, mode, paused);
  let studioAction = 'View work sample';
  if (!open) studioAction = 'Watch the handoff example';
  else if (watch && !finished)
    studioAction = paused ? 'Resume walkthrough' : 'Pause walkthrough';
  else if (canApprove) studioAction = 'Review this checkpoint';

  useEffect(() => {
    const media = motionPreference();
    const sync = () => setReducedMotion(media.matches);
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    setSession((s) => (s && s.pairId !== pairId ? null : s));
  }, [pairId]);

  useEffect(() => {
    if (!open || paused || finished) return;
    const next = nextBeat(beat, mode, oversight);
    if (!next) return;
    let timer: number | undefined;
    function advance(to: Beat) {
      setSession((s) =>
        s &&
        s.pairId === pairId &&
        s.taskId === taskId &&
        s.mode === mode &&
        s.beat === beat &&
        !s.paused
          ? { ...s, beat: to }
          : s,
      );
    }
    function schedule() {
      window.clearTimeout(timer);
      if (document.hidden || !next) return;
      if (reducedMotion && mode === 'watch') advance('done');
      else
        timer = window.setTimeout(
          () => advance(next.beat),
          reducedMotion ? 0 : next.after,
        );
    }
    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [
    open,
    paused,
    finished,
    mode,
    beat,
    oversight,
    taskId,
    pairId,
    reducedMotion,
  ]);

  function update(patch: Partial<Session>) {
    setSession((s) => (s ? { ...s, ...patch } : s));
  }
  function start(
    id: PracticeId,
    nextMode: Mode,
    from: HTMLButtonElement,
    destination?: 'panel' | 'output',
  ) {
    if (!pairId) return;
    opener.current = from;
    setLastTask(id);
    setSession({
      pairId,
      taskId: id,
      mode: nextMode,
      beat:
        destination === 'output' || (nextMode === 'watch' && reducedMotion)
          ? 'done'
          : 'planning',
      paused: false,
      editing: false,
    });
    if (destination) requestAnimationFrame(() => reveal(destination));
  }
  function reveal(destination: 'panel' | 'output') {
    const target =
      destination === 'panel'
        ? panel.current
        : panel.current?.querySelector<HTMLElement>('.sample-tray');
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({
      block: destination === 'panel' ? 'start' : 'nearest',
      behavior: reducedMotion ? 'instant' : 'smooth',
    });
  }
  function close() {
    setSession(null);
    (opener.current?.isConnected ? opener.current : trigger.current)?.focus({
      preventScroll: true,
    });
  }
  function stepIn() {
    if (!watch) return;
    update({
      mode: 'guide',
      paused: false,
      editing: true,
      beat: finished
        ? 'done'
        : busy ||
            beat === 'sending' ||
            beat === 'edit' ||
            oversight === 'light-touch'
          ? 'edit'
          : 'paused',
    });
  }
  function approve() {
    if (beat === 'done') {
      update({ beat: 'reviewed' });
      onReaction('check');
    } else if (isGate) {
      update({ beat: beat === 'edit' ? 'finishing' : 'sending' });
      onReaction('handoff');
    }
  }
  function showOutput() {
    if (watch && !finished) update({ beat: 'done', paused: false });
    reveal('output');
  }
  function activateStudio(from: HTMLButtonElement) {
    if (!open) start(taskId, 'watch', from, 'panel');
    else if (watch && !finished) {
      update({ paused: !paused });
    } else if (canApprove) approve();
    else showOutput();
  }
  function chooseDirection(next: boolean) {
    if (next === alternate) return;
    setDirections((d) => ({ ...d, [taskId]: next }));
    if (beat === 'reviewed') update({ beat: 'done' });
    onReaction('check');
  }
  function statusDetail() {
    if (finished && pair) {
      const percent = Math.round(Math.abs(pair.economics.savingsPct));
      if (percent === 0)
        return 'Estimated text cost is about the same as using the main AI alone.';
      const direction = pair.economics.savingsPct > 0 ? 'lower' : 'higher';
      return `At this split, estimated text cost is ${percent}% ${direction} than using the main AI alone.`;
    }
    if (beat === 'edit') return task.edit;
    if (isGate)
      return watch
        ? 'The example continues on its own.'
        : 'Use the plan as written or change the sample first.';
    if (busy)
      return `Helper handles ${100 - mainShare}% of the example’s token budget.`;
    if (beat === 'planning')
      return `Main plans with ${mainShare}% of the token budget.`;
    return 'The helper receives the plan.';
  }

  const stage = finished
    ? 3
    : busy || beat === 'edit'
      ? 2
      : beat === 'sending' || beat === 'paused'
        ? 1
        : 0;
  return (
    <>
      <section className="lab-hero" aria-labelledby="lab-title">
        <div className="hero-copy">
          <h1 id="lab-title">
            <span>Pair a smart AI</span> with a <em>fast helper.</em>
          </h1>
          <p>
            One AI thinks and plans. A faster helper does the heavy lifting. You
            choose what to review and see what the pair could cost.
          </p>
          <div className="hero-links">
            <a href="#workbench" className="action hero-action">
              Build a pair <ArrowDown size={16} />
            </a>
            <button
              className="story-toggle"
              ref={trigger}
              aria-expanded={open}
              aria-controls="handoff-example"
              disabled={!pair}
              onClick={(e) =>
                open
                  ? close()
                  : start(taskId, 'watch', e.currentTarget, 'panel')
              }
            >
              {open ? <X size={15} /> : <Play size={14} />}
              {open ? 'Close handoff' : 'Watch a handoff'}
            </button>
          </div>
        </div>
        <TerminalStudio
          mainShare={mainShare}
          hasHelper={Boolean(pair)}
          mainName={main.shortName}
          helperName={pair?.subAgent.shortName}
          mainFace={open ? mainFace : undefined}
          helperFace={open ? helperFace : undefined}
          checkpointBusy={open && !watch && !finished && !isGate}
          checkpoint={
            open
              ? title
              : oversight === 'light-touch'
                ? 'You review'
                : 'You approve'
          }
          checkpointAction={studioAction}
          reaction={reaction}
          onCheckpoint={activateStudio}
          outputLabel={task.outputLabel}
          onOpenOutput={(from) =>
            open ? showOutput() : start(taskId, 'watch', from, 'output')
          }
        />
      </section>
      <section
        ref={panel}
        tabIndex={-1}
        id="handoff-example"
        className="handoff-strip"
        aria-label="Try a handoff"
        onKeyDown={(e) => {
          if (
            e.key === 'Escape' &&
            open &&
            !(e.target instanceof HTMLSelectElement)
          )
            close();
        }}
      >
        <div className="relay-taskbar">
          <h2>Try a handoff</h2>
          <div className="task-pills" role="group" aria-label="Everyday tasks">
            {Object.values(PRACTICE_TASKS).map((t) => {
              const Icon = icons[t.id];
              return (
                <button
                  key={t.id}
                  disabled={!pair}
                  aria-pressed={open && taskId === t.id}
                  onClick={(e) => {
                    if (!open || taskId !== t.id)
                      start(t.id, open ? mode : 'watch', e.currentTarget);
                  }}
                >
                  <Icon size={14} />
                  {t.name}
                </button>
              );
            })}
          </div>
          {open && (
            <button
              className="practice-close"
              aria-label="Close handoff example"
              onClick={close}
            >
              <X size={16} />
            </button>
          )}
        </div>
        {open && pair && session && (
          <div
            className="relay-active"
            data-beat={beat}
            data-mode={mode}
            data-paused={paused}
          >
            <div className="relay-work">
              <div
                className="practice-mode"
                role="group"
                aria-label="Walkthrough mode"
              >
                <button
                  aria-pressed={watch}
                  onClick={() =>
                    !watch &&
                    update({
                      mode: 'watch',
                      beat:
                        reducedMotion || beat === 'reviewed' ? 'done' : beat,
                      paused: false,
                      editing: false,
                    })
                  }
                >
                  <Play size={13} />
                  Watch
                </button>
                <button aria-pressed={!watch} onClick={stepIn}>
                  <Hand size={13} />
                  Step in
                </button>
              </div>
              <h3>{task.brief}</h3>
              <p className="practice-source">
                A fictional example that runs in your browser without a model
                call.
              </p>
              <div className="relay-circuit">
                <BotConsole
                  main={main}
                  helper={pair.subAgent}
                  mainShare={mainShare}
                  oversight={oversight}
                  mainFace={mainFace}
                  helperFace={helperFace}
                  sending={!paused && (beat === 'sending' || busy)}
                  paper
                />
                {!watch && isGate && (
                  <button
                    className="cord-gate"
                    onClick={approve}
                    aria-label={
                      beat === 'paused'
                        ? 'Approve the plan at the cord checkpoint'
                        : 'Approve the edit at the cord checkpoint'
                    }
                  >
                    <span />
                    Paused for you
                  </button>
                )}
              </div>
              <ol className="relay-rail" aria-label="Handoff progress">
                {['Plan', 'Handoff', 'Helper edits', 'Result'].map(
                  (label, i) => (
                    <li
                      key={label}
                      aria-current={i === stage ? 'step' : undefined}
                      data-past={i < stage}
                    >
                      {label}
                    </li>
                  ),
                )}
              </ol>
              <div
                className="relay-status"
                role="status"
                aria-live={!watch || finished || paused ? 'polite' : 'off'}
                aria-atomic="true"
              >
                <b data-gate={!watch && isGate}>
                  {finished ? <Check size={14} /> : <i />}
                  {title}
                </b>
                <span>{statusDetail()}</span>
              </div>
              <div className="playback-actions">
                {watch ? (
                  <>
                    {!(finished && reducedMotion) && (
                      <button
                        onClick={() =>
                          finished
                            ? update({ beat: 'planning', paused: false })
                            : update({ paused: !paused })
                        }
                      >
                        {finished ? (
                          <RotateCcw size={13} />
                        ) : paused ? (
                          <Play size={13} />
                        ) : (
                          <Pause size={13} />
                        )}
                        {finished ? 'Replay' : paused ? 'Resume' : 'Pause'}
                      </button>
                    )}
                    {finished && (
                      <button className="jump-sample" onClick={showOutput}>
                        View sample <ArrowDown size={13} />
                      </button>
                    )}
                    {!finished && (
                      <button onClick={showOutput}>
                        <FastForward size={14} />
                        Show result now
                      </button>
                    )}
                  </>
                ) : isGate || beat === 'done' ? (
                  <button className="relay-approve" onClick={approve}>
                    {beat === 'paused'
                      ? 'Approve plan & hand off →'
                      : beat === 'edit'
                        ? 'Approve this edit →'
                        : 'Mark final check complete'}
                    {beat === 'done' && <FileCheck2 size={14} />}
                  </button>
                ) : beat === 'reviewed' ? (
                  <button
                    onClick={() => update({ beat: 'planning', paused: false })}
                  >
                    <RotateCcw size={13} />
                    Replay handoff
                  </button>
                ) : null}
              </div>
              <details className="practice-plan" key={taskId}>
                <summary>
                  Plan &amp; checkpoints <ChevronDown size={13} />
                </summary>
                <ol>
                  {task.plan.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
                <p>
                  {OVERSIGHT[oversight].label} ·{' '}
                  {OVERSIGHT[oversight].description}
                </p>
                {!watch && (
                  <div
                    className="gate-switch"
                    role="group"
                    aria-label="Plan approval"
                  >
                    <button
                      aria-pressed={oversight !== 'light-touch'}
                      onClick={() => {
                        if (oversight === 'light-touch')
                          onOversight('balanced');
                        update({ beat: 'paused' });
                      }}
                    >
                      Ask me first
                    </button>
                    <button
                      aria-pressed={oversight === 'light-touch'}
                      onClick={() => {
                        onOversight('light-touch');
                        update({ beat: 'sending' });
                      }}
                    >
                      Auto-handoff
                    </button>
                  </div>
                )}
              </details>
            </div>
            <PracticeOutput
              key={taskId}
              task={task}
              ready={finished}
              alternate={alternate}
              editing={session.editing}
              onEdit={() => update({ editing: !session.editing })}
              onChoose={chooseDirection}
              pair={pair}
              oversight={oversight}
              assumptions={assumptions}
              onReceipt={() => onReaction('check')}
            />
          </div>
        )}
      </section>
    </>
  );
}
