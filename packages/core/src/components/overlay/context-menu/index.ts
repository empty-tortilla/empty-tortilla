export { EmptyTortillaContextMenu } from './context-menu';

export interface ContextMenuProps {
  open?: boolean;
  defaultOpen?: boolean;
  ariaLabel?: string | null;
  triggerLabel?: string;
  triggerHint?: string;
  longPressDelay?: number;
  outerClass?: string;
  triggerClass?: string;
  panelClass?: string;
  menuClass?: string;
  itemClass?: string;
}
