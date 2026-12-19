export { EmptyTortillaPasswordInput } from './password-input';

export interface PasswordInputProps {
  label?: string;
  helperText?: string;
  errorText?: string;
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
  requiredMessage?: string;
  readonly?: boolean;
  name?: string;
  inputId?: string;
  ariaDescribedby?: string;
  ariaLabel?: string | null;
  ariaLabelledby?: string;
  outerClass?: string;
  labelClass?: string;
  inputWrapperClass?: string;
  inputClass?: string;
  helperClass?: string;
  errorClass?: string;
  toggleButtonClass?: string;
  strengthClass?: string;
  hideOnSubmit?: boolean;
  revealedAnnouncement?: string;
  hiddenAnnouncement?: string;
}
