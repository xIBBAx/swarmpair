import { useEffect, useMemo, useState } from 'preact/hooks';
import { DEFAULT_ORCHESTRATOR_ID, MODEL_BY_ID } from './data/models';
import { pairsFor, fitFor, forSpecialty, resolvePair, type Specialty } from './data/pairings';
import { type Oversight } from './data/workbench';
import { calculatePairingEconomics, DEFAULT_ASSUMPTIONS } from './lib/economics';
import {
  clearLocalChoices,
  keys,
  readCustom,
  readReview,
  readMarks,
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
import { BenchmarkEvidence } from './components/BenchmarkEvidence';
import type { ActiveSheet, EnrichedPairing, PairingEntry } from './types/swarmpair';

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
    () => shared?.pair.id ?? pairsFor(MODEL_BY_ID[mainId]!)[0]!.id,
  );
  const [a, setWork] = useState(shared?.assumptions ?? DEFAULT_ASSUMPTIONS);
  const [remembered, setRemembered] = useState(() => readReview());
  const [oversight, setReview] = useState<Oversight>(
    () => shared?.oversight ?? remembered ?? 'balanced',
  );
  const [votes, setVotes] = useState(() => readMarks(keys.votes));
  const [oldSaves, setOldSaves] = useState(() => readMarks(keys.saves));
  const [job, setJob] = useState<Specialty>(shared?.job ?? 'All Specialties');
  const [custom, setCustom] = useState(() => readCustom());
  const [harness, setHarness] = useState('All');
  const [sort, setSort] = useState<SortMode>('fit');
  const [sheet, setSheet] = useState<ActiveSheet>({ kind: 'none' });
  const [Sheets, setSheets] = useState<typeof import('./components/ModalSheets').ModalSheets>();
  const [sheetError, setSheetError] = useState(false);
  function openSheet(next: ActiveSheet) {
    setSheet(next);
    setSheetError(false);
    if (!Sheets)
      void import('./components/ModalSheets').then(
        (module) => setSheets(() => module.ModalSheets),
        () => setSheetError(true),
      );
  }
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
      if (!event.key || event.key === keys.saves) setOldSaves(readMarks(keys.saves));
      if (!event.key || event.key === keys.votes) setVotes(readMarks(keys.votes));
      if (!event.key || event.key === keys.custom || event.key === keys.previous)
        setCustom(readCustom());
      if (!event.key || event.key === keys.review) setRemembered(readReview());
    };
    window.addEventListener('storage', synchronize);
    return () => window.removeEventListener('storage', synchronize);
  }, []);
  const main = MODEL_BY_ID[mainId]!;
  const allPairs = useMemo(() => {
    const entries = pairsFor(main);
    if (shared?.pair.orchestratorId === main.id && !entries.some((e) => e.id === shared.pair.id))
      entries.push(shared.pair);
    for (const id of Object.keys(oldSaves)) {
      if (!id.startsWith(main.id + '__') || entries.some((e) => e.id === id)) continue;
      const saved = resolvePair(id);
      if (saved) entries.push(saved);
    }
    const list: EnrichedPairing[] = [];
    for (const entry of [...entries, ...custom.filter((e) => e.orchestratorId === main.id)]) {
      const helper = entry.customSubAgent ?? MODEL_BY_ID[entry.subAgentId];
      if (!helper) continue;
      list.push({
        pairing: entry,
        orchestrator: main,
        subAgent: helper,
        fit: fitFor(main, helper, entry),
        economics: calculatePairingEconomics(main, helper, a),
      });
    }
    return list;
  }, [main, custom, shared, a, oldSaves]);
  const pairs = useMemo(() => {
    const list = allPairs
      .filter(
        (p) =>
          (job === 'All Specialties' || p.fit.jobs.includes(job)) &&
          (harness === 'All' || p.pairing.harnesses.includes(harness)),
      )
      .map((p) => forSpecialty(p, job));
    if (sort === 'cost')
      list.sort(
        (x, y) => (x.economics?.blendedCost ?? Infinity) - (y.economics?.blendedCost ?? Infinity),
      );
    else if (sort === 'voted')
      list.sort((x, y) => Number(!!votes[y.pairing.id]) - Number(!!votes[x.pairing.id]));
    else {
      const priority = (p: EnrichedPairing) =>
        job !== 'All Specialties' && p.orchestrator.id === p.subAgent.id ? 3 : p.fit.rank;
      list.sort((x, y) => priority(x) - priority(y));
    }
    return list;
  }, [allPairs, job, harness, sort, votes]);
  const pair = pairs.find((p) => p.pairing.id === selection) ?? pairs[0] ?? null;
  function chooseReview(o: Oversight) {
    setReview(o);
    setRemembered(o);
    writeReview(o);
  }
  function vote(id: string) {
    setVotes((prev) => {
      const stored = readMarks(keys.votes, prev);
      const next = { ...stored, [id]: !stored[id] };
      write(keys.votes, next);
      return next;
    });
    setTick((n) => n + 1);
  }
  function resetChoices() {
    clearLocalChoices();
    setCustom([]);
    setVotes({});
    setOldSaves({});
    setRemembered(null);
    setReview('balanced');
  }
  function addCustom(entry: PairingEntry) {
    const next = [...readCustom(custom), entry];
    setCustom(next);
    write(keys.custom, next);
    setHarness('All');
    setJob('All Specialties');
    select(entry.id);
    setSheet({ kind: 'none' });
    requestAnimationFrame(() =>
      document.getElementById('estimate')?.scrollIntoView({ block: 'nearest' }),
    );
  }
  const openExport = () => openSheet({ kind: 'share' });
  const openPoll = () => openSheet({ kind: 'share', mode: 'poll' });
  const openRates = () => openSheet({ kind: 'rates' });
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
        <Header onSheet={openSheet} canExport={!!pair} />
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
              selected={mainId}
              onSelect={(id) => {
                setMain(id);
                select(pairsFor(MODEL_BY_ID[id]!)[0]!.id);
                setJob('All Specialties');
                setHarness('All');
              }}
            />
            {returnToWalkthrough('main')}
            <div className="work-grid">
              <HelperList
                main={main}
                job={job}
                onJob={(next) => {
                  setJob(next);
                  select('');
                }}
                saved={oldSaves}
                pairs={pairs}
                selected={pair?.pairing.id}
                votes={votes}
                onSelect={select}
                onVote={vote}
                onCustom={() => openSheet({ kind: 'custom-helper' })}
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
                job={job}
              />
              {returnToWalkthrough('estimate')}
            </div>
          </div>
          <RunYourPair
            pair={pair}
            oversight={oversight}
            onPoll={openPoll}
            mainShare={a.orchestratorShare}
            exampleGoal={tour.step === 'run' ? guidedHandoff?.goal : undefined}
            guided={tour.step === 'run'}
          />
          {returnToWalkthrough('run')}
          {!tour.step && <BenchmarkEvidence />}
        </main>
        <QuietFooter
          local={
            custom.length > 0 ||
            Object.values(votes).some(Boolean) ||
            Object.values(oldSaves).some(Boolean) ||
            remembered !== null
          }
          onReset={resetChoices}
          onRates={openRates}
        />
      </div>
      {sheetError && (
        <p role="alert">
          This panel could not load. <Button onClick={() => openSheet(sheet)}>Retry</Button>
        </p>
      )}
      {Sheets && (
        <Sheets
          sheet={sheet}
          pair={pair}
          main={main}
          shortlist={allPairs}
          assumptions={a}
          oversight={oversight}
          onClose={() => setSheet({ kind: 'none' })}
          onCreate={addCustom}
          onReceipt={() => setTick((n) => n + 1)}
        />
      )}
    </div>
  );
}
