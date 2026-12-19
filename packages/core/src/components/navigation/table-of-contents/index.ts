export { EmptyTortillaTableOfContents } from './table-of-contents';
export type { TocItem } from './table-of-contents';

export interface TableOfContentsProps {
  items?: import('./table-of-contents').TocItem[];
  content?: string;
  levels?: string;
  activeId?: string;
  manualActive?: boolean;
  scrollOffset?: number;
  label?: string;
  outerClass?: string;
  listClass?: string;
  itemClass?: string;
  linkClass?: string;
}
