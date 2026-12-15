import { useEffect, useState } from 'preact/hooks';
import '../styles/benchmarks.css';

type Arm = { arm: 'solo' | 'pair' | 'swarm'; scheduled: number; completed: number; fixtureChecksPassed: number; failures: number };
type Report = { schemaVersion: 1; evidence: 'mock'; suite: 'builtin-smoke-v1'; runId: string; manifestHash: string; actualApiUsd: 0; arms: Arm[] };
const names = { solo: 'Single agent', pair: 'Agent pair', swarm: 'Parallel swarm' };
function isReport(value: unknown): value is Report {
  if (!value || typeof value !== 'object') return false;
  const r = value as Partial<Report>;
  if (r.schemaVersion !== 1 || r.evidence !== 'mock' || r.suite !== 'builtin-smoke-v1' || r.actualApiUsd !== 0 || typeof r.runId !== 'string' || !/^mock-[0-9a-f-]+$/.test(r.runId) || typeof r.manifestHash !== 'string' || !/^[0-9a-f]{64}$/.test(r.manifestHash) || !Array.isArray(r.arms) || !r.arms.length) return false;
  const counts = (a: Arm) => [a.scheduled, a.completed, a.fixtureChecksPassed, a.failures].every(n => Number.isSafeInteger(n) && n >= 0);
  return new Set(r.arms.map(a => a?.arm)).size === r.arms.length &&
    r.arms.every(a => !!a && Object.hasOwn(names, a.arm) && counts(a) && a.completed <= a.scheduled && a.fixtureChecksPassed <= a.completed && a.fixtureChecksPassed + a.failures === a.scheduled);
}

export function BenchmarkEvidence() {
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState<'all' | Arm['arm']>('all');
  useEffect(() => {
    const controller = new AbortController();
    fetch(import.meta.env.BASE_URL + 'benchmarks/offline-smoke.json', { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw Error('Report unavailable');
        return response.json() as Promise<unknown>;
      })
      .then(value => { if (!isReport(value)) throw Error('Invalid offline report'); setReport(value); })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, []);
  return (
    <section className="site-width benchmark-evidence" id="benchmarks" aria-labelledby="benchmark-title">
      <div className="benchmark-intro">
        <div>
          <p className="benchmark-kicker">Benchmark evidence</p>
          <h2 id="benchmark-title">Measure the workflow, not the promise.</h2>
          <p>Compare agent strategies under matched budgets. Real model trials have not been published yet.</p>
        </div>
        <a href="https://github.com/xIBBAx/swarmpair">Benchmark methodology</a>
      </div>
      <div className="benchmark-notice">
        <strong>Offline verification only</strong>
        <p>Scripted mock agents exercise the runner and independent fixture checks. These are not AI model benchmarks, pass rates, token measurements or cost forecasts.</p>
      </div>
      <div className="benchmark-controls">
        <label for="benchmark-strategy">Strategy</label>
        <select id="benchmark-strategy" name="benchmark-strategy" value={filter} onChange={e => setFilter(e.currentTarget.value as typeof filter)}>
          <option value="all">All strategies</option>
          <option value="solo">Single agent</option>
          <option value="pair">Agent pair</option>
          <option value="swarm">Parallel swarm</option>
        </select>
      </div>
      {report ? (
        <>
          <div className="benchmark-cards">
            {report.arms.filter(a => filter === 'all' || a.arm === filter).map(a => (
              <article className="benchmark-card" key={a.arm}>
                <h3>{names[a.arm]}</h3>
                <p className="benchmark-count">{a.fixtureChecksPassed}<span> / {a.scheduled}</span></p>
                <p>Fixture workflows passed</p>
                <p>{a.failures} non-passing · {a.completed} graded</p>
              </article>
            ))}
          </div>
          <p className="benchmark-provenance">Suite: {report.suite} · API spend: $0 · <a href={import.meta.env.BASE_URL + 'benchmarks/offline-smoke.json'} download>Download offline report</a></p>
        </>
      ) : <p role="status">{error ? 'Offline verification report unavailable. No model results are shown.' : 'Loading offline verification report…'}</p>}
      <div className="benchmark-real"><strong>Measured model comparisons</strong><p>No verified real-model results yet. Model pass rates, tokens, prices and speed remain pending.</p></div>
    </section>
  );
}
