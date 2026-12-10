import { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Hand,
  Laptop,
  Layers3,
  ListTree,
  Monitor,
  PanelsTopLeft,
  Terminal,
} from 'lucide-react';
import type { EnrichedPairing } from '../types/swarmpair';
import { fitsLens, type Oversight } from '../data/workbench';
import { PersonalBrief } from './PersonalBrief';

const filters = ['All', 'Desktop / Everyone', 'Terminal & IDE'] as const;
type ToolFilter = (typeof filters)[number];

const tools = [
  {
    repo: 'aaif-goose/goose',
    name: 'goose',
    icon: Laptop,
    format: 'Desktop app & CLI',
    license: 'Apache-2.0',
    desktop: true,
    terminal: true,
    description:
      'Work on writing, research, files, or code with 85+ providers and optional parallel helpers.',
    control: 'Turn on manual approval to review tool actions before they run.',
    setup:
      'In goose Desktop, connect a provider under Models. Choose manual approval for action prompts. Automatic parallel helpers run in autonomous mode.',
    guide: 'https://goose-docs.ai/docs/guides/subagents/',
    fit: (pair: EnrichedPairing) =>
      fitsLens(pair.subAgent.id, 'Writing & Research')
        ? 'Writing & research'
        : null,
  },
  {
    repo: 'anomalyco/opencode',
    name: 'OpenCode',
    icon: PanelsTopLeft,
    format: 'Desktop & terminal',
    license: 'MIT',
    desktop: true,
    terminal: true,
    description:
      'Plan with one model and build with another across a catalog of 70+ models.',
    control:
      'Plan mode protects project files. Set shell permission to Ask before commands run.',
    setup:
      'Connect your providers and choose a model for Plan and a helper for Build. The helper’s Details & setup in the workbench includes a starter configuration.',
    guide: 'https://opencode.ai/docs/agents/',
    fit: (pair: EnrichedPairing) =>
      pair.pairing.harnesses.includes('OpenCode') &&
      pair.orchestrator.provider !== pair.subAgent.provider
        ? 'Mixed providers'
        : null,
  },
  {
    repo: 'humanlayer/humanlayer',
    name: 'HumanLayer',
    icon: Layers3,
    format: 'Team workspace',
    license: 'Apache-2.0',
    desktop: true,
    terminal: false,
    description:
      'Run Claude Code, OpenCode, and Codex sessions side by side in a shared workspace.',
    control:
      'Review plans and permission requests with your team while agents work.',
    setup:
      'Connect a host to the workspace, start a session, and review its plan together. Connect the underlying agent to the model you want to use.',
    guide: 'https://github.com/humanlayer/humanlayer#readme',
    fit: (pair: EnrichedPairing) =>
      pair.pairing.harnesses.some(
        (h) => h === 'Codex CLI' || h === 'Claude Code',
      )
        ? 'Shared session review'
        : null,
  },
  {
    repo: 'jcarlosrodicio/opencode-agent-orchestration-kit',
    name: 'OpenCode Orchestration Kit',
    icon: ListTree,
    format: 'OpenCode kit',
    license: 'Apache-2.0',
    desktop: false,
    terminal: true,
    description:
      'Hand work from research to planning, implementation, and review in OpenCode.',
    control:
      'Choose the approval-gated workflow to sign off before implementation begins.',
    setup:
      'Install the kit in OpenCode. Start with /plan for a blueprint or /loop for its human approval and implementation cycle.',
    guide:
      'https://github.com/jcarlosrodicio/opencode-agent-orchestration-kit#readme',
    fit: (pair: EnrichedPairing) =>
      pair.pairing.harnesses.includes('OpenCode') &&
      fitsLens(pair.subAgent.id, 'Coding & Apps')
        ? 'Staged project edits'
        : null,
  },
  {
    repo: 'Aider-AI/aider',
    name: 'Aider',
    icon: Terminal,
    format: 'Terminal',
    license: 'Apache-2.0',
    desktop: false,
    terminal: true,
    description:
      'Give one model the architect’s job and a second model the file edits.',
    control:
      'Aider saves edits in Git by default. Type /undo to reverse its last change.',
    setup:
      'Open Aider in your project. Use architect mode with your main model and set the editor model to your helper’s provider-specific ID.',
    guide: 'https://aider.chat/docs/usage/modes.html',
    fit: (pair: EnrichedPairing) =>
      fitsLens(pair.subAgent.id, 'Bulk Cleanup')
        ? 'Repeatable file edits'
        : null,
  },
  {
    repo: 'cline/cline',
    name: 'Cline',
    icon: Monitor,
    format: 'VS Code extension',
    license: 'Apache-2.0',
    desktop: false,
    terminal: true,
    description:
      'Bring your own provider key and choose the models you use to plan and edit in VS Code.',
    control:
      'Keep edit auto-approval off to review the side-by-side changes before accepting them.',
    setup:
      'Set the providers for Plan and Act in the extension. Review the proposed edits in your editor before saving them.',
    guide: 'https://docs.cline.bot/features/auto-approve',
    fit: (pair: EnrichedPairing) =>
      pair.pairing.harnesses.includes('Cline') ? 'Editor review' : null,
  },
];

export function RunTools({
  pair,
  oversight,
  onReceipt,
}: {
  pair: EnrichedPairing | null;
  oversight: Oversight;
  onReceipt: () => void;
}) {
  const [filter, setFilter] = useState<ToolFilter>('All');
  return (
    <section
      className="run-tools"
      id="run-tools"
      aria-labelledby="tools-heading"
    >
      <h2 id="tools-heading">
        Ready to try your pair?{' '}
        <span>Open-source tools that keep you in the loop.</span>
      </h2>
      <PersonalBrief pair={pair} oversight={oversight} onReceipt={onReceipt} />
      <div className="tool-toolbar">
        <div className="choice-pills" role="group" aria-label="Tool format">
          {filters.map((f) => (
            <button
              key={f}
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
        {pair && (
          <p>
            Workflow matches for{' '}
            <a
              className="tool-pair"
              href="#workbench"
              title="Change the active pair"
            >
              <strong>
                {pair.orchestrator.shortName} + {pair.subAgent.shortName}
              </strong>{' '}
              ↗
            </a>
          </p>
        )}
      </div>
      <div className="tool-grid">
        {tools
          .filter(
            (tool) =>
              filter === 'All' ||
              (filter === 'Desktop / Everyone' ? tool.desktop : tool.terminal),
          )
          .map((tool) => {
            const match = pair && tool.fit(pair);
            return (
              <article
                className="tool-card"
                key={tool.repo}
                data-match={Boolean(match)}
              >
                <div className="tool-format">
                  <tool.icon size={17} />
                  <span>{tool.format}</span>
                  <small>{tool.license}</small>
                </div>
                <h3>
                  <a
                    href={'https://github.com/' + tool.repo}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {tool.name}
                    <ArrowUpRight size={17} />
                  </a>
                </h3>
                <p className="repo-slug">{tool.repo}</p>
                <p className="tool-description">{tool.description}</p>
                <p className="tool-control">
                  <Hand size={15} />
                  <span>{tool.control}</span>
                </p>
                <div className="tool-bottom">
                  <details>
                    <summary>
                      Details &amp; setup <ChevronDown size={12} />
                    </summary>
                    <p>{tool.setup}</p>
                    <a
                      href={tool.guide}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open setup guide <ArrowUpRight size={12} />
                    </a>
                  </details>
                  {match && (
                    <span className="fit-mark">
                      <Check size={12} />
                      {match}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
      </div>
    </section>
  );
}
