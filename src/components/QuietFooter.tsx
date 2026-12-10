import { ArrowUpRight } from 'lucide-react';
import type { WorkloadAssumptions } from '../types/swarmpair';
import { CREATOR_LINK } from '../data/links';
import { Brand } from './Header';

interface QuietFooterProps {
  assumptions: WorkloadAssumptions;
  selectedHarness: string;
  hasLocalState: boolean;
  onOpenTuneCost: () => void;
  onOpenRatesFormula: () => void;
  onResetLocalState: () => void;
}

export function QuietFooter({
  assumptions,
  selectedHarness,
  hasLocalState,
  onOpenTuneCost,
  onOpenRatesFormula,
  onResetLocalState,
}: QuietFooterProps) {
  const mainShare = Math.round(100 * assumptions.orchestratorShare);
  return (
    <footer className="lab-footer">
      <div className="footer-top">
        <Brand />
        <div>
          <button onClick={onOpenTuneCost}>Adjust workload</button>
          <button onClick={onOpenRatesFormula}>Rates &amp; methodology</button>
          {hasLocalState && (
            <button
              onClick={() => {
                if (
                  window.confirm(
                    'Clear saved pairs, notes, custom pairings, and your review preference from this browser?',
                  )
                )
                  onResetLocalState();
              }}
            >
              Reset local activity
            </button>
          )}
        </div>
      </div>
      <div className="footer-bottom">
        <span>
          Built by{' '}
          <a href={CREATOR_LINK.url} target="_blank" rel="noopener noreferrer">
            {CREATOR_LINK.label} <ArrowUpRight size={12} />
          </a>
        </span>
        <span>
          Workload · {mainShare}% main / {100 - mainShare}% helper
          {assumptions.deepseekTier === 'off-peak' && ' · DeepSeek off-peak'}
          {selectedHarness !== 'All' && ` · ${selectedHarness}`}
        </span>
      </div>
    </footer>
  );
}
