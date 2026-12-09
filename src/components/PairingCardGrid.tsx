import { ArrowRight, Check, Plus } from 'lucide-react';
import type {
  EnrichedPairing,
  ModelSpec,
  OrchestratorAccent,
} from '../types/swarmpair';
import { ProviderLogo } from './ProviderLogo';

interface PairingCardGridProps {
  orchestrator: ModelSpec;
  accent: OrchestratorAccent;
  pairings: EnrichedPairing[];
  activePreviewId: string | null;
  totalOrchestratorVotes: number;
  onHoverPairing: (pairingId: string) => void;
  onToggleVote: (pairingId: string) => void;
  onInspectPairing: (pairingId: string) => void;
  onOpenSubmitDrawer: () => void;
}

export function PairingCardGrid({
  orchestrator,
  accent,
  pairings,
  activePreviewId,
  totalOrchestratorVotes,
  onHoverPairing,
  onToggleVote,
  onInspectPairing,
  onOpenSubmitDrawer,
}: PairingCardGridProps) {
  return (
    <section
      aria-label={`Sub-agent pairings for ${orchestrator.name}`}
      className="mb-8"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {pairings.map((item) => {
          const isPreviewed = activePreviewId === item.pairing.id;
          const isCheaper = item.economics.savingsPct >= 0;
          const roundedPct = Math.round(Math.abs(item.economics.savingsPct));
          const savingsLabel = isCheaper
            ? `-${roundedPct}% cost`
            : `+${roundedPct}% cost`;

          const voteSharePct =
            totalOrchestratorVotes > 0
              ? Math.round((item.totalVotes / totalOrchestratorVotes) * 100)
              : 0;

          return (
            <article
              key={item.pairing.id}
              onMouseEnter={() => onHoverPairing(item.pairing.id)}
              onFocus={() => onHoverPairing(item.pairing.id)}
              className="group relative flex flex-col justify-between overflow-hidden rounded-[4px] border bg-[#FFFFFF] p-4 transition-colors duration-150"
              style={{
                borderColor: isPreviewed ? accent.border : '#E5E2DA',
              }}
            >
              {/* Top Section: Header + 1-line Role */}
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-[#E5E2DA] bg-[#FAF9F6]">
                      <ProviderLogo provider={item.subAgent.provider} size={17} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <h2 className="font-sans text-[15.5px] font-semibold tracking-[-0.01em] text-[#141413]">
                          {item.subAgent.name}
                        </h2>
                        <span className="font-mono text-[10.5px] text-[#848078]">
                          {item.subAgent.speedTier}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[13px] text-[#57544E]">
                        {item.pairing.primaryRole}
                      </p>
                    </div>
                  </div>

                  {/* Bold Emerald Savings Pill */}
                  <span
                    className={[
                      'shrink-0 rounded-[4px] border px-2 py-0.5 font-mono text-[11.5px] font-semibold whitespace-nowrap tabular-nums',
                      isCheaper
                        ? 'border-[#B8E6D5] bg-[#E6F6F0] text-[#0B7A58]'
                        : 'border-[#F5C4C0] bg-[#FDEEEC] text-[#C0362C]',
                    ].join(' ')}
                  >
                    {savingsLabel}
                  </span>
                </div>

                {/* Two-Line Psychological Skill Strip */}
                <div className="mt-3.5 space-y-1.5 border-t border-[#EFECE5] pt-3">
                  <div className="flex items-center gap-2 text-[12.5px]">
                    <span className="w-[82px] shrink-0 rounded-[3px] border border-[#F4D9A0] bg-[#FEF6E6] px-1.5 py-0.5 text-center font-mono text-[9.5px] font-semibold tracking-[0.04em] text-[#B4690E]">
                      UNDERRATED
                    </span>
                    <span className="min-w-0 truncate text-[#141413]">
                      {item.topUnderrated.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-[12.5px]">
                    <span className="w-[82px] shrink-0 rounded-[3px] border border-[#F5C4C0] bg-[#FDEEEC] px-1.5 py-0.5 text-center font-mono text-[9.5px] font-semibold tracking-[0.04em] text-[#C0362C]">
                      OVERRATED
                    </span>
                    <span className="min-w-0 truncate text-[#57544E]">
                      {item.topOverrated.label}
                    </span>
                  </div>
                </div>
              </div>

              {/* Bottom Action Row */}
              <div className="mt-4 flex items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    aria-pressed={item.userVoted}
                    onClick={() => {
                      onHoverPairing(item.pairing.id);
                      onToggleVote(item.pairing.id);
                    }}
                    className={[
                      'inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border px-2.5 py-1.5 font-mono text-[11.5px] font-medium transition-all active:scale-95',
                      item.userVoted
                        ? 'text-[#FAF9F6]'
                        : 'border-[#D5D1C7] bg-[#FFFFFF] text-[#141413] hover:border-[#141413] hover:bg-[#FAF9F6]',
                    ].join(' ')}
                    style={
                      item.userVoted
                        ? {
                            backgroundColor: accent.hex,
                            borderColor: accent.hex,
                          }
                        : undefined
                    }
                  >
                    {item.userVoted ? (
                      <>
                        <Check
                          className="h-3.5 w-3.5"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                        <span>Voted</span>
                      </>
                    ) : (
                      <span>Vote Pair</span>
                    )}
                  </button>

                  <span className="font-mono text-[11px] text-[#848078] tabular-nums">
                    {item.totalVotes === 0
                      ? '0 votes · draft'
                      : `${item.totalVotes} ${item.totalVotes === 1 ? 'vote' : 'votes'} (${voteSharePct}%)`}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onHoverPairing(item.pairing.id);
                    onInspectPairing(item.pairing.id);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 font-mono text-[11.5px] font-medium text-[#57544E] transition-colors hover:text-[#141413]"
                >
                  <span>Skills &amp; Config</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </button>
              </div>

              {/* Subtle thin vote-share fill bar along bottom edge */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-[#F3F1EC]"
              >
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${voteSharePct}%`,
                    backgroundColor: accent.hex,
                  }}
                />
              </div>
            </article>
          );
        })}

        {/* Final Dashed Card: + Suggest a Sub-Agent (full-width strip when even count, grid tile when odd) */}
        <button
          type="button"
          onClick={onOpenSubmitDrawer}
          className={[
            'group flex cursor-pointer rounded-[4px] border border-dashed border-[#D5D1C7] bg-[#FAF9F6]/70 text-left transition-colors hover:border-[#141413] hover:bg-[#FFFFFF]',
            pairings.length % 2 === 0
              ? 'flex-col justify-between gap-2 px-5 py-4 md:col-span-2 md:flex-row md:items-center'
              : 'min-h-[168px] flex-col items-start justify-center p-5',
          ].join(' ')}
        >
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[12px] font-semibold text-[#141413]">
              <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Suggest a Sub-Agent</span>
            </span>
            <p className="mt-1 text-[13px] leading-snug text-[#57544E]">
              Pairing {orchestrator.name} with another worker? Nominate the model,
              harness, and its underrated or overrated skill.
            </p>
          </div>
          <span className="shrink-0 font-mono text-[11px] font-medium text-[#848078] transition-colors group-hover:text-[#141413]">
            + Add to preview / Copy JSON →
          </span>
        </button>
      </div>
    </section>
  );
}
