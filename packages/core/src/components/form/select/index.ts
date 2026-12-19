export { EmptyTortillaSelect } from './select';

export interface SelectProps {
  label?: string;
  helperText?: string;
  errorText?: string;
  placeholder?: string;
  value?: string;
  invalid?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  multiple?: boolean;
  name?: string;
  inputId?: string;
  ariaDescribedby?: string;
  size?: number;
  outerClass?: string;
  labelClass?: string;
  selectWrapperClass?: string;
  selectClass?: string;
  helperClass?: string;
  errorClass?: string;
}
