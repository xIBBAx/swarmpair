import { useState } from 'preact/hooks';
import { ArrowUpRight, Search } from 'lucide-preact';
import { MODELS } from '../data/models';
import { PROVIDER_PRICING_LINKS, ARTIFICIAL_ANALYSIS_LINK } from '../data/links';
import { formatRateExact, resolveModelRates, WORKLOAD_PROFILES } from '../lib/economics';
import type { WorkloadAssumptions } from '../types/swarmpair';
import { Modal } from './Controls';
import { ProviderLogo } from './ProviderLogo';

export function RatesModal({
  assumptions: a,
  onClose,
}: {
  assumptions: WorkloadAssumptions;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const models = MODELS.filter((m) =>
    (m.name + ' ' + m.provider).toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <Modal id="rates" title="Rate sheet" onClose={onClose}>
      <p className="sheet-intro">
        Reference prices on December 9, 2026. USD per million text tokens, roughly 750,000 English words.
      </p>
      <label className="rate-search">
        <Search size={15} strokeWidth={1.6} />
        <input
          id="rate-search"
          name="rateSearch"
          type="search"
          aria-label="Find a model or provider"
          placeholder="Find a model or provider"
          value={query}
          onInput={(e) => setQuery(e.currentTarget.value)}
        />
      </label>
      <table className="rates-table">
        <thead>
          <tr>
            <th>Model</th>
            <th>Read</th>
            <th>Cached</th>
            <th>Write</th>
          </tr>
        </thead>
        <tbody>
          {models.map((m) => {
            const { rates: r } = resolveModelRates(m, a.deepseekTier);
            return (
              <tr key={m.id}>
                <th scope="row">
                  <a
                    href={PROVIDER_PRICING_LINKS[m.provider].url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ProviderLogo provider={m.provider} size={16} />
                    <span>{m.name}</span>
                    <ArrowUpRight size={11} strokeWidth={1.6} />
                  </a>
                </th>
                <td>{formatRateExact(r.inputPerM)}</td>
                <td>{formatRateExact(r.cachedInputPerM)}</td>
                <td>{formatRateExact(r.outputPerM)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!models.length && <p className="notice">No matching models.</p>}
      <details className="method">
        <summary>How the estimate works</summary>
        <p>
          Solo and paired estimates use the same total text budget. Reading and writing are weighted{' '}
          {WORKLOAD_PROFILES[a.profile].ratioLabel}. Of the input, {Math.round(a.cacheHitRate * 100)}% is
          priced at its cached rate. The pair splits that budget between the two models.
        </p>
        <p>
          The 10-page example assumes 7,500 English words read and written across all passes. Language,
          repeated context and output length change actual usage. DeepSeek uses the selected{' '}
          {a.deepseekTier} tier. Cache creation and tool calls can add charges. Provider links give rate
          conditions and promotions.
        </p>
        <p>
          Speed labels use the published throughput figures in this reference snapshot.{' '}
          <a href={ARTIFICIAL_ANALYSIS_LINK.url} target="_blank" rel="noopener noreferrer">
            Artificial Analysis benchmarks
          </a>
        </p>
      </details>
    </Modal>
  );
}
