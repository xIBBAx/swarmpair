import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Link2, X } from 'lucide-react';
import type {
  EnrichedPairing,
  ModelSpec,
  ShareCardTheme,
  WorkloadAssumptions,
} from '../types/swarmpair';
import {
  buildSuggestedSocialText,
  downloadShareCardPng,
  loadShareCardAssets,
  renderSelectedCard,
  renderShareCardToCanvas,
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
}: ShareCardModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [theme, setTheme] = useState<ShareCardTheme>('light');
  const [scope, setScope] = useState<'pair' | 'list'>('pair');
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState('');
  const [manualCopy, setManualCopy] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (open && !dialog.current?.open) {
      setScope('pair');
      dialog.current?.showModal();
    } else if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);
  useEffect(() => {
    if (!open || !selectedPairing) return;
    let stale = false;
    setReady(false);
    setNotice('');
    setManualCopy('');
    async function paint() {
      const brand = await loadShareCardAssets();
      const art = new Image();
      if (scope === 'pair') {
        art.src = '/models/cutaway.webp';
        await art.decode();
      }
      if (stale || !canvas.current || !selectedPairing) return;
      if (scope === 'pair')
        renderSelectedCard(
          canvas.current,
          selectedPairing,
          assumptions,
          theme,
          brand,
          art,
        );
      else
        renderShareCardToCanvas(
          canvas.current,
          { orchestrator, soloCost, assumptions, theme, topPairings },
          brand,
        );
      setReady(true);
    }
    void paint().catch(() => {
      if (!stale) setNotice('The preview could not load.');
    });
    return () => {
      stale = true;
    };
  }, [
    open,
    scope,
    theme,
    selectedPairing,
    assumptions,
    orchestrator,
    soloCost,
    topPairings,
    retry,
  ]);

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
  async function download() {
    if (!canvas.current || !ready || !selectedPairing) return;
    try {
      const id =
        scope === 'pair'
          ? selectedPairing.pairing.id
          : orchestrator.id + '-shortlist';
      await downloadShareCardPng(
        canvas.current,
        `swarmpair-${id}-${theme}.png`,
      );
      setNotice('PNG downloaded.');
    } catch {
      setNotice('Download failed. Please try again.');
    }
  }
  const localHost = ['localhost', '127.0.0.1', '[::1]'].includes(
    window.location.hostname,
  );
  const text = buildSuggestedSocialText(
    scope === 'pair' && selectedPairing ? [selectedPairing] : topPairings,
    assumptions,
  );
  return (
    <dialog
      ref={dialog}
      className="editorial-dialog share-studio"
      aria-labelledby="share-card-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) {
          const r = dialog.current.getBoundingClientRect();
          if (
            event.clientX < r.left ||
            event.clientX > r.right ||
            event.clientY < r.top ||
            event.clientY > r.bottom
          )
            onClose();
        }
      }}
    >
      <header className="studio-heading">
        <div>
          <h2 id="share-card-title">Share your comparison</h2>
          <p>
            {orchestrator.name}
            {scope === 'pair' && selectedPairing
              ? ' + ' + selectedPairing.subAgent.name
              : ' · ' + topPairings.length + ' shortlisted helpers'}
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
              aria-pressed={scope === 'pair'}
              onClick={() => setScope('pair')}
            >
              Selected pair
            </button>
            <button
              aria-pressed={scope === 'list'}
              onClick={() => setScope('list')}
            >
              Shortlist ({topPairings.length})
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
                {t === 'light' ? 'Paper' : 'Ink'}
              </button>
            ))}
          </div>
        </div>
        <canvas
          ref={canvas}
          width="2400"
          height="1350"
          className="studio-preview"
          aria-label={
            scope === 'pair'
              ? `Share card for ${selectedPairing?.subAgent.name} and ${orchestrator.name}`
              : `Shortlist for ${orchestrator.name}`
          }
          role="img"
        />
        <p className="share-caption">
          {scope === 'list'
            ? 'Up to three helpers from the current filters and sort order.'
            : localHost
              ? 'This preview runs on your computer. The PNG can be shared anywhere.'
              : !shareUrl
                ? 'This custom pair lives in your browser. Share the image or summary.'
                : 'A comparison link opens this pair with the same workload settings.'}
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
        <div className="studio-notice" role="status">
          {notice}
          {!ready && notice && (
            <button onClick={() => setRetry((n) => n + 1)}>
              Retry preview
            </button>
          )}
        </div>
      </div>
      <footer className="studio-footer">
        <div>
          {scope === 'pair' && shareUrl && (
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
            onClick={() => copy(text, 'Summary copied.')}
          >
            <Copy size={14} />
            Copy summary
          </button>
        </div>
        <button
          className="action dark-action"
          onClick={download}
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
