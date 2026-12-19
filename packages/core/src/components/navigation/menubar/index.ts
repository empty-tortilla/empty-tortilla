export { EmptyTortillaMenubar } from './menubar';
export { EmptyTortillaMenubarMenu } from './menubar-menu';

export interface MenubarProps {
  value?: string | null;
  defaultValue?: string | null;
  ariaLabel?: string | null;
  ariaLabelledby?: string;
  outerClass?: string;
  listClass?: string;
}

export interface MenubarMenuProps {
  value: string;
  triggerText?: string;
  disabled?: boolean;
  open?: boolean;
  strategy?: 'absolute' | 'fixed';
  zIndex?: number;
  outerClass?: string;
  triggerButtonClass?: string;
  panelClass?: string;
  menuClass?: string;
  itemClass?: string;
}
