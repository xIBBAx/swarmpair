import type { Ref, CSSProperties } from 'react';
import { OVERSIGHT, type BotReaction, type Oversight } from '../data/workbench';
import type { ModelSpec } from '../types/swarmpair';

export type BotFace =
  | 'idle'
  | 'ready'
  | 'focus'
  | 'planning'
  | 'working'
  | 'happy'
  | 'heart'
  | 'check';
type Role = 'main' | 'helper';
const phosphor = '#def1b9';

export function BotScreen({ face, role }: { face: BotFace; role: Role }) {
  if (face === 'heart' || face === 'check') {
    return (
      <path
        fill={phosphor}
        d={
          face === 'heart'
            ? 'M6 2h6v3h3V2h6v3h3v6h-3v3h-3v3h-3v3h-3v-3H9v-3H6v-3H3V5h3z'
            : 'M3 9h3v3h3v3h3v-3h3V9h3V6h3V3h4v6h-3v3h-3v3h-3v3h-3v3H9v-3H6v-3H3z'
        }
      />
    );
  }
  if (face === 'planning') {
    return (
      <g fill={phosphor} className="plan-pixels">
        {[3, 12, 21].map((x, i) => (
          <rect
            key={x}
            x={x}
            y="10"
            width="4"
            height="4"
            style={{ animationDelay: i * 90 + 'ms' }}
          />
        ))}
      </g>
    );
  }
  if (face === 'idle')
    return <path fill="#90aa89" d="M4 10h6v2H4zm13 0h6v2h-6z" />;
  if (role === 'helper' && face !== 'happy') {
    return (
      <g fill={phosphor}>
        <path d="M1 4h3v2h3v2h3v2h3v3h-3v2H7v2H4v2H1v-3h3v-2h3v-2h3v-1H7V9H4V7H1z" />
        <path className="pixel-cursor" d="M16 16h10v3H16z" />
      </g>
    );
  }
  const eyes =
    face === 'happy'
      ? 'M2 9h2V6h3v3h2v3H7v-2H4v2H2zm16 0h2V6h3v3h2v3h-2v-2h-3v2h-2z'
      : face === 'focus'
        ? 'M2 7h7v4H4V9H2zm16 0h7v2h-2v2h-5z'
        : 'M4 5h4v7H4zm14 0h4v7h-4z';
  return (
    <g fill={phosphor}>
      <path d={eyes} />
      <path d="M7 15h3v2h7v-2h3v3h-3v2h-7v-2H7z" />
    </g>
  );
}

