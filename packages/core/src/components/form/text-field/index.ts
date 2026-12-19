export { EmptyTortillaTextField } from './text-field';

export interface TextFieldProps {
  label?: string;
  helperText?: string;
  errorText?: string;
  placeholder?: string;
  value?: string;
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
  readonly?: boolean;
  type?: string;
  name?: string;
  autocomplete?: string;
  maxlength?: number;
  minlength?: number;
  inputId?: string;
  ariaDescribedby?: string;
  outerClass?: string;
  labelClass?: string;
  inputWrapperClass?: string;
  prefixClass?: string;
  inputClass?: string;
  suffixClass?: string;
  helperClass?: string;
  errorClass?: string;
}
