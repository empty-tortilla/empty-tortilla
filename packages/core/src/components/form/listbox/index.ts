export { EmptyTortillaListbox } from './listbox';
export { EmptyTortillaListboxOption } from './listbox-option';

export interface ListboxProps {
  value?: string;
  defaultValue?: string;
  selectionFollowsFocus?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  ariaLabel?: string;
  ariaLabelledby?: string;
  outerClass?: string;
  itemClass?: string;
}

export interface ListboxOptionProps {
  value: string;
  label?: string;
  disabled?: boolean;
  itemClass?: string;
}
