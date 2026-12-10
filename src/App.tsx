import { useEffect, useMemo, useState } from 'react';
import type {
  EnrichedPairing,
  GridSortOption,
  ModelSpec,
  PairingEntry,
  SkillCategory,
  SkillTag,
  WorkloadAssumptions,
} from './types/swarmpair';
import {
  DEFAULT_ORCHESTRATOR_ID,
  MODEL_BY_ID,
  ORCHESTRATOR_MODELS,
} from './data/models';
import { SEEDED_PAIRINGS } from './data/pairings';
import {
  DEFAULT_ASSUMPTIONS,
  calculateModelBreakdown,
  calculatePairingEconomics,
  formatUsd,
  costComparison,
} from './lib/economics';
import { readPairLink, makePairLink } from './lib/pairLink';
import { ArrowDownRight, ChevronDown, List, Rows3 } from 'lucide-react';
import { PairingLabHero } from './components/PairingLabHero';
import { RoleBot } from './components/BotConsole';
import { RunTools } from './components/RunTools';
import {
  LENSES,
  OVERSIGHT,
  type BotReaction,
  type Oversight,
  type WorkLens,
} from './data/workbench';
import './workbench.css';
import { Header } from './components/Header';
import { OrchestratorTabs } from './components/OrchestratorTabs';
import { PairBridge } from './components/PairBridge';
import { GridUtilityBar } from './components/GridUtilityBar';
import { SubAgentGrid } from './components/SubAgentGrid';
import { PairingInspectorDrawer } from './components/PairingInspectorDrawer';
import { QuietFooter } from './components/QuietFooter';
import { CostTuneModal } from './components/CostTuneModal';
import { RatesFormulaModal } from './components/RatesFormulaModal';
import { ShareCardModal } from './components/ShareCardModal';
import { SubmitDrawer } from './components/SubmitDrawer';

const STORAGE_OVERSIGHT_KEY = 'swarmpair_review_preference_v1';

function readOversight(): Oversight | null {
  try {
    const value = window.localStorage.getItem(STORAGE_OVERSIGHT_KEY);
    return value && Object.hasOwn(OVERSIGHT, value)
      ? (value as Oversight)
      : null;
  } catch {
    return null;
  }
}

const STORAGE_PAIR_VOTES_KEY = 'swarmpair_voted_pairs_v4';
const STORAGE_SKILL_VOTES_KEY = 'swarmpair_voted_skills_v4';
const STORAGE_CUSTOM_SKILLS_KEY = 'swarmpair_custom_skills_v4';
const STORAGE_LOCAL_PAIRINGS_KEY = 'swarmpair_local_pairings_v4';

type CustomSkillsStore = Record<
  string,
  { underrated: SkillTag[]; overrated: SkillTag[] }
>;

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const value: unknown = JSON.parse(raw);
    if (
      !value ||
      typeof value !== 'object' ||
      Array.isArray(value) !== Array.isArray(fallback)
    )
      return fallback;
    return value as T;
  } catch {
    return fallback;
  }
}

