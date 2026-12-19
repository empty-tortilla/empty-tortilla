export { EmptyTortillaActionBar } from './action-bar';
import type { CountTemplate } from '../../../utils/format';

export interface ActionBarProps {
  count?: number;
  open?: boolean;
  countLabel?: CountTemplate;
  label?: string;
  dismissible?: boolean;
  dismissLabel?: string;
  toolbar?: boolean;
  outerClass?: string;
  labelClass?: string;
  actionsClass?: string;
  dismissButtonClass?: string;
}
