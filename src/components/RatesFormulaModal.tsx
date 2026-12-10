import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown, Search, X } from 'lucide-react';
import { MODELS } from '../data/models';
import {
  ARTIFICIAL_ANALYSIS_LINK,
  PROVIDER_PRICING_LINKS,
} from '../data/links';
import { formatRateExact } from '../lib/economics';
import { ProviderLogo } from './ProviderLogo';

export function RatesFormulaModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open && !dialog.current?.open) {
      setQuery('');
      dialog.current?.showModal();
    } else if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);
  const models = MODELS.filter((m) =>
    (m.name + ' ' + m.provider)
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <dialog
      className="editorial-dialog rate-book"
      ref={dialog}
      onClose={onClose}
      aria-labelledby="rates-formula-title"
      onClick={(e) => {
        if (e.target === dialog.current) {
          const b = dialog.current.getBoundingClientRect();
          if (
            e.clientX < b.left ||
            e.clientX > b.right ||
            e.clientY < b.top ||
            e.clientY > b.bottom
          )
            onClose();
        }
      }}
    >
      <header className="studio-heading">
        <div>
          <h2 id="rates-formula-title">Rate sheet</h2>
          <p>USD / 1M tokens · about 750,000 English words · December 9, 2026</p>
        </div>
        <button
          className="icon-control"
          onClick={onClose}
          aria-label="Close rate sheet"
        >
          <X size={18} />
        </button>
      </header>
      <div className="rate-scroll editorial-scroll">
        <div className="rate-search">
          <Search size={15} />
          <input
            ref={search}
            autoComplete="off"
            aria-label="Find a model or provider"
            placeholder="Find a model or provider"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              className="clear-search"
              aria-label="Clear search"
              onClick={() => {
                setQuery('');
                search.current?.focus();
              }}
            >
              <X size={14} />
            </button>
          )}
          <span aria-live="polite">
            {models.length} {models.length === 1 ? 'model' : 'models'}
          </span>
        </div>
        <table className="price-table">
          <caption className="sr-only">
            Base API prices in USD per million tokens. Cached means a cache
            read.
          </caption>
          <thead>
            <tr>
              <th scope="col">Model</th>
              <th scope="col">Input</th>
              <th scope="col">Cached</th>
              <th scope="col">Output</th>
            </tr>
          </thead>
          <tbody>
            {models.map((m) => (
              <tr key={m.id}>
                <th scope="row">
                  <a
                    href={PROVIDER_PRICING_LINKS[m.provider].url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ProviderLogo provider={m.provider} size={17} />
                    <span>
                      {m.name}
                      <small>
                        {m.provider} · {m.recommendedEffort} suggested effort
                      </small>
                    </span>
                    <ArrowUpRight size={12} />
                  </a>
                </th>
                {[
                  m.rates.inputPerM,
                  m.rates.cachedInputPerM,
                  m.rates.outputPerM,
                ].map((rate, i) => (
                  <td data-label={['Input', 'Cached', 'Output'][i]} key={i}>
                    {formatRateExact(rate)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!models.length && (
          <p className="rate-empty">No models match this search.</p>
        )}
        <details className="rate-notes">
          <summary>
            Pricing conditions <ChevronDown size={14} />
          </summary>
          <p>
            Estimates use the base text tier and USD reference rates. Long
            prompts, cache writes or storage, retries, tools, and extra
            reasoning tokens can change the bill.
          </p>
          <ul>
            {MODELS.filter((m) => m.footnote || m.offPeakRates).map((m) => (
              <li key={m.id}>
                <strong>{m.name}. </strong>
                {m.footnote}
                {m.offPeakRates && (
                  <>
                    {' '}
                    Off-peak rates are{' '}
                    {formatRateExact(m.offPeakRates.inputPerM)} input,{' '}
                    {formatRateExact(m.offPeakRates.cachedInputPerM)} cached and{' '}
                    {formatRateExact(m.offPeakRates.outputPerM)} output. Choose
                    the tier under Adjust workload.
                  </>
                )}
              </li>
            ))}
          </ul>
        </details>
        <details className="rate-notes">
          <summary>
            How the estimate works <ChevronDown size={14} />
          </summary>
          <p>
            We hold total tokens constant, apply the same reading and writing
            mix to each model, then split those tokens between the two. Effort
            is a suggested starting point. The calculator does not predict how
            many tokens a task will need.
          </p>
          <code>
            Model cost = input share × blended input rate + output share ×
            output rate
          </code>
          <code>
            Pair cost = main share × main cost + helper share × helper cost
          </code>
          <p>
            The blended input rate weights ordinary input and cache reads by the
            cache-hit setting. Speed figures describe output tokens per second.
            End-to-end time also depends on prompt length, queueing and tool
            calls.{' '}
            <a
              href={ARTIFICIAL_ANALYSIS_LINK.url}
              target="_blank"
              rel="noreferrer"
            >
              Benchmark reference ↗
            </a>
          </p>
        </details>
      </div>
    </dialog>
  );
}
