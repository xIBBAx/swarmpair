import { useEffect, useRef, useState } from 'preact/hooks';
import { ArrowDown, ArrowUpRight, ChevronDown, Link as LinkIcon } from 'lucide-preact';
import { OVERSIGHT, type Oversight } from '../data/workbench';
import {
  deltaLabel,
  DOCUMENT_WORDS,
  formatHumanTaskCost,
  formatUsd,
  WORDS_PER_MILLION,
} from '../lib/economics';
import type { Specialty } from '../data/pairings';
import { makePairLink } from '../lib/pairLink';
import type { EnrichedPairing, WorkloadAssumptions } from '../types/swarmpair';
import { BotMeter } from './BotHardware';
import { Button } from './Controls';
interface Props {
  pair: EnrichedPairing | null;
  assumptions: WorkloadAssumptions;
  onWork: (a: WorkloadAssumptions) => void;
  oversight: Oversight;
  onReview: (o: Oversight) => void;
  onExport: () => void;
  onRates: () => void;
  job: Specialty;
  receipt: boolean;
}
export function PairEstimate({
  pair,
  assumptions: a,
  onWork,
  oversight,
  onReview,
  onExport,
  onRates,
  job,
  receipt,
}: Props) {
  const [tray, setTray] = useState(false);
  const [wordText, setWords] = useState(String(DOCUMENT_WORDS));
  const [copied, setCopied] = useState('');
  const [fallback, setFallback] = useState('');
  const [jump, setJump] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const e = pair?.economics;
  const share = Math.round(a.orchestratorShare * 100);
  const words = Number(wordText.trim().replaceAll(',', ''));
  const valid =
    /^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(wordText.trim()) &&
    Number.isSafeInteger(words) &&
    words > 0;
  const link = pair ? makePairLink(pair.pairing.id, a, oversight, job) : null;
  useEffect(() => {
    setCopied('');
    setFallback('');
  }, [pair?.pairing.id, link, a, oversight]);
  useEffect(() => {
    const start = document.getElementById('helpers');
    const end = ref.current;
    if (!start || !end) return;
    const observe = () =>
      setJump(
        start.getBoundingClientRect().top < innerHeight * 0.7 &&
          end.getBoundingClientRect().top > innerHeight,
      );
    const observer = new IntersectionObserver(observe, { threshold: [0, 0.15, 0.6, 1] });
    observer.observe(start);
    observer.observe(end);
    // The bounds also cover a page restored midway through the helper list.
    window.addEventListener('resize', observe);
    observe();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', observe);
    };
  }, []);
  async function copy() {
    if (!pair) return;
    const value =
      link ??
      pair.orchestrator.name +
        ' + ' +
        pair.subAgent.name +
        ' · ' +
        pair.fit.specialty +
        ' · ' +
        OVERSIGHT[oversight].label;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(link ? 'Link copied.' : 'Setup copied.');
    } catch {
      setFallback(value);
      setCopied('Select the text to copy it.');
    }
  }
  const max = e ? Math.max(e.soloCost, e.blendedCost, Number.EPSILON) : 1;
  return (
    <>
      <aside
        className="estimate-panel"
        id="estimate"
        tabIndex={-1}
        ref={ref}
        aria-labelledby="estimate-title"
        data-direction={e?.delta.direction ?? 'neutral'}
        data-expanded={tray}
      >
        <div className="estimate-heading">
          <h2 id="estimate-title">Your Swarm Setup</h2>
        </div>
        {pair ? (
          <>
            <div className="console-body">
              <BotMeter
                main={pair.orchestrator.shortName}
                helper={pair.subAgent.shortName}
                oversight={oversight}
                share={share}
                receipt={receipt}
                custom={pair.subAgent.isCustom}
              />
              <div className="setup-fit">
                <p className="setup-pair">
                  {pair.orchestrator.shortName}{' '}
                  {pair.orchestrator.id === pair.subAgent.id ? (
                    '+ parallel copies'
                  ) : (
                    <>
                      <span>→</span> {pair.subAgent.shortName}
                    </>
                  )}
                </p>
                <strong>{pair.fit.specialty}</strong>
                <span className="signal-pill">{pair.fit.signal}</span>
                <p>{pair.fit.why}</p>
                {(pair.fit.rank === 2 ||
                  pair.fit.signal === 'Same-Model Swarm' ||
                  pair.fit.signal === 'Community Vote Open') && <small>{pair.fit.scope}.</small>}
              </div>
              <fieldset className="checkpoints">
                <legend>Human oversight</legend>
                <div>
                  {(Object.keys(OVERSIGHT) as Oversight[]).map((o) => (
                    <Button key={o} aria-pressed={oversight === o} onClick={() => onReview(o)}>
                      {OVERSIGHT[o].label}
                    </Button>
                  ))}
                </div>
                <p>{OVERSIGHT[oversight].description}</p>
              </fieldset>
              <details className="cost-comparison">
                <summary>
                  Cost &amp; workload comparison <ChevronDown size={15} />
                </summary>
                {e ? (
                  <>
                    <div className="estimate-price">
                      <strong data-testid="paired-price" data-usd={e.blendedCost}>
                        {formatUsd(e.blendedCost)}
                      </strong>
                      <span>
                        per 750k English words<small className="unit-label">/ 1M tokens</small>
                      </span>
                    </div>
                    <p className="human-cost">
                      {formatHumanTaskCost(e.blendedCost)} per 10-page document{' '}
                      <span title="Assumes 7,500 English words read and written across all passes.">
                        · 7,500 words
                      </span>
                    </p>
                    <div className="cost-delta">
                      {deltaLabel(e.delta)}
                      {e.delta.direction === 'neutral'
                        ? ' · 0% difference'
                        : ' than the main AI alone'}
                    </div>
                    <div className="comparison-bars">
                      {[
                        ['Main alone', e.soloCost],
                        ['Paired', e.blendedCost],
                      ].map(([label, value]) => (
                        <div
                          key={String(label)}
                          className={label === 'Paired' ? 'bar-pair' : 'bar-solo'}
                          data-usd={value}
                        >
                          <span>{label}</span>
                          <i>
                            <b style={{ width: (100 * Number(value)) / max + '%' }} />
                          </i>
                          <strong>{formatUsd(Number(value))}</strong>
                        </div>
                      ))}
                    </div>
                    <div className="split-control">
                      <label for="token-split">
                        Work split{' '}
                        <span>
                          {share}% main · {100 - share}% helper
                        </span>
                      </label>
                      <input
                        id="token-split"
                        name="mainShare"
                        aria-label="Token split, percent main AI"
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={share}
                        onInput={(ev) =>
                          onWork({ ...a, orchestratorShare: Number(ev.currentTarget.value) / 100 })
                        }
                      />
                      <div className="split-detents">
                        <span>Helper only</span>
                        <Button onClick={() => onWork({ ...a, orchestratorShare: 0.2 })}>
                          20% default
                        </Button>
                        <span>100% solo</span>
                      </div>
                    </div>
                    <Button
                      className="tray-toggle"
                      aria-expanded={tray}
                      aria-controls="workload-tray"
                      onClick={() => setTray(!tray)}
                    >
                      Workload &amp; word calculator <ChevronDown size={14} strokeWidth={1.6} />
                    </Button>
                    {tray && (
                      <div className="workload-tray" id="workload-tray">
                        <label>
                          Reading and writing
                          <select
                            id="work-mix"
                            name="profile"
                            value={a.profile}
                            onChange={(ev) =>
                              onWork({
                                ...a,
                                profile: ev.currentTarget.value as WorkloadAssumptions['profile'],
                              })
                            }
                          >
                            <option value="balanced">Typical mix · 4:1</option>
                            <option value="heavy-read">Mostly reading · 10:1</option>
                            <option value="heavy-gen">More writing · 2:1</option>
                          </select>
                        </label>
                        <label>
                          Repeated input{' '}
                          <select
                            id="work-cache"
                            name="cache"
                            value={Math.round(a.cacheHitRate * 100)}
                            onChange={(ev) =>
                              onWork({ ...a, cacheHitRate: Number(ev.currentTarget.value) / 100 })
                            }
                          >
                            {[...new Set([0, 25, 50, 75, 95, Math.round(a.cacheHitRate * 100)])]
                              .sort((x, y) => x - y)
                              .map((x) => (
                                <option value={x} key={x}>
                                  {x}% cached
                                </option>
                              ))}
                          </select>
                        </label>
                        {(pair.orchestrator.offPeakRates || pair.subAgent.offPeakRates) && (
                          <label>
                            DeepSeek pricing
                            <select
                              id="work-tier"
                              name="tier"
                              value={a.deepseekTier}
                              onChange={(ev) =>
                                onWork({
                                  ...a,
                                  deepseekTier: ev.currentTarget
                                    .value as WorkloadAssumptions['deepseekTier'],
                                })
                              }
                            >
                              <option value="peak">Peak</option>
                              <option value="off-peak">Off-peak</option>
                            </select>
                          </label>
                        )}
                        <label>
                          Words read + written
                          <input
                            id="work-words"
                            name="words"
                            inputMode="numeric"
                            value={wordText}
                            aria-invalid={!valid}
                            onInput={(ev) => setWords(ev.currentTarget.value)}
                          />
                        </label>
                        <p role="status">
                          {valid
                            ? 'At this word count, pair ' +
                              formatHumanTaskCost(e.blendedCost, words) +
                              ' · main alone ' +
                              formatHumanTaskCost(e.soloCost, words) +
                              '. About ' +
                              Math.round((words / WORDS_PER_MILLION) * 1e6).toLocaleString(
                                'en-US',
                              ) +
                              ' tokens.'
                            : 'Enter a positive whole word count.'}
                        </p>
                        <Button className="rates-link" onClick={onRates}>
                          See rates and assumptions <ArrowUpRight size={12} strokeWidth={1.6} />
                        </Button>
                      </div>
                    )}
                    <p className="cost-note">
                      Same total text budget. Extra worker instructions, retries and local hardware
                      are outside this estimate.
                    </p>
                  </>
                ) : (
                  <p className="cost-note">
                    Estimate unavailable. This model has no verified price.
                  </p>
                )}
              </details>
            </div>
            <div className="estimate-actions">
              <Button className="button export-instrument" onClick={onExport}>
                Ask community / Share card <ArrowUpRight size={14} strokeWidth={1.6} />
              </Button>
              <Button className="copy-link" onClick={copy}>
                <LinkIcon size={14} strokeWidth={1.6} />
                {link ? 'Copy setup link' : 'Copy setup'}
              </Button>
            </div>
            {copied && (
              <p className="copy-status" role="status">
                {copied}
              </p>
            )}
            {fallback && (
              <input
                className="copy-fallback"
                id="estimate-copy"
                name="estimateCopy"
                aria-label="Estimate to copy"
                readOnly
                value={fallback}
                onFocus={(ev) => ev.currentTarget.select()}
              />
            )}
          </>
        ) : (
          <p className="no-pair">Choose a helper to see your swarm setup.</p>
        )}
      </aside>
      {jump && pair && (
        <a className="mobile-estimate-link" href="#estimate">
          View swarm setup <ArrowDown size={14} strokeWidth={1.6} />
        </a>
      )}
    </>
  );
}
