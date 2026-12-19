export { EmptyTortillaTimer } from './timer';
export type { TimerMode, TimerTickDetail } from './timer';
export type { RelativeLabels, UnitDisplay } from '../../../utils/relative-format';

export interface TimerProps {
  mode?: 'countdown' | 'relative';
  duration?: number;
  datetime?: string;
  labels?: import('../../../utils/relative-format').RelativeLabels;
  unitDisplay?: 'long' | 'short' | 'narrow';
  maxUnits?: number;
  running?: boolean;
  autostart?: boolean;
  announceOverdueOnStart?: boolean;
  showHours?: boolean;
  showMilliseconds?: boolean;
  announceEvery?: number;
  completeLabel?: string;
  announceTemplate?: string;
  label?: string;
  locale?: string;
  outerClass?: string;
  displayClass?: string;
  unitClass?: string;
  separatorClass?: string;
}
