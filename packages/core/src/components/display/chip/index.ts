export { EmptyTortillaChip } from './chip';

export interface ChipProps {
  label?: string;
  removable?: boolean;
  disabled?: boolean;
  removeAriaLabel?: string;
  outerClass?: string;
  closeButtonClass?: string;
}
