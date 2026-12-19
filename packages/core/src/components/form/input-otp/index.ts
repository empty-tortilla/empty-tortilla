export { EmptyTortillaInputOtp } from './input-otp';

export interface InputOtpProps {
  length?: number;
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  readonly?: boolean;
  invalid?: boolean;
  required?: boolean;
  requiredMessage?: string;
  name?: string;
  placeholder?: string;
  label?: string;
  ariaLabel?: string | null;
  ariaLabelledby?: string;
  inputMode?: 'numeric' | 'text';
  outerClass?: string;
  labelClass?: string;
  groupClass?: string;
  inputClass?: string;
}
