import { useEffect, useMemo, useState } from 'preact/hooks';
import { DEFAULT_ORCHESTRATOR_ID, MODEL_BY_ID } from './data/models';
import { SEEDED_PAIRINGS } from './data/pairings';
import { type Oversight } from './data/workbench';
import { calculatePairingEconomics, DEFAULT_ASSUMPTIONS } from './lib/economics';
import {
  clearLocalChoices,
  keys,
  readCustom,
  readReview,
  readSaves,
  write,
  writeReview,
} from './lib/localState';
import { readPairLink } from './lib/pairLink';
import { RunYourPair } from './components/RunYourPair';
import { QuietFooter } from './components/QuietFooter';
import { Header } from './components/Header';
import { useWalkthrough, type WalkthroughStep, type WalkthroughView } from './lib/walkthrough';
import { Button } from './components/Controls';
import { HeroStage, type GuidedExample } from './components/HeroStage';
import { OrchestratorTabs } from './components/OrchestratorTabs';
import { HelperList, type SortMode } from './components/HelperList';
import { PairEstimate } from './components/PairEstimate';
import { CustomHelperModal } from './components/CustomHelperModal';
import { RatesModal } from './components/RatesModal';
import { ShareCardModal } from './components/ShareCardModal';
import type {
  ActiveSheet,
  EnrichedPairing,
  ModelSpec,
  PairingEntry,
  WorkloadAssumptions,
} from './types/swarmpair';

