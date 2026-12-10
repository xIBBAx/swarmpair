import { useEffect, useRef, useState } from 'react';
import {
  Rotate3D,
  X,
  LoaderCircle,
  ChevronLeft,
  ChevronRight,
  ArrowDownRight,
} from 'lucide-react';
import { BotScreen, type BotFace } from './BotConsole';
import type { BotReaction } from '../data/workbench';
import viewerUrl from '@google/model-viewer/dist/model-viewer.min.js?url';

type Phase =
  'poster' | 'loading' | 'entering' | 'active' | 'closing' | 'unavailable';
type Subject = 'pair' | 'main' | 'helper';
interface OrbitViewer extends HTMLElement {
  cameraOrbit: string;
  cameraTarget: string;
  fieldOfView: string;
  getCameraOrbit(): { theta: number; phi: number; radius: number };
  jumpCameraToGoal(): void;
  updateComplete: Promise<boolean>;
}

const views = {
  still: {
    bearing: 23,
    tilt: 68,
    radius: 80,
    lens: 25,
    target: '-0.03m 1.37m 0.10m',
  },
  pair: {
    bearing: 7,
    tilt: 73,
    radius: 77,
    lens: 24,
    target: 'auto auto auto',
  },
  main: {
    bearing: -9,
    tilt: 76,
    radius: 62,
    lens: 17,
    target: '-1.05m 1.4m -0.25m',
  },
  helper: {
    bearing: 18,
    tilt: 73,
    radius: 52,
    lens: 15,
    target: '1.57m 0.8m 0.45m',
  },
};
const roleCaption: Record<Subject, string> = {
  pair: 'Drag to rotate',
  main: 'Plans and reviews the work',
  helper: 'Carries out a smaller task',
};
const reduced = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function frame(viewer: OrbitViewer, key: keyof typeof views) {
  const view = views[key];
  const current = (viewer.getCameraOrbit().theta * 180) / Math.PI;
  const bearing =
    view.bearing + 360 * Math.round((current - view.bearing) / 360);
  // Only a short part of the return orbit is visible before the photograph takes over.
  const visibleBearing =
    key === 'still'
      ? current + Math.max(-24, Math.min(24, bearing - current))
      : bearing;
  viewer.cameraOrbit = `${visibleBearing}deg ${view.tilt}deg ${view.radius}%`;
  viewer.cameraTarget = view.target;
  viewer.fieldOfView = view.lens + 'deg';
  if (reduced())
    void viewer.updateComplete.then(() => viewer.jumpCameraToGoal());
}

