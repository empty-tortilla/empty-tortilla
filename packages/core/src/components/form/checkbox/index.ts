export { EmptyTortillaCheckbox } from './checkbox';

export interface CheckboxProps {
  label?: string;
  helperText?: string;
  errorText?: string;
  value?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  indeterminate?: boolean;
  invalid?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  requiredMessage?: string;
  name?: string;
  inputId?: string;
  ariaDescribedby?: string;
  ariaLabel?: string | null;
  ariaLabelledby?: string;
  outerClass?: string;
  fieldClass?: string;
  inputClass?: string;
  labelClass?: string;
  helperClass?: string;
  errorClass?: string;
}
