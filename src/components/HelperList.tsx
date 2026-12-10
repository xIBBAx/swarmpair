import { useMemo, useState } from 'preact/hooks';
import { ArrowUpRight, Bookmark, Check, ChevronDown, Copy, Plus } from 'lucide-preact';
import { HARNESS_OPTIONS } from '../data/models';
import { fitsLens, LENSES, type Oversight, type WorkLens } from '../data/workbench';
import { getHarnessLinksForList, PROVIDER_PRICING_LINKS } from '../data/links';
import {
  buildPairingConfigs,
  deltaLabel,
  describeSpeed,
  describeThinking,
  formatUsd,
} from '../lib/economics';
import type { EnrichedPairing } from '../types/swarmpair';
import { ProviderLogo } from './ProviderLogo';
import { Button } from './Controls';

const sortLabels = {
  editorial: 'Suggested',
  cost: 'Lowest cost',
  speed: 'Fastest',
  saved: 'Saved first',
} as const;
export type SortMode = keyof typeof sortLabels;
function Setup({ pair, oversight }: { pair: EnrichedPairing; oversight: Oversight }) {
  const { pairing: entry, orchestrator: main, subAgent: helper } = pair;
  const [tab, setTab] = useState<'openCodeJson' | 'claudeCodeAgentMd'>('openCodeJson');
  const [receipt, setReceipt] = useState<{ code: string; message: string } | null>(null);
  const files = useMemo(
    () => buildPairingConfigs(main, helper, entry.primaryRole, oversight),
    [main, helper, entry.primaryRole, oversight],
  );
  const code = files[tab];
  const links = getHarnessLinksForList(entry.harnesses);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setReceipt({ code, message: 'Copied' });
    } catch {
      setReceipt({ code, message: 'Select the code below to copy it.' });
    }
  }
  return (
    <div className="setup-panel">
      {(entry.strengths.length > 0 || entry.cautions.length > 0) && (
        <div className="tradeoffs">
          {[
            ['Strengths', entry.strengths],
            ['Watch for', entry.cautions],
          ].map(
            ([title, lines]) =>
              Array.isArray(lines) &&
              lines.length > 0 && (
                <div key={String(title)}>
                  <h4>{title}</h4>
                  <ul>
                    {lines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              ),
          )}
        </div>
      )}
      {!helper.isCustom && (
        <>
          <h4>Thinking and speed</h4>
          <p>{entry.effortGuidance ?? helper.effortNote}</p>
          <p className="spec-line">
            {helper.avgTokPerSec != null ? helper.avgTokPerSec + ' tok/s' : 'Speed unlisted'} · Thinking
            setting {entry.recommendedHelperEffort ?? helper.recommendedEffort} · {helper.contextWindow}{' '}
            context
          </p>
          {helper.footnote && <p>{helper.footnote}</p>}
        </>
      )}
      <div className="setup-tabs" role="group" aria-label="Setup file">
        {(['openCodeJson', 'claudeCodeAgentMd'] as const).map((k) => (
          <Button
            key={k}
            aria-pressed={tab === k}
            onClick={() => {
              setTab(k);
              setReceipt(null);
            }}
          >
            {k === 'openCodeJson' ? 'opencode.jsonc' : '.claude/agents/worker.md'}
          </Button>
        ))}
        <Button className="copy-code" onClick={copy}>
          <Copy size={13} strokeWidth={1.6} />
          Copy
        </Button>
      </div>
      <pre tabIndex={0} aria-label="Configuration to copy">
        <code>{code}</code>
      </pre>
      {receipt?.code === code && (
        <p className="notice" role="status">
          {receipt.message}
        </p>
      )}
      <div className="source-links">
        {!helper.isCustom && (
          <a
            href={PROVIDER_PRICING_LINKS[helper.provider].url}
            target="_blank"
            rel="noopener noreferrer"
          >
            Provider rates <ArrowUpRight size={12} strokeWidth={1.6} />
          </a>
        )}
        {links.map((link) => (
          <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer">
            {link.label} <ArrowUpRight size={12} strokeWidth={1.6} />
          </a>
        ))}
      </div>
    </div>
  );
}
function Row({
  pair,
  active,
  saved,
  fit,
  open,
  onOpen,
  onSelect,
  onSave,
  oversight,
}: {
  pair: EnrichedPairing;
  active: boolean;
  saved: boolean;
  fit: boolean;
  open: boolean;
  onOpen: () => void;
  onSelect: () => void;
  onSave: () => void;
  oversight: Oversight;
}) {
  const { subAgent: helper, pairing: entry, economics: e } = pair;
  const [seen, setSeen] = useState(false);
  return (
    <article
      className="helper-row"
      data-selected={active}
      data-fit={fit}
      data-direction={e.delta.direction}
    >
      <Button
        className="choose-helper row-core"
        aria-pressed={active}
        aria-label={'Compare ' + helper.name}
        onClick={onSelect}
      >
        <span className="helper-summary">
          <span className="model-id">
            <ProviderLogo provider={helper.provider} />
            <strong>{helper.name}</strong>
            {active && <Check size={14} strokeWidth={1.6} />}
          </span>
          <span className="row-meta">
            {helper.isCustom
              ? 'Custom helper'
              : describeSpeed(helper.avgTokPerSec) +
                ' · ' +
                describeThinking(entry.recommendedHelperEffort ?? helper.recommendedEffort)}
            {fit && ' · Task match'}
          </span>
        </span>
        <span className="row-price">
          <strong>{formatUsd(e.blendedCost)}</strong>
          <span>{deltaLabel(e.delta)}</span>
        </span>
      </Button>
      <p className="role-line">{entry.primaryRole}</p>
      {(active || saved) && (
        <div className="row-actions">
          {active && (
            <Button
              className="detail-toggle"
              aria-expanded={open}
              aria-controls={'details-' + entry.id}
              onClick={() => {
                setSeen(true);
                onOpen();
              }}
            >
              Details &amp; setup <ChevronDown size={13} strokeWidth={1.6} />
            </Button>
          )}
          <Button
            className="save-helper"
            aria-label={(saved ? 'Unsave ' : 'Save ') + helper.name}
            aria-pressed={saved}
            onClick={onSave}
          >
            <Bookmark size={14} strokeWidth={1.6} />
            {saved ? 'Saved' : 'Save'}
          </Button>
        </div>
      )}
      <div className="detail-slide" data-open={open} id={'details-' + entry.id} inert={!open}>
        <div>{seen && <Setup pair={pair} oversight={oversight} />}</div>
      </div>
    </article>
  );
}
interface ListProps {
  guided?: boolean;
  pairs: EnrichedPairing[];
  selected: string | undefined;
  saves: Record<string, boolean>;
  onSelect: (id: string) => void;
  onSave: (id: string) => void;
  onCustom: () => void;
  oversight: Oversight;
  harness: string;
  onHarness: (s: string) => void;
  sort: SortMode;
  onSort: (s: SortMode) => void;
}
export function HelperList(p: ListProps) {
  const [open, setOpen] = useState('');
  const [lens, setLens] = useState<WorkLens>('All work');
  const applied = [
    lens !== 'All work' && lens,
    p.harness !== 'All' && p.harness,
    p.sort !== 'editorial' && sortLabels[p.sort],
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <section id="helpers" className="helper-list" aria-labelledby="helpers-heading">
      <div className="section-line">
        <h2 id="helpers-heading">{p.guided ? 'Available helpers' : 'Choose a helper'}</h2>
        <Button className="text-action" onClick={p.onCustom}>
          <Plus size={14} strokeWidth={1.6} />
          Custom helper
        </Button>
      </div>
      <details className="refine-helpers">
        <summary
          aria-label={applied ? 'Filter and sort helpers, ' + applied : 'Filter and sort helpers'}
        >
          <span>
            {applied || 'Filter & sort'} <ChevronDown size={13} strokeWidth={1.6} />
          </span>
          <span className="list-price-unit">Pair cost per 750k words</span>
        </summary>
        <div className="list-controls">
          <label>
            Highlight
            <select
              id="work-lens"
              name="workLens"
              value={lens}
              onChange={(ev) => setLens(ev.currentTarget.value as WorkLens)}
            >
              {LENSES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            Tool{' '}
            <select
              id="harness-filter"
              name="harness"
              value={p.harness}
              onChange={(e) => p.onHarness(e.currentTarget.value)}
            >
              {['All', ...HARNESS_OPTIONS].map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
          <label>
            Order{' '}
            <select
              id="helper-order"
              name="sort"
              value={p.sort}
              onChange={(e) => p.onSort(e.currentTarget.value as SortMode)}
            >
              {Object.entries(sortLabels).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </details>
      {p.pairs.map((pair) => (
        <Row
          key={pair.pairing.id}
          pair={pair}
          active={pair.pairing.id === p.selected}
          saved={Boolean(p.saves[pair.pairing.id])}
          fit={fitsLens(pair.subAgent.id, lens)}
          open={pair.pairing.id === p.selected && open === pair.pairing.id}
          onOpen={() => {
            if (open !== pair.pairing.id) p.onSelect(pair.pairing.id);
            setOpen(open === pair.pairing.id ? '' : pair.pairing.id);
          }}
          onSelect={() => {
            if (open !== pair.pairing.id) setOpen('');
            p.onSelect(pair.pairing.id);
          }}
          onSave={() => p.onSave(pair.pairing.id)}
          oversight={p.oversight}
        />
      ))}
      {!p.pairs.length && (
        <div className="empty">
          <p>No helpers match this tool for the selected main AI.</p>
          <Button className="text-action" onClick={() => p.onHarness('All')}>
            Show all tools
          </Button>
        </div>
      )}
    </section>
  );
}
