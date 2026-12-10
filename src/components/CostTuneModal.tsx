import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import type {
  EnrichedPairing,
  ModelSpec,
  WorkloadAssumptions,
} from '../types/swarmpair';
import { WorkloadControls } from './WorkloadControls';
import { CostComparisonChart } from './CostComparisonChart';
import { ProviderLogo } from './ProviderLogo';

import { BotConsole } from './BotConsole';
import type { BotReaction, Oversight } from '../data/workbench';
import { formatUsd } from '../lib/economics';

interface CostTuneModalProps {
  selectedPairing: EnrichedPairing | null;
  oversight: Oversight;
  reaction: BotReaction;
  open: boolean;
  onClose: () => void;
  orchestrator: ModelSpec;
  soloCost: number;
  pairings: EnrichedPairing[];
  assumptions: WorkloadAssumptions;
  selectedHarness: string;
  onChangeAssumptions: (next: WorkloadAssumptions) => void;
  onChangeHarness: (harness: string) => void;
  onSelectPairing: (pairingId: string) => void;
}

export function CostTuneModal({
  open,
  onClose,
  orchestrator,
  soloCost,
  pairings,
  selectedPairing,
  oversight,
  reaction,
  assumptions,
  selectedHarness,
  onChangeAssumptions,
  onChangeHarness,
  onSelectPairing,
}: CostTuneModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const isPointerOutside = (
    e: React.PointerEvent<HTMLDialogElement>,
  ): boolean => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cost-tune-title"
      onClose={onClose}
      onPointerDown={(e) => {
        pressedOutsideRef.current = isPointerOutside(e);
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && isPointerOutside(e)) {
          onClose();
        }
        pressedOutsideRef.current = false;
      }}
      className="editorial-dialog"
    >
      <div className="flex items-center justify-between gap-3 border-b border-[#EAE5D8] bg-[#FBF9F2] px-6 py-4">
        <div className="flex items-center gap-2.5">
          <ProviderLogo provider={orchestrator.provider} size={18} />
          <div>
            <h1
              id="cost-tune-title"
              className="editorial-heading text-[22px] font-normal leading-tight text-[#191816]"
            >
              Adjust workload
            </h1>
            <p className="mt-0.5 text-[12px] text-[#6A655C]">
              Choose how the two models share the work. Your cost estimate
              updates as you go.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close cost tuning modal"
          className="cursor-pointer rounded-[4px] border border-[#EAE5D8] bg-[#FFFFFF] p-1.5 text-[#6A655C] transition-colors hover:border-[#BFB7A7] hover:text-[#191816]"
        >
          <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>

      <div className="editorial-scroll overflow-y-auto bg-[#FBF9F2] p-6">
        {selectedPairing && (
          <div className="tune-console">
            <BotConsole
              main={orchestrator}
              helper={selectedPairing.subAgent}
              mainShare={Math.round(assumptions.orchestratorShare * 100)}
              oversight={oversight}
              reaction={reaction}
              paper
            />
            <span>
              <strong>
                {formatUsd(selectedPairing.economics.blendedCost)}
              </strong>{' '}
              / 1M tokens
              <br />≈ 750,000 English words
            </span>
          </div>
        )}
        <WorkloadControls
          assumptions={assumptions}
          selectedHarness={selectedHarness}
          onChangeAssumptions={onChangeAssumptions}
          onChangeHarness={onChangeHarness}
        />

        <CostComparisonChart
          orchestrator={orchestrator}
          soloCost={soloCost}
          pairings={pairings}
          assumptions={assumptions}
          expandedId={null}
          onSelectPairing={(pairingId) => {
            onClose();
            onSelectPairing(pairingId);
          }}
        />
      </div>
    </dialog>
  );
}
