import { ArrowUpRight } from 'lucide-preact';
import { CREATOR_LINK } from '../data/links';
import { Button } from './Controls';

export function QuietFooter({
  local,
  onReset,
  onRates,
}: {
  local: boolean;
  onReset: () => void;
  onRates: () => void;
}) {
  return (
    <footer className="site-footer site-width">
      <span>
        Built by{' '}
        <a href={CREATOR_LINK.url} target="_blank" rel="noopener noreferrer">
          {CREATOR_LINK.label} <ArrowUpRight size={12} strokeWidth={1.6} />
        </a>
      </span>
      <Button onClick={onRates}>Rates &amp; math</Button>
      {local && (
        <Button
          onClick={() => {
            if (
              window.confirm(
                'Clear your local votes, saved pairs, custom helpers, and checkpoint preference in this browser?',
              )
            )
              onReset();
          }}
        >
          Clear local choices
        </Button>
      )}
    </footer>
  );
}
