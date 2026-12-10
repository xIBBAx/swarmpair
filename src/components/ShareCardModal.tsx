import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Link2, X } from 'lucide-react';
import type {
  EnrichedPairing,
  ModelSpec,
  ShareCardTheme,
  WorkloadAssumptions,
} from '../types/swarmpair';
import { OVERSIGHT, type Oversight } from '../data/workbench';
import { BotConsole, RoleBot } from './BotConsole';
import {
  buildSuggestedSocialText,
  downloadShareCardPng,
  loadConsoleArt,
  loadShareCardAssets,
  renderSelectedCard,
  renderShareCardToCanvas,
  shareHeadline,
  type CardMode,
} from '../lib/cardExporter';

interface ShareCardModalProps {
  open: boolean;
  onClose: () => void;
  orchestrator: ModelSpec;
  soloCost: number;
  topPairings: EnrichedPairing[];
  selectedPairing: EnrichedPairing | null;
  shareUrl: string | null;
  assumptions: WorkloadAssumptions;
  oversight: Oversight;
  onExport: () => void;
}

export function ShareCardModal({
  open,
  onClose,
  orchestrator,
  soloCost,
  topPairings,
  selectedPairing,
  shareUrl,
  assumptions,
  oversight,
  onExport,
}: ShareCardModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [theme, setTheme] = useState<ShareCardTheme>('light');
  const [mode, setMode] = useState<CardMode>('pair');
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState('');
  const [manualCopy, setManualCopy] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (open && !dialog.current?.open) {
      setMode('pair');
      dialog.current?.showModal();
    } else if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);

  useEffect(() => {
    if (!open || !selectedPairing || !svg.current) return;
    let stale = false;
    setReady(false);
    setNotice('');
    setManualCopy('');
    Promise.all([loadShareCardAssets(), loadConsoleArt(svg.current)])
      .then(([brand, art]) => {
        if (stale || !canvas.current) return;
        renderSelectedCard(
          canvas.current,
          selectedPairing,
          assumptions,
          theme,
          brand,
          art,
          mode,
          oversight,
        );
        setReady(true);
      })
      .catch(() => {
        if (!stale) setNotice('The preview could not load.');
      });
    return () => {
      stale = true;
    };
  }, [open, mode, theme, selectedPairing, assumptions, oversight, retry]);

  async function copy(text: string, success: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice(success);
      setManualCopy('');
    } catch {
      setManualCopy(text);
      setNotice('Select and copy the text below.');
    }
  }

  async function download(shortlist = false) {
    if (!canvas.current || !ready || !selectedPairing) return;
    try {
      let source = canvas.current;
      let id = selectedPairing.pairing.id + '-' + mode;
      if (shortlist) {
        source = document.createElement('canvas');
        const brand = await loadShareCardAssets();
        renderShareCardToCanvas(
          source,
          { orchestrator, soloCost, assumptions, theme, topPairings },
          brand,
        );
        id = orchestrator.id + '-shortlist';
      }
      await downloadShareCardPng(source, `swarmpair-${id}-${theme}.png`);
      setNotice('PNG downloaded.');
      onExport();
    } catch {
      setNotice('Download failed. Please try again.');
    }
  }

  const localHost = ['localhost', '127.0.0.1', '[::1]'].includes(
    window.location.hostname,
  );
  const headline = selectedPairing ? shareHeadline(selectedPairing, mode) : '';
  const text =
    selectedPairing &&
    [
      headline,
      OVERSIGHT[oversight].rule,
      buildSuggestedSocialText([selectedPairing], assumptions),
      'Strength: ' + selectedPairing.topUnderrated.label,
      'Watch for: ' + selectedPairing.topOverrated.label,
    ].join('\n');

  return (
    <dialog
      ref={dialog}
      className="editorial-dialog share-studio"
      aria-labelledby="share-card-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target !== dialog.current) return;
        const r = dialog.current.getBoundingClientRect();
        if (
          event.clientX < r.left ||
          event.clientX > r.right ||
          event.clientY < r.top ||
          event.clientY > r.bottom
        )
          onClose();
      }}
    >
      <header className="studio-heading">
        <div>
          <h2 id="share-card-title">Share your comparison</h2>
          <p>
            {orchestrator.name} + {selectedPairing?.subAgent.name}
          </p>
        </div>
        <button
          className="icon-control"
          aria-label="Close share card studio"
          onClick={onClose}
        >
          <X size={18} />
        </button>
      </header>
      <div className="studio-scroll editorial-scroll">
        <div className="studio-tools">
          <div className="segmented" role="group" aria-label="Card content">
            <button
              aria-pressed={mode === 'pair'}
              onClick={() => setMode('pair')}
            >
              Share My Pair
            </button>
            <button
              aria-pressed={mode === 'poll'}
              onClick={() => setMode('poll')}
            >
              Ask Community Poll
            </button>
          </div>
          <div
            className="segmented"
            role="group"
            aria-label="Share card visual theme"
          >
            {(['light', 'dark'] as const).map((t) => (
              <button
                key={t}
                aria-pressed={theme === t}
                onClick={() => setTheme(t)}
              >
                <i className={'theme-swatch ' + t} />
                {t === 'light' ? 'Buttermilk Light' : 'Forest Ink Dark'}
              </button>
            ))}
          </div>
        </div>
        {selectedPairing && (
          <div hidden aria-hidden="true">
            <BotConsole
              svgRef={svg}
              main={orchestrator}
              helper={selectedPairing.subAgent}
              mainShare={Math.round(100 * assumptions.orchestratorShare)}
              oversight={oversight}
              paper={theme === 'light'}
              exportArt
            />
          </div>
        )}
        <canvas
          ref={canvas}
          width="2400"
          height="1350"
          className="studio-preview"
          aria-label={headline + ' ' + (selectedPairing?.subAgent.name ?? '')}
          role="img"
        />
        <p className="share-caption">
          {localHost
            ? 'This preview runs on your computer. Share the PNG anywhere.'
            : !shareUrl
              ? 'This custom pair lives in your browser. Share the image or summary.'
              : 'A comparison link restores the pair, workload, and human checkpoints.'}
        </p>
        {manualCopy && (
          <textarea
            className="manual-copy"
            readOnly
            aria-label="Text to copy"
            value={manualCopy}
            onFocus={(e) => e.currentTarget.select()}
          />
        )}
        <div className="share-status-row">
          <div className="studio-notice" role="status">
            {notice === 'PNG downloaded.' && (
              <span className="export-receipt" aria-hidden="true">
                <RoleBot role="main" paired reaction="check" />
                <RoleBot role="helper" paired reaction="check" />
              </span>
            )}
            {notice}
            {!ready && notice && (
              <button onClick={() => setRetry((n) => n + 1)}>
                Retry preview
              </button>
            )}
          </div>
          <button
            className="shortlist-download"
            disabled={!ready}
            onClick={() => download(true)}
          >
            Download shortlist ({topPairings.length})
          </button>
        </div>
      </div>
      <footer className="studio-footer">
        <div>
          {shareUrl && (
            <button
              className="action outline-action"
              onClick={() => copy(shareUrl, 'Comparison link copied.')}
            >
              <Link2 size={15} />
              {localHost ? 'Copy local link' : 'Copy link'}
            </button>
          )}
          <button
            className="action outline-action"
            onClick={() => text && copy(text, 'Summary copied.')}
          >
            <Copy size={14} />
            Copy summary
          </button>
        </div>
        <button
          className="action dark-action"
          onClick={() => download()}
          disabled={!ready}
        >
          {notice === 'PNG downloaded.' ? (
            <Check size={15} />
          ) : (
            <Download size={15} />
          )}
          Download PNG
        </button>
      </footer>
    </dialog>
  );
}
