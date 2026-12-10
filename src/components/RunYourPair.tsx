import { useState } from 'preact/hooks';
import { ArrowUpRight, ChevronDown, Copy } from 'lucide-preact';
import { OVERSIGHT, type Oversight } from '../data/workbench';
import type { EnrichedPairing } from '../types/swarmpair';
import { Button } from './Controls';

const tracks = [
  {
    title: 'Desktop apps',
    format: 'No coding required',
    tools: [
      {
        name: 'Goose',
        repo: 'aaif-goose/goose',
        license: 'Apache-2.0',
        format: 'Desktop',
        use: 'Plan in one session and pass the agreed steps to a helper. Manual Approval lets you review tool calls. Automatic subagents need Autonomous mode.',
        guide: 'Subagent modes',
        url: 'https://goose-docs.ai/docs/guides/subagents/',
      },
      {
        name: 'Cherry Studio',
        repo: 'CherryHQ/cherry-studio',
        license: 'AGPL-3.0',
        format: 'Desktop',
        use: 'Switch models in a conversation to hand a draft to your helper. Set tool permissions to ask before external writes.',
        guide: 'Tool approvals',
        url: 'https://www.cherryai.com/docs/en/advanced-basic/extensions/mcp/',
      },
      {
        name: 'AnythingLLM',
        repo: 'Mintplex-Labs/anything-llm',
        license: 'MIT',
        format: 'Desktop',
        use: 'Work with documents in a workspace. In a connected Gmail or Outlook task, you can edit the recipient, subject and body before approving the email.',
        guide: 'Email approval cards',
        url: 'https://docs.anythingllm.com/changelog/v1.20.0#email-approval-cards-for-gmail-and-outlook',
      },
    ],
  },
  {
    title: 'Coding & team tools',
    format: '',
    tools: [
      {
        name: 'OpenCode',
        repo: 'anomalyco/opencode',
        license: 'MIT',
        format: 'Desktop · CLI',
        use: 'Assign the main model to a planner and the helper to a worker. Permission rules can ask before delegation, file edits or shell commands.',
        guide: 'Permission rules',
        url: 'https://opencode.ai/docs/permissions/',
      },
      {
        name: 'Cline',
        repo: 'cline/cline',
        license: 'Apache-2.0',
        format: 'Editor · CLI',
        use: 'Plan a change, then switch to Act to implement it. In the editor, leave automatic approval off for edits and commands you want to review.',
        guide: 'Auto Approve settings',
        url: 'https://docs.cline.bot/features/auto-approve',
      },
      {
        name: 'Aider',
        repo: 'Aider-AI/aider',
        license: 'Apache-2.0',
        format: 'CLI',
        use: 'Pair an architect model with an editor model. Start with --no-auto-accept-architect to review the proposal before the editor applies it.',
        guide: 'Architect options',
        url: 'https://aider.chat/docs/config/options.html#--auto-accept-architect',
      },
    ],
  },
] as const;

