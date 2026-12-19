export { EmptyTortillaButton } from './button';

export interface ButtonProps {
  label?: string;
  outerClass?: string;
  labelClass?: string;
  startIconClass?: string;
  endIconClass?: string;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  ariaLabel?: string;
  ariaDescribedby?: string;
}