// Local coordinates are shared by the live instruments and the vector PNG artwork.
function BotBody({
  role,
  face,
  share,
  modelKey,
}: {
  role: Role;
  face: BotFace;
  share: number;
  modelKey?: string;
}) {
  const main = role === 'main';
  const shell = main ? '#e8e1c9' : '#a7cbb2';
  const edge = main ? '#9d9987' : '#557b64';
  const screenY = main ? 25 : 37;
  return (
    <g
      className="bot-body"
      data-role={role}
      data-face={face}
      data-share={share}
      strokeLinejoin="round"
    >
      <path d={main ? 'M5 68h64v7l-6 4H7z' : 'M6 68h60v7H9z'} fill="#33443a" />
      {main && (
        <g stroke="#4a5648" strokeWidth="2.3">
          <path d="M24 17V3" />
          <rect x="21" y="1" width="6" height="5" rx="1.4" fill="#aa8751" />
          <rect
            className="antenna-lamp"
            x="21"
            y="1"
            width="6"
            height="5"
            rx="1.4"
            fill="#ffe3a7"
            stroke="none"
            opacity={0.16 + share / 62}
          />
        </g>
      )}
      <path
        d={
          main
            ? 'M4 24q0-4 4-5l9-5h47l8 4v42l-9 7H7z'
            : 'M5 38l9-11h48l9 6v33l-9 7H9z'
        }
        fill={edge}
        stroke="#33443a"
      />
      <path
        d={main ? 'M5 22l12-8h47l7 4-10 7z' : 'M6 36l9-9h47l7 5-9 7z'}
        fill={main ? '#f5efda' : '#c1ddbe'}
      />
      <rect
        x="4"
        y={screenY - 5}
        width="59"
        height={main ? 45 : 39}
        rx="4.5"
        fill={shell}
        stroke={edge}
      />
      <rect
        x="9"
        y={screenY}
        width="49"
        height={main ? 30 : 24}
        rx="4"
        fill="#34483c"
      />
      <rect
        x="12"
        y={screenY + 2.5}
        width="43"
        height={main ? 25 : 19}
        rx="2.3"
        fill="#192e25"
      />
      <g
        key={`${modelKey}-${face}`}
        className="crt-face"
        transform={`translate(${main ? 20 : 23} ${screenY + 3}) scale(${main ? 1 : 0.78})`}
      >
        <BotScreen face={face} role={role} />
      </g>
      <rect
        x="15"
        y={screenY + (main ? 25 : 19)}
        width="35"
        height="1.6"
        rx=".4"
        fill="#445e4a"
      />
      <rect
        className="activity-bar"
        x="15"
        y={screenY + (main ? 25 : 19)}
        width={(35 * share) / 100}
        height="1.6"
        fill="#b7d29c"
      />
      <text
        x="11"
        y={screenY + (main ? 36 : 30)}
        fontFamily="monospace"
        fontSize="3.5"
        letterSpacing=".35"
        fill="#415744"
      >
        {main ? 'SP / MAIN' : 'SP / HELPER'}
      </text>
      <path
        d={main ? 'M66 28v14m2-15v14m2-15v14' : 'M65 43v12m2-13v12m2-13v12'}
        stroke="#415749"
        strokeWidth="1"
      />
      {main ? (
        <g>
          <path d="M6 64h57l8-4v8l-8 6H3v-4z" fill="#d3ccb5" stroke={edge} />
          <path
            d="M10 67h22m-24 3h24"
            stroke="#aaa48d"
            strokeWidth="1.6"
            strokeDasharray="3.3 1.4"
          />
          <rect x="45" y="66" width="6" height="3" rx=".5" fill="#c98e51" />
          <rect x="53" y="66" width="5" height="3" rx=".5" fill="#79967e" />
        </g>
      ) : (
        <g>
          <ellipse cx="53" cy="30" rx="6.3" ry="4" fill="#85724b" />
          <ellipse
            cx="53"
            cy="28.5"
            rx="6"
            ry="3.6"
            fill="#e3ac69"
            stroke="#8d714b"
          />
          <g
            className="helper-dial"
            transform={`rotate(${(share - 50) * 4 - 60} 53 28.5)`}
          >
            <path d="M53 28.5v-2.8" stroke="#5a482f" strokeWidth="1.5" />
          </g>
          <path
            d="M18 30l-2 3m6-3-2 3m6-3-2 3"
            stroke="#6d9177"
            strokeWidth="1.2"
          />
        </g>
      )}
    </g>
  );
}

function compactName(model: ModelSpec) {
  return model.shortName
    .toUpperCase()
    .replace('MUSE ', '')
    .replace('DEEPSEEK FLASH 1017', 'DEEPSEEK');
}

export function RoleBot({
  role,
  model,
  paired,
  reaction,
}: {
  role: Role;
  model?: ModelSpec;
  paired: boolean;
  reaction?: BotReaction;
}) {
  const face =
    reaction === 'heart' || reaction === 'check'
      ? reaction
      : paired
        ? role === 'main'
          ? 'happy'
          : 'ready'
        : 'idle';
  return (
    <svg className="role-bot" viewBox="0 0 77 80" aria-hidden="true">
      <BotBody
        role={role}
        face={face}
        share={paired ? 80 : 0}
        modelKey={model?.id}
      />
    </svg>
  );
}

export function MysteryBot() {
  return (
    <svg className="mystery-bot" viewBox="0 0 41 35" aria-hidden="true">
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeDasharray="2.6 2"
      >
        <rect x="3" y="7" width="33" height="25" rx="5" />
        <path d="M13 7V2h4M9 33v2m20-2v2" />
      </g>
      <rect x="8" y="12" width="23" height="13" rx="2" fill="#e6e7d9" />
      <text
        x="20"
        y="22"
        textAnchor="middle"
        fontSize="10"
        fontFamily="monospace"
        fill="currentColor"
      >
        [?]
      </text>
    </svg>
  );
}

const coil =
  'M66 61 C77 61 74 50 82 50 ' +
  Array.from({ length: 19 }, (_, i) => {
    const x = 82 + i * 8;
    return `C${x + 3} 50 ${x + 8} 67 ${x + 7} 67 C${x} 67 ${x + 4} 50 ${x + 8} 50`;
  }).join(' ') +
  ' C241 50 237 62 250 62';

