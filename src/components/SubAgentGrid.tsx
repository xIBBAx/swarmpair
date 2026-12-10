import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Bookmark,
  Plus,
  Activity,
} from 'lucide-react';
import type { EnrichedPairing, ModelSpec } from '../types/swarmpair';
import { fitsLens, type WorkLens } from '../data/workbench';
import { TokenUnit } from './TokenUnit';
import { MysteryBot } from './BotConsole';
import { costComparison, TOKEN_EXPLANATION, formatUsd } from '../lib/economics';
import { ProviderLogo } from './ProviderLogo';

interface SubAgentGridProps {
  view: 'list' | 'table';
  lens: WorkLens;
  orchestrator: ModelSpec;
  pairings: EnrichedPairing[];
  selectedPairingId: string | null;
  selectedHarness: string;
  onSelectPairing: (id: string) => void;
  onToggleVote: (id: string) => void;
  onInspectPairing: (id: string) => void;
  onOpenSubmitDrawer: () => void;
  onResetHarnessFilter: () => void;
}

export function SubAgentGrid({
  view,
  lens,
  orchestrator,
  pairings,
  selectedPairingId,
  selectedHarness,
  onSelectPairing,
  onToggleVote,
  onInspectPairing,
  onOpenSubmitDrawer,
  onResetHarnessFilter,
}: SubAgentGridProps) {
  return (
    <section aria-label={`Helper AI pairings for ${orchestrator.name}`}>
      {pairings.length === 0 && (
        <div className="empty-helpers">
          <MysteryBot />
          <p>
            No helpers listed for {orchestrator.name} with {selectedHarness}.
          </p>
          <button
            className="action outline-action"
            onClick={onResetHarnessFilter}
          >
            Show all tools
          </button>
        </div>
      )}
      {view === 'table' && pairings.length > 0 ? (
        <div className="comparison-scroll">
          <table className="helper-table">
            <caption className="sr-only">
              Compare helpers for {orchestrator.name}. Paired prices are in
              dollars per million tokens.
            </caption>
            <thead>
              <tr>
                <th scope="col">Helper</th>
                <th scope="col">Effort</th>
                <th scope="col">Tokens/s</th>
                <th scope="col" title={TOKEN_EXPLANATION}>
                  Paired / 1M tokens<small>vs. main alone</small>
                </th>
                <th scope="col">
                  <span className="sr-only">Setup</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {pairings.map((item) => {
                const active = item.pairing.id === selectedPairingId;
                return (
                  <tr
                    key={item.pairing.id}
                    data-selected={active}
                    data-lens-fit={fitsLens(item.subAgent.id, lens)}
                  >
                    <th scope="row">
                      <button
                        aria-pressed={active}
                        aria-label={`Compare ${item.subAgent.name}`}
                        onClick={() => onSelectPairing(item.pairing.id)}
                      >
                        <ProviderLogo
                          provider={item.subAgent.provider}
                          size={16}
                        />
                        <span>
                          {item.subAgent.name}
                          <small>
                            {fitsLens(item.subAgent.id, lens)
                              ? lens + ' fit'
                              : item.subAgent.provider}
                          </small>
                        </span>
                      </button>
                    </th>
                    <td>
                      {item.pairing.recommendedHelperEffort ??
                        item.subAgent.recommendedEffort}
                    </td>
                    <td>{item.subAgent.avgTokPerSec ?? '—'}</td>
                    <td>
                      {formatUsd(item.economics.blendedCost)}
                      <small>{costComparison(item.economics.savingsPct)}</small>
                    </td>
                    <td>
                      <button
                        className="table-inspect"
                        onClick={() => onInspectPairing(item.pairing.id)}
                        aria-label={`Details and setup for ${item.subAgent.name}`}
                      >
                        <ArrowUpRight size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="helper-grid">
          {pairings.map((item) => {
            const { pairing, subAgent, economics } = item;
            const selected = pairing.id === selectedPairingId;
            const effort =
              pairing.recommendedHelperEffort ?? subAgent.recommendedEffort;
            return (
              <article
                className="helper-card"
                key={pairing.id}
                data-selected={selected}
                data-lens-fit={fitsLens(subAgent.id, lens)}
              >
                <button
                  className="card-select"
                  onClick={() => onSelectPairing(pairing.id)}
                  aria-pressed={selected}
                  aria-label={`Compare ${subAgent.name}`}
                />
                <div className="helper-top">
                  <span className="provider-tile">
                    <ProviderLogo provider={subAgent.provider} size={23} />
                  </span>
                  <div className="helper-id">
                    <span className="helper-provider">{subAgent.provider}</span>
                    <h3>{subAgent.name}</h3>
                  </div>
                  {selected && (
                    <Check
                      className="record-check"
                      size={14}
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                  )}
                </div>
                <p className="helper-role">
                  {pairing.primaryRole}{' '}
                  {fitsLens(subAgent.id, lens) && (
                    <span className="lens-fit">{lens} fit</span>
                  )}
                </p>
                <div className="helper-facts">
                  <div className="helper-meta">
                    <span title={subAgent.speedTier}>
                      <Activity size={13} />
                      {subAgent.avgTokPerSec
                        ? `${subAgent.avgTokPerSec} tok/s`
                        : subAgent.speedTier}
                    </span>
                    <span title={pairing.effortGuidance ?? subAgent.effortNote}>
                      Effort <strong>{effort}</strong>
                    </span>
                  </div>
                  <details className="trait-disclosure">
                    <summary>
                      Trade-offs <ChevronDown size={12} />
                    </summary>
                    <dl>
                      <dt>Strength</dt>
                      <dd>{item.topUnderrated.label}</dd>
                      <dt>Watch for</dt>
                      <dd>{item.topOverrated.label}</dd>
                    </dl>
                  </details>
                </div>
                <div className="card-price">
                  <strong>{formatUsd(economics.blendedCost)}</strong>
                  <span>
                    paired <TokenUnit />
                  </span>
                  <small className="price-anchor">
                    {costComparison(economics.savingsPct)}
                  </small>
                </div>
                <div className="helper-footer">
                  <button
                    className="vote"
                    aria-label={`${item.userVoted ? 'Unsave' : 'Save'} ${subAgent.name}`}
                    aria-pressed={item.userVoted}
                    onClick={() => {
                      onSelectPairing(pairing.id);
                      onToggleVote(pairing.id);
                    }}
                  >
                    {item.userVoted ? (
                      <Check size={14} />
                    ) : (
                      <Bookmark size={13} />
                    )}{' '}
                    {item.userVoted ? 'Saved' : 'Save'}
                  </button>
                  <button
                    className="setup-link"
                    onClick={() => onInspectPairing(pairing.id)}
                  >
                    Details &amp; setup <ArrowUpRight size={14} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <button className="suggest-helper" onClick={onOpenSubmitDrawer}>
        <MysteryBot />
        <Plus size={14} /> Suggest a helper for {orchestrator.shortName}
      </button>
    </section>
  );
}
