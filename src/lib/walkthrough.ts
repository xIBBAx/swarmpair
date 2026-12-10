import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';

export const chapters = [
  {
    id: 'handoff',
    label: 'Handoff',
    title: 'Watch a swarm',
    accent: 'handoff.',
    next: 'Pick a main AI',
    target: 'handoff',
    control: '.brass-gate:not(:disabled), .scenarios button:not(:disabled)',
  },
  {
    id: 'main',
    label: 'Main AI',
    title: 'Pick your',
    accent: 'main AI.',
    next: 'Find a helper',
    target: 'planner',
    control: '.main-options button[aria-pressed="true"], #main-search',
  },
  {
    id: 'helper',
    label: 'Specialty',
    title: 'Find a helper',
    accent: 'by specialty.',
    next: 'Review my setup',
    target: 'helpers',
    control: '.helper-row[data-selected="true"] .choose-helper, .empty button',
  },
  {
    id: 'estimate',
    label: 'Setup',
    title: 'Decide when to',
    accent: 'step in.',
    next: 'Write the prompt',
    target: 'estimate',
    control: '.checkpoints button[aria-pressed="true"]',
  },
  {
    id: 'run',
    label: 'Run',
    title: 'Copy a prompt',
    accent: 'or ask the community.',
    next: 'Finish walkthrough',
    target: 'run-tools',
    control: '.starter summary, .tool-track a',
  },
] as const;
export type WalkthroughStep = (typeof chapters)[number]['id'];
type Chapter = (typeof chapters)[number];

export function focusControl(chapter: Chapter, editGoal = false) {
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

export const loadWalkthrough = () => import('../components/Walkthrough');
export type WalkthroughView = typeof import('../components/Walkthrough').Walkthrough;

export function useWalkthrough(initialView?: WalkthroughView, initialFailure = false) {
  const [View, setView] = useState<WalkthroughView | undefined>(() => initialView);
  const [loadFailed, setLoadFailed] = useState(initialFailure);
  const [step, setStep] = useState<WalkthroughStep | null>(() => (initialView ? 'handoff' : null));
  const landing = useRef<Chapter | null>(null);
  const transition = useRef<ViewTransition | null>(null);
  const revision = useRef(0);
  const direction = useRef<'forward' | 'back'>('forward');
  function cancelTransition() {
    revision.current++;
    transition.current?.skipTransition();
    transition.current = null;
  }
  function open() {
    cancelTransition();
    if (View) {
      setStep('handoff');
      return;
    }
    const version = revision.current;
    void loadWalkthrough().then(
      ({ Walkthrough }) => {
        if (revision.current !== version) return;
        setView(() => Walkthrough);
        setLoadFailed(false);
        setStep('handoff');
      },
      () => {
        if (revision.current === version) setLoadFailed(true);
      },
    );
  }

  useEffect(() => {
    function followLink() {
      const hash = location.hash;
      cancelTransition();
      if (hash === '#walkthrough') open();
      else setStep(null);
    }
    window.addEventListener('hashchange', followLink);
    return () => window.removeEventListener('hashchange', followLink);
  }, [View]);
  useEffect(() => () => cancelTransition(), []);
  useLayoutEffect(() => {
    if (step || !landing.current) return;
    const chapter = landing.current;
    landing.current = null;
    if (chapter.id === 'handoff') {
      document.getElementById('start-walkthrough')?.focus({ preventScroll: true });
      document
        .getElementById('page-title')
        ?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    } else {
      revealChapter(chapter);
      focusControl(chapter);
    }
  }, [step]);

  function goTo(destination: WalkthroughStep) {
    cancelTransition();
    if (destination === step) {
      const page = document.querySelector('.guided-view .workbench-page');
      if (page) page.scrollTop = 0;
      return;
    }
    const version = revision.current;
    direction.current =
      chapters.findIndex((item) => item.id === destination) <
      chapters.findIndex((item) => item.id === step)
        ? 'back'
        : 'forward';
    if (
      !step ||
      !document.startViewTransition ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setStep(destination);
      return;
    }
    const movement = document.startViewTransition(async () => {
      if (version !== revision.current) return;
      setStep(destination);
      await Promise.resolve();
    });
    transition.current = movement;
    // A newer choice may cancel a snapshot before it is ready.
    void movement.ready.catch(() => {});
    void movement.finished.then(() => {
      if (transition.current === movement) transition.current = null;
    });
  }

  function end(atHome = false) {
    const chapter = atHome ? chapters[0] : chapters.find((entry) => entry.id === step);
    if (!chapter) return;
    cancelTransition();
    landing.current = chapter;
    if (atHome || location.hash === '#walkthrough') {
      history.replaceState(
        history.state,
        '',
        location.pathname +
          location.search +
          (chapter.id === 'handoff' ? '' : '#' + chapter.target),
      );
    }
    setStep(null);
  }
  return { step, View, open, goTo, end, loadFailed, direction: direction.current };
}
