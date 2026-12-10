import { useEffect, useState } from 'preact/hooks';
import { Copy, Download } from 'lucide-preact';
import {
  cardCaption,
  cardTitle,
  renderShareCard,
  type CardMode,
  type CardSpec,
} from '../lib/cardExporter';
import type { ShareCardTheme } from '../types/swarmpair';
import { Button, Modal } from './Controls';

type Props = Omit<CardSpec, 'mode' | 'theme'> & {
  initialMode?: CardMode;
  onClose: () => void;
  onReceipt: () => void;
};
export function ShareCardModal({
  pair,
  shortlist,
  assumptions,
  oversight,
  initialMode = 'pair',
  onClose,
  onReceipt,
}: Props) {
  const [mode, setMode] = useState<CardMode>(initialMode),
    [theme, setTheme] = useState<ShareCardTheme>('light');
  const [preview, setPreview] = useState<{ key: string; url: string } | null>(null),
    [notice, setNotice] = useState(''),
    [manual, setManual] = useState(false),
    [failed, setFailed] = useState(false),
    [retry, setRetry] = useState(0);
  const spec = { pair, shortlist, assumptions, oversight, theme, mode };
  const key = [
    pair.pairing.id,
    theme,
    mode,
    oversight,
    assumptions.orchestratorShare,
    assumptions.cacheHitRate,
    assumptions.profile,
    assumptions.deepseekTier,
    ...shortlist.map((row) => row.pairing.id),
  ].join('|');
  useEffect(() => {
    let active = true,
      url = '';
    setFailed(false);
    setNotice('');
    setManual(false);
    renderShareCard(spec)
      .then((blob) => {
        if (active) {
          url = URL.createObjectURL(blob);
          setPreview({ key, url });
        }
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [key, retry]);
  const url = preview?.key === key ? preview.url : null;
  async function copy() {
    try {
      await navigator.clipboard.writeText(cardCaption(spec));
      setNotice('Caption copied.');
      onReceipt();
    } catch {
      setManual(true);
      setNotice('Select the caption to copy it.');
    }
  }
  return (
    <Modal id="share" title="Export card" onClose={onClose}>
      <div className="card-controls">
        <div className="segments" role="group" aria-label="Card format">
          {(['pair', 'poll'] as const).map((m) => (
            <Button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>
              {m === 'pair' ? 'My Swarm Pair' : 'Ask Community Poll'}
            </Button>
          ))}
        </div>
        <div className="segments" role="group" aria-label="Card theme">
          {(['light', 'dark'] as const).map((t) => (
            <Button key={t} aria-pressed={theme === t} onClick={() => setTheme(t)}>
              {t === 'light' ? 'Buttermilk light' : 'Forest ink dark'}
            </Button>
          ))}
        </div>
      </div>
      <div className="card-preview" aria-busy={!url && !failed}>
        {url ? (
          <img src={url} width={2400} height={1350} alt={cardTitle(spec)} />
        ) : failed ? (
          <Button onClick={() => setRetry(retry + 1)}>Retry card preview</Button>
        ) : (
          <span>Preparing card…</span>
        )}
      </div>
      <div className="card-actions">
        {url ? (
          <a
            className="button primary"
            href={url}
            download={'swarmpair-' + mode + '-' + theme + '.png'}
            onClick={() => {
              setNotice('PNG downloaded.');
              onReceipt();
            }}
          >
            <Download size={15} strokeWidth={1.6} />
            Download PNG
          </a>
        ) : (
          <Button className="button primary" disabled>
            Download PNG
          </Button>
        )}
        <Button className="text-action" onClick={copy}>
          <Copy size={14} strokeWidth={1.6} />
          Copy caption
        </Button>
        <small>2400 × 1350</small>
      </div>
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {manual && (
        <textarea
          id="caption-copy"
          name="captionCopy"
          readOnly
          aria-label="Caption to copy"
          value={cardCaption(spec)}
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
    </Modal>
  );
}
