export { EmptyTortillaTextarea } from './textarea';

export interface TextareaProps {
  label?: string;
  helperText?: string;
  errorText?: string;
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
  requiredMessage?: string;
  readonly?: boolean;
  rows?: number;
  cols?: number;
  resize?: 'none' | 'vertical' | 'horizontal' | 'both';
  name?: string;
  autocomplete?: string;
  maxlength?: number;
  minlength?: number;
  inputId?: string;
  ariaDescribedby?: string;
  ariaLabel?: string | null;
  ariaLabelledby?: string;
  outerClass?: string;
  labelClass?: string;
  inputClass?: string;
  helperClass?: string;
  errorClass?: string;
}
