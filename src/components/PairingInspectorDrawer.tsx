import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  EnrichedPairing,
  SkillCategory,
  WorkloadAssumptions,
} from '../types/swarmpair';
import {
  ARTIFICIAL_ANALYSIS_LINK,
  COMMUNITY_HUB_LINKS,
  DIRECTORY_PRICING_LINK,
  PROVIDER_PRICING_LINKS,
  getHarnessLinksForList,
} from '../data/links';
import { buildPairingConfigs, formatUsd } from '../lib/economics';
import { ProviderLogo } from './ProviderLogo';
import { ToolLogo } from './ToolLogo';

import { OVERSIGHT, type Oversight } from '../data/workbench';

interface PairingInspectorDrawerProps {
  oversight: Oversight;
  open: boolean;
  item: EnrichedPairing | null;
  assumptions: WorkloadAssumptions;
  votedSkillKeys: Record<string, boolean>;
  onClose: () => void;
  onToggleSkillVote: (pairingId: string, skillId: string) => void;
  onAddCustomSkill: (
    pairingId: string,
    category: SkillCategory,
    label: string,
  ) => void;
  onOpenSubmitDrawer: () => void;
  onOpenTuneCost: () => void;
  onRemoveLocalPairing: (pairingId: string) => void;
}

type ConfigTab = 'opencode' | 'claude';

function formatMultiplierSummary(
  soloCost: number,
  blendedCost: number,
): string | null {
  if (blendedCost <= 0 || soloCost <= blendedCost) return null;
  const ratio = soloCost / blendedCost;
  if (ratio < 1.25) return null;
  if (Math.abs(ratio - Math.round(ratio)) < 0.12) {
    return `~${Math.round(ratio)}× as many tokens per dollar`;
  }
  return `~${ratio.toFixed(1).replace(/\.0$/, '')}× as many tokens per dollar`;
}

