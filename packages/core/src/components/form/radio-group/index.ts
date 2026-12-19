export { EmptyTortillaRadioGroup } from './radio-group';

export interface RadioGroupProps {
  value?: string;
  defaultValue?: string;
  name?: string;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  requiredMessage?: string;
  invalid?: boolean;
  label?: string;
  ariaLabel?: string | null;
  ariaLabelledby?: string;
  helperText?: string;
  errorText?: string;
  outerClass?: string;
  legendClass?: string;
  itemsClass?: string;
}
