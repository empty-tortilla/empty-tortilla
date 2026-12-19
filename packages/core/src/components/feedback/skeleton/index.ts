export { EmptyTortillaSkeleton } from './skeleton';

export interface SkeletonProps {
  variant?: 'text' | 'circle' | 'rect';
  width?: string;
  height?: string;
  loadingLabel?: string;
  disableAnimations?: boolean;
  outerClass?: string;
}
