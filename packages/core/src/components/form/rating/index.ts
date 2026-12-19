export { EmptyTortillaRating } from './rating';

export interface RatingProps {
  value?: number;
  defaultValue?: number;
  max?: number;
  readonly?: boolean;
  disabled?: boolean;
  label?: string;
  required?: boolean;
  requiredMessage?: string;
  requiredText?: string;
  invalid?: boolean;
  errorText?: string;
  helperText?: string;
  ariaLabel?: string | null;
  ariaLabelledby?: string;
  locale?: string;
  numberFormat?: Intl.NumberFormatOptions | string;
  name?: string;
  outerClass?: string;
  labelClass?: string;
  starsClass?: string;
  itemClass?: string;
}
