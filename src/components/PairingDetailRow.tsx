import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  EnrichedPairing,
  WorkloadAssumptions,
} from '../types/swarmpair';
import {
  WORKLOAD_PROFILES,
  formatRateExact,
  formatSavingsPct,
  formatUsdAudit,
} from '../lib/economics';

interface PairingDetailRowProps {
  item: EnrichedPairing;
  assumptions: WorkloadAssumptions;
  onOpenSubmitForCitation: () => void;
  onRemoveLocalPairing?: (pairingId: string) => void;
}

type ConfigTab = 'opencode' | 'claude';

export function PairingDetailRow({
  item,
  assumptions,
  onOpenSubmitForCitation,
  onRemoveLocalPairing,
}: PairingDetailRowProps) {
  const [activeConfigTab, setActiveConfigTab] = useState<ConfigTab>('opencode');
  const [copied, setCopied] = useState(false);

  const { pairing, orchestrator, subAgent, economics } = item;
  const profile = WORKLOAD_PROFILES[assumptions.profile];
  const orchPct = Math.round(assumptions.orchestratorShare * 100);
  const subPct = 100 - orchPct;
  const cachePct = Math.round(assumptions.cacheHitRate * 100);
  const uncachedPct = 100 - cachePct;

  const activeCode =
    activeConfigTab === 'opencode'
      ? pairing.configs.openCodeJson
      : pairing.configs.claudeCodeAgentMd;
  const activeFilename =
    activeConfigTab === 'opencode'
      ? 'opencode.json'
      : '.claude/agents/worker.md';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API fallback
      const textarea = document.createElement('textarea');
      textarea.value = activeCode;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const isLocalEntry =
    pairing.status === 'community_local' || pairing.status === 'community_cited';

  return (
    <div className="border-t border-[#E5E2DA] border-l-2 border-l-[#0F5C4D] bg-[#FAF9F6] px-5 py-5">
      {/* Top 2-column architectural grid: Auditable Math + Engineering Notes/Citations */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Panel 1: Auditable Cost Breakdown (4 decimal places) */}
        <div className="flex flex-col rounded-[2px] border border-[#E5E2DA] bg-[#FFFFFF] lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E2DA] bg-[#F3F1EC] px-4 py-2.5">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#141413]">
              Auditable Cost Breakdown (USD / 1M Workflow Tokens)
            </span>
            <span className="font-mono text-[10.5px] text-[#57544E] tabular-nums">
              {profile.ratioLabel} · {cachePct}% cache · {orchPct}/{subPct} split
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E5E2DA] font-mono text-[10.5px] uppercase tracking-[0.05em] text-[#848078]">
                  <th className="px-4 py-2 font-medium">Component</th>
                  <th className="px-3 py-2 text-right font-medium">
                    {orchestrator.shortName}
                  </th>
                  <th className="px-3 py-2 text-right font-medium">
                    {subAgent.shortName}
                  </th>
                  <th className="px-4 py-2 text-right font-medium">
                    Blended Share
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE5] font-mono text-[12px] tabular-nums">
                <tr>
                  <td className="px-4 py-2 text-[#57544E]">
                    Uncached Input{' '}
                    <span className="text-[10.5px] text-[#848078]">
                      ({(profile.inputShare * 100).toFixed(1)}% × {uncachedPct}%)
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right text-[#141413]">
                    {formatUsdAudit(economics.orchestratorBreakdown.uncachedInputPerM)}
                  </td>
                  <td className="px-3 py-2 text-right text-[#141413]">
                    {formatUsdAudit(economics.subAgentBreakdown.uncachedInputPerM)}
                  </td>
                  <td className="px-4 py-2 text-right text-[#57544E]">
                    {formatUsdAudit(
                      assumptions.orchestratorShare *
                        economics.orchestratorBreakdown.uncachedInputPerM +
                        (1 - assumptions.orchestratorShare) *
                          economics.subAgentBreakdown.uncachedInputPerM,
                    )}
                  </td>
                </tr>

                <tr>
                  <td className="px-4 py-2 text-[#57544E]">
                    Cached Input{' '}
                    <span className="text-[10.5px] text-[#848078]">
                      ({(profile.inputShare * 100).toFixed(1)}% × {cachePct}%)
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right text-[#141413]">
                    {formatUsdAudit(economics.orchestratorBreakdown.cachedInputPerM)}
                  </td>
                  <td className="px-3 py-2 text-right text-[#141413]">
                    {formatUsdAudit(economics.subAgentBreakdown.cachedInputPerM)}
                  </td>
                  <td className="px-4 py-2 text-right text-[#57544E]">
                    {formatUsdAudit(
                      assumptions.orchestratorShare *
                        economics.orchestratorBreakdown.cachedInputPerM +
                        (1 - assumptions.orchestratorShare) *
                          economics.subAgentBreakdown.cachedInputPerM,
                    )}
                  </td>
                </tr>

                <tr>
                  <td className="px-4 py-2 text-[#57544E]">
                    Output Tokens{' '}
                    <span className="text-[10.5px] text-[#848078]">
                      ({(profile.outputShare * 100).toFixed(1)}%)
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right text-[#141413]">
                    {formatUsdAudit(economics.orchestratorBreakdown.outputPerM)}
                  </td>
                  <td className="px-3 py-2 text-right text-[#141413]">
                    {formatUsdAudit(economics.subAgentBreakdown.outputPerM)}
                  </td>
                  <td className="px-4 py-2 text-right text-[#57544E]">
                    {formatUsdAudit(
                      assumptions.orchestratorShare *
                        economics.orchestratorBreakdown.outputPerM +
                        (1 - assumptions.orchestratorShare) *
                          economics.subAgentBreakdown.outputPerM,
                    )}
                  </td>
                </tr>

                <tr className="bg-[#FAF9F6] font-medium">
                  <td className="px-4 py-2 text-[#141413]">
                    Model Effective / 1M
                  </td>
                  <td className="px-3 py-2 text-right text-[#141413]">
                    {formatUsdAudit(economics.orchestratorBreakdown.effectivePerM)}
                  </td>
                  <td className="px-3 py-2 text-right text-[#141413]">
                    {formatUsdAudit(economics.subAgentBreakdown.effectivePerM)}
                  </td>
                  <td className="px-4 py-2 text-right text-[#848078]">—</td>
                </tr>

                <tr>
                  <td className="px-4 py-2 text-[#57544E]">
                    Weighted Contribution ({orchPct}% / {subPct}%)
                  </td>
                  <td className="px-3 py-2 text-right text-[#141413]">
                    {formatUsdAudit(economics.orchestratorContribution)}
                  </td>
                  <td className="px-3 py-2 text-right text-[#0F5C4D]">
                    {formatUsdAudit(economics.subAgentContribution)}
                  </td>
                  <td className="px-4 py-2 text-right font-semibold text-[#141413]">
                    {formatUsdAudit(economics.blendedCost)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E2DA] bg-[#FAF9F6] px-4 py-2.5 font-mono text-[11px] text-[#57544E] tabular-nums">
            <div>
              Rates applied:{' '}
              <span className="text-[#141413]">
                {formatRateExact(economics.orchestratorBreakdown.ratesUsed.inputPerM)} /{' '}
                {formatRateExact(economics.orchestratorBreakdown.ratesUsed.cachedInputPerM)} /{' '}
                {formatRateExact(economics.orchestratorBreakdown.ratesUsed.outputPerM)}
              </span>{' '}
              vs{' '}
              <span className="text-[#141413]">
                {formatRateExact(economics.subAgentBreakdown.ratesUsed.inputPerM)} /{' '}
                {formatRateExact(economics.subAgentBreakdown.ratesUsed.cachedInputPerM)} /{' '}
                {formatRateExact(economics.subAgentBreakdown.ratesUsed.outputPerM)}
              </span>
              {economics.subAgentBreakdown.usedOffPeak && (
                <span className="ml-1.5 rounded-[2px] bg-[#EAF3F0] px-1.5 py-0.5 text-[10px] text-[#0F5C4D]">
                  Off-Peak 50%
                </span>
              )}
            </div>
            <div
              className={
                economics.savingsUsd >= 0
                  ? 'font-semibold text-[#0F5C4D]'
                  : 'font-semibold text-[#9A5B13]'
              }
            >
              Net delta vs Solo: {economics.savingsUsd >= 0 ? '-' : '+'}
              {formatUsdAudit(Math.abs(economics.savingsUsd))} (
              {formatSavingsPct(economics.savingsPct)})
            </div>
          </div>
        </div>

        {/* Panel 2: Engineering Notes & Community Citations */}
        <div className="flex flex-col justify-between gap-4 rounded-[2px] border border-[#E5E2DA] bg-[#FFFFFF] p-4 lg:col-span-5">
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE5] pb-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#141413]">
                Engineering Notes
              </span>
              <span className="whitespace-nowrap rounded-[2px] border border-[#E5E2DA] bg-[#F3F1EC] px-1.5 py-0.5 font-mono text-[10px] text-[#57544E]">
                {pairing.status === 'seeded_draft'
                  ? 'Draft v0.1 · Seeded Candidate'
                  : pairing.status === 'community_cited'
                    ? 'Community Cited (Local)'
                    : 'Community Added (Local)'}
              </span>
            </div>

            <div>
              <h4 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#0F5C4D]">
                Why devs pair this
              </h4>
              <p className="mt-1 text-[13px] leading-relaxed text-[#141413]">
                {pairing.whyDevsPair}
              </p>
            </div>

            <div className="border-l-2 border-[#9A5B13] bg-[#FAF3E8]/70 px-3 py-2">
              <h4 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#9A5B13]">
                Watch out for
              </h4>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[#57544E]">
                {pairing.watchOutFor}
              </p>
              {subAgent.footnote && (
                <p className="mt-1.5 font-mono text-[11px] text-[#9A5B13]">
                  Rate note: {subAgent.footnote}
                </p>
              )}
            </div>
          </div>

          {/* Community Citations Block */}
          <div className="border-t border-[#E5E2DA] pt-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#57544E]">
                Community Citations ({pairing.citations.length})
              </span>
              {isLocalEntry && onRemoveLocalPairing && (
                <button
                  type="button"
                  onClick={() => onRemoveLocalPairing(pairing.id)}
                  className="inline-flex cursor-pointer items-center gap-1 font-mono text-[10.5px] text-[#9A5B13] hover:underline"
                >
                  <Trash2 className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                  Remove local entry
                </button>
              )}
            </div>

            {pairing.citations.length === 0 ? (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-dashed border-[#D5D1C7] bg-[#FAF9F6] px-3 py-2.5">
                <p className="text-[12px] text-[#848078]">
                  No public threads attached yet (Draft v0.1). Add a citation via
                  Submit Stack.
                </p>
                <button
                  type="button"
                  onClick={onOpenSubmitForCitation}
                  className="inline-flex cursor-pointer items-center gap-1 font-mono text-[11px] font-medium text-[#0F5C4D] hover:underline"
                >
                  <Plus className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                  Submit Stack
                </button>
              </div>
            ) : (
              <ul className="mt-2 space-y-2">
                {pairing.citations.map((citation, idx) => (
                  <li
                    key={`${citation.url}-${idx}`}
                    className="rounded-[2px] border border-[#E5E2DA] bg-[#FAF9F6] px-3 py-2 text-[12px]"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[10.5px] text-[#57544E]">
                      <span>
                        [{citation.source}] {citation.author} · {citation.date}
                      </span>
                      <a
                        href={citation.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1 text-[#0F5C4D] hover:underline"
                      >
                        Source
                        <ExternalLink
                          className="h-3 w-3"
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                      </a>
                    </div>
                    {citation.excerpt && (
                      <p className="mt-1 text-[12px] leading-snug text-[#57544E]">
                        “{citation.excerpt}”
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Panel 3: Ready-to-Use Config Snippets */}
      <div className="mt-5 rounded-[2px] border border-[#E5E2DA] bg-[#FFFFFF]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E2DA] bg-[#F3F1EC] px-4 py-2">
          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#141413]">
              Ready-to-Use Starter Config
            </span>
            <div
              role="tablist"
              aria-label="Configuration file format"
              className="inline-flex divide-x divide-[#D5D1C7] rounded-[2px] border border-[#D5D1C7] bg-[#FFFFFF]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeConfigTab === 'opencode'}
                onClick={() => {
                  setActiveConfigTab('opencode');
                  setCopied(false);
                }}
                className={[
                  'cursor-pointer px-2.5 py-1 font-mono text-[11px] font-medium transition-colors',
                  activeConfigTab === 'opencode'
                    ? 'bg-[#EAF3F0] text-[#0F5C4D]'
                    : 'text-[#57544E] hover:bg-[#FAF9F6]',
                ].join(' ')}
              >
                opencode.json
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeConfigTab === 'claude'}
                onClick={() => {
                  setActiveConfigTab('claude');
                  setCopied(false);
                }}
                className={[
                  'cursor-pointer px-2.5 py-1 font-mono text-[11px] font-medium transition-colors',
                  activeConfigTab === 'claude'
                    ? 'bg-[#EAF3F0] text-[#0F5C4D]'
                    : 'text-[#57544E] hover:bg-[#FAF9F6]',
                ].join(' ')}
              >
                .claude/agents/worker.md
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] border border-[#D5D1C7] bg-[#FFFFFF] px-2.5 py-1 font-mono text-[11px] font-medium text-[#141413] transition-colors hover:border-[#0F5C4D] hover:text-[#0F5C4D]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#0F5C4D]" strokeWidth={1.75} aria-hidden="true" />
                <span className="text-[#0F5C4D]">Copied {activeFilename}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                <span>Copy {activeFilename}</span>
              </>
            )}
          </button>
        </div>

        <pre className="editorial-scroll overflow-x-auto bg-[#FCFBFA] p-4 font-mono text-[12px] leading-relaxed text-[#141413]">
          <code>{activeCode}</code>
        </pre>
      </div>
    </div>
  );
}
