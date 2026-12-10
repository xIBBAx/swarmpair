import { useEffect, useState } from 'preact/hooks';
import { ArrowDown, Check, Compass } from 'lucide-preact';
import { OVERSIGHT, SCENARIOS, type Oversight } from '../data/workbench';
import type { EnrichedPairing, HandoffState, ModelSpec, ScenarioId } from '../types/swarmpair';
import { loadWalkthrough, type WalkthroughStep } from '../lib/walkthrough';
import { BotHardware } from './BotHardware';
import { Button } from './Controls';

interface Props {
  tourLoadFailed: boolean;
  onWalkthrough: () => void;
  tourStep: WalkthroughStep | null;
  onGuidedHandoff: (example: GuidedExample) => void;
  main: ModelSpec;
  pair: EnrichedPairing | null;
  share: number;
  oversight: Oversight;
  onOversight: (o: Oversight) => void;
}
export interface GuidedExample {
  stage: HandoffState;
  goal: string;
}
interface Run {
  stage: HandoffState;
  watch: boolean;
  editChecked: boolean;
  tweak: 0 | 1;
}
const idle: Run = {
  stage: { phase: 'idle', scenarioId: 'page' },
  watch: false,
  editChecked: false,
  tweak: 0,
};
function describe(stage: HandoffState, tweak: 0 | 1, share: number) {
  const task = SCENARIOS[stage.scenarioId];
  switch (stage.phase) {
    case 'idle':
      return 'Choose a task to preview a local handoff.';
    case 'planning':
      return share === 0 ? 'The helper prepares its own outline.' : task.plan;
    case 'awaiting-human':
      return stage.gate === 'plan' ? task.plan : task.result[tweak];
    case 'executing':
      return share === 100 ? 'The main AI carries out the whole plan.' : task.action;
    case 'complete':
      return task.result[tweak];
    default: {
      const exhaustive: never = stage;
      return exhaustive;
    }
  }
}

