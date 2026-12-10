import { Check } from 'lucide-preact';
import { ORCHESTRATOR_MODELS } from '../data/models';
import { calculateModelBreakdown, formatUsd } from '../lib/economics';
import type { WorkloadAssumptions } from '../types/swarmpair';
import { ProviderLogo } from './ProviderLogo';
import { Button } from './Controls';
export function OrchestratorTabs({
  selected,
  onSelect,
  assumptions,
  guided = false,
}: {
  selected: string;
  onSelect: (id: string) => void;
  assumptions: WorkloadAssumptions;
  guided?: boolean;
}) {
  return (
    <section id="planner" className="planner-section" aria-labelledby="planner-title">
      <div className="section-line">
        <h2 id="planner-title">{guided ? 'Solo estimates' : 'Choose a main AI'}</h2>
        <span>Estimated solo cost per 750k English words</span>
      </div>
      <div className="main-options" id="main-options" role="group" aria-label="Main AI">
        {ORCHESTRATOR_MODELS.map((m) => (
          <Button
            key={m.id}
            id={'planner-' + m.id}
            aria-pressed={selected === m.id}
            onClick={() => onSelect(m.id)}
          >
            <span className="model-id">
              <ProviderLogo provider={m.provider} />
              <strong>{m.name}</strong>
            </span>
            <span className="option-cost">
              {formatUsd(calculateModelBreakdown(m, assumptions).effectivePerM)}{' '}
              <i>{selected === m.id && <Check size={12} strokeWidth={1.6} />}</i>
            </span>
          </Button>
        ))}
      </div>
    </section>
  );
}
