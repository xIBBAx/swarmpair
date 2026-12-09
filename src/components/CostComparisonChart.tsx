import type {
  EnrichedPairing,
  ModelSpec,
  WorkloadAssumptions,
} from '../types/swarmpair';
import {
  formatAssumptionsSummary,
  formatSavingsPct,
  formatUsd,
} from '../lib/economics';

interface CostComparisonChartProps {
  orchestrator: ModelSpec;
  soloCost: number;
  pairings: EnrichedPairing[];
  assumptions: WorkloadAssumptions;
  expandedId: string | null;
  onSelectPairing: (pairingId: string) => void;
}

function computeNiceAxis(maxValue: number): { maxTick: number; ticks: number[] } {
  const safeMax = Math.max(maxValue, 0.5);
  const rawStep = safeMax / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const normalized = rawStep / magnitude;

  let niceNormalized: number;
  if (normalized <= 1) niceNormalized = 1;
  else if (normalized <= 2) niceNormalized = 2;
  else if (normalized <= 2.5) niceNormalized = 2.5;
  else if (normalized <= 5) niceNormalized = 5;
  else niceNormalized = 10;

  const step = niceNormalized * magnitude;
  const maxTick = Math.ceil((safeMax * 1.04) / step) * step;

  const ticks: number[] = [];
  for (let v = 0; v <= maxTick + step * 0.001; v += step) {
    ticks.push(Number(v.toFixed(4)));
  }

  return { maxTick, ticks };
}

function formatAxisTick(value: number): string {
  if (value === 0) return '$0';
  if (value >= 10 || Number.isInteger(value)) return `$${value.toFixed(0)}`;
  if (value >= 1) return `$${value.toFixed(2).replace(/\.00$/, '')}`;
  return `$${value.toFixed(2)}`;
}

