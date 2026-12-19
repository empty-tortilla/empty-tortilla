export { EmptyTortillaAutocomplete } from './autocomplete';

export interface AutocompleteProps {
  label?: string;
  helperText?: string;
  errorText?: string;
  placeholder?: string;
  value?: string;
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
  helperClass?: string;
  errorClass?: string;
}
