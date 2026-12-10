import { useState } from 'preact/hooks';
import { ArrowUpRight, Check, ChevronDown, Copy, Plus } from 'lucide-preact';
import { harnessDocs, receipts, threadTranscripts } from '../data/community';
import { firstTokenSeconds, speedSource } from '../data/models';
import { specialties, swarmStrategy, type Specialty } from '../data/pairings';
import type { Oversight } from '../data/workbench';
import { buildPairingConfigs, deltaLabel } from '../lib/economics';
import type { EnrichedPairing, ModelSpec } from '../types/swarmpair';
import { ProviderLogo } from './ProviderLogo';
import { Button } from './Controls';

const sorts = { fit: 'Community Fit', cost: 'Lowest cost', voted: 'My picks first' } as const;
export type SortMode = keyof typeof sorts;
function Setup({ pair, oversight }: { pair: EnrichedPairing; oversight: Oversight }) {
  const { pairing: entry, orchestrator: main, subAgent: helper, fit } = pair;
  const native = main.provider === 'Anthropic' && helper.provider === 'Anthropic';
  const [tab, setTab] = useState<'openCodeJson' | 'claudeCodeAgentMd'>('openCodeJson');
  const [copied, setCopied] = useState<{ code: string; message: string }>();
  const code = buildPairingConfigs(main, helper, entry.primaryRole, oversight)[tab];
  const local = helper.local || main.local;
  const docs = [
    'OpenCode',
    ...(native ? ['Claude Code'] : ['Codex CLI', 'Pi']),
    ...(entry.harnesses.includes('Antigravity') ? ['Antigravity'] : []),
    ...(local ? ['LM Studio'] : []),
  ] as (keyof typeof harnessDocs)[];
  return (
    <div className="setup-panel">
      <h4>Community receipts</h4>
      <p>{fit.scope}.</p>
      {fit.receipts.length > 0 && (
        <ul className="receipts">
          {fit.receipts.map((key) => {
            const [title, url, takeaway] = receipts[key];
            return (
              <li key={key}>
                <a href={threadTranscripts[key] ?? url} target="_blank" rel="noreferrer">
                  {title} <ArrowUpRight size={12} />
                </a>
                <span>
                  {takeaway}
                  {threadTranscripts[key] && (
                    <>
                      {' '}
                      <a href={url} target="_blank" rel="noreferrer">
                        Original X post
                      </a>
                    </>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <div className="tradeoffs">
        <div>
          <h4>Best for</h4>
          <p>{fit.best}</p>
        </div>
        <div>
          <h4>Watch out for</h4>
          <p>{fit.caution}</p>
        </div>
      </div>
      <h4>Run this setup</h4>
      <p>
        {native
          ? 'Claude Code can assign this Claude worker in the same provider session. OpenCode can also set each agent’s model.'
          : 'OpenCode supports a separate provider per agent. Claude Code and Codex workers use their parent endpoint. Pi needs its subagent extension for separate worker processes.'}
      </p>
      {firstTokenSeconds[helper.id] && (
        <p>
          <a href={speedSource} target="_blank" rel="noreferrer">
            December 8 speed test
          </a>{' '}
          · median time to the first token in a short request. A full swarm run includes queueing
          and tool calls.
        </p>
      )}
      {local && (
        <p>
          Start the LM Studio server and match the model ID to its loaded identifier. Only a fully
          local route keeps every prompt on-device.
        </p>
      )}
      <p>
        {oversight === 'balanced'
          ? 'The starter asks for plan approval once, then lets the named worker handle the agreed batches.'
          : oversight === 'hands-on'
            ? 'Hands-on also asks before worker calls, edits and shell commands in OpenCode.'
            : 'Light touch delegates the agreed work and brings you the result.'}
      </p>
      {(helper.isCustom || !main.rates) && (
        <p>Replace the placeholder provider and model IDs with the identifiers from your tool.</p>
      )}
      <div className="source-links">
        {docs.map((d) => (
          <a key={d} href={harnessDocs[d]} target="_blank" rel="noreferrer">
            {d} guide <ArrowUpRight size={11} />
          </a>
        ))}
      </div>
      <div className="setup-tabs" role="group" aria-label="Setup file">
        {(['openCodeJson', ...(native ? (['claudeCodeAgentMd'] as const) : [])] as const).map(
          (k) => (
            <Button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>
              {k === 'openCodeJson' ? 'opencode.jsonc' : '.claude/agents/worker.md'}
            </Button>
          ),
        )}
        <Button
          className="copy-code"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setCopied({ code, message: 'Copied' });
            } catch {
              setCopied({ code, message: 'Select the code below to copy it.' });
            }
          }}
        >
          <Copy size={13} /> Copy
        </Button>
      </div>
      <pre tabIndex={0} aria-label="Configuration to copy">
        <code>{code}</code>
      </pre>
      {copied?.code === code && <p role="status">{copied.message}</p>}
    </div>
  );
}

interface Props {
  main: ModelSpec;
  pairs: EnrichedPairing[];
  selected?: string;
  onSelect: (id: string) => void;
  saved: Record<string, boolean>;
  votes: Record<string, boolean>;
  onVote: (id: string) => void;
  onCustom: () => void;
  oversight: Oversight;
  job: Specialty;
  onJob: (job: Specialty) => void;
  sort: SortMode;
  onSort: (sort: SortMode) => void;
  harness: string;
  onHarness: (tool: string) => void;
}
export function HelperList(p: Props) {
  const [open, setOpen] = useState('');
  return (
    <section id="helpers" className="helper-list" aria-labelledby="helpers-heading">
      <div className="section-line">
        <h2 id="helpers-heading">Community swarm picks</h2>
        <Button className="text-action" onClick={p.onCustom}>
          <Plus size={14} /> Custom helper
        </Button>
      </div>
      {p.main.tier === 'small' && p.main.rates && (
        <div className="strategy-strip">
          <strong>{p.main.shortName} can be its own swarm.</strong>
          <p>{swarmStrategy(p.main)}</p>
        </div>
      )}
      <div className="specialties" role="group" aria-label="Filter helpers by specialty">
        {specialties.map((job) => (
          <Button key={job} aria-pressed={job === p.job} onClick={() => p.onJob(job)}>
            {job}
          </Button>
        ))}
      </div>
      <div className="list-controls">
        <label>
          Order{' '}
          <select
            name="sort"
            id="helper-order"
            value={p.sort}
            onChange={(e) => p.onSort(e.currentTarget.value as SortMode)}
          >
            {Object.entries(sorts).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tool{' '}
          <select
            name="harness"
            id="harness-filter"
            value={p.harness}
            onChange={(e) => p.onHarness(e.currentTarget.value)}
          >
            {['All', 'OpenCode', 'Claude Code', 'Codex CLI', 'Pi', 'Antigravity'].map((tool) => (
              <option key={tool}>{tool}</option>
            ))}
          </select>
        </label>
      </div>
      {p.pairs.map((pair) => {
        const { pairing: entry, subAgent: helper, fit, economics } = pair;
        const active = p.selected === entry.id,
          voted = !!p.votes[entry.id],
          expanded = active && open === entry.id;
        const latency = firstTokenSeconds[helper.id];
        const cost = helper.local
          ? '$0 local API fee'
          : economics && deltaLabel(economics.delta) + ' at this split';
        const metrics = [latency && latency + 's to first token', cost].filter(Boolean).join(' · ');
        return (
          <article
            className="helper-row"
            key={entry.id}
            data-selected={active}
            data-signal={fit.signal}
          >
            <Button
              className="choose-helper row-core"
              aria-pressed={active}
              aria-label={'Choose ' + helper.name}
              onClick={() => p.onSelect(entry.id)}
            >
              <span className="helper-summary">
                <span className="model-id">
                  <ProviderLogo provider={helper.provider} />
                  <strong>{helper.name}</strong>
                  {active && <Check size={14} />}
                </span>
                <span className="specialty-label">{fit.specialty}</span>
              </span>
              <span className="signal-pill">{fit.signal}</span>
            </Button>
            <p className="role-line">
              {fit.why}
              {fit.rank === 2 && (
                <small className="role-scope">Reported helper role · exact pair unconfirmed</small>
              )}
            </p>
            <div className="row-actions">
              <Button
                className="detail-toggle"
                aria-expanded={expanded}
                aria-controls={'details-' + entry.id}
                onClick={() => {
                  p.onSelect(entry.id);
                  setOpen(expanded ? '' : entry.id);
                }}
              >
                Why devs pair this &amp; setup <ChevronDown size={13} />
              </Button>
              <Button
                className="run-vote"
                title="Personal vote on this device"
                aria-pressed={voted}
                onClick={() => p.onVote(entry.id)}
              >
                {voted ? '✓ Marked on this device' : 'I run this'}
              </Button>
              {p.saved[entry.id] && <small className="quiet-cost">Previously saved</small>}
              {metrics && <small className="quiet-cost">{metrics}</small>}
            </div>
            {expanded && (
              <div id={'details-' + entry.id}>
                <Setup pair={pair} oversight={p.oversight} />
              </div>
            )}
          </article>
        );
      })}
      {!p.pairs.length && (
        <div className="empty">
          <p>No documented options match these filters.</p>
          <Button
            className="text-action"
            onClick={() => {
              p.onHarness('All');
              p.onJob('All Specialties');
            }}
          >
            Show all helpers
          </Button>
        </div>
      )}
    </section>
  );
}
