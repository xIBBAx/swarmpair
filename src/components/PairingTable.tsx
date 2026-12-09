import { Fragment } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  Plus,
  RotateCcw,
} from 'lucide-react';
import type {
  EnrichedPairing,
  ModelSpec,
  SortDirection,
  SortField,
  WorkloadAssumptions,
} from '../types/swarmpair';
import { formatSavingsPct, formatUsd } from '../lib/economics';
import { PairingDetailRow } from './PairingDetailRow';

interface PairingTableProps {
  orchestrator: ModelSpec;
  pairings: EnrichedPairing[];
  assumptions: WorkloadAssumptions;
  expandedId: string | null;
  sortField: SortField;
  sortDirection: SortDirection;
  hasLocalState: boolean;
  onToggleExpand: (pairingId: string) => void;
  onSort: (field: SortField) => void;
  onEndorse: (pairingId: string) => void;
  onOpenSubmitDrawer: () => void;
  onRemoveLocalPairing: (pairingId: string) => void;
  onResetLocalState: () => void;
}

export function PairingTable({
  orchestrator,
  pairings,
  assumptions,
  expandedId,
  sortField,
  sortDirection,
  hasLocalState,
  onToggleExpand,
  onSort,
  onEndorse,
  onOpenSubmitDrawer,
  onRemoveLocalPairing,
  onResetLocalState,
}: PairingTableProps) {
  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return (
        <ArrowUpDown
          className="h-3 w-3 text-[#848078]"
          strokeWidth={1.5}
          aria-hidden="true"
        />
      );
    }
    return sortDirection === 'asc' ? (
      <ArrowUp
        className="h-3 w-3 text-[#0F5C4D]"
        strokeWidth={1.75}
        aria-hidden="true"
      />
    ) : (
      <ArrowDown
        className="h-3 w-3 text-[#0F5C4D]"
        strokeWidth={1.75}
        aria-hidden="true"
      />
    );
  };

  return (
    <section id="index" aria-labelledby="pairing-table-heading" className="mb-10 scroll-mt-16">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2
            id="pairing-table-heading"
            className="font-mono text-[11px] font-medium uppercase tracking-[0.07em] text-[#57544E]"
          >
            03 · Pairing Index for {orchestrator.name} ({pairings.length} candidates)
          </h2>
          <span className="hidden text-[#D5D1C7] sm:inline">|</span>
          <span className="font-mono text-[11px] text-[#848078]">
            Click any row for 4-decimal math audit, citations &amp; configs
          </span>
        </div>

        {hasLocalState && (
          <button
            type="button"
            onClick={onResetLocalState}
            className="inline-flex cursor-pointer items-center gap-1 font-mono text-[11px] text-[#848078] underline decoration-[#D5D1C7] underline-offset-2 transition-colors hover:text-[#141413]"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
            Clear local votes &amp; drafts
          </button>
        )}
      </div>

      {/* Two-Layer Honesty Divider Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-[2px] border border-b-0 border-[#E5E2DA] bg-[#FAF9F6] px-4 py-2 font-mono text-[10.5px]">
        <div className="flex items-center gap-2 text-[#57544E]">
          <span className="inline-block h-2 w-2 rounded-[1px] bg-[#0F5C4D]" />
          <span>
            <strong className="font-semibold text-[#141413]">Layer 1 · Objective Economics:</strong>{' '}
            Deterministic Dec 2026 published API math
          </span>
        </div>
        <div className="flex items-center gap-2 text-[#57544E]">
          <span className="inline-block h-2 w-2 rounded-[1px] bg-[#9A5B13]" />
          <span>
            <strong className="font-semibold text-[#141413]">Layer 2 · Community Signal:</strong>{' '}
            Draft v0.1 seeded candidates · Endorsements stored locally for preview
          </span>
        </div>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-labelledby="pairing-table-heading"
        className="editorial-scroll overflow-x-auto rounded-b-[2px] border border-[#E5E2DA] bg-[#FFFFFF]"
      >
        <table className="w-full min-w-[880px] border-collapse text-left">
          <thead className="border-b border-[#E5E2DA] bg-[#F3F1EC]">
            <tr className="font-mono text-[11px] font-medium uppercase tracking-[0.05em] text-[#57544E]">
              <th scope="col" className="w-[24%] whitespace-nowrap px-4 py-3">
                <button
                  type="button"
                  onClick={() => onSort('subAgentName')}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-left uppercase transition-colors hover:text-[#141413]"
                >
                  <span>Sub-Agent Model</span>
                  {renderSortIcon('subAgentName')}
                </button>
              </th>
              <th scope="col" className="w-[21%] whitespace-nowrap px-3 py-3">
                Primary Role
              </th>
              <th scope="col" className="w-[12%] whitespace-nowrap px-3 py-3 text-right">
                <button
                  type="button"
                  onClick={() => onSort('blendedCost')}
                  className="inline-flex cursor-pointer items-center justify-end gap-1.5 uppercase transition-colors hover:text-[#141413]"
                >
                  <span>Blended / 1M</span>
                  {renderSortIcon('blendedCost')}
                </button>
              </th>
              <th scope="col" className="w-[11.5%] whitespace-nowrap px-3 py-3 text-right">
                <button
                  type="button"
                  onClick={() => onSort('savingsPct')}
                  className="inline-flex cursor-pointer items-center justify-end gap-1.5 uppercase transition-colors hover:text-[#141413]"
                >
                  <span>Est. Savings</span>
                  {renderSortIcon('savingsPct')}
                </button>
              </th>
              <th scope="col" className="w-[13.5%] whitespace-nowrap px-3 py-3">
                Harnesses
              </th>
              <th scope="col" className="w-[18%] whitespace-nowrap px-4 py-3 text-right">
                <button
                  type="button"
                  onClick={() => onSort('votes')}
                  className="inline-flex cursor-pointer items-center justify-end gap-1.5 uppercase transition-colors hover:text-[#141413]"
                >
                  <span>Community Signal</span>
                  {renderSortIcon('votes')}
                </button>
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#E5E2DA]">
            {pairings.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-[13.5px] text-[#57544E]"
                >
                  No seeded or local pairings match this harness filter for{' '}
                  <strong className="font-medium text-[#141413]">
                    {orchestrator.name}
                  </strong>
                  . Clear the harness filter or nominate a stack below.
                </td>
              </tr>
            ) : (
              pairings.map((item) => {
                const isExpanded = expandedId === item.pairing.id;
                const isPositiveSavings = item.economics.savingsPct >= 0;
                const isLocal =
                  item.pairing.status === 'community_local' ||
                  item.pairing.status === 'community_cited';

                return (
                  <Fragment key={item.pairing.id}>
                    <tr
                      onClick={() => onToggleExpand(item.pairing.id)}
                      className={[
                        'group cursor-pointer align-middle transition-colors',
                        isExpanded ? 'bg-[#FAF9F6]' : 'bg-[#FFFFFF] hover:bg-[#FAF9F6]/80',
                      ].join(' ')}
                    >
                      {/* Col 1: Sub-Agent Model */}
                      <th scope="row" className="px-4 py-3.5 font-normal">
                        <div className="flex items-start gap-2.5">
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            aria-label={`${isExpanded ? 'Collapse' : 'Expand'} details for ${item.subAgent.name}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleExpand(item.pairing.id);
                            }}
                            className="mt-0.5 shrink-0 cursor-pointer rounded-[2px] p-0.5 text-[#848078] transition-colors group-hover:text-[#141413]"
                          >
                            {isExpanded ? (
                              <ChevronDown
                                className="h-4 w-4 text-[#0F5C4D]"
                                strokeWidth={1.75}
                              />
                            ) : (
                              <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
                            )}
                          </button>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[14px] font-semibold text-[#141413]">
                                {item.subAgent.name}
                              </span>
                              {item.economics.subAgentBreakdown.usedOffPeak && (
                                <span className="rounded-[2px] border border-[#0F5C4D]/25 bg-[#EAF3F0] px-1 py-0.2 font-mono text-[9.5px] font-medium text-[#0F5C4D]">
                                  OFF-PEAK
                                </span>
                              )}
                              {item.subAgent.footnote && (
                                <span
                                  title={item.subAgent.footnote}
                                  className="rounded-[2px] border border-[#9A5B13]/30 bg-[#FAF3E8] px-1 py-0.2 font-mono text-[9.5px] font-medium text-[#9A5B13]"
                                >
                                  PROMO*
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 font-mono text-[11px] text-[#848078]">
                              <span>{item.subAgent.provider}</span>
                              <span aria-hidden="true">·</span>
                              <span>{item.subAgent.contextWindow} ctx</span>
                              <span aria-hidden="true">·</span>
                              <span>{item.subAgent.speedTier}</span>
                            </div>
                          </div>
                        </div>
                      </th>

                      {/* Col 2: Primary Role */}
                      <td className="px-3 py-3.5 text-[13px] leading-snug text-[#57544E]">
                        {item.pairing.primaryRole}
                      </td>

                      {/* Col 3: Blended / 1M */}
                      <td className="px-3 py-3.5 text-right font-mono tabular-nums">
                        <div className="text-[14px] font-semibold text-[#141413]">
                          {formatUsd(item.economics.blendedCost)}
                        </div>
                        <div className="mt-0.5 text-[10.5px] text-[#848078]">
                          {item.economics.savingsUsd >= 0
                            ? `saves ${formatUsd(item.economics.savingsUsd)}`
                            : `+${formatUsd(Math.abs(item.economics.savingsUsd))}`}
                        </div>
                      </td>

                      {/* Col 4: Est. Savings */}
                      <td className="px-3 py-3.5 text-right font-mono tabular-nums">
                        <span
                          className={[
                            'inline-block rounded-[2px] px-2 py-0.5 text-[12px] font-semibold',
                            isPositiveSavings
                              ? 'bg-[#EAF3F0] text-[#0F5C4D]'
                              : 'bg-[#FAF3E8] text-[#9A5B13]',
                          ].join(' ')}
                        >
                          {formatSavingsPct(item.economics.savingsPct)}
                        </span>
                      </td>

                      {/* Col 5: Harnesses (Clean muted monospace tags) */}
                      <td className="px-3 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          {item.pairing.harnesses.map((harness) => (
                            <span
                              key={harness}
                              className="rounded-[2px] border border-[#E5E2DA] bg-[#FAF9F6] px-1.5 py-0.5 font-mono text-[10.5px] text-[#57544E]"
                            >
                              {harness}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* Col 6: Community Signal (Honest Draft State + Local +1 Preview) */}
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="text-right">
                            <div
                              className={[
                                'whitespace-nowrap font-mono text-[11px] font-medium tabular-nums',
                                item.totalVotes > 0
                                  ? 'text-[#141413]'
                                  : 'text-[#848078]',
                              ].join(' ')}
                            >
                              {item.totalVotes === 0
                                ? 'Awaiting votes'
                                : `${item.totalVotes} ${item.totalVotes === 1 ? 'vote' : 'votes'}`}
                            </div>
                            <div className="mt-0.5 whitespace-nowrap font-mono text-[10px] text-[#848078]">
                              {isLocal
                                ? item.pairing.status === 'community_cited'
                                  ? 'Community Cited (Local)'
                                  : 'Community Added (Local)'
                                : 'Draft v0.1 · Seeded'}
                            </div>
                          </div>

                          <button
                            type="button"
                            title="+1 Endorse (Local Preview — saved in browser localStorage)"
                            aria-label={`Endorse ${orchestrator.shortName} plus ${item.subAgent.name} locally`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onEndorse(item.pairing.id);
                            }}
                            className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-[2px] border border-[#D5D1C7] bg-[#FFFFFF] px-2 py-1 font-mono text-[11px] font-medium text-[#141413] transition-colors hover:border-[#0F5C4D] hover:bg-[#EAF3F0] hover:text-[#0F5C4D]"
                          >
                            +1
                          </button>
                        </div>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr>
                        <td colSpan={6} className="p-0">
                          <PairingDetailRow
                            item={item}
                            assumptions={assumptions}
                            onOpenSubmitForCitation={onOpenSubmitDrawer}
                            onRemoveLocalPairing={
                              isLocal ? onRemoveLocalPairing : undefined
                            }
                          />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>

          {/* Bottom Special Row: Open Community Slot */}
          <tfoot>
            <tr className="border-t border-dashed border-[#D5D1C7] bg-[#FAF9F6]">
              <td colSpan={6} className="p-0">
                <button
                  type="button"
                  onClick={onOpenSubmitDrawer}
                  className="group flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#F3F1EC]"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] border border-dashed border-[#9A5B13] bg-[#FFFFFF] font-mono text-[12px] font-semibold text-[#9A5B13]">
                      ?
                    </span>
                    <div>
                      <div className="flex items-center gap-2 font-mono text-[12.5px] font-semibold text-[#141413]">
                        <span>+ Open Slot: Community Pick [ ? ]</span>
                      </div>
                      <p className="mt-0.5 text-[12.5px] text-[#57544E]">
                        Running a different sub-agent with {orchestrator.name}?
                        Nominate your real pairing &amp; harness.
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 rounded-[2px] border border-[#D5D1C7] bg-[#FFFFFF] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#141413] transition-colors group-hover:border-[#0F5C4D] group-hover:text-[#0F5C4D]">
                    <Plus className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                    Submit Pairing
                  </span>
                </button>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
