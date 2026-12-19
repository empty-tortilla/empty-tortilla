export { EmptyTortillaMention } from './mention';
export type { MentionOption, MentionQuery, MentionInsert } from '../../../utils/mention';

export interface MentionProps {
  label?: string;
  helperText?: string;
  errorText?: string;
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  triggers?: string[];
  options?: import('../../../utils/mention').MentionOption[];
  filterMode?:
    | import('../../../utils/search-match').SearchFilterMode
    | import('../../../utils/search-match').SearchFilterMode[];
  searchDescription?: boolean;
  allowSpaces?: boolean;
  maxResults?: number;
  insertSpace?: boolean;
  manualFilter?: boolean;
  emptyText?: string;
  popupAnchor?: 'caret' | 'field';
  multiline?: boolean;
  rows?: number;
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
  readonly?: boolean;
  name?: string;
  inputId?: string;
  ariaDescribedby?: string;
  outerClass?: string;
  labelClass?: string;
  inputWrapperClass?: string;
  inputClass?: string;
  listboxClass?: string;
  optionClass?: string;
  emptyClass?: string;
  helperClass?: string;
  errorClass?: string;
}
