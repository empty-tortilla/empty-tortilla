export { EmptyTortillaCopyButton } from './copy-button';

export interface CopyButtonProps {
  value: string;
  label?: string;
  copiedLabel?: string;
  resetDelay?: number;
  disabled?: boolean;
  outerClass?: string;
  labelClass?: string;
  startIconClass?: string;
  endIconClass?: string;
}
