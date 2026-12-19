export { EmptyTortillaStatus } from './status';

export interface StatusProps {
  status?: string;
  label?: string;
  statusLabel?: string;
  live?: boolean;
  indicator?: boolean;
  placement?: 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end';
  offset?: string;
  outerClass?: string;
  anchorClass?: string;
  dotClass?: string;
  labelClass?: string;
}
