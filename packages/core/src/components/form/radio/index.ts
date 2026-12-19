export { EmptyTortillaRadio } from './radio';

export interface RadioProps {
  value: string;
  label?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  requiredMessage?: string;
  name?: string;
  inputId?: string;
  ariaLabel?: string | null;
  ariaLabelledby?: string;
  outerClass?: string;
  fieldClass?: string;
  inputClass?: string;
  labelClass?: string;
}