export function TerminalStudio({
  mainShare,
  hasHelper,
  mainName,
  helperName,
  mainFace,
  helperFace,
  reaction,
  checkpoint,
  checkpointBusy,
  checkpointAction,
  onCheckpoint,
  outputLabel,
  onOpenOutput,
}: {
  mainShare: number;
  hasHelper: boolean;
  mainName: string;
  helperName?: string;
  mainFace?: BotFace;
  helperFace?: BotFace;
  reaction: BotReaction;
  checkpoint: string;
  checkpointBusy: boolean;
  checkpointAction: string;
  onCheckpoint: (from: HTMLButtonElement) => void;
  outputLabel: string;
  onOpenOutput: (from: HTMLButtonElement) => void;
}) {
  const [phase, setPhase] = useState<Phase>('poster');
  const [subject, setSubject] = useState<Subject>('pair');
  const [retry, setRetry] = useState(0);
  const mount = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const instrument = useRef<HTMLSpanElement>(null);
  const angle = useRef<HTMLSpanElement>(null);
  const viewer = useRef<OrbitViewer | null>(null);
  const mounted = phase !== 'poster' && phase !== 'unavailable';
  const live = phase === 'active' || phase === 'entering';

  useEffect(() => {
    if (!mounted || !mount.current) return;
    const host = mount.current;
    let disposed = false;
    let element: OrbitViewer | undefined;
    const fail = () => {
      if (!disposed) setPhase('unavailable');
    };
    const timeout = window.setTimeout(fail, 25000);
    const readBearing = () => {
      if (!element || disposed) return;
      const degrees =
        ((Math.round((element.getCameraOrbit().theta * 180) / Math.PI) % 360) +
          360) %
        360;
      instrument.current?.style.setProperty('--bearing', degrees + 'deg');
      if (angle.current)
        angle.current.textContent = String(degrees).padStart(3, '0') + '°';
    };
    async function load() {
      if (!customElements.get('model-viewer')) {
        const script = new URL(viewerUrl, window.location.href);
        if (retry) script.searchParams.set('retry', String(retry));
        await import(/* @vite-ignore */ script.href);
      }
      if (disposed) return;
      element = document.createElement('model-viewer') as OrbitViewer;
      viewer.current = element;
      const panMarker = document.createElement('span');
      panMarker.slot = 'pan-target';
      panMarker.hidden = true;
      element.append(panMarker);
      const still = views.still;
      const attributes = {
        src: '/models/terminals.glb' + (retry ? '?retry=' + retry : ''),
        alt: 'Connected planning and helper computers. Drag or use the arrow keys to rotate.',
        'camera-controls': '',
        'disable-zoom': '',
        'disable-pan': '',
        'disable-tap': '',
        'camera-orbit': `${still.bearing}deg ${still.tilt}deg ${still.radius}%`,
        'field-of-view': still.lens + 'deg',
        'camera-target': still.target,
        'min-field-of-view': '12deg',
        'min-camera-orbit': 'auto 12deg 1m',
        'max-camera-orbit': 'auto 87deg 200%',
        'shadow-intensity': '0.78',
        'shadow-softness': '0.95',
        'interaction-prompt': 'none',
        'interpolation-decay': reduced() ? '0' : '65',
        'touch-action': 'pan-y',
        exposure: '1.03',
      };
      for (const [key, value] of Object.entries(attributes))
        element.setAttribute(key, value);
      element.addEventListener(
        'poster-dismissed',
        () => {
          if (disposed || !element) return;
          window.clearTimeout(timeout);
          setPhase(reduced() ? 'active' : 'entering');
          frame(element, 'pair');
          readBearing();
        },
        { once: true },
      );
      element.addEventListener('camera-change', readBearing);
      element.addEventListener('error', fail);
      host.replaceChildren(element);
    }
    void load().catch(fail);
    return () => {
      disposed = true;
      window.clearTimeout(timeout);
      element?.removeEventListener('error', fail);
      element?.removeEventListener('camera-change', readBearing);
      viewer.current = null;
      host.replaceChildren();
    };
  }, [mounted, retry]);

  useEffect(() => {
    if (live && document.activeElement === toggle.current) {
      viewer.current?.shadowRoot
        ?.querySelector<HTMLElement>('[role="img"][tabindex="0"]')
        ?.focus({ preventScroll: true });
    }
  }, [live]);

  useEffect(() => {
    if (phase !== 'entering' && phase !== 'closing') return;
    const settle = () => setPhase(phase === 'entering' ? 'active' : 'poster');
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const timer = window.setTimeout(
      settle,
      preference.matches ? 0 : phase === 'closing' ? 520 : 620,
    );
    const shorten = () => {
      if (preference.matches) settle();
    };
    preference.addEventListener('change', shorten);
    return () => {
      window.clearTimeout(timer);
      preference.removeEventListener('change', shorten);
    };
  }, [phase]);

  function close() {
    toggle.current?.focus({ preventScroll: true });
    if (phase === 'loading' || reduced()) {
      setPhase('poster');
      return;
    }
    if (viewer.current) frame(viewer.current, 'still');
    setPhase('closing');
  }
  function changeView() {
    if (live || phase === 'loading') {
      close();
      return;
    }
    setSubject('pair');
    if (phase === 'closing' && viewer.current) {
      frame(viewer.current, 'pair');
      setPhase(reduced() ? 'active' : 'entering');
    } else {
      if (phase === 'unavailable') setRetry((previous) => previous + 1);
      setPhase('loading');
    }
  }
  function turn(degrees: number) {
    const model = viewer.current;
    if (!model) return;
    const { theta, phi, radius } = model.getCameraOrbit();
    model.cameraOrbit = `${theta + (degrees * Math.PI) / 180}rad ${phi}rad ${radius}m`;
    if (reduced())
      void model.updateComplete.then(() => model.jumpCameraToGoal());
  }
  function selectSubject(next: Subject) {
    setSubject(next);
    if (viewer.current) frame(viewer.current, next);
  }
  return (
    <figure
      className="unit-stage"
      data-phase={phase}
      aria-label="Interactive model of the planning and helper computers"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && (live || phase === 'loading')) {
          e.preventDefault();
          close();
        }
      }}
    >
      <div className="studio-field">
        <div className="unit-art">
          <img
            className="unit-poster"
            src="/models/terminals.webp"
            width="1250"
            height="810"
            fetchPriority="high"
            alt="An ivory planning computer connected by a coiled cable to its smaller green helper."
          />
          {phase === 'poster' && hasHelper && (
            <svg
              className="poster-telemetry"
              viewBox="0 0 560 362"
              aria-hidden="true"
            >
              <g key={mainName}>
                <circle
                  className="poster-pilot"
                  cx="180.4"
                  cy="13.5"
                  r="3"
                  fill="#e9d9a7"
                  opacity={mainShare / 68}
                />
              </g>
              {mainFace || reaction === 'heart' || reaction === 'check' ? (
                <>
                  <g transform="matrix(1 .22 0 1 122 117)">
                    <rect width="112" height="63" rx="5" fill="#21332a" />
                    <g transform="translate(30 11) scale(2)">
                      <BotScreen
                        role="main"
                        face={
                          reaction === 'heart' || reaction === 'check'
                            ? reaction
                            : (mainFace ?? 'ready')
                        }
                      />
                    </g>
                  </g>
                  <g transform="matrix(1 .065 0 1 333 238)">
                    <rect width="88" height="39" rx="4" fill="#21332a" />
                    <g transform="translate(24 5) scale(1.5)">
                      <BotScreen
                        role="helper"
                        face={
                          reaction === 'heart' || reaction === 'check'
                            ? reaction
                            : (helperFace ?? 'ready')
                        }
                      />
                    </g>
                  </g>
                </>
              ) : (
                <g
                  key={helperName}
                  className="poster-cursor"
                  style={{ animationDuration: 300 + mainShare * 5 + 'ms' }}
                >
                  <path
                    d="m386 266 17 1"
                    fill="none"
                    stroke="#d6e5b9"
                    strokeWidth="2"
                  />
                </g>
              )}
            </svg>
          )}
          <div className="model-mount" ref={mount} inert={!live} />
        </div>
        <div
          className="orbit-readout"
          role="group"
          aria-label="Turntable"
          inert={!live}
          aria-hidden={!live}
        >
          <button aria-label="Rotate left 15 degrees" onClick={() => turn(-15)}>
            <ChevronLeft size={14} />
          </button>
          <span className="bearing-dial" ref={instrument} />
          <span ref={angle}>023°</span>
          <button aria-label="Rotate right 15 degrees" onClick={() => turn(15)}>
            <ChevronRight size={14} />
          </button>
        </div>
        {!live && hasHelper && (
          <button
            className="photo-checkpoint"
            disabled={checkpointBusy}
            onClick={(e) => onCheckpoint(e.currentTarget)}
            aria-label={checkpointAction}
          >
            <i />
            {checkpoint}
          </button>
        )}
        {live && <span className="orbit-hint">{roleCaption[subject]}</span>}
        {phase === 'unavailable' && (
          <span className="viewer-message" role="status">
            3D could not load. The studio photo is still available.
          </span>
        )}
      </div>
      <figcaption className="stage-controls">
        {live ? (
          <div
            className="camera-picks"
            role="group"
            aria-label="Camera framing"
          >
            {(['pair', 'main', 'helper'] as const).map((key, i) => (
              <button
                key={key}
                onClick={() => selectSubject(key)}
                aria-pressed={subject === key}
              >
                {['Pair', 'Main', 'Helper'][i]}
              </button>
            ))}
          </div>
        ) : (
          <div className="stage-legend" aria-label="Token split">
            <span>
              <i /> Main <small>{mainName}</small>
              {hasHelper && <b>{mainShare}%</b>}
            </span>
            <span>
              <i /> Helper <small>{helperName ?? 'Standby'}</small>
              {hasHelper && <b>{100 - mainShare}%</b>}
            </span>
          </div>
        )}
        {!live && hasHelper && (
          <button
            className="sample-ticket"
            aria-controls="handoff-example"
            onClick={(e) => onOpenOutput(e.currentTarget)}
          >
            {outputLabel} <ArrowDownRight size={13} />
          </button>
        )}
        <button
          className="viewer-action"
          ref={toggle}
          aria-pressed={live}
          onClick={changeView}
        >
          {phase === 'loading' ? (
            <LoaderCircle size={15} className="load-spin" />
          ) : live ? (
            <X size={15} />
          ) : (
            <Rotate3D size={16} />
          )}
          {live
            ? 'Close 3D'
            : phase === 'loading'
              ? 'Cancel loading'
              : phase === 'unavailable'
                ? 'Retry 3D'
                : 'View in 3D'}
        </button>
      </figcaption>
      <span className="sr-only" role="status">
        {phase === 'loading'
          ? 'Loading 3D model.'
          : live
            ? '3D model ready. Use arrow keys to rotate.'
            : ''}
      </span>
    </figure>
  );
}
