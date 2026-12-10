import { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import type { ModelSpec } from '../types/swarmpair';
import { RoleBot } from './BotConsole';
import type { BotReaction } from '../data/workbench';
import { formatRateCompact, TOKEN_EXPLANATION } from '../lib/economics';
import { ProviderLogo } from './ProviderLogo';

interface OrchestratorTabsProps {
  orchestrators: ModelSpec[];
  activeId: string;
  paired: boolean;
  reaction: BotReaction;
  onSelect: (id: string) => void;
}

export function OrchestratorTabs({
  orchestrators,
  activeId,
  paired,
  reaction,
  onSelect,
}: OrchestratorTabsProps) {
  const [expanded, setExpanded] = useState(true);
  return (
    <section
      id="workbench"
      className="main-picker"
      aria-labelledby="planner-heading"
    >
      <div className="section-heading">
        <div className="step-heading">
          <RoleBot
            role="main"
            model={orchestrators.find((model) => model.id === activeId)}
            paired={paired && expanded}
            reaction={reaction}
          />
          <h2 id="planner-heading">
            <button
              className="step-disclosure"
              aria-expanded={expanded}
              aria-controls="main-options"
              onClick={() => setExpanded(!expanded)}
            >
              Choose a main AI <ChevronDown size={15} />
            </button>
          </h2>
        </div>
        <span className="rate-key" title={TOKEN_EXPLANATION}>
          Read / write prices per 1M tokens <span>≈ 750,000 English words</span>
        </span>
      </div>
      <div
        hidden={!expanded}
        id="main-options"
        className="main-choices"
        role="group"
        aria-label="Main AI models"
      >
        {orchestrators.map((model) => {
          const active = activeId === model.id;
          return (
            <button
              key={model.id}
              className="main-choice"
              aria-pressed={active}
              onClick={() => onSelect(model.id)}
            >
              <span className="model-identity">
                <ProviderLogo provider={model.provider} size={20} />
                <span>{model.name}</span>
              </span>
              <span className="choice-bottom">
                <span className="choice-rate">
                  {formatRateCompact(model.rates.inputPerM)} <span>/</span>{' '}
                  {formatRateCompact(model.rates.outputPerM)}
                </span>
                <span className="selection-dot" aria-hidden="true">
                  {active && <Check size={10} strokeWidth={3} />}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
