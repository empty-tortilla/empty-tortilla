export { EmptyTortillaAlert } from './alert';

export interface AlertProps {
  variant?: 'info' | 'success' | 'warning' | 'error';
  heading?: string;
  dismissible?: boolean;
  dismissLabel?: string;
  outerClass?: string;
  iconClass?: string;
  titleClass?: string;
  descriptionClass?: string;
  actionsClass?: string;
  closeButtonClass?: string;
}
