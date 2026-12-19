export { EmptyTortillaTimePicker } from './time-picker';

export interface TimePickerProps {
  label?: string;
  placeholder?: string;
  helperText?: string;
  errorText?: string;
  value?: string | null;
  defaultValue?: string;
  name?: string;
  ariaLabel?: string | null;
  requiredMessage?: string;
  defaultOpen?: boolean;
  strategy?: 'absolute' | 'fixed';
  minuteStep?: number;
  secondStep?: number;
  showSeconds?: boolean;
  hourCycle?: 12 | 24;
  locale?: string;
  open?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  invalid?: boolean;
  required?: boolean;
  outerClass?: string;
  labelClass?: string;
  triggerClass?: string;
  iconClass?: string;
  panelClass?: string;
  columnsClass?: string;
  columnClass?: string;
  columnLabelClass?: string;
  columnListClass?: string;
  optionClass?: string;
  helperClass?: string;
  errorClass?: string;
}
