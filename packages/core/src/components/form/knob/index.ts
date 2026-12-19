export { EmptyTortillaKnob } from './knob';

export interface KnobProps {
  min?: number;
  max?: number;
  step?: number;
  value?: number;
  defaultValue?: number;
  startAngle?: number;
  sweep?: number;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  label?: string;
  ariaLabel?: string | null;
  ariaLabelledby?: string;
  locale?: string;
  numberFormat?: Intl.NumberFormatOptions | string;
  outputLive?: 'polite' | 'assertive' | 'off';
  largeStep?: number;
  name?: string;
  showOutput?: boolean;
  valueText?: string;
  outerClass?: string;
  headerClass?: string;
  dialClass?: string;
  trackClass?: string;
  indicatorClass?: string;
  outputClass?: string;
  labelClass?: string;
}
