import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { ArrowRight, ArrowLeft, Check } from 'lucide-preact';
import { OVERSIGHT, type Oversight } from '../data/workbench';
import { calculateModelBreakdown, deltaLabel, formatUsd } from '../lib/economics';
import type { EnrichedPairing, HandoffState, ModelSpec, WorkloadAssumptions } from '../types/swarmpair';
import { Button } from './Controls';

const chapters = [
  {
    id: 'handoff',
    label: 'Handoff',
    title: 'Try the handoff',
    target: 'handoff',
    control: '.brass-gate:not(:disabled), .scenarios button:not(:disabled)',
  },
  {
    id: 'main',
    label: 'Main AI',
    title: 'Choose who plans',
    target: 'planner',
    control: 'button[aria-pressed="true"]',
  },
  {
    id: 'helper',
    label: 'Helper',
    title: 'Give the helper a job',
    target: 'helpers',
    control: '.helper-row[data-selected="true"] .choose-helper, .empty button',
  },
  {
    id: 'estimate',
    label: 'Estimate',
    title: 'Set the split and your checkpoints',
    target: 'estimate',
    control: '#token-split',
  },
  {
    id: 'run',
    label: 'Run',
    title: 'Take your pair into a tool',
    target: 'run-tools',
    control: '.starter summary, .tool-track a',
  },
] as const;
export type WalkthroughStep = (typeof chapters)[number]['id'];
type Chapter = (typeof chapters)[number];

function focusControl(chapter: Chapter, editGoal = false) {
  const target = document.getElementById(chapter.target);
  const goal =
    editGoal && chapter.id === 'run'
      ? target?.querySelector<HTMLElement>('.starter[open] #starter-goal')
      : null;
  const control = goal ?? target?.querySelector<HTMLElement>(chapter.control) ?? target;
  control?.focus({ preventScroll: true });
  control?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
}

function revealChapter(chapter: Chapter) {
  document.getElementById(chapter.target)?.scrollIntoView({ block: 'start', behavior: 'instant' });
}

function linkedChapter(hash: string) {
  if (hash === '#top') return 'handoff';
  if (hash === '#workbench') return 'main';
  return chapters.find((chapter) => '#' + chapter.target === hash)?.id ?? null;
}

export function useWalkthrough() {
  const [step, setStep] = useState<WalkthroughStep | null>(() =>
    location.hash === '#walkthrough' ? 'handoff' : null,
  );
  const landing = useRef<Chapter | null>(null);
  useEffect(() => {
    function followLink() {
      const hash = location.hash;
      if (hash === '#walkthrough') setStep('handoff');
      else setStep((current) => (current ? linkedChapter(hash) : null));
    }
    window.addEventListener('hashchange', followLink);
    return () => window.removeEventListener('hashchange', followLink);
  }, []);
  useLayoutEffect(() => {
    if (step || !landing.current) return;
    const chapter = landing.current;
    landing.current = null;
    if (chapter.id === 'handoff') {
      document.getElementById('start-walkthrough')?.focus({ preventScroll: true });
      document.getElementById('page-title')?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    } else {
      revealChapter(chapter);
      focusControl(chapter);
    }
  }, [step]);

  function goTo(destination: WalkthroughStep) {
    if (step === destination) revealChapter(chapters.find((chapter) => chapter.id === destination)!);
    else setStep(destination);
  }

  function followPageLink(event: MouseEvent) {
    if (
      !step ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey
    )
      return;
    const link = event.target instanceof Element ? event.target.closest('a') : null;
    const destination = linkedChapter(link?.getAttribute('href') ?? '');
    if (destination) {
      event.preventDefault();
      goTo(destination);
    }
  }

  function end() {
    const chapter = chapters.find((entry) => entry.id === step);
    if (!chapter) return;
    landing.current = chapter;
    if (location.hash === '#walkthrough') {
      history.replaceState(
        history.state,
        '',
        location.pathname + location.search + (step === 'handoff' ? '' : '#' + chapter.target),
      );
    }
    setStep(null);
  }
  return { step, goTo, end, followPageLink };
}

interface Props {
  step: WalkthroughStep;
  handoff: HandoffState | null;
  onStep: (step: WalkthroughStep) => void;
  onEnd: () => void;
  pair: EnrichedPairing | null;
  main: ModelSpec;
  assumptions: WorkloadAssumptions;
  oversight: Oversight;
}

