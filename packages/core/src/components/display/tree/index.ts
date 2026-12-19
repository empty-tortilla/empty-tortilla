export { EmptyTortillaTree } from './tree';
export { EmptyTortillaTreeItem } from './tree-item';

export interface TreeProps {
  multiple?: boolean;
  disabled?: boolean;
  defaultSelected?: string | string[];
  defaultExpanded?: string | string[];
  ariaLabel?: string;
  outerClass?: string;
}

export interface TreeItemProps {
  value: string;
  label?: string;
  selected?: boolean;
  expanded?: boolean;
  disabled?: boolean;
  outerClass?: string;
}
