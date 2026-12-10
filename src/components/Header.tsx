import { ArrowUpRight, Plus } from 'lucide-react';

export function Brand() {
  return (
    <a className="brand" href="#top" aria-label="SwarmPair home">
      <img src="/brand/swarmpair.png" alt="SwarmPair" width="172" height="34" />
    </a>
  );
}

interface HeaderProps {
  canExport: boolean;
  onOpenShareCard: () => void;
  onOpenSubmitDrawer: () => void;
  onOpenRates: () => void;
}

export function Header({
  canExport,
  onOpenShareCard,
  onOpenSubmitDrawer,
  onOpenRates,
}: HeaderProps) {
  return (
    <header className="site-header">
      <div className="site-width header-inner">
        <Brand />
        <nav aria-label="Main navigation" className="main-nav">
          <a href="#workbench">Workbench</a>
          <a href="#run-tools">Run your pair</a>
          <button onClick={onOpenRates}>Rate sheet</button>
        </nav>
        <div className="header-actions">
          <button
            onClick={onOpenSubmitDrawer}
            className="action outline-action"
          >
            <Plus size={15} /> Add pairing
          </button>
          <button
            onClick={onOpenShareCard}
            className="action dark-action"
            disabled={!canExport}
          >
            Export card <ArrowUpRight size={15} />
          </button>
        </div>
      </div>
    </header>
  );
}
