export { EmptyTortillaOverflowList } from './overflow-list';
export type { OverflowItem } from './overflow-list';

export interface OverflowListProps {
  minVisible?: number;
  collapseFrom?: 'start' | 'end';
  moreLabel?: string;
  menuLabel?: string;
  gap?: number;
  outerClass?: string;
  listClass?: string;
  triggerClass?: string;
  panelClass?: string;
  menuClass?: string;
  menuItemClass?: string;
}
