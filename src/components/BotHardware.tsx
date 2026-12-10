import { coilPath, meterSvg, type MeterState } from '../lib/artwork';
import { OVERSIGHT } from '../data/workbench';
import { Button } from './Controls';

export function BotMeter(props: MeterState) {
  return (
    <div
      className="bot-meter"
      data-receipt={!!props.receipt}
      role="img"
      aria-label={
        props.main +
        ' at ' +
        props.share +
        '% and ' +
        props.helper +
        ' at ' +
        (100 - props.share) +
        '%. ' +
        OVERSIGHT[props.oversight].label +
        ' checkpoints.'
      }
      dangerouslySetInnerHTML={{ __html: meterSvg(props, true) }}
    />
  );
}
interface StageProps extends MeterState {
  phase: string;
  reviewed: boolean;
  gateLabel: string;
  gateAction: () => void;
  disabled: boolean;
}
export function BotHardware({
  main,
  helper,
  share,
  oversight,
  phase,
  reviewed,
  gateLabel,
  gateAction,
  disabled,
}: StageProps) {
  return (
    <div
      className="hardware-stage"
      data-phase={phase}
      data-linked={share > 0 && share < 100 && !disabled}
    >
      <svg
        className="patch-cord"
        viewBox="0 0 600 52"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path className="wire-shadow" d={coilPath(55, 545, 26, 29, 27)} />
        <path className="wire-core" d={coilPath(55, 545, 26, 29, 27)} />
        <path className="wire-signal" d="M65 26H540" />
      </svg>
      {(['main', 'helper'] as const).map((role) => {
        const isMain = role === 'main';
        const load = isMain ? share : 100 - share;
        const label = isMain ? main : helper;
        const active = load > 0 && (isMain || !disabled);
        return (
          <div key={role} className={'unit unit-' + role} data-active={active}>
            <img
              src={'/models/' + role + '.webp'}
              alt={
                isMain
                  ? 'Cream planning terminal with a pixel smile and antenna'
                  : 'Mint helper terminal with an orange dial'
              }
              width={896}
              height={896}
              fetchPriority="high"
            />
            <div className="nameplate">
              <span>
                {isMain ? 'SP / MAIN' : 'SP / HELPER'} <i />{' '}
                {active ? (isMain ? 'Plans' : '×3 parallel') : isMain ? 'Bypassed' : 'Standby'}
              </span>
              <strong title={label}>{label}</strong>
            </div>
          </div>
        );
      })}
      <Button
        className="brass-gate"
        id="hero-checkpoint"
        disabled={disabled}
        onClick={gateAction}
        aria-label={gateLabel}
      >
        <b>You</b>
        <span>
          {phase === 'awaiting-human'
            ? gateLabel === 'Approve the edit'
              ? 'Approve edit'
              : 'Approve plan'
            : phase === 'complete' && !reviewed
              ? 'Review'
              : OVERSIGHT[oversight].checkpoints + ' checks'}
        </span>
      </Button>
    </div>
  );
}
