export { EmptyTortillaTransfer } from './transfer';

export interface TransferProps {
  sourceLabel?: string;
  targetLabel?: string;
  moveToTargetLabel?: string;
  moveToSourceLabel?: string;
  value?: string[];
  defaultValue?: string[];
  disabled?: boolean;
  outerClass?: string;
  paneClass?: string;
  headerClass?: string;
  listboxClass?: string;
  controlsClass?: string;
  moveButtonClass?: string;
}
