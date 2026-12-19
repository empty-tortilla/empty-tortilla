export { EmptyTortillaMasonry } from './masonry';

export interface MasonryProps {
  columns?: number;
  minColumnWidth?: number;
  gap?: number;
  rowUnit?: number;
  dense?: boolean;
  placement?: 'shortest' | 'round-robin';
  outerClass?: string;
}
