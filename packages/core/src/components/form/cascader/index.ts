export { EmptyTortillaCascader } from './cascader';
export { EmptyTortillaCascaderOption } from './cascader-option';

export interface CascaderProps {
  label?: string;
  helperText?: string;
  errorText?: string;
  placeholder?: string;
  separator?: string;
  value?: string[];
  defaultValue?: string[];
  changeOnSelect?: boolean;
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
  readonly?: boolean;
  name?: string;
  open?: boolean;
  defaultOpen?: boolean;
  triggerId?: string;
  ariaDescribedby?: string;
  outerClass?: string;
  labelClass?: string;
  popoverClass?: string;
  triggerClass?: string;
  triggerLabelClass?: string;
  chevronClass?: string;
  panelClass?: string;
  columnsClass?: string;
  columnClass?: string;
  listboxClass?: string;
  itemClass?: string;
  optionLabelClass?: string;
  branchIndicatorClass?: string;
  helperClass?: string;
  errorClass?: string;
}

export interface CascaderOptionProps {
  value: string;
  label?: string;
  disabled?: boolean;
}
