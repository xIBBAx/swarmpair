import { ArrowUpRight } from 'lucide-preact';
import { BRAND_PATHS } from '../lib/artwork';
import type { ActiveSheet } from '../types/swarmpair';
import { Button } from './Controls';

export function Brand({ onHome }: { onHome?: () => void }) {
  return (
    <a
      className="brand"
      href="#top"
      aria-label="SwarmPair home"
      onClick={
        onHome
          ? (event) => {
              if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
              event.preventDefault();
              onHome();
            }
          : undefined
      }
    >
      <svg viewBox="0 0 220 215" aria-hidden="true">
        {BRAND_PATHS.map((d, i) => (
          <path key={d} d={d} fill={i === 2 ? 'var(--accent-green)' : 'currentColor'} />
        ))}
      </svg>
      SwarmPair
    </a>
  );
}
export function Header({
  onSheet,
  canExport,
}: {
  onSheet: (sheet: ActiveSheet) => void;
  canExport: boolean;
}) {
  return (
    <header className="site-header" id="top">
      <div className="site-width nav-row">
        <Brand />
        <nav aria-label="Main navigation">
          <a className="desktop-nav" href="#workbench">
            Workbench
          </a>
          <a className="desktop-nav" href="#benchmarks">Benchmarks</a>
          <a href="#run-tools" aria-label="Run your pair">
            <span className="desktop-nav">Run your pair</span>
            <span className="mobile-nav">Tools</span>
          </a>
          <Button id="header-rates" onClick={() => onSheet({ kind: 'rates' })}>
            <span className="desktop-nav">Rate sheet</span>
            <span className="mobile-nav">Rates</span>
          </Button>
        </nav>
        <Button
          className="button ink"
          id="header-export"
          disabled={!canExport}
          onClick={() => onSheet({ kind: 'share' })}
        >
          Export card <ArrowUpRight size={15} strokeWidth={1.6} />
        </Button>
      </div>
    </header>
  );
}
