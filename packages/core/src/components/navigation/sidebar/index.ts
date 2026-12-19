export { EmptyTortillaSidebar } from './sidebar';

export interface SidebarProps {
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  ariaLabel?: string | null;
  ariaLabelledby?: string;
  outerClass?: string;
}