export function PairingInspectorDrawer({
  open,
  item,
  assumptions,
  oversight,
  votedSkillKeys,
  onClose,
  onToggleSkillVote,
  onAddCustomSkill,
  onOpenSubmitDrawer,
  onOpenTuneCost,
  onRemoveLocalPairing,
}: PairingInspectorDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);

  const [configTab, setConfigTab] = useState<ConfigTab>('opencode');
  const [copiedConfig, setCopiedConfig] = useState(false);
  const [copyHint, setCopyHint] = useState('');

  const [newSkillCategory, setNewSkillCategory] =
    useState<SkillCategory>('underrated');
  const [newSkillText, setNewSkillText] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && item && !dialog.open) {
      dialog.showModal();
    } else if ((!open || !item) && dialog.open) {
      dialog.close();
    }
  }, [open, item]);

  useEffect(() => {
    setCopiedConfig(false);
    setCopyHint('');
    setNewSkillText('');
  }, [item?.pairing.id]);

  const isPointerOutside = (
    e: React.PointerEvent<HTMLDialogElement>,
  ): boolean => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  if (!item) {
    return (
      <dialog ref={dialogRef} onClose={onClose} className="editorial-drawer" />
    );
  }

  const { pairing, orchestrator, subAgent, economics } = item;
  const isCheaper = economics.savingsPct >= 0;
  const roundedSavings = Math.round(Math.abs(economics.savingsPct));
  const multiplierText = formatMultiplierSummary(
    economics.soloCost,
    economics.blendedCost,
  );
  const orchPct = Math.round(assumptions.orchestratorShare * 100);
  const subPct = 100 - orchPct;

  const helperEffort =
    pairing.recommendedHelperEffort ?? subAgent.recommendedEffort;
  const effortGuidanceText = pairing.effortGuidance ?? subAgent.effortNote;

  const configs = buildPairingConfigs(
    orchestrator,
    subAgent,
    pairing.primaryRole,
    oversight,
  );
  const activeCode =
    configTab === 'opencode' ? configs.openCodeJson : configs.claudeCodeAgentMd;
  const activeFilename =
    configTab === 'opencode' ? 'opencode.jsonc' : '.claude/agents/worker.md';
  const isLocalEntry =
    pairing.status === 'community_local' ||
    pairing.status === 'community_cited';

  const harnessLinks = getHarnessLinksForList([
    ...pairing.harnesses,
    configTab === 'claude' ? 'Claude Code' : 'OpenCode',
    ...(orchestrator.provider === 'OpenAI' ? ['Codex CLI'] : []),
  ]);
  const orchPricingLink = PROVIDER_PRICING_LINKS[orchestrator.provider];
  const subPricingLink = PROVIDER_PRICING_LINKS[subAgent.provider];

  const handleCopyConfig = async () => {
    try {
      await navigator.clipboard.writeText(activeCode);
    } catch {
      const code = dialogRef.current?.querySelector('pre code');
      const selection = window.getSelection();
      if (code && selection) {
        const range = document.createRange();
        range.selectNodeContents(code);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      setCopyHint(
        'Use your browser’s Copy command to copy the selected template.',
      );
      return;
    }
    setCopyHint('');
    setCopiedConfig(true);
    setTimeout(() => setCopiedConfig(false), 1800);
  };

  const handleAddSkillSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newSkillText.trim();
    if (!cleaned) return;
    onAddCustomSkill(pairing.id, newSkillCategory, cleaned);
    setNewSkillText('');
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="inspector-drawer-title"
      onClose={onClose}
      onPointerDown={(e) => {
        pressedOutsideRef.current = isPointerOutside(e);
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && isPointerOutside(e)) {
          onClose();
        }
        pressedOutsideRef.current = false;
      }}
      className="editorial-drawer"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[#EFEAE0] bg-[#FAF8F2] px-6 py-5">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#EAE4D6] bg-[#FFFFFF]">
            <ProviderLogo
              provider={subAgent.provider}
              size={subAgent.provider === 'Xiaomi' ? 21 : 18}
            />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#6A655C]">
              <ProviderLogo provider={orchestrator.provider} size={12} />
              <span>{orchestrator.shortName}</span>
              <ArrowRight
                className="h-3 w-3 text-[#8A8478]"
                strokeWidth={1.5}
              />
              <span>Helper AI</span>
            </div>

            <h1
              id="inspector-drawer-title"
              className="editorial-heading mt-0.5 text-[23px] font-normal leading-tight text-[#191816]"
            >
              {subAgent.name}
            </h1>

            <p className="mt-0.5 font-mono text-[11px] text-[#8A8478]">
              {subAgent.provider} · {subAgent.speedTier}
              {subAgent.avgTokPerSec
                ? ` (~${subAgent.avgTokPerSec} tok/s)`
                : ''}
              {subAgent.aaIntelligenceIndex
                ? ` · Index ${subAgent.aaIntelligenceIndex}`
                : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close pairing details"
          className="tactile-pill shrink-0 cursor-pointer rounded-lg border border-[#E5DFD2] bg-[#FFFFFF] p-1.5 text-[#6A655C] transition-colors hover:border-[#C5BEB0] hover:text-[#191816]"
        >
          <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Body: Everyday View First, Developer Configs Collapsed Below */}
      <div className="editorial-scroll flex-1 space-y-6 overflow-y-auto px-6 pt-5 pb-10">
        {/* 1. Plain-English Cost Comparison */}
        <section aria-label="Plain-English cost comparison">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#6A655C]">
              Estimated cost
            </h2>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenTuneCost();
              }}
              className="cursor-pointer font-mono text-[11px] text-[#6A655C] underline decoration-[#DCD6C8] underline-offset-2 hover:text-[#191816]"
            >
              Adjust split
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#EFEAE0] bg-[#FAF8F2] p-3.5">
              <div className="font-mono text-[10px] uppercase tracking-[0.05em] text-[#8A8478]">
                Main AI alone
              </div>
              <div className="mt-1 font-mono text-[20px] font-medium text-[#191816] tabular-nums">
                {formatUsd(economics.soloCost)}
              </div>
              <div className="mt-0.5 font-mono text-[10.5px] text-[#8A8478]">
                / 1M tokens · ≈ 750k words
              </div>
            </div>

            <div className="rounded-xl border border-[#D4EADF] bg-[#ECF6F1]/70 p-3.5">
              <div className="font-mono text-[10px] uppercase tracking-[0.05em] text-[#156649]">
                Paired ({orchPct}% / {subPct}%)
              </div>
              <div className="mt-1 font-mono text-[20px] font-medium text-[#156649] tabular-nums">
                {formatUsd(economics.blendedCost)}
              </div>
              <div className="mt-0.5 font-mono text-[10.5px] text-[#156649]/80">
                / 1M tokens · ≈ 750k words
              </div>
            </div>
          </div>

          <div
            className={[
              'mt-2.5 rounded-xl border px-3.5 py-2.5 text-[13px] font-medium',
              isCheaper
                ? 'border-[#D4EADF] bg-[#ECF6F1] text-[#156649]'
                : 'border-[#F0D3CF] bg-[#FAF0EE] text-[#A8382E]',
            ].join(' ')}
          >
            {isCheaper
              ? `You save ${roundedSavings}%${multiplierText ? ` (${multiplierText})` : ''}`
              : `Costs ${roundedSavings}% more than using ${orchestrator.shortName} alone`}
          </div>

          <p className="mt-2 text-[12px] leading-relaxed text-[#8A8478]">
            1M tokens ≈ 750,000 words (about 8–10 full books of reading &amp;
            writing).
            {subAgent.footnote ? ` Rate note: ${subAgent.footnote}.` : ''}
          </p>
        </section>

        {/* 2. Suggested thinking effort */}
        <section
          aria-label="Recommended thinking settings"
          className="border-t border-[#EFEAE0] pt-5"
        >
          <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#6A655C]">
            Thinking settings
          </h2>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#EFEAE0] bg-[#FAF8F2] p-3">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.05em] text-[#8A8478]">
                <ProviderLogo provider={orchestrator.provider} size={11} />
                <span>Main AI</span>
              </div>
              <div className="mt-1 text-[13px] font-medium text-[#191816]">
                {orchestrator.recommendedEffort} effort
              </div>
            </div>

            <div className="rounded-xl border border-[#EFEAE0] bg-[#FAF8F2] p-3">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.05em] text-[#8A8478]">
                <ProviderLogo
                  provider={subAgent.provider}
                  size={subAgent.provider === 'Xiaomi' ? 13 : 11}
                />
                <span>Helper AI</span>
              </div>
              <div className="mt-1 text-[13px] font-medium text-[#191816]">
                {helperEffort} effort
              </div>
            </div>
          </div>

          <p className="mt-2.5 text-[12.5px] leading-relaxed text-[#6A655C]">
            {effortGuidanceText}
          </p>
        </section>

        {/* 3. Community Vote: Underrated vs Overrated */}
        <section
          aria-label="Strengths and trade-offs saved on this device"
          className="border-t border-[#EFEAE0] pt-5"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#6A655C]">
              Strengths &amp; trade-offs
            </h2>
            <span className="font-mono text-[10.5px] text-[#8A8478]">
              Marked on this device
            </span>
          </div>

          <div className="mt-3.5">
            <div className="mb-2 inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[#9A6112]">
              <span
                aria-hidden="true"
                className="h-[6px] w-[6px] rounded-full bg-[#9A6112]"
              />
              Strengths
            </div>
            <div className="flex flex-wrap gap-2">
              {item.underratedSkills.map((skill) => {
                const voteKey = `${pairing.id}::${skill.id}`;
                const voted = Boolean(votedSkillKeys[voteKey]);
                return (
                  <button
                    key={skill.id}
                    type="button"
                    aria-pressed={voted}
                    onClick={() => onToggleSkillVote(pairing.id, skill.id)}
                    className={[
                      'inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-left text-[12.5px] transition-all active:scale-[0.98]',
                      voted
                        ? 'border-transparent bg-[#191816] text-[#FBF9F2] shadow-[0_1px_2px_rgba(25,24,22,0.14)]'
                        : 'tactile-pill border-[#E5DFD2] bg-[#FFFFFF] text-[#191816] hover:border-[#C5BEB0] hover:bg-[#FAF8F2]',
                    ].join(' ')}
                  >
                    <span>{skill.label}</span>
                    <span
                      className={[
                        'font-mono text-[10.5px] tabular-nums',
                        voted ? 'text-[#DCD6C8]' : 'text-[#9A6112]',
                      ].join(' ')}
                    >
                      {voted ? `✓ ${skill.votes}` : skill.votes}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4">
            <div className="mb-2 inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[#A8382E]">
              <span
                aria-hidden="true"
                className="h-[6px] w-[6px] rounded-full bg-[#A8382E]"
              />
              Trade-offs
            </div>
            <div className="flex flex-wrap gap-2">
              {item.overratedSkills.map((skill) => {
                const voteKey = `${pairing.id}::${skill.id}`;
                const voted = Boolean(votedSkillKeys[voteKey]);
                return (
                  <button
                    key={skill.id}
                    type="button"
                    aria-pressed={voted}
                    onClick={() => onToggleSkillVote(pairing.id, skill.id)}
                    className={[
                      'inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-left text-[12.5px] transition-all active:scale-[0.98]',
                      voted
                        ? 'border-transparent bg-[#191816] text-[#FBF9F2] shadow-[0_1px_2px_rgba(25,24,22,0.14)]'
                        : 'tactile-pill border-[#E5DFD2] bg-[#FFFFFF] text-[#6A655C] hover:border-[#C5BEB0] hover:bg-[#FAF8F2] hover:text-[#191816]',
                    ].join(' ')}
                  >
                    <span>{skill.label}</span>
                    <span
                      className={[
                        'font-mono text-[10.5px] tabular-nums',
                        voted ? 'text-[#DCD6C8]' : 'text-[#A8382E]',
                      ].join(' ')}
                    >
                      {voted ? `✓ ${skill.votes}` : skill.votes}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Inline + Add a trait */}
          <form
            onSubmit={handleAddSkillSubmit}
            className="mt-4 flex items-center gap-1.5 rounded-xl border border-[#EFEAE0] bg-[#F9F7F0] p-1.5"
          >
            <div className="relative shrink-0">
              <select
                id="custom-skill-category"
                aria-label="Trait category"
                value={newSkillCategory}
                onChange={(e) =>
                  setNewSkillCategory(e.target.value as SkillCategory)
                }
                className="cursor-pointer appearance-none rounded-lg border border-[#E5DFD2] bg-[#FFFFFF] py-1.5 pr-7 pl-2.5 font-mono text-[10.5px] text-[#191816]"
              >
                <option value="underrated">Strength</option>
                <option value="overrated">Trade-off</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2 h-3 w-3 -translate-y-1/2 text-[#8A8478]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>

            <input
              id="custom-skill-label"
              name="customSkillLabel"
              type="text"
              maxLength={64}
              value={newSkillText}
              onChange={(e) => setNewSkillText(e.target.value)}
              placeholder="+ Add a short trait (e.g. Great at tables)"
              className="min-w-0 flex-1 bg-transparent px-1.5 py-1 text-[12.5px] text-[#191816] placeholder:text-[#8A8478] focus:shadow-none"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#191816] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#FBF9F2] transition-colors hover:bg-[#2F2D29]"
            >
              <Plus className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
              Add
            </button>
          </form>
        </section>

        {/* 4. Official Pricing & Community Links */}
        <section
          aria-label="Official pricing and community links"
          className="border-t border-[#EFEAE0] pt-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#6A655C]">
              Sources
            </h2>
            {isLocalEntry && (
              <button
                type="button"
                onClick={() => {
                  onRemoveLocalPairing(pairing.id);
                  onClose();
                }}
                className="inline-flex cursor-pointer items-center gap-1 font-mono text-[10.5px] text-[#A8382E] hover:underline"
              >
                <Trash2
                  className="h-3 w-3"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                Remove local entry
              </button>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-3.5 gap-y-2 text-[12.5px]">
            <a
              href={orchPricingLink.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#191816] underline decoration-[#DCD6C8] underline-offset-3 hover:decoration-[#191816]"
            >
              <ProviderLogo provider={orchestrator.provider} size={12} />
              <span>{orchPricingLink.label}</span>
              <ArrowUpRight
                className="h-3 w-3 text-[#8A8478]"
                strokeWidth={1.5}
              />
            </a>
            {subPricingLink.url !== orchPricingLink.url && (
              <a
                href={subPricingLink.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#191816] underline decoration-[#DCD6C8] underline-offset-3 hover:decoration-[#191816]"
              >
                <ProviderLogo
                  provider={subAgent.provider}
                  size={subAgent.provider === 'Xiaomi' ? 14 : 12}
                />
                <span>{subPricingLink.label}</span>
                <ArrowUpRight
                  className="h-3 w-3 text-[#8A8478]"
                  strokeWidth={1.5}
                />
              </a>
            )}
            <a
              href={ARTIFICIAL_ANALYSIS_LINK.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 text-[#6A655C] underline decoration-[#DCD6C8] underline-offset-3 hover:text-[#191816]"
            >
              <span>Artificial Analysis</span>
              <ArrowUpRight
                className="h-3 w-3 text-[#8A8478]"
                strokeWidth={1.5}
              />
            </a>
            <a
              href={DIRECTORY_PRICING_LINK.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#6A655C] underline decoration-[#DCD6C8] underline-offset-3 hover:text-[#191816]"
            >
              <ToolLogo tool="OpenRouter" size={11} />
              <span>OpenRouter</span>
              <ArrowUpRight
                className="h-3 w-3 text-[#8A8478]"
                strokeWidth={1.5}
              />
            </a>
          </div>

          {pairing.citations.length === 0 ? (
            <div className="mt-3 rounded-xl border border-dashed border-[#DCD6C8] bg-[#FAF8F2]/80 px-3.5 py-3 text-[12.5px] text-[#6A655C]">
              <p>
                No public threads linked yet. Share your experience via{' '}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSubmitDrawer();
                  }}
                  className="cursor-pointer font-medium text-[#191816] underline decoration-[#DCD6C8] underline-offset-2 hover:decoration-[#191816]"
                >
                  + Add pairing
                </button>
                .
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px]">
                <span className="text-[#8A8478]">Discussions:</span>
                {COMMUNITY_HUB_LINKS.map((hub) => (
                  <a
                    key={hub.url}
                    href={hub.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-[#191816] underline decoration-[#DCD6C8] underline-offset-2 hover:decoration-[#191816]"
                  >
                    <span>{hub.label}</span>
                    <ArrowUpRight
                      className="h-3 w-3 text-[#8A8478]"
                      strokeWidth={1.5}
                    />
                  </a>
                ))}
              </div>
            </div>
          ) : (
            <ul className="mt-3 space-y-2">
              {pairing.citations.map((citation, idx) => (
                <li
                  key={`${citation.url}-${idx}`}
                  className="rounded-xl border border-[#EFEAE0] bg-[#F9F7F0] px-3.5 py-2.5 text-[12.5px]"
                >
                  <div className="flex items-center justify-between font-mono text-[10.5px] text-[#6A655C]">
                    <span>
                      [{citation.source}] {citation.author} · {citation.date}
                    </span>
                    <a
                      href={citation.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-[#191816] underline decoration-[#DCD6C8] underline-offset-2 hover:decoration-[#191816]"
                    >
                      Source
                      <ArrowUpRight
                        className="h-3 w-3 text-[#8A8478]"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    </a>
                  </div>
                  {citation.excerpt && (
                    <p className="mt-1 text-[12.5px] text-[#6A655C]">
                      “{citation.excerpt}”
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 5. Collapsed-by-Default Developer Accordion (Native <details>, zero headings inside <summary>) */}
        <div className="border-t border-[#EFEAE0] pt-5">
          <details className="rounded-xl border border-[#EAE5D8] bg-[#FAF8F2]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-[13px] font-medium text-[#191816] select-none hover:bg-[#F4F1E7]/70">
              <span>Developer setup templates</span>
              <ChevronDown
                className="dev-chevron h-4 w-4 shrink-0 text-[#6A655C] transition-transform duration-200"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </summary>

            <div className="border-t border-[#EAE5D8] bg-[#FFFFFF] p-4">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div
                  role="tablist"
                  aria-label="Developer config format"
                  className="inline-flex rounded-lg border border-[#EAE5D8] bg-[#F4F1E7] p-0.5"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={configTab === 'opencode'}
                    onClick={() => {
                      setConfigTab('opencode');
                      setCopiedConfig(false);
                      setCopyHint('');
                    }}
                    className={[
                      'inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] px-2.5 py-1 font-mono text-[11px] font-medium transition-colors',
                      configTab === 'opencode'
                        ? 'bg-[#FFFFFF] text-[#191816] shadow-[0_1px_2px_rgba(25,24,22,0.06)]'
                        : 'text-[#6A655C] hover:text-[#191816]',
                    ].join(' ')}
                  >
                    <ToolLogo tool="OpenCode" size={11} />
                    <span>opencode.jsonc</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={configTab === 'claude'}
                    onClick={() => {
                      setConfigTab('claude');
                      setCopiedConfig(false);
                      setCopyHint('');
                    }}
                    className={[
                      'inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] px-2.5 py-1 font-mono text-[11px] font-medium transition-colors',
                      configTab === 'claude'
                        ? 'bg-[#FFFFFF] text-[#191816] shadow-[0_1px_2px_rgba(25,24,22,0.06)]'
                        : 'text-[#6A655C] hover:text-[#191816]',
                    ].join(' ')}
                  >
                    <ToolLogo tool="Claude Code" size={11} />
                    <span>.claude/agents/worker.md</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopyConfig}
                  className="tactile-pill inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DDD7C9] bg-[#FFFFFF] px-2.5 py-1 font-mono text-[11px] font-medium text-[#191816] transition-colors hover:border-[#C5BEB0]"
                >
                  {copiedConfig ? (
                    <>
                      <Check
                        className="h-3.5 w-3.5 text-[#156649]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span className="text-[#156649]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy
                        className="h-3.5 w-3.5"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      <span>Copy {activeFilename}</span>
                    </>
                  )}
                </button>
              </div>

              <p className="setup-note">
                {configTab === 'opencode'
                  ? 'For OpenCode v2. Connect both providers and confirm the model IDs in your installation. The split in this calculator is a budgeting assumption.'
                  : subAgent.provider === 'Anthropic' &&
                      orchestrator.provider === 'Anthropic'
                    ? 'Create this worker in the named Claude session. The model ID pins the helper version.'
                    : 'This pair needs a router that exposes both models through the Anthropic Messages API. Configure the main model there and use the exact worker ID your router exposes.'}
              </p>
              {copyHint && (
                <p className="setup-note" role="status">
                  {copyHint}
                </p>
              )}
              <p className="mb-2 text-xs text-[#52634f]">
                {OVERSIGHT[oversight].label} · {OVERSIGHT[oversight].description}{' '}
                {configTab === 'opencode' ? 'This template uses OpenCode v2 permission rules.' : 'Choose approval permissions in your Claude Code session.'}
              </p>
              <pre className="editorial-scroll max-h-[220px] overflow-auto rounded-lg border border-[#EFEAE0] bg-[#FAF8F2] p-3 font-mono text-[11.5px] leading-relaxed text-[#191816]">
                <code>{activeCode}</code>
              </pre>

              {harnessLinks.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.05em] text-[#8A8478]">
                    Tool docs
                  </span>
                  {harnessLinks.map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#191816] underline decoration-[#DCD6C8] underline-offset-2 hover:decoration-[#191816]"
                    >
                      {link.toolKey && (
                        <ToolLogo tool={link.toolKey} size={11} />
                      )}
                      <span>{link.label}</span>
                      <ArrowUpRight
                        className="h-3 w-3 text-[#8A8478]"
                        strokeWidth={1.5}
                      />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </details>
        </div>
      </div>
    </dialog>
  );
}
