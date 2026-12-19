export { EmptyTortillaBreadcrumb } from './breadcrumb';
export { EmptyTortillaBreadcrumbItem } from './breadcrumb-item';

export interface BreadcrumbProps {
  ariaLabel?: string;
  outerClass?: string;
  listClass?: string;
  maxVisible?: number;
}

export interface BreadcrumbItemProps {
  href?: string;
  current?: boolean;
  label?: string;
  outerClass?: string;
  linkClass?: string;
  separatorClass?: string;
}
