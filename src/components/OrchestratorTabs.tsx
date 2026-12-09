import { Check } from 'lucide-react';
import type { ModelSpec } from '../types/swarmpair';
import { formatRateCompact } from '../lib/economics';
import { ProviderLogo } from './ProviderLogo';

interface OrchestratorTabsProps {
  orchestrators: ModelSpec[];
  activeId: string;
  onSelect: (id: string) => void;
}

export function OrchestratorTabs({
  orchestrators,
  activeId,
  onSelect,
}: OrchestratorTabsProps) {
  return (
    <section
      id="workbench"
      className="main-picker"
      aria-labelledby="planner-heading"
    >
      <div className="section-heading">
        <div className="step-heading">
          <img
            className="role-portrait"
            src="/models/main.webp"
            alt=""
            width="50"
            height="50"
          />
          <h2 id="planner-heading">Choose a main AI</h2>
        </div>
        <span className="rate-key">Input / output prices per 1M tokens</span>
      </div>
      <div className="main-choices" role="group" aria-label="Main AI models">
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
