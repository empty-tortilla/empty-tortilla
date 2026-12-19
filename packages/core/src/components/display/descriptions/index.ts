export { EmptyTortillaDescriptions } from './descriptions';
export type { DescriptionItem } from './descriptions';

export interface DescriptionsProps {
  items?: import('./descriptions').DescriptionItem[];
  orientation?: 'horizontal' | 'vertical';
  layout?: 'none' | 'grid';
  columns?: number;
  gap?: string;
  outerClass?: string;
  itemClass?: string;
  termClass?: string;
  descriptionClass?: string;
}