export default function App({
  initialView,
  initialTourFailure,
}: {
  initialView?: WalkthroughView;
  initialTourFailure?: boolean;
}) {
  const tour = useWalkthrough(initialView, initialTourFailure);
  const Walkthrough = tour.View;
  const [guidedHandoff, setGuidedHandoff] = useState<GuidedExample | null>(null);
  const [shared] = useState(() => readPairLink(location.search));
  const [mainId, setMain] = useState(shared?.pair.orchestratorId ?? DEFAULT_ORCHESTRATOR_ID);
  const [selection, select] = useState(
    shared?.pair.id ?? SEEDED_PAIRINGS.find((entry) => entry.orchestratorId === mainId)!.id,
  );
  const [a, setWork] = useState(shared?.assumptions ?? DEFAULT_ASSUMPTIONS);
  const [remembered, setRemembered] = useState(() => readReview());
  const [oversight, setReview] = useState<Oversight>(
    () => shared?.oversight ?? remembered ?? 'balanced',
  );
  const [saves, setSaves] = useState(() => readSaves());
  const [custom, setCustom] = useState(() => readCustom());
  const [harness, setHarness] = useState('All');
  const [sort, setSort] = useState<SortMode>('editorial');
  const [sheet, setSheet] = useState<ActiveSheet>({ kind: 'none' });
  const [tick, setTick] = useState(0);
  const [receipt, setReceipt] = useState(false);
  useEffect(() => {
    if (!tick) return;
    setReceipt(true);
    const id = setTimeout(() => setReceipt(false), 650);
    return () => clearTimeout(id);
  }, [tick]);
  useEffect(() => {
    const synchronize = (event: StorageEvent) => {
      if (!event.key || event.key === keys.saves) setSaves(readSaves());
      if (!event.key || event.key === keys.custom || event.key === keys.previous)
        setCustom(readCustom());
      if (!event.key || event.key === keys.review) setRemembered(readReview());
    };
    window.addEventListener('storage', synchronize);
    return () => window.removeEventListener('storage', synchronize);
  }, []);
  const main = MODEL_BY_ID[mainId]!;
  const pairs = useMemo(() => {
    const list: EnrichedPairing[] = [];
    for (const entry of [...SEEDED_PAIRINGS, ...custom]) {
      if (entry.orchestratorId !== mainId || (harness !== 'All' && !entry.harnesses.includes(harness)))
        continue;
      const helper = entry.customSubAgent ?? MODEL_BY_ID[entry.subAgentId];
      if (!helper) continue;
      list.push({
        pairing: entry,
        orchestrator: main,
        subAgent: helper,
        economics: calculatePairingEconomics(main, helper, a),
      });
    }
    if (sort === 'speed')
      list.sort((x, y) => (y.subAgent.avgTokPerSec ?? -1) - (x.subAgent.avgTokPerSec ?? -1));
    if (sort === 'cost') list.sort((x, y) => x.economics.blendedCost - y.economics.blendedCost);
    if (sort === 'saved')
      list.sort((x, y) => Number(Boolean(saves[y.pairing.id])) - Number(Boolean(saves[x.pairing.id])));
    return list;
  }, [main, mainId, custom, harness, sort, saves, a]);
  const pair = pairs.find((p) => p.pairing.id === selection) ?? pairs[0] ?? null;
  function chooseReview(o: Oversight) {
    setReview(o);
    setRemembered(o);
    writeReview(o);
  }
  function save(id: string) {
    setSaves((prev) => {
      const stored = readSaves(prev);
      const next = { ...stored, [id]: !stored[id] };
      write(keys.saves, next);
      return next;
    });
    setTick((n) => n + 1);
  }
  function resetChoices() {
    clearLocalChoices();
    setCustom([]);
    setSaves({});
    setRemembered(null);
    setReview('balanced');
  }
  function addCustom(entry: PairingEntry) {
    const next = [...readCustom(custom), entry];
    setCustom(next);
    write(keys.custom, next);
    setHarness('All');
    select(entry.id);
    setSheet({ kind: 'none' });
    requestAnimationFrame(() =>
      document.getElementById('estimate')?.scrollIntoView({ block: 'nearest' }),
    );
  }
  const openExport = () => setSheet({ kind: 'share' });
  const openRates = () => setSheet({ kind: 'rates' });
  function returnToWalkthrough(after: WalkthroughStep) {
    return (
      tour.step === after && (
        <Button
          className="walk-key walk-return button primary"
          onClick={() => document.getElementById('walk-title')?.focus({ preventScroll: true })}
        >
          Back to walkthrough
        </Button>
      )
    );
  }
  return (
    <div
      className={tour.step ? 'guided-view' : undefined}
      data-chapter={tour.step ?? undefined}
      data-walk-direction={tour.step ? tour.direction : undefined}
      data-native-motion={
        tour.step && typeof document.startViewTransition === 'function' ? true : undefined
      }
      role={tour.step ? 'region' : undefined}
      aria-label={tour.step ? 'Site walkthrough' : undefined}
    >
      {tour.step && Walkthrough && (
        <Walkthrough
          step={tour.step}
          handoff={guidedHandoff?.stage ?? null}
          onStep={tour.goTo}
          onEnd={() => tour.end()}
          onHome={() => tour.end(true)}
          pair={pair}
          main={main}
          assumptions={a}
          oversight={oversight}
        />
      )}
      <div className="workbench-page">
        <Header onSheet={setSheet} canExport={!!pair} />
        <main>
          <HeroStage
            key={pair?.pairing.id ?? mainId}
            main={main}
            pair={pair}
            share={Math.round(a.orchestratorShare * 100)}
            oversight={oversight}
            onOversight={chooseReview}
            onWalkthrough={tour.open}
            tourLoadFailed={tour.loadFailed}
            tourStep={tour.step}
            onGuidedHandoff={setGuidedHandoff}
          />
          {returnToWalkthrough('handoff')}
          <div className="site-width workbench" id="workbench">
            <OrchestratorTabs
              guided={tour.step === 'main'}
              selected={mainId}
              onSelect={(id) => {
                setMain(id);
                select(SEEDED_PAIRINGS.find((entry) => entry.orchestratorId === id)!.id);
              }}
              assumptions={a}
            />
            {returnToWalkthrough('main')}
            <div className="work-grid">
              <HelperList
                guided={tour.step === 'helper'}
                pairs={pairs}
                selected={pair?.pairing.id}
                saves={saves}
                onSelect={select}
                onSave={save}
                onCustom={() => setSheet({ kind: 'custom-helper' })}
                oversight={oversight}
                harness={harness}
                onHarness={setHarness}
                sort={sort}
                onSort={setSort}
              />
              {returnToWalkthrough('helper')}
              <PairEstimate
                pair={pair}
                assumptions={a}
                onWork={setWork}
                oversight={oversight}
                onReview={chooseReview}
                onExport={openExport}
                onRates={openRates}
                receipt={receipt}
              />
              {returnToWalkthrough('estimate')}
            </div>
          </div>
          <RunYourPair
            pair={pair}
            oversight={oversight}
            mainShare={a.orchestratorShare}
            exampleGoal={tour.step === 'run' ? guidedHandoff?.goal : undefined}
            guided={tour.step === 'run'}
          />
          {returnToWalkthrough('run')}
        </main>
        <QuietFooter
          local={custom.length > 0 || Object.values(saves).some(Boolean) || remembered !== null}
          onReset={resetChoices}
          onRates={openRates}
        />
      </div>
      <ModalSheets
        sheet={sheet}
        pair={pair}
        main={main}
        shortlist={pairs}
        assumptions={a}
        oversight={oversight}
        onClose={() => setSheet({ kind: 'none' })}
        onCreate={addCustom}
        onReceipt={() => setTick((n) => n + 1)}
      />
    </div>
  );
}

interface SheetProps {
  sheet: ActiveSheet;
  pair: EnrichedPairing | null;
  main: ModelSpec;
  shortlist: EnrichedPairing[];
  assumptions: WorkloadAssumptions;
  oversight: Oversight;
  onClose: () => void;
  onCreate: (entry: PairingEntry) => void;
  onReceipt: () => void;
}
function ModalSheets({
  sheet,
  pair,
  main,
  shortlist,
  assumptions,
  oversight,
  onClose,
  onCreate,
  onReceipt,
}: SheetProps) {
  switch (sheet.kind) {
    case 'none':
      return null;
    case 'custom-helper':
      return <CustomHelperModal main={main} onCreate={onCreate} onClose={onClose} />;
    case 'rates':
      return <RatesModal assumptions={assumptions} onClose={onClose} />;
    case 'share':
      return pair ? (
        <ShareCardModal
          pair={pair}
          shortlist={shortlist}
          assumptions={assumptions}
          oversight={oversight}
          onClose={onClose}
          onReceipt={onReceipt}
        />
      ) : null;
    default: {
      const exhaustive: never = sheet;
      return exhaustive;
    }
  }
}