function StarterPrompt({
  pair,
  oversight,
  mainShare,
  exampleGoal,
}: {
  exampleGoal?: string;
  pair: EnrichedPairing;
  oversight: Oversight;
  mainShare: number;
}) {
  const [goal, setGoal] = useState('');
  const [receipt, setReceipt] = useState<{ text: string; copied: boolean } | null>(null);
  const main = pair.orchestrator.name,
    helper = pair.subAgent.name;
  const roles =
    mainShare === 1
      ? 'Use ' + main + ' for the full task.'
      : mainShare === 0
        ? 'Use ' + helper + ' for the full task.'
        : 'Use ' +
          main +
          ' to plan and review. Give independent parts to parallel copies of ' +
          helper +
          '. Give each a fresh context and a distinct scope. Merge and check their results. Worker role: ' +
          pair.pairing.primaryRole;
  const checkpoints =
    mainShare === 0 || mainShare === 1
      ? {
          'hands-on':
            'Ask me to approve the plan and each substantial edit. Bring me the result for review.',
          balanced: 'Ask me to approve the plan. Bring me the finished work for review.',
          'light-touch': 'Proceed with the plan and bring me the finished work for review.',
        }[oversight]
      : OVERSIGHT[oversight].instruction;
  const prompt = [
    goal.trim() || '[Describe the task and the result you want.]',
    roles,
    checkpoints,
  ].join('\n\n');
  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt);
      setReceipt({ text: prompt, copied: true });
    } catch {
      setReceipt({ text: prompt, copied: false });
    }
  }
  return (
    <details className="starter">
      <summary>
        Write &amp; copy a starter prompt for your pair <ChevronDown size={16} strokeWidth={1.6} />
      </summary>
      <div className="starter-body">
        <label for="starter-goal">What do you want to make?</label>
        <textarea
          id="starter-goal"
          name="goal"
          rows={2}
          value={goal}
          onInput={(e) => setGoal(e.currentTarget.value)}
          placeholder="For example, turn my notes into a one-page brief."
        />
        {exampleGoal && !goal.trim() && (
          <Button className="text-action walk-example" onClick={() => setGoal(exampleGoal)}>
            Use the example task
          </Button>
        )}
        <p>{roles}</p>
        <p>{checkpoints}</p>
        <Button className="button primary" onClick={copy}>
          <Copy size={14} strokeWidth={1.6} />
          Copy prompt
        </Button>
        {receipt?.text === prompt && (
          <p className="notice" role="status">
            {receipt.copied ? 'Prompt copied.' : 'Select the prompt below to copy it.'}
          </p>
        )}
        {receipt?.text === prompt && !receipt.copied && (
          <textarea
            id="starter-copy"
            name="starterCopy"
            aria-label="Prompt to copy"
            rows={5}
            value={prompt}
            readOnly
            onFocus={(e) => e.currentTarget.select()}
          />
        )}
      </div>
    </details>
  );
}

export function RunYourPair({
  pair,
  oversight,
  mainShare,
  onPoll,
  guided = false,
  exampleGoal,
}: {
  guided?: boolean;
  onPoll: () => void;
  exampleGoal?: string;
  pair: EnrichedPairing | null;
  oversight: Oversight;
  mainShare: number;
}) {
  const tools = (
    <div className="tool-tracks">
      {tracks.map((track) => (
        <section key={track.title} className="tool-track">
          <header>
            <h3>{track.title}</h3>
            {track.format && <span>{track.format}</span>}
          </header>
          <ul>
            {track.tools.map((t) => (
              <li key={t.repo}>
                <div className="tool-line">
                  <h4>
                    <a
                      href={'https://github.com/' + t.repo}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {t.name} <ArrowUpRight size={14} strokeWidth={1.6} />
                    </a>
                  </h4>
                  <small>
                    {t.license}
                    {t.format !== 'Desktop' && ' · ' + t.format}
                  </small>
                </div>
                <p>{t.use}</p>
                <a className="guide-link" href={t.url} target="_blank" rel="noopener noreferrer">
                  {t.guide} <ArrowUpRight size={12} strokeWidth={1.6} />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
  return (
    <section className="directory site-width" aria-labelledby="directory-title" id="run-tools">
      <h2 id="directory-title">{guided && pair ? 'Starter prompt' : 'Run your pair'}</h2>
      {pair && (
        <StarterPrompt
          pair={pair}
          oversight={oversight}
          mainShare={mainShare}
          exampleGoal={exampleGoal}
        />
      )}
      {pair && (
        <Button className="text-action ask-poll" onClick={onPoll}>
          Ask the community <ArrowUpRight size={14} />
        </Button>
      )}
      {pair ? (
        <details className="walk-tools">
          <summary>
            Choose a tool to run the prompt <ChevronDown size={15} />
          </summary>
          {tools}
        </details>
      ) : (
        tools
      )}
    </section>
  );
}
