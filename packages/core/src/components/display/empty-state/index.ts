export { EmptyTortillaEmptyState } from './empty-state';

export interface EmptyStateProps {
  heading?: string;
  description?: string;
  live?: boolean;
  status?: 'empty' | 'success' | 'error' | 'warning' | 'info';
  outerClass?: string;
  iconClass?: string;
  titleClass?: string;
  descriptionClass?: string;
  actionsClass?: string;
}
