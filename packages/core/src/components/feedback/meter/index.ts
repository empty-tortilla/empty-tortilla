export { EmptyTortillaMeter } from './meter';
export type { MeterSegment } from './meter';

import type { MeterSegment } from './meter';

export interface MeterProps {
  label?: string;
  value?: number;
  min?: number;
  max?: number;
  low?: number;
  high?: number;
  optimum?: number;
  segments?: MeterSegment[];
  valueText?: string;
  outerClass?: string;
  labelClass?: string;
  trackClass?: string;
  fillClass?: string;
  valueTextClass?: string;
}
