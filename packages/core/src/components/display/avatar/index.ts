export { EmptyTortillaAvatar } from './avatar';
export type { AvatarLabelPlacement } from './avatar';

export interface AvatarProps {
  src?: string;
  alt?: string;
  name?: string;
  initialsMax?: number;
  labelPlacement?: 'top' | 'bottom' | 'left' | 'right';
  label?: string;
  outerClass?: string;
  imageClass?: string;
  fallbackClass?: string;
  wrapperClass?: string;
  labelClass?: string;
}
