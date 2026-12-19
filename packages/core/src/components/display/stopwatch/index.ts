export { EmptyTortillaStopwatch } from './stopwatch';
export type { StopwatchLap, StopwatchTickDetail } from './stopwatch';

export interface StopwatchProps {
  running?: boolean;
  autostart?: boolean;
  showHours?: boolean;
  showMilliseconds?: boolean;
  announceEvery?: number;
  announceTemplate?: string;
  lapTemplate?: string;
  label?: string;
  locale?: string;
  outerClass?: string;
  displayClass?: string;
  unitClass?: string;
  separatorClass?: string;
}
