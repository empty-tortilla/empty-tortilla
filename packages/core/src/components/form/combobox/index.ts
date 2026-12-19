export { EmptyTortillaCombobox } from './combobox';
export { EmptyTortillaComboboxOption } from './combobox-option';

export interface ComboboxProps {
  value?: string;
  defaultValue?: string;
  multiple?: boolean;
  values?: string[];
  defaultValues?: string[];
  openOnFocus?: boolean;
  loading?: boolean;
  loadingText?: string;
  promptText?: string;
  highlightMatches?: boolean;
  inputValue?: string;
  placeholder?: string;
  disabled?: boolean;
  readonly?: boolean;
  invalid?: boolean;
  label?: string;
  helperText?: string;
  errorText?: string;
  clearable?: boolean;
  filterMode?: 'contains' | 'startsWith' | 'none';
  placement?: string;
  inputId?: string;
  clearLabel?: string;
  emptyText?: string;
  outerClass?: string;
  labelClass?: string;
  inputWrapperClass?: string;
  inputClass?: string;
  clearBtnClass?: string;
  triggerBtnClass?: string;
  panelClass?: string;
  optionClass?: string;
  emptyClass?: string;
  helperClass?: string;
  errorClass?: string;
}

export interface ComboboxOptionProps {
  value: string;
  label?: string;
  disabled?: boolean;
  group?: string;
}
