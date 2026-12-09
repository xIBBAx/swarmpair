import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Box,
  LoaderCircle,
  Rotate3D,
  X,
} from 'lucide-react';
import viewerUrl from '@google/model-viewer/dist/model-viewer.min.js?url';

type ViewerState = 'poster' | 'loading' | 'active' | 'unavailable';

interface LabWorkload {
  mainShare: number;
  hasHelper: boolean;
}

function UnitViewer({ mainShare, hasHelper }: LabWorkload) {
  const [state, setState] = useState<ViewerState>('poster');
  const [enabled, setEnabled] = useState(false);
  const [retry, setRetry] = useState(0);
  const mount = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!enabled || !mount.current) return;
    const host = mount.current;
    let disposed = false;
    let viewer: HTMLElement | undefined;
    const failed = () => {
      if (disposed) return;
      setEnabled(false);
      setState('unavailable');
    };
    const timeout = window.setTimeout(failed, 25000);
    async function load() {
      if (!customElements.get('model-viewer')) {
        const script = new URL(viewerUrl, window.location.href);
        if (retry) script.searchParams.set('retry', String(retry));
        await import(/* @vite-ignore */ script.href);
      }
      if (disposed) return;
      viewer = document.createElement('model-viewer');
      // Panning is disabled. Suppress its built-in marker so center drags reach the orbit control.
      const panMarker = document.createElement('span');
      panMarker.slot = 'pan-target';
      panMarker.hidden = true;
      viewer.append(panMarker);
      const attributes = {
        src: retry
          ? `/models/terminals.glb?retry=${retry}`
          : '/models/terminals.glb',
        alt: 'Two connected desktop terminals. Drag or use the arrow keys to rotate the model.',
        'camera-controls': '',
        'disable-zoom': '',
        'disable-pan': '',
        'camera-orbit': '23deg 66deg 94%',
        'field-of-view': '30deg',
        'min-camera-orbit': 'auto 12deg auto',
        'max-camera-orbit': 'auto 87deg auto',
        'shadow-intensity': '0.85',
        'shadow-softness': '0.8',
        'interaction-prompt': 'none',
        'touch-action': 'pan-y',
        exposure: '1.04',
      };
      for (const [key, value] of Object.entries(attributes))
        viewer.setAttribute(key, value);
      viewer.addEventListener(
        'poster-dismissed',
        () => {
          if (disposed) return;
          window.clearTimeout(timeout);
          setState('active');
          if (document.activeElement === toggle.current) {
            viewer?.shadowRoot
              ?.querySelector<HTMLElement>('[role="img"][tabindex="0"]')
              ?.focus({ preventScroll: true });
          }
        },
        { once: true },
      );
      viewer.addEventListener('error', failed);
      host.replaceChildren(viewer);
    }
    void load().catch(failed);
    return () => {
      disposed = true;
      window.clearTimeout(timeout);
      viewer?.removeEventListener('error', failed);
      host.replaceChildren();
    };
  }, [enabled, retry]);

  function changeView() {
    if (enabled) {
      setEnabled(false);
      setState('poster');
      toggle.current?.focus();
    } else {
      if (state === 'unavailable') setRetry((previous) => previous + 1);
      setState('loading');
      setEnabled(true);
    }
  }

  return (
    <figure
      className="unit-stage"
      aria-label="A main AI and a helper AI represented by connected computers"
    >
      <div className="stage-grid" aria-hidden="true" />
      <span className="stage-cross cross-tl" aria-hidden="true" />
      <span className="stage-cross cross-br" aria-hidden="true" />
      <div className="unit-art">
        <img
          className={
            state === 'active' ? 'unit-poster is-hidden' : 'unit-poster'
          }
          src="/models/terminals.webp"
          alt="An ivory planning terminal connected to a small green helper by a coiled cable."
          width="1250"
          height="810"
          fetchPriority="high"
        />
        <div
          className="model-mount"
          data-ready={state === 'active'}
          ref={mount}
        />
      </div>
      <figcaption className="stage-legend" aria-label="Workload split">
        <span>
          <i />
          Main AI{hasHelper && ` · ${mainShare}%`}
        </span>
        <span>
          <i />
          Helper AI{hasHelper && ` · ${100 - mainShare}%`}
        </span>
      </figcaption>
      <span className="sr-only" role="status">
        {state === 'active'
          ? '3D view ready. Drag or use the arrow keys to rotate.'
          : state === 'loading'
            ? 'Loading 3D view.'
            : ''}
      </span>
      {state === 'unavailable' && (
        <p className="viewer-message" role="status">
          The 3D view couldn’t load.
        </p>
      )}
      <button
        className="viewer-action"
        onClick={changeView}
        ref={toggle}
        aria-pressed={state === 'active'}
      >
        {state === 'loading' ? (
          <LoaderCircle size={14} className="load-spin" />
        ) : state === 'active' ? (
          <X size={14} />
        ) : (
          <Rotate3D size={15} />
        )}
        {state === 'active'
          ? 'Close 3D'
          : state === 'loading'
            ? 'Cancel loading'
            : state === 'unavailable'
              ? 'Retry 3D'
              : 'View in 3D'}
      </button>
      {state === 'active' && <span className="orbit-hint">Drag to rotate</span>}
    </figure>
  );
}

export function PairingLabHero(workload: LabWorkload) {
  const [inside, setInside] = useState(false);
  return (
    <section className="lab-hero" aria-labelledby="lab-title">
      <div className="hero-copy">
        <div className="lab-label">
          <span className="lab-glyph">
            <Box size={15} strokeWidth={1.7} />
          </span>{' '}
          Model pairing lab
        </div>
        {inside ? (
          <div className="hero-story" key="inside">
            <h1 id="lab-title">
              Inside <em>the pair.</em>
            </h1>
            <p className="case-intro">Take a change to a CSV importer.</p>
            <ol className="handoff-steps">
              <li>
                <strong>Plan</strong>
                <span>The main AI defines how empty rows should behave.</span>
              </li>
              <li>
                <strong>Build</strong>
                <span>The helper edits the parser and adds test cases.</span>
              </li>
              <li>
                <strong>Check</strong>
                <span>The main AI reviews the diff and the test results.</span>
              </li>
            </ol>
          </div>
        ) : (
          <div className="hero-story" key="overview">
            <h1 id="lab-title">
              One AI plans.
              <br />
              <em>One builds.</em>
            </h1>
            <p>
              Give one model the hard decisions and another the routine work.
              Find a pair for your task and see what it could cost.
            </p>
          </div>
        )}
        <div className="hero-links">
          <a href="#workbench" className="action hero-action">
            Build a pair <ArrowDown size={16} />
          </a>
          <button
            className="story-toggle"
            aria-pressed={inside}
            onClick={() => setInside(!inside)}
          >
            {inside ? (
              <>
                <ArrowLeft size={14} /> Overview
              </>
            ) : (
              <>
                See a handoff <ArrowRight size={14} />
              </>
            )}
          </button>
        </div>
      </div>
      {inside ? (
        <figure className="unit-stage cutaway-view">
          <img
            src="/models/cutaway.webp"
            width="1248"
            height="832"
            alt="Cutaway of the connected ivory planner and green helper, with their housings lifted above their circuit boards."
          />
          <figcaption>
            Inside the pair <span>·</span> Concept illustration
          </figcaption>
        </figure>
      ) : (
        <UnitViewer {...workload} />
      )}
    </section>
  );
}
