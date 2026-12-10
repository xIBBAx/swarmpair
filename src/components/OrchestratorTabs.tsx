import { useState } from 'preact/hooks';
import { Check, Search } from 'lucide-preact';
import { loadDirectory, MODEL_BY_ID, MODELS, unlistedModel } from '../data/models';
import { PROVIDER_PRICING_LINKS } from '../data/links';
import type { ModelSpec } from '../types/swarmpair';
import { ProviderLogo } from './ProviderLogo';
import { Button } from './Controls';

const normalize = (text: string) =>
  text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
export function OrchestratorTabs({
  selected,
  onSelect,
}: {
  selected: string;
  onSelect: (id: string) => void;
}) {
  const main = MODEL_BY_ID[selected]!;
  const [tier, setTier] = useState(main.tier);
  const [query, setQuery] = useState(main.tier === 'search' ? main.name : '');
  const [limit, setLimit] = useState(6);
  const [directory, setDirectory] = useState<ModelSpec[]>(() => Object.values(MODEL_BY_ID));
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'failed'>('idle');
  function expand() {
    if (state === 'loading' || state === 'ready') return;
    setState('loading');
    void loadDirectory().then(
      (models) => {
        setDirectory(models);
        setState('ready');
      },
      () => setState('failed'),
    );
  }
  const term = normalize(query) || query.trim();
  const candidates = directory.filter((m) =>
    term
      ? normalize([m.name, m.publisher ?? m.provider, m.apiModelId].join(' ')).includes(term)
      : m.tier === tier,
  );
  const shown = candidates.slice(0, limit);
  if (!term && tier === main.tier && !shown.some((m) => m.id === selected)) {
    if (shown.length === limit) shown.pop();
    shown.unshift(main);
  }
  function choose(model: ModelSpec) {
    onSelect(model.id);
    setTier(model.tier);
    setQuery(model.tier === 'search' ? model.name : '');
    if (!directory.some((m) => m.id === model.id)) setDirectory(Object.values(MODEL_BY_ID));
    setLimit(6);
  }
  return (
    <section id="planner" className="planner-section" aria-labelledby="planner-title">
      <div className="section-line">
        <h2 id="planner-title">Pick your main AI</h2>
      </div>
      <div className="picker-bar">
        <div className="segments" role="group" aria-label="Main model tier">
          {(['flagship', 'small'] as const).map((t) => (
            <Button
              key={t}
              aria-pressed={!term && tier === t}
              onClick={() => {
                setTier(t);
                setLimit(6);
                setQuery('');
              }}
            >
              {t === 'flagship' ? 'Flagship Mains' : 'Small & Fast Mains'}
            </Button>
          ))}
        </div>
        <label className="model-search">
          <Search size={15} aria-hidden="true" />
          <input
            id="main-search"
            name="mainSearch"
            type="search"
            aria-label="Search any model from the last year"
            placeholder="Search any model from the last year..."
            value={query}
            maxLength={80}
            onFocus={expand}
            onInput={(e) => {
              setQuery(e.currentTarget.value);
              setLimit(6);
              expand();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && shown[0] && term) choose(shown[0]);
            }}
          />
        </label>
      </div>
      <div className="main-options" id="main-options" role="group" aria-label="Main AI">
        {shown.map((m) => (
          <Button
            key={m.id}
            id={'planner-' + m.id}
            aria-pressed={selected === m.id}
            onClick={() => choose(m)}
          >
            <span className="model-id">
              <ProviderLogo provider={m.provider} size={17} />
              <strong>{m.name}</strong>
            </span>
            <span className="option-trait">
              {m.publisher ?? m.provider} · {m.trait}
              {selected === m.id && <Check size={12} />}
            </span>
          </Button>
        ))}
      </div>
      <div className="picker-foot">
        <span>
          {main.released ? (
            <>
              {main.shortName} · released {main.released} ·{' '}
              <a
                href={main.source ?? PROVIDER_PRICING_LINKS[main.provider].url}
                target="_blank"
                rel="noreferrer"
              >
                {main.local ? 'Model card' : 'Published rates'}
              </a>
            </>
          ) : (
            'User-entered model · release and rates unverified'
          )}
        </span>
        {(candidates.length > limit ||
          (!term && state === 'idle' && directory.length === MODELS.length)) && (
          <Button
            className="text-action"
            onClick={() => {
              expand();
              setLimit(limit + 12);
            }}
          >
            More models
          </Button>
        )}
      </div>
      {term && !shown.length && (
        <p className="no-matches" role="status">
          {state === 'loading' ? (
            'Searching the model directory…'
          ) : (
            <>
              {state === 'failed'
                ? 'The extended directory could not load. '
                : 'No verified match. '}
              {state === 'failed' && (
                <Button className="text-action" onClick={expand}>
                  Retry search
                </Button>
              )}{' '}
              <Button
                className="text-action"
                onClick={() => {
                  const m = unlistedModel(query);
                  if (m) choose(m);
                }}
              >
                Use “{query.trim()}” as an unlisted main
              </Button>
            </>
          )}
        </p>
      )}
    </section>
  );
}
