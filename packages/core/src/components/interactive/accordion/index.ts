export { EmptyTortillaAccordion } from './accordion';
export { EmptyTortillaAccordionItem } from './accordion-item';

export interface AccordionProps {
  multiple?: boolean;
  defaultValue?: string;
  outerClass?: string;
}

export interface AccordionItemProps {
  value: string;
  open?: boolean;
  disabled?: boolean;
  triggerText?: string;
  outerClass?: string;
  triggerClass?: string;
  triggerIconClass?: string;
  contentClass?: string;
}
