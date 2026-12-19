export { EmptyTortillaCheckboxGroup } from './checkbox-group';

export interface CheckboxGroupProps {
  value?: string[] | string;
  defaultValue?: string[] | string;
  name?: string;
  disabled?: boolean;
  readonly?: boolean;
  invalid?: boolean;
  required?: boolean;
  requiredMessage?: string;
  requiredText?: string;
  label?: string;
  ariaLabel?: string | null;
  ariaLabelledby?: string;
  helperText?: string;
  errorText?: string;
  outerClass?: string;
  legendClass?: string;
  itemsClass?: string;
  helperClass?: string;
  errorClass?: string;
}
