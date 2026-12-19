export { EmptyTortillaInputMask } from './input-mask';

export interface InputMaskProps {
  label?: string;
  helperText?: string;
  errorText?: string;
  placeholder?: string;
  mask?: string;
  maskPlaceholder?: string;
  unmask?: boolean;
  value?: string;
  defaultValue?: string;
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
  requiredMessage?: string;
  readonly?: boolean;
  name?: string;
  fieldInputMode?: string;
  autocomplete?: string;
  inputId?: string;
  ariaDescribedby?: string;
  outerClass?: string;
  labelClass?: string;
  inputWrapperClass?: string;
  inputClass?: string;
  helperClass?: string;
  errorClass?: string;
}