export function CostComparisonChart({
  orchestrator,
  soloCost,
  pairings,
  assumptions,
  expandedId,
  onSelectPairing,
}: CostComparisonChartProps) {
  const orchPct = Math.round(assumptions.orchestratorShare * 100);
  const subPct = 100 - orchPct;
  const subtitle = `${formatAssumptionsSummary(assumptions)}${
    assumptions.deepseekTier === 'off-peak'
      ? ' · DeepSeek Flash 1017 off-peak (50% off)'
      : ''
  }`;

  const maxDataVal = Math.max(
    soloCost,
    ...pairings.map((item) => item.economics.blendedCost),
    0.25,
  );
  const { maxTick, ticks } = computeNiceAxis(maxDataVal);

  // SVG Coordinate Geometry
  const svgWidth = 1040;
  const labelWidth = 228;
  const plotLeft = 244;
  const plotRight = 856;
  const plotWidth = plotRight - plotLeft;
  const valueColRight = 956;
  const savingsColRight = 1034;

  const topPad = 24;
  const rowHeight = 46;
  const baselineDividerGap = 16;
  const bottomAxisHeight = 34;

  const totalRows = 1 + pairings.length;
  const svgHeight =
    topPad +
    rowHeight +
    (pairings.length > 0 ? baselineDividerGap + pairings.length * rowHeight : 38) +
    bottomAxisHeight;

  const xForCost = (cost: number) =>
    plotLeft + Math.min(plotWidth, Math.max(0, (cost / maxTick) * plotWidth));

  const soloX = xForCost(soloCost);
  const plotBottomY = svgHeight - bottomAxisHeight;

  return (
    <section
      aria-label="Paired Cost Comparison Chart"
      className="mb-2 overflow-hidden rounded-xl border border-[#EAE5D8] bg-[#FFFFFF]"
    >
      {/* Header + Legend */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EAE5D8] px-5 py-4">
        <div>
          <h2 className="editorial-heading text-[21px] font-normal leading-tight text-[#191816]">
            Paired Cost per 1M Tokens — vs. {orchestrator.name} Alone
          </h2>
          <p className="mt-1 font-mono text-[11.5px] text-[#8A8478] tabular-nums">
            {subtitle}
          </p>
        </div>

        <div
          aria-label="Chart legend"
          className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5 font-mono text-[11px] text-[#6A655C]"
        >
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#6B6861]" />
            Main AI Alone
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#2C2A27]" />
            Main AI ({orchPct}%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#156649]" />
            Helper AI ({subPct}%)
          </span>
        </div>
      </div>

      {/* Responsive SVG Container */}
      <div className="editorial-scroll overflow-x-auto px-5 py-4">
        <svg
          role="img"
          aria-label={`Horizontal stacked bar chart comparing ${orchestrator.name} alone at ${formatUsd(soloCost)} per 1M tokens against ${pairings.length} Helper AI pairings`}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="block h-auto w-full min-w-[700px] select-none"
        >
          {/* Subtle vertical axis gridlines */}
          {ticks.map((tick) => {
            const x = xForCost(tick);
            return (
              <g key={tick}>
                <line
                  x1={x}
                  y1={topPad - 6}
                  x2={x}
                  y2={plotBottomY}
                  stroke={tick === 0 ? '#DCD6C8' : '#F0ECE2'}
                  strokeWidth={1}
                />
                <text
                  x={x}
                  y={plotBottomY + 20}
                  textAnchor="middle"
                  fill="#8A8478"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '10.5px',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {formatAxisTick(tick)}
                </text>
              </g>
            );
          })}

          {/* Baseline axis caption */}
          <text
            x={plotLeft}
            y={topPad - 11}
            fill="#8A8478"
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '10px',
              letterSpacing: '0.06em',
            }}
          >
            USD / 1M TOKENS (≈ 750,000 WORDS)
          </text>

          {/* Row 0: Main AI Alone Baseline */}
          <g>
            <text
              x={0}
              y={topPad + 18}
              fill="#191816"
              style={{
                fontFamily: 'var(--font-sans)',
                fontSize: '13px',
                fontWeight: 600,
              }}
            >
              {orchestrator.shortName} Alone
            </text>
            <text
              x={0}
              y={topPad + 34}
              fill="#9A6112"
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '10.5px',
              }}
            >
              100% Main AI Baseline
            </text>

            {/* Solo Bar */}
            <rect
              x={plotLeft}
              y={topPad + 11}
              width={Math.max(2, soloX - plotLeft)}
              height={22}
              rx={3}
              fill="#6B6861"
            />
            {/* Ochre anchor cap at baseline edge */}
            <rect
              x={Math.max(plotLeft, soloX - 2)}
              y={topPad + 11}
              width={2.5}
              height={22}
              fill="#9A6112"
            />

            <text
              x={valueColRight}
              y={topPad + 26}
              textAnchor="end"
              fill="#191816"
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '12.5px',
                fontWeight: 600,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {formatUsd(soloCost)} / 1M
            </text>
            <text
              x={savingsColRight}
              y={topPad + 26}
              textAnchor="end"
              fill="#9A6112"
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                fontWeight: 500,
              }}
            >
              Baseline
            </text>
          </g>

          {/* Crisp divider between Solo Baseline and Paired Stacks */}
          <line
            x1={0}
            y1={topPad + rowHeight + baselineDividerGap / 2}
            x2={svgWidth}
            y2={topPad + rowHeight + baselineDividerGap / 2}
            stroke="#EAE5D8"
            strokeWidth={1}
          />

          {/* Paired Stack Rows */}
          {pairings.length === 0 ? (
            <text
              x={plotLeft}
              y={topPad + rowHeight + baselineDividerGap + 18}
              fill="#8A8478"
              style={{ fontFamily: 'var(--font-sans)', fontSize: '12.5px' }}
            >
              No pairings match the selected tool filter for {orchestrator.name}.
            </text>
          ) : (
            pairings.map((item, idx) => {
              const rowY =
                topPad + rowHeight + baselineDividerGap + idx * rowHeight;
              const isSelected = expandedId === item.pairing.id;

              const orchW = Math.max(
                1.5,
                (item.economics.orchestratorContribution / maxTick) * plotWidth,
              );
              const subW = Math.max(
                1.5,
                (item.economics.subAgentContribution / maxTick) * plotWidth,
              );
              const totalBarX = plotLeft + orchW + subW;
              const isPositiveSavings = item.economics.savingsPct >= 0;

              return (
                <g
                  key={item.pairing.id}
                  onClick={() => onSelectPairing(item.pairing.id)}
                  className="cursor-pointer"
                >
                  {/* Subtle hover/selected row band */}
                  <rect
                    x={-6}
                    y={rowY + 2}
                    width={svgWidth + 12}
                    height={rowHeight - 4}
                    rx={4}
                    fill={isSelected ? '#F4F1E7' : 'transparent'}
                    className="transition-colors hover:fill-[#FAF8F2]"
                  />

                  {/* Helper label */}
                  <text
                    x={0}
                    y={rowY + 19}
                    fill="#191816"
                    style={{
                      fontFamily: 'var(--font-sans)',
                      fontSize: '13px',
                      fontWeight: 500,
                    }}
                  >
                    {item.subAgent.name.length > 26
                      ? `${item.subAgent.name.slice(0, 25)}…`
                      : item.subAgent.name}
                  </text>
                  <text
                    x={0}
                    y={rowY + 35}
                    fill="#8A8478"
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '10.5px',
                    }}
                  >
                    {item.subAgent.provider}
                    {item.economics.subAgentBreakdown.usedOffPeak
                      ? ' · Off-Peak'
                      : ''}
                    {item.pairing.status === 'community_local' ||
                    item.pairing.status === 'community_cited'
                      ? ' · Local'
                      : ''}
                  </text>

                  {/* Savings headroom track up to solo baseline */}
                  {totalBarX < soloX && (
                    <rect
                      x={totalBarX}
                      y={rowY + 12}
                      width={Math.max(0, soloX - totalBarX)}
                      height={20}
                      rx={2}
                      fill="#EFF6F2"
                    />
                  )}

                  {/* Segment 1: Main AI contribution */}
                  <rect
                    x={plotLeft}
                    y={rowY + 12}
                    width={orchW}
                    height={20}
                    rx={2}
                    fill="#2C2A27"
                  >
                    <title>
                      {orchestrator.shortName} ({orchPct}%):{' '}
                      {formatUsd(item.economics.orchestratorContribution)} / 1M
                    </title>
                  </rect>

                  {/* Segment 2: Helper AI contribution */}
                  <rect
                    x={plotLeft + orchW + 1}
                    y={rowY + 12}
                    width={Math.max(1.5, subW - 1)}
                    height={20}
                    rx={2}
                    fill="#156649"
                  >
                    <title>
                      {item.subAgent.name} ({subPct}%):{' '}
                      {formatUsd(item.economics.subAgentContribution)} / 1M
                    </title>
                  </rect>

                  {/* Blended USD Callout */}
                  <text
                    x={valueColRight}
                    y={rowY + 26}
                    textAnchor="end"
                    fill="#191816"
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {formatUsd(item.economics.blendedCost)} / 1M
                  </text>

                  {/* Savings Percentage Callout */}
                  <text
                    x={savingsColRight}
                    y={rowY + 26}
                    textAnchor="end"
                    fill={isPositiveSavings ? '#156649' : '#A8382E'}
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {formatSavingsPct(item.economics.savingsPct)}
                  </text>
                </g>
              );
            })
          )}

          {/* Dotted Solo Baseline Reference Line dropping cleanly across all rows */}
          <line
            x1={soloX}
            y1={topPad + 11}
            x2={soloX}
            y2={plotBottomY}
            stroke="#9A6112"
            strokeWidth={1.5}
            strokeDasharray="3 3"
          />

          {/* Tiny baseline reference tag at top of dotted line */}
          <g transform={`translate(${Math.min(soloX, plotRight - 36)}, ${topPad - 10})`}>
            <text
              x={0}
              y={0}
              textAnchor="middle"
              fill="#9A6112"
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '10px',
                fontWeight: 600,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              ALONE {formatUsd(soloCost)}
            </text>
          </g>

          {/* Subtle vertical divider separating labels from bars */}
          <line
            x1={labelWidth + 6}
            y1={topPad - 6}
            x2={labelWidth + 6}
            y2={plotBottomY}
            stroke="#F0ECE2"
            strokeWidth={1}
          />
          <desc>{totalRows} cost rows rendered.</desc>
        </svg>
      </div>
    </section>
  );
}
