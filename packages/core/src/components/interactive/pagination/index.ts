export { EmptyTortillaPagination } from './pagination';

export interface PaginationProps {
  page?: number;
  defaultPage?: number;
  totalPages: number;
  siblingCount?: number;
  showFirstLast?: boolean;
  previousLabel?: string;
  nextLabel?: string;
  pageLabel?: string;
  locale?: string;
  numberFormat?: Intl.NumberFormatOptions | string;
  ariaLabel?: string | null;
  ariaLabelledby?: string;
  outerClass?: string;
  listClass?: string;
  itemClass?: string;
  previousButtonClass?: string;
  nextButtonClass?: string;
  pageButtonClass?: string;
  ellipsisClass?: string;
}
