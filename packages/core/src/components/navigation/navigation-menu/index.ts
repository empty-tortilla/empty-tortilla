export { EmptyTortillaNavigationMenu } from './empty-tortilla-navigation-menu';
export { EmptyTortillaNavigationMenuItem } from './empty-tortilla-navigation-menu-item';

export interface NavigationMenuProps {
  value?: string | null;
  defaultValue?: string | null;
  orientation?: 'horizontal' | 'vertical';
  delayDuration?: number;
  skipDelayDuration?: number;
  ariaLabel?: string | null;
  ariaLabelledby?: string;
  outerClass?: string;
  listClass?: string;
}

export interface NavigationMenuItemProps {
  value: string;
  open?: boolean;
  disabled?: boolean;
  triggerClass?: string;
  contentClass?: string;
}
