import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Copy, Plus, X } from 'lucide-react';
import type {
  Citation,
  ModelSpec,
  PairingEntry,
  ProviderName,
} from '../types/swarmpair';
import {
  HARNESS_OPTIONS,
  MODEL_BY_ID,
  ORCHESTRATOR_MODELS,
  SUBAGENT_MODELS,
} from '../data/models';
import { buildPairingConfigs } from '../lib/economics';
import { ProviderLogo } from './ProviderLogo';
import { ToolLogo } from './ToolLogo';

interface SubmitDrawerProps {
  open: boolean;
  defaultOrchestratorId: string;
  onClose: () => void;
  onAddLocalPairing: (entry: PairingEntry) => void;
}

const CUSTOM_MODEL_VALUE = '__custom__';
const WHERE_OPTIONS = ['General / API / Chat', ...HARNESS_OPTIONS];

const PROVIDER_OPTIONS: { value: ProviderName; label: string }[] = [
  { value: 'Custom', label: 'Other / Open Model' },
  { value: 'Meta', label: 'Meta' },
  { value: 'DeepSeek', label: 'DeepSeek' },
  { value: 'Anthropic', label: 'Anthropic' },
  { value: 'Google', label: 'Google' },
  { value: 'OpenAI', label: 'OpenAI' },
  { value: 'StepFun', label: 'StepFun' },
  { value: 'Z.ai', label: 'Z.ai (GLM)' },
  { value: 'MiniMax', label: 'MiniMax' },
  { value: 'Xiaomi', label: 'Xiaomi (MiMo)' },
  { value: 'Qwen', label: 'Qwen (Alibaba)' },
];

