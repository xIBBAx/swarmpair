import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { ArrowRight, ArrowLeft, Check, X } from 'lucide-preact';
import { chapters, focusControl, type WalkthroughStep } from '../lib/walkthrough';
import '../styles/walkthrough.css';
import { Brand } from './Header';
import { OVERSIGHT, type Oversight } from '../data/workbench';
import { calculateModelBreakdown, deltaLabel, formatUsd } from '../lib/economics';
import type { EnrichedPairing, HandoffState, ModelSpec, WorkloadAssumptions } from '../types/swarmpair';
import { Button } from './Controls';

interface Props {
  step: WalkthroughStep;
  handoff: HandoffState | null;
  onStep: (step: WalkthroughStep) => void;
  onEnd: () => void;
  onHome: () => void;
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
          ? {
              page: 'Choose an opening for the repair-day page.',
              notes: 'Choose what should lead the workshop summary.',
              files: 'Choose how to tidy the fields in these files.',
            }[handoff.scenarioId] + ' Then approve the plan at the brass switch.'
          : 'The helper has an edit for you to review. Read it, then use the brass switch to approve it.';
      if (handoff?.phase === 'complete')
        return handoff.approved
          ? 'You reviewed the result. Take that same task forward, or try a different handoff.'
          : 'Read the example result. You can mark it reviewed at the brass switch, try another task, or move on.';
      if (handoff?.phase === 'executing')
        return 'The helper is carrying out your plan. Its result will appear underneath the terminals.';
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
        'Add a goal or use the example task. Your prompt includes both models and ' +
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
    if (page) page.scrollTop = 0;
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
    <>
      <header className="walk-head">
        <Brand onHome={props.onHome} />
        <nav className="walk-chapters" aria-label="Walkthrough steps" style={{ '--step-index': index }}>
          {chapters.map((item, i) => (
            <Button
              key={item.id}
              id={'walk-' + item.id}
              onKeyDown={(event) => navigateChapters(event, i)}
              aria-current={step === item.id ? 'step' : undefined}
              aria-label={'Step ' + (i + 1) + ' of ' + chapters.length + ', ' + item.label}
              onClick={() => onStep(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </nav>
        <Button className="walk-exit" onClick={onEnd} aria-label="Exit walkthrough">
          <X size={15} aria-hidden="true" /> Exit
        </Button>
      </header>
      <div className="walk-copy">
        {(step === 'main' || step === 'helper') && (
          <img
            className="walk-portrait"
            src={'/models/' + (step === 'main' ? 'main' : 'helper') + '.webp'}
            width="90"
            height="90"
            alt=""
          />
        )}
        <div className="walk-ordinal">
          Walkthrough <span aria-hidden="true">/</span> {String(index + 1).padStart(2, '0')} of{' '}
          {String(chapters.length).padStart(2, '0')}
        </div>
        <h1 ref={title} id="walk-title" tabIndex={-1} aria-describedby="walk-hint">
          {chapter.title} <em>{chapter.accent}</em>
        </h1>
        <p id="walk-hint">{hint(props)}</p>
      </div>
      <div className="walk-actions">
        <Button className="walk-key text-action" onClick={() => focusControl(chapter, true)}>
          Try this step
        </Button>
        {previous && (
          <Button className="walk-back" onClick={() => onStep(previous.id)}>
            <ArrowLeft size={15} aria-hidden="true" /> Back
          </Button>
        )}
        <Button className="button primary" onClick={() => (next ? onStep(next.id) : onEnd())}>
          {chapter.next}
          {next ? <ArrowRight size={16} aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
        </Button>
      </div>
    </>
  );
}
