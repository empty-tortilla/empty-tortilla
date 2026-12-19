export { EmptyTortillaNumberField } from './number-field';
export type { ParsedNumber } from './number-field';

export interface NumberFieldProps {
  label?: string;
  helperText?: string;
  errorText?: string;
  incrementLabel?: string;
  decrementLabel?: string;
  value?: number | null;
  defaultValue?: number | null;
  name?: string;
  locale?: string;
  numberFormat?: Intl.NumberFormatOptions | string;
  min?: number;
  max?: number;
  step?: number;
  decimals?: number;
  invalid?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  requiredMessage?: string;
  inputId?: string;
  ariaDescribedby?: string;
  outerClass?: string;
  labelClass?: string;
  inputWrapperClass?: string;
  decrementButtonClass?: string;
  inputClass?: string;
  incrementButtonClass?: string;
  helperClass?: string;
  errorClass?: string;
}
