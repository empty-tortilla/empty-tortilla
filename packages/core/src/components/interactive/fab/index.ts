export { EmptyTortillaFab } from './fab';
export type { FabPosition } from './fab';

export interface FabProps {
  label?: string;
  position?: 'bottom-end' | 'bottom-start' | 'top-end' | 'top-start';
  offset?: string | number;
  disabled?: boolean;
  ariaLabel?: string | null;
  ariaLabelledby?: string;
  outerClass?: string;
  labelClass?: string;
  startIconClass?: string;
  endIconClass?: string;
}
