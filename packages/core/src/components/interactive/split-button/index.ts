export { EmptyTortillaSplitButton } from './split-button';

export interface SplitButtonProps {
  label?: string;
  menuLabel?: string;
  groupLabel?: string;
  menuAriaLabel?: string;
  disabled?: boolean;
  placement?: 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end';
  type?: 'button' | 'submit' | 'reset';
  outerClass?: string;
  buttonClass?: string;
  triggerClass?: string;
  panelClass?: string;
  menuClass?: string;
  itemClass?: string;
}