function detectCitationSource(url: URL): Citation['source'] {
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  if (
    host === 'reddit.com' ||
    host.endsWith('.reddit.com') ||
    host === 'redd.it'
  )
    return 'Reddit';
  if (host === 'github.com') return 'GitHub';
  if (host === 'news.ycombinator.com') return 'HN';
  if (host === 'x.com' || host === 'twitter.com') return 'X';
  return 'Web';
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function SubmitDrawer({
  open,
  defaultOrchestratorId,
  onClose,
  onAddLocalPairing,
}: SubmitDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);

  const [orchestratorId, setOrchestratorId] = useState(defaultOrchestratorId);
  const [subAgentSelection, setSubAgentSelection] = useState('muse-ember-1.1');

  // Custom model fields
  const [customModelName, setCustomModelName] = useState('');
  const [customProvider, setCustomProvider] = useState<ProviderName>('Custom');
  const [customInputRate, setCustomInputRate] = useState('0.25');
  const [customCachedRate, setCustomCachedRate] = useState('0.01');
  const [customOutputRate, setCustomOutputRate] = useState('1.00');
  const [customContextWindow, setCustomContextWindow] = useState('');
  const [customSpeedTier, setCustomSpeedTier] = useState('');
  const [customEffort, setCustomEffort] = useState('Medium');

  // Pairing details
  const [selectedTools, setSelectedTools] = useState<string[]>([
    'General / API / Chat',
  ]);
  const [customTool, setCustomTool] = useState('');
  const [primaryRole, setPrimaryRole] = useState('');
  const [underratedTag, setUnderratedTag] = useState('');
  const [overratedTag, setOverratedTag] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [proofAuthor, setProofAuthor] = useState('');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);
  const [manualJson, setManualJson] = useState('');

  useEffect(() => {
    if (open) {
      setOrchestratorId(defaultOrchestratorId);
      setErrorMsg(null);
      setCopiedJson(false);
      setManualJson('');
    }
  }, [open, defaultOrchestratorId]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const activeOrch = MODEL_BY_ID[orchestratorId] ?? ORCHESTRATOR_MODELS[0];
  const isCustomSubAgent = subAgentSelection === CUSTOM_MODEL_VALUE;

  const resolvedTools = useMemo(() => {
    const list = [...selectedTools];
    const trimmedCustom = customTool.trim();
    if (trimmedCustom && !list.includes(trimmedCustom)) {
      list.push(trimmedCustom);
    }
    return list;
  }, [selectedTools, customTool]);

  const toggleTool = (tool: string) => {
    setSelectedTools((prev) =>
      prev.includes(tool)
        ? prev.filter((item) => item !== tool)
        : [...prev, tool],
    );
  };

  const buildSubmission = (): PairingEntry | null => {
    const orchestrator = MODEL_BY_ID[orchestratorId];
    if (!orchestrator) {
      setErrorMsg('Pick a valid Main AI.');
      return null;
    }

    let subAgent: ModelSpec;
    let customSubAgent: ModelSpec | undefined;

    if (isCustomSubAgent) {
      const cleanName = customModelName.trim();
      if (!cleanName) {
        setErrorMsg('Enter a custom Helper AI name.');
        return null;
      }
      const inRate = Number.parseFloat(customInputRate);
      const cacheRate = Number.parseFloat(customCachedRate);
      const outRate = Number.parseFloat(customOutputRate);

      if (
        !Number.isFinite(inRate) ||
        inRate < 0 ||
        !Number.isFinite(cacheRate) ||
        cacheRate < 0 ||
        !Number.isFinite(outRate) ||
        outRate < 0
      ) {
        setErrorMsg('Enter valid non-negative USD per 1M token prices.');
        return null;
      }

      const customId = `custom-${slugify(cleanName) || 'model'}`;
      const cleanEffort = customEffort.trim() || 'Medium';
      subAgent = {
        id: customId,
        name: cleanName,
        shortName: cleanName,
        provider: customProvider,
        apiModelId: slugify(cleanName) || customId,
        openCodeProviderPrefix: customProvider
          .toLowerCase()
          .replace(/[^a-z0-9]/g, ''),
        releaseMonth: 'Unspecified',
        capability: 'subagent',
        contextWindow: customContextWindow.trim() || 'Unspecified',
        speedTier: customSpeedTier.trim() || 'Speed unavailable',
        recommendedEffort: cleanEffort,
        effortNote: `Community-suggested thinking setting: ${cleanEffort}.`,
        configEffortValue: cleanEffort.toLowerCase(),
        rates: {
          inputPerM: inRate,
          cachedInputPerM: cacheRate,
          outputPerM: outRate,
        },
        isCustom: true,
      };
      customSubAgent = subAgent;
    } else {
      const existing = MODEL_BY_ID[subAgentSelection];
      if (!existing) {
        setErrorMsg('Pick a valid Helper AI.');
        return null;
      }
      subAgent = existing;
    }

    const roleClean = primaryRole.trim();
    if (!roleClean) {
      setErrorMsg('Describe what you use this Helper AI for.');
      return null;
    }

    if (resolvedTools.length === 0) {
      setErrorMsg('Choose at least one place where you use this pairing.');
      return null;
    }

    const underratedClean = underratedTag.trim() || 'No strength recorded yet';
    const overratedClean = overratedTag.trim() || 'No trade-off recorded yet';

    const citations: Citation[] = [];
    const cleanProofUrl = proofUrl.trim();
    if (cleanProofUrl) {
      let sourceUrl: URL;
      try {
        sourceUrl = new URL(cleanProofUrl);
        if (!['http:', 'https:'].includes(sourceUrl.protocol))
          throw new Error();
      } catch {
        setErrorMsg('Enter a source link beginning with https:// or http://.');
        return null;
      }
      citations.push({
        source: detectCitationSource(sourceUrl),
        author: proofAuthor.trim() || sourceUrl.hostname,
        url: cleanProofUrl,
        excerpt: '',
        date: new Date().toISOString().slice(0, 10),
      });
    }

    const id = `local__${orchestrator.id}__${subAgent.id}__${Date.now().toString(36)}`;
    setErrorMsg(null);

    return {
      id,
      orchestratorId: orchestrator.id,
      subAgentId: subAgent.id,
      primaryRole: roleClean,
      harnesses: resolvedTools,
      whyDevsPair: underratedClean,
      watchOutFor: overratedClean,
      tradeOffSummary: `${underratedClean} Watch out for: ${overratedClean}`,
      recommendedHelperEffort: subAgent.recommendedEffort,
      effortGuidance: subAgent.effortNote,
      underratedSkills: underratedTag.trim()
        ? [{ id: `${id}__u-1`, label: underratedClean, votes: 0 }]
        : [],
      overratedSkills: overratedTag.trim()
        ? [{ id: `${id}__o-1`, label: overratedClean, votes: 0 }]
        : [],
      status: citations.length > 0 ? 'community_cited' : 'community_local',
      votes: 0,
      citations,
      configs: buildPairingConfigs(orchestrator, subAgent, roleClean),
      customSubAgent,
      createdAt: new Date().toISOString(),
    };
  };

  const resetFormFields = () => {
    setPrimaryRole('');
    setUnderratedTag('');
    setOverratedTag('');
    setProofUrl('');
    setProofAuthor('');
    setCustomTool('');
    setCustomModelName('');
  };

  const handleAddLocal = (e: React.FormEvent) => {
    e.preventDefault();
    const entry = buildSubmission();
    if (!entry) return;

    onAddLocalPairing(entry);
    resetFormFields();
    onClose();
  };

  const handleCopyJson = async () => {
    const entry = buildSubmission();
    if (!entry) return;

    const exportPayload = {
      id: `${entry.orchestratorId}__${entry.subAgentId}`,
      orchestratorId: entry.orchestratorId,
      subAgentId: entry.subAgentId,
      primaryRole: entry.primaryRole,
      harnesses: entry.harnesses,
      recommendedHelperEffort: entry.recommendedHelperEffort,
      underratedSkills: entry.underratedSkills,
      overratedSkills: entry.overratedSkills,
      status: entry.status,
      votes: entry.votes,
      citations: entry.citations,
      ...(entry.customSubAgent ? { customSubAgent: entry.customSubAgent } : {}),
    };

    const formatted = JSON.stringify(exportPayload, null, 2);

    try {
      await navigator.clipboard.writeText(formatted);
    } catch {
      setManualJson(formatted);
      return;
    }
    setManualJson('');
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2200);
  };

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

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="submit-drawer-title"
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
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#EAE4D6] bg-[#FFFFFF]">
            <ProviderLogo provider={activeOrch.provider} size={16} />
          </span>
          <div>
            <div className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8A8478]">
              Local preview
            </div>
            <h1
              id="submit-drawer-title"
              className="editorial-heading mt-0.5 text-[23px] font-normal leading-tight text-[#191816]"
            >
              Add a pairing
            </h1>
            <p className="mt-1 text-[13px] leading-snug text-[#6A655C]">
              Choose two models to compare in this browser.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close suggest pairing drawer"
          className="tactile-pill shrink-0 cursor-pointer rounded-lg border border-[#E5DFD2] bg-[#FFFFFF] p-1.5 text-[#6A655C] transition-colors hover:border-[#C5BEB0] hover:text-[#191816]"
        >
          <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Form Body */}
      <form
        id="submit-pairing-form"
        onSubmit={handleAddLocal}
        className="editorial-scroll flex-1 space-y-4.5 overflow-y-auto px-6 pt-5 pb-10"
      >
        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-[#F0D3CF] bg-[#FAF0EE] px-3.5 py-2.5 font-mono text-[11.5px] text-[#A8382E]"
          >
            {errorMsg}
          </div>
        )}

        {/* Main AI */}
        <div>
          <label
            htmlFor="submit-orchestrator"
            className="block font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#6A655C]"
          >
            Main AI
          </label>
          <div className="relative mt-1.5">
            <select
              id="submit-orchestrator"
              value={orchestratorId}
              onChange={(e) => setOrchestratorId(e.target.value)}
              className="w-full cursor-pointer appearance-none rounded-lg border border-[#DDD7C9] bg-[#FFFFFF] py-2.5 pr-9 pl-3 text-[13.5px] text-[#191816]"
            >
              {ORCHESTRATOR_MODELS.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name} ({model.provider})
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8478]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Helper AI */}
        <div>
          <label
            htmlFor="submit-subagent"
            className="block font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#6A655C]"
          >
            Helper AI
          </label>
          <div className="relative mt-1.5">
            <select
              id="submit-subagent"
              value={subAgentSelection}
              onChange={(e) => setSubAgentSelection(e.target.value)}
              className="w-full cursor-pointer appearance-none rounded-lg border border-[#DDD7C9] bg-[#FFFFFF] py-2.5 pr-9 pl-3 text-[13.5px] text-[#191816]"
            >
              {SUBAGENT_MODELS.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name} ({model.provider} · ${model.rates.inputPerM}/$
                  {model.rates.outputPerM})
                </option>
              ))}
              <option value={CUSTOM_MODEL_VALUE}>
                + Another Helper AI (enter prices)
              </option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8478]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Conditional Custom Helper AI Pricing */}
        {isCustomSubAgent && (
          <div className="space-y-3 rounded-xl border border-[#EFEAE0] bg-[#F9F7F0] p-4">
            <div className="font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#6A655C]">
              Custom helper prices per 1M tokens (about 750,000 English words)
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="custom-model-name"
                  className="block text-[12px] font-medium text-[#6A655C]"
                >
                  Model Name *
                </label>
                <input
                  id="custom-model-name"
                  type="text"
                  value={customModelName}
                  onChange={(e) => setCustomModelName(e.target.value)}
                  placeholder="e.g. Kimi K3.1 Pro"
                  className="mt-1 w-full rounded-lg border border-[#DDD7C9] bg-[#FFFFFF] px-3 py-2 text-[13px] text-[#191816]"
                />
              </div>
              <div>
                <label
                  htmlFor="custom-provider"
                  className="block text-[12px] font-medium text-[#6A655C]"
                >
                  Maker
                </label>
                <div className="relative mt-1">
                  <select
                    id="custom-provider"
                    value={customProvider}
                    onChange={(e) =>
                      setCustomProvider(e.target.value as ProviderName)
                    }
                    className="w-full cursor-pointer appearance-none rounded-lg border border-[#DDD7C9] bg-[#FFFFFF] py-2 pr-8 pl-3 text-[13px] text-[#191816]"
                  >
                    {PROVIDER_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8478]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label
                  htmlFor="custom-in-rate"
                  className="block font-mono text-[10.5px] text-[#6A655C]"
                >
                  Read $/1M
                </label>
                <input
                  id="custom-in-rate"
                  type="number"
                  step="0.001"
                  min="0"
                  value={customInputRate}
                  onChange={(e) => setCustomInputRate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#DDD7C9] bg-[#FFFFFF] px-2.5 py-2 font-mono text-[12px] text-[#191816]"
                />
              </div>
              <div>
                <label
                  htmlFor="custom-cache-rate"
                  className="block font-mono text-[10.5px] text-[#6A655C]"
                >
                  Cached $/1M
                </label>
                <input
                  id="custom-cache-rate"
                  type="number"
                  step="0.001"
                  min="0"
                  value={customCachedRate}
                  onChange={(e) => setCustomCachedRate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#DDD7C9] bg-[#FFFFFF] px-2.5 py-2 font-mono text-[12px] text-[#191816]"
                />
              </div>
              <div>
                <label
                  htmlFor="custom-out-rate"
                  className="block font-mono text-[10.5px] text-[#6A655C]"
                >
                  Write $/1M
                </label>
                <input
                  id="custom-out-rate"
                  type="number"
                  step="0.001"
                  min="0"
                  value={customOutputRate}
                  onChange={(e) => setCustomOutputRate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#DDD7C9] bg-[#FFFFFF] px-2.5 py-2 font-mono text-[12px] text-[#191816]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label
                  htmlFor="custom-context"
                  className="block font-mono text-[10.5px] text-[#6A655C]"
                >
                  Memory Size
                </label>
                <input
                  id="custom-context"
                  type="text"
                  value={customContextWindow}
                  onChange={(e) => setCustomContextWindow(e.target.value)}
                  placeholder="1M"
                  className="mt-1 w-full rounded-lg border border-[#DDD7C9] bg-[#FFFFFF] px-2.5 py-2 font-mono text-[12px] text-[#191816]"
                />
              </div>
              <div>
                <label
                  htmlFor="custom-speed"
                  className="block font-mono text-[10.5px] text-[#6A655C]"
                >
                  Speed
                </label>
                <input
                  id="custom-speed"
                  type="text"
                  value={customSpeedTier}
                  onChange={(e) => setCustomSpeedTier(e.target.value)}
                  placeholder="Fast"
                  className="mt-1 w-full rounded-lg border border-[#DDD7C9] bg-[#FFFFFF] px-2.5 py-2 font-mono text-[12px] text-[#191816]"
                />
              </div>
              <div>
                <label
                  htmlFor="custom-effort"
                  className="block font-mono text-[10.5px] text-[#6A655C]"
                >
                  Best Effort
                </label>
                <input
                  id="custom-effort"
                  type="text"
                  value={customEffort}
                  onChange={(e) => setCustomEffort(e.target.value)}
                  placeholder="Medium / High"
                  className="mt-1 w-full rounded-lg border border-[#DDD7C9] bg-[#FFFFFF] px-2.5 py-2 font-mono text-[12px] text-[#191816]"
                />
              </div>
            </div>
          </div>
        )}

        {/* Where do you use it? */}
        <div>
          <span className="block font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#6A655C]">
            Where do you use it?
          </span>
          <div className="mt-2 flex flex-wrap gap-2">
            {WHERE_OPTIONS.map((tool) => {
              const active = selectedTools.includes(tool);
              return (
                <button
                  key={tool}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleTool(tool)}
                  className={[
                    'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] transition-all active:scale-[0.98]',
                    active
                      ? 'border-transparent bg-[#191816] font-medium text-[#FBF9F2] shadow-[0_1px_2px_rgba(25,24,22,0.14)]'
                      : 'tactile-pill border-[#DDD7C9] bg-[#FFFFFF] text-[#6A655C] hover:border-[#C5BEB0] hover:bg-[#FAF8F2] hover:text-[#191816]',
                  ].join(' ')}
                >
                  <ToolLogo tool={tool} size={12} />
                  <span>{tool}</span>
                </button>
              );
            })}
          </div>
          <input
            id="submit-custom-harness"
            name="customHarness"
            type="text"
            aria-label="Other tool or app"
            value={customTool}
            onChange={(e) => setCustomTool(e.target.value)}
            placeholder="Other app or tool (optional, e.g. Cursor, Notion, Raycast)"
            className="mt-2.5 w-full rounded-lg border border-[#DDD7C9] bg-[#FFFFFF] px-3 py-2 text-[13px] text-[#191816] placeholder:text-[#969084]"
          />
        </div>

        {/* What do you use this helper for? */}
        <div>
          <label
            htmlFor="submit-role"
            className="block font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#6A655C]"
          >
            What do you use this helper for? *
          </label>
          <input
            id="submit-role"
            type="text"
            value={primaryRole}
            onChange={(e) => setPrimaryRole(e.target.value)}
            placeholder="e.g. Fast research, bulk drafting, or repetitive fixes."
            className="mt-1.5 w-full rounded-lg border border-[#DDD7C9] bg-[#FFFFFF] px-3 py-2 text-[13.5px] text-[#191816] placeholder:text-[#969084]"
          />
        </div>

        {/* Strength */}
        <div>
          <label
            htmlFor="submit-underrated"
            className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#9A6112]"
          >
            <span
              aria-hidden="true"
              className="h-[6px] w-[6px] rounded-full bg-[#9A6112]"
            />
            Strength
          </label>
          <input
            id="submit-underrated"
            type="text"
            value={underratedTag}
            onChange={(e) => setUnderratedTag(e.target.value)}
            placeholder="e.g. Powering through dozens of repetitive edits for pennies"
            className="mt-1.5 w-full rounded-lg border border-[#DDD7C9] bg-[#FFFFFF] px-3 py-2 text-[13px] text-[#191816] placeholder:text-[#969084]"
          />
        </div>

        {/* Trade-off */}
        <div>
          <label
            htmlFor="submit-overrated"
            className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#A8382E]"
          >
            <span
              aria-hidden="true"
              className="h-[6px] w-[6px] rounded-full bg-[#A8382E]"
            />
            Trade-off
          </label>
          <input
            id="submit-overrated"
            type="text"
            value={overratedTag}
            onChange={(e) => setOverratedTag(e.target.value)}
            placeholder="e.g. Figuring out vague instructions without a checklist"
            className="mt-1.5 w-full rounded-lg border border-[#DDD7C9] bg-[#FFFFFF] px-3 py-2 text-[13px] text-[#191816] placeholder:text-[#969084]"
          />
        </div>

        {/* Optional Link */}
        <div className="space-y-2.5 border-t border-[#EFEAE0] pt-4">
          <div className="font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#8A8478]">
            Optional Discussion Link (X / Reddit / GitHub / HN)
          </div>
          <div>
            <label
              htmlFor="submit-proof-url"
              className="block text-[12px] text-[#6A655C]"
            >
              Link URL
            </label>
            <input
              id="submit-proof-url"
              type="url"
              value={proofUrl}
              onChange={(e) => setProofUrl(e.target.value)}
              placeholder="https://x.com/... or https://reddit.com/r/ClaudeAI/..."
              className="mt-1 w-full rounded-lg border border-[#DDD7C9] bg-[#FFFFFF] px-3 py-2 font-mono text-[12px] text-[#191816] placeholder:text-[#969084]"
            />
          </div>
          <div>
            <label
              htmlFor="submit-proof-author"
              className="block text-[12px] text-[#6A655C]"
            >
              Your Name or Handle (optional)
            </label>
            <input
              id="submit-proof-author"
              type="text"
              value={proofAuthor}
              onChange={(e) => setProofAuthor(e.target.value)}
              placeholder="@handle or u/username"
              className="mt-1 w-full rounded-lg border border-[#DDD7C9] bg-[#FFFFFF] px-3 py-2 font-mono text-[12px] text-[#191816] placeholder:text-[#969084]"
            />
          </div>
        </div>
      </form>

      {/* Subtle upward gradient fade above sticky footer */}
      <div
        aria-hidden="true"
        className="pointer-events-none -mt-7 h-7 shrink-0 bg-gradient-to-t from-white via-white/90 to-transparent"
      />

      {manualJson && (
        <label className="manual-json">
          Select and copy the pairing JSON
          <textarea
            className="manual-copy"
            readOnly
            value={manualJson}
            onFocus={(e) => e.currentTarget.select()}
          />
        </label>
      )}
      {/* Sticky Footer: + Add to Preview primary, Copy JSON quiet secondary utility link */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#EFEAE0] bg-[#FAF8F2] px-6 py-4">
        <button
          type="button"
          onClick={handleCopyJson}
          className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-medium text-[#8A8478] underline decoration-[#DCD6C8] underline-offset-3 transition-colors hover:text-[#191816] hover:decoration-[#191816]"
        >
          {copiedJson ? (
            <>
              <Check
                className="h-3.5 w-3.5 text-[#156649]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span className="text-[#156649]">Copied JSON</span>
            </>
          ) : (
            <>
              <Copy
                className="h-3.5 w-3.5"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <span>Copy JSON</span>
            </>
          )}
        </button>

        <button
          type="submit"
          form="submit-pairing-form"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#191816] px-4 py-2 text-[13px] font-medium text-[#FBF9F2] shadow-[0_1px_2px_rgba(25,24,22,0.16)] transition-all hover:-translate-y-[1px] hover:bg-[#2F2D29] active:translate-y-0"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          <span>Add to Preview</span>
        </button>
      </div>
    </dialog>
  );
}
