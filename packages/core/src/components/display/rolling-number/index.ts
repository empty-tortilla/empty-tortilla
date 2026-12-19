export { EmptyTortillaRollingNumber } from './rolling-number';

export interface RollingNumberProps {
  value?: number;
  locale?: string;
  numberFormat?: Intl.NumberFormatOptions;
  duration?: number;
  disableAnimations?: boolean;
  outerClass?: string;
  digitClass?: string;
  stripClass?: string;
  charClass?: string;
}
