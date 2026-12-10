import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Check,
  FileCheck2,
  Globe,
  ListChecks,
  NotebookPen,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { TerminalStudio } from './TerminalStudio';
import { BotConsole, type BotFace } from './BotConsole';
import type { BotReaction, Oversight } from '../data/workbench';
import type { EnrichedPairing, ModelSpec } from '../types/swarmpair';
import '../studio.css';

const tasks = [
  {
    name: 'Plan & build a website',
    icon: Globe,
    goal: 'Give my neighborhood bakery a one-page website.',
    plan: [
      'Sketch a page with the menu and hours.',
      'Give each section a clear heading.',
      'Build the page and check it on a phone.',
    ],
    edit: 'Use a single column on small screens.',
    output:
      'One-page bakery site, with a menu, opening hours, and a mobile layout.',
  },
  {
    name: 'Turn 40 messy notes into a report',
    icon: NotebookPen,
    goal: 'Turn my interview notes into a report I can share.',
    plan: [
      'Group the 40 notes by theme.',
      'Link each finding back to a note.',
      'Draft a short report with a source list.',
    ],
    edit: 'Group overlapping interview themes together.',
    output:
      'A report outline, a draft summary, and a source note for each finding.',
  },
  {
    name: 'Fix & format a 20-file project',
    icon: ListChecks,
    goal: 'Make naming and formatting consistent across 20 files.',
    plan: [
      'List the naming and spacing rules.',
      'Try the rules on one sample file.',
      'Apply the approved pattern to all 20 files.',
    ],
    edit: 'Apply the sample file’s formatting to the remaining 19 files.',
    output:
      'Twenty files following one style, with a change list ready to check.',
  },
] as const;

type Beat =
  | 'planning'
  | 'paused'
  | 'sending'
  | 'working'
  | 'edit'
  | 'finishing'
  | 'done'
  | 'reviewed';
const captions: Record<Beat, string> = {
  planning: 'Main is planning',
  paused: 'Paused for you',
  sending: 'Sending your plan',
  working: 'Helper at work',
  edit: 'Check the big edit',
  finishing: 'Finishing your edits',
  done: 'Ready for your final check',
  reviewed: 'Final check complete',
};

interface HeroProps {
  main: ModelSpec;
  pair: EnrichedPairing | null;
  mainShare: number;
  oversight: Oversight;
  onOversight: (level: Oversight) => void;
  reaction: BotReaction;
  onReaction: (reaction: NonNullable<BotReaction>) => void;
}