export function HeroStage({
  main,
  pair,
  share,
  oversight,
  onOversight,
  onWalkthrough,
  tourLoadFailed,
  tourStep,
  onGuidedHandoff,
}: Props) {
  const warmWalkthrough = () => {
    void loadWalkthrough().catch(() => {});
  };
  const [run, setRun] = useState<Run>(idle);
  const [rules, setRules] = useState(false);
  const [reduced, setReduced] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const { stage, watch, tweak } = run;
  const { phase, scenarioId } = stage;
  const task = SCENARIOS[scenarioId];
  useEffect(() => {
    const m = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(m.matches);
    m.addEventListener('change', change);
    return () => m.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    if (!pair || phase === 'idle' || phase === 'complete') return;
    let next: HandoffState;
    let delay: number;
    if (reduced && watch) {
      next = { phase: 'complete', scenarioId, approved: false };
      delay = 0;
    } else if (phase === 'planning') {
      next =
        oversight === 'light-touch' || watch
          ? { phase: 'executing', scenarioId }
          : { phase: 'awaiting-human', gate: 'plan', scenarioId };
      delay = 700;
    } else if (phase === 'awaiting-human') {
      if (!watch && oversight !== 'light-touch') return;
      next = { phase: 'executing', scenarioId };
      delay = 180;
    } else {
      next =
        oversight === 'hands-on' && !watch && !run.editChecked
          ? { phase: 'awaiting-human', scenarioId, gate: 'edit' }
          : { phase: 'complete', scenarioId, approved: false };
      delay = 970;
    }
    let timer: number;
    function schedule() {
      clearTimeout(timer);
      if (!document.hidden)
        timer = window.setTimeout(
          () => setRun((prev) => (prev.stage === stage ? { ...prev, stage: next } : prev)),
          reduced ? 0 : delay,
        );
    }
    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [pair?.pairing.id, stage, phase, watch, run.editChecked, oversight, reduced, scenarioId]);
  function start(id: ScenarioId, manual = false) {
    if (!pair) return;
    setRules(false);
    setRun({
      stage:
        reduced && !manual
          ? { phase: 'complete', scenarioId: id, approved: false }
          : { phase: 'planning', scenarioId: id },
      watch: false,
      editChecked: false,
      tweak: 0,
    });
  }
  function approve() {
    if (stage.phase === 'awaiting-human') {
      setRun({
        ...run,
        editChecked: stage.gate === 'edit',
        stage: { phase: 'executing', scenarioId },
      });
    } else if (stage.phase === 'complete' && !stage.approved) {
      setRun({ ...run, stage: { ...stage, approved: true } });
    } else setRules(!rules);
  }
  useEffect(() => {
    if (tourStep === 'handoff' && pair && phase === 'idle') start('page');
  }, [tourStep, pair?.pairing.id, phase]);

  useEffect(() => {
    if (tourStep === 'handoff')
      onGuidedHandoff({ stage, goal: task.plan + ' ' + task.tweak[tweak] + '.' });
  }, [tourStep, stage, task, tweak, onGuidedHandoff]);
  const gateLabel =
    phase === 'awaiting-human'
      ? stage.gate === 'plan'
        ? 'Approve handoff'
        : 'Approve the edit'
      : phase === 'complete' && !stage.approved
        ? 'Mark the example reviewed'
        : 'Choose human checkpoints';
  const label = {
    idle: 'Handoff preview',
    planning: '01 · Plan',
    'awaiting-human':
      stage.phase === 'awaiting-human' && stage.gate === 'edit'
        ? '03 · Review the edit'
        : '02 · Your checkpoint',
    executing: '03 · Carry out the plan',
    complete:
      stage.phase === 'complete' && stage.approved ? '04 · Reviewed by you' : '04 · Example result',
  }[phase];
  return (
    <section className="hero site-width" aria-labelledby="page-title">
      <div className="hero-copy">
        <h1 id="page-title">
          Pick your main AI. <em>See which sub-agent swarm fits best.</em>
        </h1>
        <p>
          Different helpers shine at different jobs—research, bulk edits, fast drafts, or parallel
          runs. See what the community pairs with your model, keep yourself in the loop, and check
          costs only when you want to.
        </p>
        <div className="hero-actions">
          <a className="button primary" href="#workbench">
            Find my swarm <ArrowDown size={16} strokeWidth={1.6} />
          </a>
          {!tourStep && (
            <Button
              id="start-walkthrough"
              className="text-action"
              onPointerEnter={warmWalkthrough}
              onFocus={warmWalkthrough}
              onClick={onWalkthrough}
            >
              <Compass size={16} strokeWidth={1.6} />
              Take a walkthrough
            </Button>
          )}
        </div>
        {tourLoadFailed && (
          <p role="status">The walkthrough could not load. Select Take a walkthrough to retry.</p>
        )}
      </div>
      <div
        className="live-stage"
        id="handoff"
        tabIndex={-1}
        aria-label="Live handoff example"
        data-phase={phase}
      >
        {pair && (
          <div className="stage-fit">
            <strong>{pair.fit.specialty}</strong>
            <span className="signal-pill">{pair.fit.signal}</span>
          </div>
        )}
        <BotHardware
          main={main.shortName}
          helper={pair?.subAgent.shortName ?? 'Select a helper'}
          share={share}
          oversight={oversight}
          phase={phase}
          gateLabel={gateLabel}
          gateAction={approve}
          reviewed={stage.phase === 'complete' && stage.approved}
          disabled={!pair}
        />
        <div className="scenarios" role="group" aria-label="Try a handoff">
          {(Object.keys(SCENARIOS) as ScenarioId[]).map((id) => (
            <Button
              key={id}
              id={'try-' + id}
              disabled={!pair}
              onClick={() => start(id)}
              aria-pressed={phase !== 'idle' && scenarioId === id}
            >
              {SCENARIOS[id].name}
            </Button>
          ))}
        </div>
        <div className="story-readout" data-phase={phase}>
          {rules ? (
            <>
              <div className="story-heading">Human checkpoints</div>
              <div className="inline-choices">
                {(Object.keys(OVERSIGHT) as Oversight[]).map((o) => (
                  <Button
                    key={o}
                    aria-pressed={o === oversight}
                    onClick={() => {
                      onOversight(o);
                      setRules(false);
                    }}
                  >
                    {OVERSIGHT[o].label}
                  </Button>
                ))}
              </div>
            </>
          ) : (
            <>
              {phase !== 'idle' && (
                <div className="story-heading">
                  <i />
                  {label}
                </div>
              )}
              <p role="status">
                {pair
                  ? describe(stage, tweak, share)
                  : 'Select a helper in the workbench to try a handoff.'}
              </p>
              {phase === 'awaiting-human' ? (
                <div className="story-buttons">
                  {task.tweak.map((choice, i) => (
                    <Button
                      key={choice}
                      className="story-tweak"
                      aria-pressed={tweak === i}
                      onClick={() => setRun({ ...run, tweak: i === 0 ? 0 : 1 })}
                    >
                      {choice}
                    </Button>
                  ))}
                  <Button className="watch-through" onClick={() => setRun({ ...run, watch: true })}>
                    Watch through
                  </Button>
                </div>
              ) : phase === 'complete' && pair ? (
                <div className="story-receipt">
                  <strong>
                    {share === 100 ? main.shortName : pair.subAgent.shortName} ·{' '}
                    {share === 100 ? 'Solo run' : 'Example complete'}
                  </strong>
                  {reduced && !stage.approved && (
                    <Button onClick={() => start(scenarioId, true)}>Review steps</Button>
                  )}
                  {stage.approved && <Check size={13} strokeWidth={1.6} />}
                </div>
              ) : (
                phase === 'planning' && (
                  <Button className="watch-through" onClick={() => setRun({ ...run, watch: true })}>
                    Watch through
                  </Button>
                )
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
