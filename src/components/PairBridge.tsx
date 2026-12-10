import {
  ArrowUp,
  ArrowDownRight,
  ArrowUpRight,
  ChevronDown,
  SlidersHorizontal,
  Share2,
} from 'lucide-react';
import type {
  EnrichedPairing,
  ModelSpec,
  WorkloadAssumptions,
} from '../types/swarmpair';
import { TokenUnit } from './TokenUnit';
import { WordEstimate } from './WordEstimate';
import { BotConsole } from './BotConsole';
import { OVERSIGHT, type Oversight, type BotReaction } from '../data/workbench';
import { formatRateExact, formatUsd } from '../lib/economics';
import { PROVIDER_PRICING_LINKS } from '../data/links';
import { ProviderLogo } from './ProviderLogo';

interface PairBridgeProps {
  orchestrator: ModelSpec;
  oversight: Oversight;
  preferenceSaved: boolean;
  reaction: BotReaction;
  onOversight: (level: Oversight) => void;
  soloCost: number;
  selectedPairing: EnrichedPairing | null;
  assumptions: WorkloadAssumptions;
  onAdjust: () => void;
  onShare: () => void;
  onChangeShare: (share: number) => void;
}

function budgetTokens(cost: number) {
  return Intl.NumberFormat('en', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(10_000_000 / cost);
}

function ModelRow({
  model,
  share,
  role,
  effort,
}: {
  model: ModelSpec;
  share: number;
  role: string;
  effort: string;
}) {
  return (
    <div className="estimate-model">
      <span className="estimate-icon">
        <ProviderLogo
          provider={model.provider}
          size={19}
          colorOverride="currentColor"
        />
      </span>
      <div>
        <span className="estimate-role">
          {role} · {share}% of tokens
        </span>
        <p>{model.name}</p>
        <small>{effort} effort</small>
      </div>
    </div>
  );
}

export function PairBridge({
  orchestrator,
  oversight,
  preferenceSaved,
  reaction,
  onOversight,
  soloCost,
  selectedPairing,
  assumptions,
  onAdjust,
  onShare,
  onChangeShare,
}: PairBridgeProps) {
  const mainShare = Math.round(assumptions.orchestratorShare * 100);
  const economics = selectedPairing?.economics;
  const cheaper = (economics?.savingsPct ?? 0) >= 0;
  const scale = Math.max(soloCost, economics?.blendedCost ?? 0, 0.001);
  return (
    <aside
      className="estimate-panel"
      id="estimate"
      aria-labelledby="estimate-heading"
    >
      <div className="estimate-head">
        <h2 id="estimate-heading">Pair estimate</h2>
        <span className="pair-indicator">
          <i />
          {selectedPairing ? 'Pair selected' : 'Standby'}
        </span>
      </div>
      <BotConsole
        main={orchestrator}
        helper={selectedPairing?.subAgent}
        mainShare={mainShare}
        oversight={oversight}
        reaction={reaction}
      />
      <div className="estimate-body">
        {economics ? (
          <>
            <div className="estimate-totals">
              <span>Estimated paired cost</span>
              <p>
                <strong aria-live="polite" aria-atomic="true">
                  {formatUsd(economics.blendedCost)}
                </strong>
                <small>
                  <TokenUnit words />
                </small>
              </p>
            </div>
            <div className="cost-bars">
              <div>
                <span>
                  Main AI alone <b>{formatUsd(soloCost)}</b>
                </span>
                <i style={{ width: `${(100 * soloCost) / scale}%` }} />
              </div>
              <div>
                <span>
                  Paired <b>{formatUsd(economics.blendedCost)}</b>
                </span>
                <i
                  style={{ width: `${(100 * economics.blendedCost) / scale}%` }}
                />
              </div>
            </div>
            <div className="estimate-savings">
              <strong>
                {cheaper ? (
                  <ArrowDownRight size={14} />
                ) : (
                  <ArrowUpRight size={14} />
                )}
                {Math.round(Math.abs(economics.savingsPct)) === 0
                  ? 'About the same cost'
                  : Math.round(Math.abs(economics.savingsPct)) +
                    (cheaper ? '% less' : '% more')}
              </strong>
              <span>with this workload</span>
            </div>
            <div className="split-instrument">
              <label htmlFor="quick-split">
                Token split{' '}
                <span>
                  {mainShare}% main · {100 - mainShare}% helper
                </span>
              </label>
              <input
                id="quick-split"
                type="range"
                min="5"
                max="50"
                value={mainShare}
                aria-valuetext={`${mainShare}% main AI, ${100 - mainShare}% helper AI`}
                onChange={(event) =>
                  onChangeShare(Number(event.target.value) / 100)
                }
              />
            </div>
            <fieldset className="oversight-control">
              <legend>
                Human checkpoints{' '}
                {preferenceSaved && <small>Saved on this device</small>}
              </legend>
              <div>
                {(Object.keys(OVERSIGHT) as Oversight[]).map((level) => (
                  <button
                    key={level}
                    aria-pressed={level === oversight}
                    onClick={() => onOversight(level)}
                  >
                    {OVERSIGHT[level].label}
                  </button>
                ))}
              </div>
              <p aria-live="polite">{OVERSIGHT[oversight].description}</p>
            </fieldset>
            <div className="estimate-members">
              <ModelRow
                model={orchestrator}
                role="Main AI"
                share={mainShare}
                effort={orchestrator.recommendedEffort}
              />
              {selectedPairing && (
                <ModelRow
                  model={selectedPairing.subAgent}
                  role="Helper AI"
                  share={100 - mainShare}
                  effort={
                    selectedPairing.pairing.recommendedHelperEffort ??
                    selectedPairing.subAgent.recommendedEffort
                  }
                />
              )}
            </div>
            {soloCost > 0 && economics.blendedCost > 0 && (
              <details className="budget-note">
                <summary>
                  Price a word count &amp; see rates <ChevronDown size={12} />
                </summary>
                <WordEstimate economics={economics} />
                <p>
                  At this input and output mix, $10 pays for about{' '}
                  <strong>{budgetTokens(economics.blendedCost)} tokens</strong>{' '}
                  across the pair, or{' '}
                  <strong>{budgetTokens(soloCost)} tokens</strong> with the main
                  AI alone. These totals include text you send and text the
                  models generate.
                </p>
                <ul className="estimate-rate-list">
                  {selectedPairing &&
                    [orchestrator, selectedPairing.subAgent].map((model, i) => {
                      const rates =
                        i === 0
                          ? economics.orchestratorBreakdown.ratesUsed
                          : economics.subAgentBreakdown.ratesUsed;
                      return (
                        <li key={i}>
                          <strong>
                            {model.isCustom ? (
                              model.name
                            ) : (
                              <a
                                href={
                                  PROVIDER_PRICING_LINKS[model.provider].url
                                }
                                target="_blank"
                                rel="noreferrer"
                              >
                                {model.name} ↗
                              </a>
                            )}
                          </strong>
                          <span>
                            {formatRateExact(rates.inputPerM)} input ·{' '}
                            {formatRateExact(rates.cachedInputPerM)} cached ·{' '}
                            {formatRateExact(rates.outputPerM)} output per 1M
                            tokens (about 750,000 English words).
                          </span>
                          {model.footnote && <span>{model.footnote}</span>}
                        </li>
                      );
                    })}
                </ul>
              </details>
            )}
          </>
        ) : (
          <p className="empty-estimate">
            Choose a helper to compare the cost of running these models
            together.
          </p>
        )}
      </div>
      <div className="estimate-actions">
        <button className="tune-action" onClick={onAdjust}>
          <SlidersHorizontal size={14} /> Adjust workload
        </button>
        {selectedPairing && (
          <button className="share-estimate" onClick={onShare}>
            <Share2 size={14} /> Share pair
          </button>
        )}
      </div>
      <a href="#helpers" className="back-to-helpers">
        <ArrowUp size={13} /> Back to helpers
      </a>
    </aside>
  );
}