export function App() {
  const [shared] = useState(() => readPairLink(window.location.search));
  const [activeOrchestratorId, setActiveOrchestratorId] = useState<string>(
    shared?.pair.orchestratorId ?? DEFAULT_ORCHESTRATOR_ID,
  );
  const [assumptions, setAssumptions] = useState<WorkloadAssumptions>({
    ...(shared?.assumptions ?? DEFAULT_ASSUMPTIONS),
  });
  const [rememberedOversight, setRememberedOversight] = useState(readOversight);
  const [oversight, setOversight] = useState<Oversight>(
    shared?.oversight ?? rememberedOversight ?? 'balanced',
  );
  const [lens, setLens] = useState<WorkLens>('All work');
  const [feedback, setFeedback] = useState<{
    kind: NonNullable<BotReaction>;
  } | null>(null);
  const reactBots = (kind: NonNullable<BotReaction>) => setFeedback({ kind });
  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 850);
    return () => window.clearTimeout(timer);
  }, [feedback]);
  const [selectedHarness, setSelectedHarness] = useState<string>('All');
  const [helpersExpanded, setHelpersExpanded] = useState(true);
  const [helperView, setHelperView] = useState<'list' | 'table'>('list');
  const [sortBy, setSortBy] = useState<GridSortOption>('cost');

  const [votedPairs, setVotedPairs] = useState<Record<string, boolean>>(() =>
    readJsonStorage(STORAGE_PAIR_VOTES_KEY, {}),
  );
  const [votedSkills, setVotedSkills] = useState<Record<string, boolean>>(() =>
    readJsonStorage(STORAGE_SKILL_VOTES_KEY, {}),
  );
  const [customSkills, setCustomSkills] = useState<CustomSkillsStore>(() =>
    readJsonStorage(STORAGE_CUSTOM_SKILLS_KEY, {}),
  );
  const [localPairings, setLocalPairings] = useState<PairingEntry[]>(() =>
    readJsonStorage<PairingEntry[]>(STORAGE_LOCAL_PAIRINGS_KEY, []).map(
      (pair) => ({
        ...pair,
        harnesses: pair.harnesses.map((name) =>
          name === 'Roo / Cline' ? 'Cline' : name,
        ),
      }),
    ),
  );

  // Explicit click-only selection for PairBridge (never changes on hover)
  const [selectedPairingId, setSelectedPairingId] = useState<string | null>(
    shared?.pair.id ?? null,
  );
  const [inspectedPairingId, setInspectedPairingId] = useState<string | null>(
    null,
  );
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [submitDrawerOpen, setSubmitDrawerOpen] = useState(false);
  const [costTuneOpen, setCostTuneOpen] = useState(false);
  const [ratesModalOpen, setRatesModalOpen] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_PAIR_VOTES_KEY,
        JSON.stringify(votedPairs),
      );
    } catch {
      // ignore storage errors
    }
  }, [votedPairs]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_SKILL_VOTES_KEY,
        JSON.stringify(votedSkills),
      );
    } catch {
      // ignore storage errors
    }
  }, [votedSkills]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_CUSTOM_SKILLS_KEY,
        JSON.stringify(customSkills),
      );
    } catch {
      // ignore storage errors
    }
  }, [customSkills]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_LOCAL_PAIRINGS_KEY,
        JSON.stringify(localPairings),
      );
    } catch {
      // ignore storage errors
    }
  }, [localPairings]);

  const activeOrchestrator: ModelSpec =
    MODEL_BY_ID[activeOrchestratorId] ?? ORCHESTRATOR_MODELS[0];

  const soloBreakdown = useMemo(
    () => calculateModelBreakdown(activeOrchestrator, assumptions),
    [activeOrchestrator, assumptions],
  );

  const allPairings = useMemo(
    () => [...SEEDED_PAIRINGS, ...localPairings],
    [localPairings],
  );

  const enrichedPairings: EnrichedPairing[] = useMemo(() => {
    const matching = allPairings.filter((entry) => {
      if (entry.orchestratorId !== activeOrchestrator.id) return false;
      if (
        selectedHarness !== 'All' &&
        !entry.harnesses.includes(selectedHarness)
      ) {
        return false;
      }
      return true;
    });

    const computed: EnrichedPairing[] = [];

    for (const entry of matching) {
      const subAgent = entry.customSubAgent ?? MODEL_BY_ID[entry.subAgentId];
      if (!subAgent) continue;

      const economics = calculatePairingEconomics(
        activeOrchestrator,
        subAgent,
        assumptions,
      );

      const userVoted = Boolean(votedPairs[entry.id]);
      const totalVotes = entry.votes + (userVoted ? 1 : 0);

      const extra = customSkills[entry.id];
      const mapSkills = (list: SkillTag[]): SkillTag[] =>
        list.map((tag) => ({
          ...tag,
          votes: tag.votes + (votedSkills[`${entry.id}::${tag.id}`] ? 1 : 0),
        }));

      const mergedUnderrated = mapSkills([
        ...entry.underratedSkills,
        ...(extra?.underrated ?? []),
      ]);
      const mergedOverrated = mapSkills([
        ...entry.overratedSkills,
        ...(extra?.overrated ?? []),
      ]);

      const topUnderrated = mergedUnderrated.reduce(
        (best, curr) => (curr.votes > best.votes ? curr : best),
        mergedUnderrated[0] ?? {
          id: `${entry.id}__u-fallback`,
          label: entry.whyDevsPair,
          votes: 0,
        },
      );

      const topOverrated = mergedOverrated.reduce(
        (best, curr) => (curr.votes > best.votes ? curr : best),
        mergedOverrated[0] ?? {
          id: `${entry.id}__o-fallback`,
          label: entry.watchOutFor,
          votes: 0,
        },
      );

      computed.push({
        pairing: entry,
        orchestrator: activeOrchestrator,
        subAgent,
        economics,
        totalVotes,
        userVoted,
        underratedSkills: mergedUnderrated,
        overratedSkills: mergedOverrated,
        topUnderrated,
        topOverrated,
      });
    }

    computed.sort((a, b) => {
      if (sortBy === 'votes') {
        if (a.userVoted !== b.userVoted)
          return Number(b.userVoted) - Number(a.userVoted);
        return a.economics.blendedCost - b.economics.blendedCost;
      }
      if (sortBy === 'speed') {
        const diff =
          (b.subAgent.avgTokPerSec ?? -1) - (a.subAgent.avgTokPerSec ?? -1);
        if (diff !== 0) return diff;
        return a.economics.blendedCost - b.economics.blendedCost;
      }
      return a.economics.blendedCost - b.economics.blendedCost;
    });

    return computed;
  }, [
    allPairings,
    activeOrchestrator,
    selectedHarness,
    assumptions,
    votedPairs,
    votedSkills,
    customSkills,
    sortBy,
  ]);

  const selectedPairing = useMemo(() => {
    if (enrichedPairings.length === 0) return null;
    if (selectedPairingId) {
      const found = enrichedPairings.find(
        (item) => item.pairing.id === selectedPairingId,
      );
      if (found) return found;
    }
    return enrichedPairings[0];
  }, [enrichedPairings, selectedPairingId]);

  const inspectedPairing = useMemo(() => {
    if (!inspectedPairingId) return null;
    return (
      enrichedPairings.find((item) => item.pairing.id === inspectedPairingId) ??
      null
    );
  }, [enrichedPairings, inspectedPairingId]);

  const shareCardTopPairings = useMemo(
    () => enrichedPairings.slice(0, 3),
    [enrichedPairings],
  );
  const shareUrl = selectedPairing
    ? makePairLink(selectedPairing.pairing.id, assumptions, oversight)
    : null;

  const hasLocalState =
    rememberedOversight !== null ||
    localPairings.length > 0 ||
    Object.values(votedPairs).some(Boolean) ||
    Object.values(votedSkills).some(Boolean) ||
    Object.keys(customSkills).length > 0;

  const handleSelectOrchestrator = (id: string) => {
    setActiveOrchestratorId(id);
    setSelectedPairingId(null);
    setInspectedPairingId(null);
  };

  const handleTogglePairVote = (pairingId: string) => {
    reactBots(votedPairs[pairingId] ? 'check' : 'heart');
    setVotedPairs((prev) => ({
      ...prev,
      [pairingId]: !prev[pairingId],
    }));
  };

  const handleToggleSkillVote = (pairingId: string, skillId: string) => {
    reactBots('check');
    const key = `${pairingId}::${skillId}`;
    setVotedSkills((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleAddCustomSkill = (
    pairingId: string,
    category: SkillCategory,
    label: string,
  ) => {
    const id = `custom-${category}-${Date.now().toString(36)}`;
    const newTag: SkillTag = { id, label, votes: 0, isCustom: true };

    setCustomSkills((prev) => {
      const existing = prev[pairingId] ?? { underrated: [], overrated: [] };
      return {
        ...prev,
        [pairingId]: {
          ...existing,
          [category]: [...existing[category], newTag],
        },
      };
    });

    setVotedSkills((prev) => ({
      ...prev,
      [`${pairingId}::${id}`]: true,
    }));
  };

  const handleAddLocalPairing = (entry: PairingEntry) => {
    setLocalPairings((prev) => [entry, ...prev]);
    setActiveOrchestratorId(entry.orchestratorId);
    setSelectedHarness('All');
    setSelectedPairingId(entry.id);
    setVotedPairs((prev) => ({ ...prev, [entry.id]: true }));
    setStatusNotice(
      `Added ${entry.customSubAgent?.name ?? MODEL_BY_ID[entry.subAgentId]?.name ?? entry.subAgentId} to local preview.`,
    );
    setTimeout(() => setStatusNotice(null), 4500);
  };

  const handleRemoveLocalPairing = (pairingId: string) => {
    setLocalPairings((prev) => prev.filter((item) => item.id !== pairingId));
    setVotedPairs((prev) => {
      const next = { ...prev };
      delete next[pairingId];
      return next;
    });
    if (selectedPairingId === pairingId) setSelectedPairingId(null);
    if (inspectedPairingId === pairingId) setInspectedPairingId(null);
  };

  const chooseOversight = (level: Oversight) => {
    setOversight(level);
    try {
      window.localStorage.setItem(STORAGE_OVERSIGHT_KEY, level);
      setRememberedOversight(level);
    } catch {
      /* The choice still applies to this visit. */
    }
  };

  const handleResetLocalState = () => {
    try {
      window.localStorage.removeItem(STORAGE_OVERSIGHT_KEY);
    } catch {
      /* Storage can be disabled. */
    }
    setRememberedOversight(null);
    setOversight('balanced');
    setVotedPairs({});
    setVotedSkills({});
    setCustomSkills({});
    setLocalPairings([]);
    setSelectedPairingId(null);
    setInspectedPairingId(null);
  };

  return (
    <div id="top" className="site-root">
      <a className="skip-link" href="#workbench">
        Skip to model selection
      </a>
      <Header
        canExport={Boolean(selectedPairing)}
        onOpenRates={() => setRatesModalOpen(true)}
        onOpenShareCard={() => setShareModalOpen(true)}
        onOpenSubmitDrawer={() => setSubmitDrawerOpen(true)}
      />

      <main className="site-width">
        <PairingLabHero
          assumptions={assumptions}
          main={activeOrchestrator}
          pair={selectedPairing}
          oversight={oversight}
          onOversight={chooseOversight}
          reaction={feedback?.kind ?? null}
          onReaction={reactBots}
        />
        {statusNotice && (
          <div
            role="status"
            className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-[#D4EADF] bg-[#ECF6F1] px-4 py-2.5 font-mono text-[11.5px] text-[#156649]"
          >
            <span>{statusNotice}</span>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              className="cursor-pointer underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <OrchestratorTabs
          orchestrators={ORCHESTRATOR_MODELS}
          activeId={activeOrchestrator.id}
          paired={Boolean(selectedPairing)}
          reaction={feedback?.kind ?? null}
          onSelect={handleSelectOrchestrator}
        />

        <div className="comparison-layout">
          <div className="helper-library" id="helpers">
            <div className="helper-heading">
              <div className="step-heading">
                <RoleBot
                  role="helper"
                  model={selectedPairing?.subAgent}
                  paired={Boolean(selectedPairing) && helpersExpanded}
                  reaction={feedback?.kind}
                />
                <h2>
                  <button
                    className="step-disclosure"
                    aria-controls="helper-options"
                    aria-expanded={helpersExpanded}
                    onClick={() => setHelpersExpanded(!helpersExpanded)}
                  >
                    Choose a helper <ChevronDown size={15} />
                  </button>
                </h2>
              </div>
              <span className="helper-count">
                {enrichedPairings.length} available
              </span>
            </div>
            <div id="helper-options" hidden={!helpersExpanded}>
              <div className="library-toolbar">
                <GridUtilityBar
                  selectedHarness={selectedHarness}
                  sortBy={sortBy}
                  onChangeHarness={setSelectedHarness}
                  onChangeSort={setSortBy}
                />

                <div
                  className="view-switch segmented"
                  role="group"
                  aria-label="Helper layout"
                >
                  <button
                    aria-pressed={helperView === 'list'}
                    onClick={() => setHelperView('list')}
                    aria-label="List view"
                    title="List view"
                  >
                    <List size={14} />
                  </button>
                  <button
                    aria-pressed={helperView === 'table'}
                    onClick={() => setHelperView('table')}
                    aria-label="Table view"
                    title="Table view"
                  >
                    <Rows3 size={15} />
                  </button>
                </div>
              </div>
              <div
                className="lens-bar choice-pills"
                role="group"
                aria-label="Highlight helpers by task"
              >
                {LENSES.map((value) => (
                  <button
                    key={value}
                    aria-pressed={lens === value}
                    onClick={() => setLens(value)}
                  >
                    {value}
                  </button>
                ))}
              </div>
              <SubAgentGrid
                lens={lens}
                view={helperView}
                orchestrator={activeOrchestrator}
                pairings={enrichedPairings}
                selectedPairingId={selectedPairing?.pairing.id ?? null}
                selectedHarness={selectedHarness}
                onSelectPairing={setSelectedPairingId}
                onToggleVote={handleTogglePairVote}
                onInspectPairing={(id) => {
                  setSelectedPairingId(id);
                  setInspectedPairingId(id);
                }}
                onOpenSubmitDrawer={() => setSubmitDrawerOpen(true)}
                onResetHarnessFilter={() => setSelectedHarness('All')}
              />
            </div>
            {selectedPairing && (
              <a className="mobile-estimate-link" href="#estimate">
                <span className="mobile-estimate-bots" aria-hidden="true">
                  <RoleBot
                    role="main"
                    model={activeOrchestrator}
                    paired
                    reaction={feedback?.kind}
                  />
                  <i />
                  <RoleBot
                    role="helper"
                    model={selectedPairing.subAgent}
                    paired
                    reaction={feedback?.kind}
                  />
                </span>
                View pair estimate <ArrowDownRight size={14} />
                <strong>
                  {formatUsd(selectedPairing.economics.blendedCost)} / 1M tokens
                  <small>
                    {costComparison(selectedPairing.economics.savingsPct)}
                  </small>
                </strong>
              </a>
            )}
          </div>
          <PairBridge
            preferenceSaved={rememberedOversight === oversight}
            orchestrator={activeOrchestrator}
            oversight={oversight}
            onOversight={chooseOversight}
            reaction={feedback?.kind ?? null}
            soloCost={soloBreakdown.effectivePerM}
            selectedPairing={selectedPairing}
            onAdjust={() => setCostTuneOpen(true)}
            onShare={() => setShareModalOpen(true)}
            onChangeShare={(orchestratorShare) =>
              setAssumptions((prev) => ({ ...prev, orchestratorShare }))
            }
            assumptions={assumptions}
          />
        </div>

        <RunTools
          pair={selectedPairing}
          oversight={oversight}
          onReceipt={() => reactBots('check')}
        />
        <QuietFooter
          assumptions={assumptions}
          selectedHarness={selectedHarness}
          hasLocalState={hasLocalState}
          onOpenTuneCost={() => setCostTuneOpen(true)}
          onOpenRatesFormula={() => setRatesModalOpen(true)}
          onResetLocalState={handleResetLocalState}
        />
      </main>

      <PairingInspectorDrawer
        open={inspectedPairing !== null}
        item={inspectedPairing}
        oversight={oversight}
        assumptions={assumptions}
        votedSkillKeys={votedSkills}
        onClose={() => setInspectedPairingId(null)}
        onToggleSkillVote={handleToggleSkillVote}
        onAddCustomSkill={handleAddCustomSkill}
        onOpenSubmitDrawer={() => setSubmitDrawerOpen(true)}
        onOpenTuneCost={() => setCostTuneOpen(true)}
        onRemoveLocalPairing={handleRemoveLocalPairing}
      />

      <CostTuneModal
        open={costTuneOpen}
        selectedPairing={selectedPairing}
        oversight={oversight}
        reaction={feedback?.kind ?? null}
        onClose={() => setCostTuneOpen(false)}
        orchestrator={activeOrchestrator}
        soloCost={soloBreakdown.effectivePerM}
        pairings={enrichedPairings}
        assumptions={assumptions}
        selectedHarness={selectedHarness}
        onChangeAssumptions={(next) => {
          setAssumptions(next);
          reactBots('handoff');
        }}
        onChangeHarness={setSelectedHarness}
        onSelectPairing={(id) => {
          setSelectedPairingId(id);
          setInspectedPairingId(id);
        }}
      />

      <RatesFormulaModal
        open={ratesModalOpen}
        onClose={() => setRatesModalOpen(false)}
      />

      <ShareCardModal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        orchestrator={activeOrchestrator}
        soloCost={soloBreakdown.effectivePerM}
        selectedPairing={selectedPairing}
        shareUrl={shareUrl}
        oversight={oversight}
        onExport={() => reactBots('check')}
        topPairings={shareCardTopPairings}
        assumptions={assumptions}
      />

      <SubmitDrawer
        open={submitDrawerOpen}
        defaultOrchestratorId={activeOrchestrator.id}
        onClose={() => setSubmitDrawerOpen(false)}
        onAddLocalPairing={handleAddLocalPairing}
      />
    </div>
  );
}

export default App;
