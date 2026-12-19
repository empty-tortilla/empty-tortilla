export { EmptyTortillaCollapsible } from './collapsible';

export interface CollapsibleProps {
  open?: boolean;
  defaultOpen?: boolean;
  disabled?: boolean;
  triggerText?: string;
  disableAnimations?: boolean;
  manual?: boolean;
  hiddenUntilFound?: boolean;
  syncHash?: boolean;
  headingLevel?: number;
  outerClass?: string;
  headingClass?: string;
  triggerClass?: string;
  triggerIconClass?: string;
  contentClass?: string;
}
