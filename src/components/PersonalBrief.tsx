import { useState } from 'react';
import { ChevronDown, ClipboardPenLine, Copy, Download } from 'lucide-react';
import { OVERSIGHT, type Oversight } from '../data/workbench';
import { downloadBlob } from '../lib/download';
import { briefRoles } from '../lib/practiceOutput';
import type { EnrichedPairing } from '../types/swarmpair';

interface BriefProps {
  pair: EnrichedPairing | null;
  oversight: Oversight;
  onReceipt: () => void;
}

export function PersonalBrief({ pair, oversight, onReceipt }: BriefProps) {
  const [goal, setGoal] = useState('');
  const [receipt, setReceipt] = useState({ brief: '', message: '' });
  const brief =
    goal.trim() && pair
      ? [
          '# Handoff brief',
          '',
          '## Goal',
          goal.trim(),
          '',
          '## Pair and checkpoints',
          briefRoles(pair, oversight),
          '',
          '## Return to me',
          'Include the finished work, any outstanding questions, and the checks you actually ran.',
          '',
        ].join('\n')
      : '';

  async function copy() {
    try {
      await navigator.clipboard.writeText(brief);
      setReceipt({
        brief,
        message: 'Brief copied. Paste it into your chosen tool.',
      });
      onReceipt();
    } catch {
      setReceipt({
        brief,
        message:
          'Clipboard unavailable. Use Download brief to keep the Markdown file.',
      });
    }
  }
  function download() {
    downloadBlob(
      new Blob([brief], { type: 'text/markdown;charset=utf-8' }),
      'swarmpair-handoff.md',
    );
    setReceipt({ brief, message: 'Handoff brief downloaded.' });
    onReceipt();
  }

  return (
    <details className="personal-brief">
      <summary>
        <ClipboardPenLine size={16} />
        Prepare your own handoff brief <ChevronDown size={14} />
      </summary>
      <div className="brief-form">
        <div>
          <label htmlFor="personal-goal">
            What do you want your pair to make or change?
          </label>
          <textarea
            id="personal-goal"
            rows={3}
            autoComplete="off"
            value={goal}
            onChange={(e) => setGoal(e.currentTarget.value)}
            placeholder="For example, turn my interview notes into a one-page summary and keep every quote verbatim."
          />
          <p>Your draft stays in this tab until you copy or download it.</p>
        </div>
        <div className="brief-settings">
          {pair ? (
            <>
              <strong>
                {pair.orchestrator.shortName} + {pair.subAgent.shortName}
              </strong>
              <p>
                {OVERSIGHT[oversight].label} ·{' '}
                {OVERSIGHT[oversight].description}
              </p>
            </>
          ) : (
            <a href="#workbench">Select a helper to finish the brief</a>
          )}
          <p>Set the matching permissions in the tool you choose.</p>
          <div className="sample-actions">
            <button disabled={!brief} onClick={copy}>
              <Copy size={14} />
              Copy brief
            </button>
            <button disabled={!brief} onClick={download}>
              <Download size={14} />
              Download brief
            </button>
          </div>
          <p className="output-notice" role="status">
            {receipt.brief === brief && receipt.message}
          </p>
        </div>
      </div>
    </details>
  );
}