interface BotConsoleProps {
  main: ModelSpec;
  helper?: ModelSpec;
  mainShare: number;
  oversight: Oversight;
  mainFace?: BotFace;
  helperFace?: BotFace;
  reaction?: BotReaction;
  sending?: boolean;
  paper?: boolean;
  exportArt?: boolean;
  svgRef?: Ref<SVGSVGElement>;
}

export function BotConsole({
  main,
  helper,
  mainShare,
  oversight,
  mainFace,
  helperFace,
  reaction,
  sending,
  paper,
  exportArt,
  svgRef,
}: BotConsoleProps) {
  const helperShare = helper ? 100 - mainShare : 0;
  const fast = (helper?.avgTokPerSec ?? 0) > 200;
  const precision = helper?.id === 'claude-sonnet-5.5';
  const tempo = Math.round(
    (fast ? 300 : precision ? 530 : 420) + (95 - helperShare) * 4,
  );
  const ink = paper ? '#37523f' : '#d9e4d2';
  const pairedFace =
    reaction === 'heart' || reaction === 'check' ? reaction : undefined;
  const active = sending || reaction === 'handoff';
  const dots = OVERSIGHT[oversight].checkpoints;
  const label = exportArt
    ? oversight === 'light-touch'
      ? 'YOU REVIEW'
      : 'YOU APPROVE'
    : 'YOU';
  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      className="bot-console"
      viewBox="0 0 320 100"
      width={exportArt ? 1920 : 320}
      height={exportArt ? 600 : 100}
      role="img"
      aria-label={`${main.shortName} planning at ${mainShare}%, ${helper?.shortName ?? 'no helper'} at ${helperShare}%, ${dots} human checkpoints`}
      data-sending={Boolean(active)}
      data-tempo={fast ? 'fast' : precision ? 'precision' : 'steady'}
      style={{ '--cursor-cycle': tempo + 'ms' } as CSSProperties}
    >
      <path
        d={coil}
        fill="none"
        stroke={paper ? '#315640' : '#66816a'}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {helper && (active || (!mainFace && !exportArt)) && (
        <path
          className={active ? 'cord-pulse transmitting' : 'cord-pulse'}
          d={coil}
          pathLength="100"
          fill="none"
          stroke={paper ? '#619e64' : '#b5d99b'}
          strokeWidth={active ? 3.6 : 2}
          strokeDasharray={active ? '8 92' : '2 98'}
          strokeLinecap="round"
          opacity={active ? 1 : helperShare / 105}
        />
      )}
      <g transform="translate(7 3)">
        <BotBody
          role="main"
          share={mainShare}
          modelKey={main.id}
          face={pairedFace ?? mainFace ?? (mainShare >= 32 ? 'focus' : 'ready')}
        />
      </g>
      <g transform="translate(235 4)">
        <BotBody
          role="helper"
          share={helperShare}
          modelKey={helper?.id}
          face={pairedFace ?? helperFace ?? (helper ? 'working' : 'idle')}
        />
      </g>
      <g
        className="checkpoint-node"
        data-checkpoints={dots}
        transform="translate(160 57)"
      >
        <rect
          x={exportArt ? -34 : -17}
          y="-14"
          width={exportArt ? 68 : 34}
          height="25"
          rx="5"
          fill="#f1dfb0"
          stroke="#a98a55"
        />
        <text
          y="-1"
          textAnchor="middle"
          fontFamily="monospace"
          fontSize="8.4"
          fontWeight="bold"
          fill="#493b24"
        >
          {label}
        </text>
        {[0, 1, 2].map((n) => (
          <circle
            key={n}
            cx={(n - 1) * 6.2}
            cy="5"
            r="1.9"
            fill={n < dots ? '#a5651e' : '#d5bf93'}
          />
        ))}
      </g>
      {[
        { x: 47, name: compactName(main) },
        { x: 272, name: helper ? compactName(helper) : 'STANDBY' },
      ].map(({ x, name }) => (
        <text
          key={x + name}
          className="console-model"
          x={x}
          y="95"
          fill={ink}
          fontSize="8.2"
          fontFamily="monospace"
          textAnchor="middle"
          textLength={name.length > 17 ? 88 : undefined}
          lengthAdjust="spacingAndGlyphs"
        >
          {name}
        </text>
      ))}
      <text
        x="160"
        y="90"
        fill={ink}
        fontSize="7"
        fontFamily="monospace"
        textAnchor="middle"
        letterSpacing=".45"
      >
        {helper
          ? precision
            ? 'PRECISION'
            : fast
              ? 'FAST TEMPO'
              : 'STEADY TEMPO'
          : 'AWAITING HELPER'}
      </text>
    </svg>
  );
}
