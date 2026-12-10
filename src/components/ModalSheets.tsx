import '../styles/sheets.css';
import { CustomHelperModal } from './CustomHelperModal';
import { RatesModal } from './RatesModal';
import { ShareCardModal } from './ShareCardModal';
import type { Oversight } from '../data/workbench';
import type {
  ActiveSheet,
  EnrichedPairing,
  ModelSpec,
  PairingEntry,
  WorkloadAssumptions,
} from '../types/swarmpair';

interface SheetProps {
  sheet: ActiveSheet;
  pair: EnrichedPairing | null;
  main: ModelSpec;
  shortlist: EnrichedPairing[];
  assumptions: WorkloadAssumptions;
  oversight: Oversight;
  onClose: () => void;
  onCreate: (entry: PairingEntry) => void;
  onReceipt: () => void;
}
export function ModalSheets({
  sheet,
  pair,
  main,
  shortlist,
  assumptions,
  oversight,
  onClose,
  onCreate,
  onReceipt,
}: SheetProps) {
  switch (sheet.kind) {
    case 'none':
      return null;
    case 'custom-helper':
      return <CustomHelperModal main={main} onCreate={onCreate} onClose={onClose} />;
    case 'rates':
      return <RatesModal assumptions={assumptions} onClose={onClose} />;
    case 'share':
      return pair ? (
        <ShareCardModal
          initialMode={sheet.mode}
          pair={pair}
          shortlist={shortlist}
          assumptions={assumptions}
          oversight={oversight}
          onClose={onClose}
          onReceipt={onReceipt}
        />
      ) : null;
    default: {
      const exhaustive: never = sheet;
      return exhaustive;
    }
  }
}
