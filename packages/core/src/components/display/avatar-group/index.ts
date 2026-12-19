export { EmptyTortillaAvatarGroup } from './avatar-group';
export type { AvatarGroupOverflowAction, AvatarGroupPopoverStrategy } from './avatar-group';

export interface AvatarGroupProps {
  max?: number;
  overflowAction?: 'none' | 'expand' | 'popover' | 'dialog';
  open?: boolean;
  collapseLabel?: string;
  overflowHeading?: string;
  outerClass?: string;
  overflowClass?: string;
  overflowAvatarClass?: string;
  overflowWrapperClass?: string;
  overflowOverlayClass?: string;
  overflowPanelClass?: string;
  overflowListClass?: string;
}