export function PairingLabHero({
  main,
  pair,
  mainShare,
  oversight,
  onOversight,
  reaction,
  onReaction,
}: HeroProps) {
  const [open, setOpen] = useState(false);
  const [taskIndex, setTaskIndex] = useState(0);
  const context = main.id + '/' + pair?.subAgent.id + '/' + oversight;
  const [run, setRun] = useState<{ context: string; beat: Beat }>({
    context,
    beat: 'planning',
  });
  const beat = context === run.context ? run.beat : 'planning';
  const task = tasks[taskIndex];
  const panel = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const auto = oversight === 'light-touch';
  const finished = beat === 'done' || beat === 'reviewed';
  const busy = beat === 'working' || beat === 'finishing';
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
  const savings = pair?.economics.savingsPct ?? 0;
  const roundedSaving = Math.round(Math.abs(savings));
  const saved =
    roundedSaving === 0
      ? 'About the same cost'
      : savings < 0
        ? `Costs ${roundedSaving}% more`
        : `Saved ${roundedSaving}%`;

  useEffect(() => {
    if (!open || !pair) return;
    let next: Beat;
    switch (beat) {
      case 'planning':
        next = auto ? 'sending' : 'paused';
        break;
      case 'sending':
        next = 'working';
        break;
      case 'working':
        next = oversight === 'hands-on' ? 'edit' : 'done';
        break;
      case 'finishing':
        next = 'done';
        break;
      default:
        return;
    }
    const timeout = window.setTimeout(
      () => setRun({ context, beat: next }),
      beat === 'working' ? 650 : 340,
    );
    return () => window.clearTimeout(timeout);
  }, [open, context, pair?.pairing.id, beat, auto, oversight, taskIndex, run]);

  function start(index: number, reveal = false) {
    setTaskIndex(index);
    setRun({ context, beat: 'planning' });
    setOpen(true);
    if (reveal)
      requestAnimationFrame(() => {
        panel.current?.focus({ preventScroll: true });
        panel.current?.scrollIntoView({
          block: 'nearest',
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)')
            .matches
            ? 'instant'
            : 'smooth',
        });
      });
  }
  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  function approve() {
    if (beat === 'done') {
      setRun({ context, beat: 'reviewed' });
      onReaction('check');
    } else {
      setRun({ context, beat: beat === 'edit' ? 'finishing' : 'sending' });
      onReaction('handoff');
    }
  }

  return (
    <>
      <section className="lab-hero" aria-labelledby="lab-title">
        <div className="hero-copy">
          <h1 id="lab-title">
            <span>Pair a smart AI</span> with a <em>fast helper.</em>
          </h1>
          <p>
            One AI thinks and plans. A faster helper does the heavy lifting. You
            approve the key steps—and pay a fraction of the cost.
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
              onClick={() => (open ? close() : start(taskIndex, true))}
            >
              {open ? <X size={15} /> : <Plus size={15} />}{' '}
              {open ? 'Close handoff' : 'See a handoff'}
            </button>
          </div>
        </div>
        <TerminalStudio
          mainShare={mainShare}
          hasHelper={Boolean(pair)}
          mainName={main.shortName}
          helperName={pair?.subAgent.shortName}
          mainFace={open && pair ? mainFace : undefined}
          helperFace={open && pair ? helperFace : undefined}
          checkpointBusy={
            open && (beat === 'planning' || busy || beat === 'sending')
          }
          reaction={reaction}
          checkpoint={
            open ? captions[beat] : auto ? 'You review' : 'You approve'
          }
          onCheckpoint={() =>
            open && ['paused', 'edit', 'done'].includes(beat)
              ? approve()
              : start(taskIndex, true)
          }
        />
      </section>
      <section
        ref={panel}
        tabIndex={-1}
        id="handoff-example"
        className="handoff-strip"
        aria-label="Try a handoff"
      >
        <div className="relay-taskbar">
          <h2>Try a handoff</h2>
          <div className="task-pills" role="group" aria-label="Everyday tasks">
            {tasks.map(({ name, icon: Icon }, i) => (
              <button
                key={name}
                disabled={!pair}
                aria-pressed={open && taskIndex === i}
                onClick={() => start(i)}
              >
                <Icon size={14} />
                {name}
              </button>
            ))}
          </div>
        </div>
        {open && pair && (
          <div className="relay-active" data-beat={beat}>
            <div className="relay-plan">
              <span className="brief-tag">Your brief</span>
              <h3>{task.goal}</h3>
              <div className="blueprint-label">
                Main’s plan <span>· {mainShare}% of tokens</span>
              </div>
              <ol>
                {task.plan.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
            <div className="relay-machine">
              <div className="relay-machine-top">
                <span>Practice handoff</span>
                <div
                  className="gate-switch"
                  role="group"
                  aria-label="Plan approval"
                >
                  <button
                    aria-pressed={!auto}
                    onClick={() => auto && onOversight('balanced')}
                  >
                    Ask me first
                  </button>
                  <button
                    aria-pressed={auto}
                    onClick={() => onOversight('light-touch')}
                  >
                    Auto-handoff
                  </button>
                </div>
              </div>
              <div className="relay-circuit">
                <BotConsole
                  main={main}
                  helper={pair.subAgent}
                  mainShare={mainShare}
                  oversight={oversight}
                  mainFace={mainFace}
                  helperFace={helperFace}
                  sending={beat === 'sending' || busy}
                  paper
                />
                {(beat === 'paused' || beat === 'edit') && (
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
              <div className="relay-status" role="status" aria-atomic="true">
                <b data-gate={beat === 'paused' || beat === 'edit'}>
                  {finished ? <Check size={14} /> : <i />}
                  {beat === 'done'
                    ? `${saved} · Ready for your final check ✓`
                    : captions[beat]}
                </b>
                <span>
                  {finished
                    ? task.output
                    : beat === 'edit'
                      ? task.edit
                      : busy
                        ? `Helper is doing the legwork · ${100 - mainShare}% of tokens`
                        : 'Your plan passes through this checkpoint.'}
                </span>
              </div>
              {(beat === 'paused' || beat === 'edit' || beat === 'done') && (
                <button className="relay-approve" onClick={approve}>
                  {beat === 'paused'
                    ? 'Approve plan & hand off →'
                    : beat === 'edit'
                      ? 'Approve this edit →'
                      : 'Mark final check complete'}{' '}
                  {beat === 'done' && <FileCheck2 size={15} />}
                </button>
              )}
              {beat === 'reviewed' && (
                <button
                  className="relay-replay"
                  onClick={() => start(taskIndex)}
                >
                  <RotateCcw size={13} /> Replay handoff
                </button>
              )}
              {busy && (
                <span className="relay-busy">
                  Plan received <ArrowRight size={12} /> Helper running
                </span>
              )}
            </div>
            <button
              className="relay-close"
              onClick={close}
              aria-label="Close handoff example"
            >
              <X size={16} />
            </button>
          </div>
        )}
      </section>
    </>
  );
}