function hint({ step, handoff, pair, main, assumptions, oversight }: Props) {
  switch (step) {
    case 'handoff':
      if (!pair) return 'Go to Helper and show all tools to try a handoff with a pair.';
      if (assumptions.orchestratorShare === 1)
        return 'At your current split the main AI does all the work. Try a task, then change the split at Estimate.';
      if (assumptions.orchestratorShare === 0)
        return 'At your current split the helper handles the task. Try an example or go to Estimate to share the work.';
      if (handoff?.phase === 'awaiting-human')
        return handoff.gate === 'plan'
          ? 'Choose a direction below the bots, then approve the plan at the brass switch. Select Watch through to play the rest.'
          : 'The helper has an edit for you to review. Read it, then use the brass switch to approve it.';
      if (handoff?.phase === 'complete')
        return handoff.approved
          ? 'You reviewed this example. Choose Next to try a planner for your own work.'
          : 'Read the example result. You can mark it reviewed at the brass switch, try another task, or move on.';
      if (handoff?.phase === 'executing')
        return 'The helper is carrying out the plan. Its example result will appear under the bots.';
      return oversight === 'light-touch'
        ? 'In Light touch, the helper starts when the plan is ready. You review the finished result.'
        : 'Follow a local example from the planner to the helper. The brass switch is your checkpoint.';
    case 'main':
      return (
        main.shortName +
        ' alone is estimated at ' +
        formatUsd(calculateModelBreakdown(main, assumptions).effectivePerM) +
        ' per 750k English words. Select a planner to compare.'
      );
    case 'helper':
      return pair
        ? 'Pick a helper by the job under its name. With ' +
            pair.subAgent.shortName +
            ', this pair is estimated at ' +
            formatUsd(pair.economics.blendedCost) +
            ' per 750k words.'
        : 'Your tool filter has no matching helpers. Choose Show all tools to see the available roles.';
    case 'estimate':
      if (!pair)
        return 'Select a helper in the previous step to compare prices and choose when to review.';
      if (pair.economics.delta.direction === 'neutral')
        return (
          'The pair and the main AI alone both cost ' +
          formatUsd(pair.economics.soloCost) +
          ' per 750k words at this split. Try the slider or change your checkpoints.'
        );
      return (
        'Move the work split to compare costs. This estimate is ' +
        deltaLabel(pair.economics.delta) +
        ' than the main AI alone. Choose the checkpoints you want.'
      );
    case 'run':
      if (!pair)
        return 'Explore each tool’s approval settings here, or return to Helper to build a starter prompt.';
      if (assumptions.orchestratorShare === 0 || assumptions.orchestratorShare === 1) {
        const model = assumptions.orchestratorShare === 1 ? main : pair.subAgent;
        return (
          'At this split the prompt assigns the full task to ' +
          model.shortName +
          '. Add your goal and copy it into your tool.'
        );
      }
      return (
        'Add your goal to the starter prompt. It includes your model choices and ' +
        OVERSIGHT[oversight].label +
        ' review instructions. Copy it into your chosen tool.'
      );
  }
}

export function Walkthrough(props: Props) {
  const { step, onStep, onEnd } = props;
  const index = chapters.findIndex((entry) => entry.id === step);
  const chapter = chapters[index]!;
  const next = chapters[index + 1];
  const previous = chapters[index - 1];
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const target = document.getElementById(chapter.target);
    if (target) target.dataset.guided = 'true';
    return () => {
      if (target) delete target.dataset.guided;
    };
  }, [chapter, props.pair?.pairing.id]);
  useLayoutEffect(() => {
    const target = document.getElementById(chapter.target);
    if (!target) return;
    if (step === 'run') {
      const starter = target.querySelector<HTMLDetailsElement>('.starter');
      if (starter) starter.open = true;
    }
    const jump = document.activeElement?.closest('.walk-chapters');
    if (jump)
      jump.querySelector<HTMLButtonElement>('[aria-current="step"]')?.focus({ preventScroll: true });
    else title.current?.focus({ preventScroll: true });
    const page = target.closest('.workbench-page');
    const box = target.getBoundingClientRect();
    if (!page || box.top < 7 || box.bottom > page.getBoundingClientRect().bottom - 7)
      target.scrollIntoView({ behavior: 'instant', block: 'start' });
  }, [chapter]);
  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (
        event.key === 'Escape' &&
        !event.defaultPrevented &&
        !event.isComposing &&
        !document.querySelector('dialog[open]')
      ) {
        event.preventDefault();
        onEnd();
      }
    }
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [onEnd]);

  function navigateChapters(event: KeyboardEvent, from: number) {
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const to = {
      ArrowRight: from + 1,
      ArrowLeft: from - 1,
      Home: 0,
      End: chapters.length - 1,
    }[event.key];
    const destination = to === undefined ? null : chapters[to];
    if (!destination) return;
    event.preventDefault();
    onStep(destination.id);
    document.getElementById('walk-' + destination.id)?.focus({ preventScroll: true });
  }

  return (
    <aside className="walkthrough" aria-label="Site walkthrough">
      <div className="site-width walk-inner">
        <nav className="walk-chapters" aria-label="Walkthrough steps">
          {chapters.map((item, i) => (
            <Button
              key={item.id}
              id={'walk-' + item.id}
              onKeyDown={(event) => navigateChapters(event, i)}
              aria-current={step === item.id ? 'step' : undefined}
              aria-describedby={step === item.id ? 'walk-hint' : undefined}
              aria-label={'Step ' + (i + 1) + ' of ' + chapters.length + ', ' + item.label}
              onClick={() => onStep(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </nav>
        <div className="walk-copy">
          <h2 ref={title} id="walk-title" tabIndex={-1} aria-describedby="walk-hint">
            <small>
              Walkthrough · {index + 1} of {chapters.length}
            </small>
            {chapter.title}
          </h2>
          <p id="walk-hint">{hint(props)}</p>
        </div>
        <div className="walk-actions">
          <Button className="walk-key text-action" onClick={() => focusControl(chapter, true)}>
            Try this step
          </Button>
          {previous && (
            <Button className="text-action" onClick={() => onStep(previous.id)}>
              <ArrowLeft size={14} strokeWidth={1.6} />
              Back
            </Button>
          )}
          <Button className="button primary" onClick={() => (next ? onStep(next.id) : onEnd())}>
            {next ? 'Next' : 'Finish'}
            {next ? <ArrowRight size={15} strokeWidth={1.6} /> : <Check size={15} strokeWidth={1.6} />}
          </Button>
          {next && (
            <Button className="text-action" onClick={onEnd}>
              Exit
            </Button>
          )}
        </div>
      </div>
    </aside>
  );
}
