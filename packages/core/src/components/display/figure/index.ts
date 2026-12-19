export { EmptyTortillaFigure } from './figure';
export type { FigureTableRow, FigureTableColumn } from './figure';

import type { FigureTableColumn, FigureTableRow } from './figure';

export interface FigureProps {
  heading?: string;
  description?: string;
  caption?: string;
  ariaLabel?: string;
  ratio?: string | number;
  loading?: boolean;
  empty?: boolean;
  emptyHeading?: string;
  emptyDescription?: string;
  loadingLabel?: string;
  tableData?: FigureTableRow[];
  tableColumns?: FigureTableColumn[];
  tableVisible?: boolean;
  tableCaption?: string;
  contentRole?: string;
  outerClass?: string;
  headerClass?: string;
  titleClass?: string;
  descriptionClass?: string;
  contentClass?: string;
  legendClass?: string;
  captionClass?: string;
  tableClass?: string;
}
