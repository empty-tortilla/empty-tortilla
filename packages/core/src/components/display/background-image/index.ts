export { EmptyTortillaBackgroundImage } from './background-image';

export interface BackgroundImageProps {
  src?: string;
  fallbackSrc?: string;
  alt?: string;
  size?: string;
  position?: string;
  repeat?: string;
  minHeight?: string;
  overlay?: string;
  loading?: 'eager' | 'lazy';
  showSkeleton?: boolean;
  skeletonVariant?: 'text' | 'circle' | 'rect';
  outerClass?: string;
  imageClass?: string;
  overlayClass?: string;
  contentClass?: string;
  skeletonClass?: string;
}
