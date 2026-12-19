export { EmptyTortillaColorPicker } from './color-picker';

export interface ColorPickerProps {
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  readonly?: boolean;
  swatches?: string[] | string;
  showInput?: boolean;
  showAlpha?: boolean;
  name?: string;
  ariaLabel?: string | null;
  ariaLabelledby?: string;
  invalidHexText?: string;
  statusLive?: 'polite' | 'assertive' | 'off';
  saturationLabel?: string;
  hueLabel?: string;
  opacityLabel?: string;
  hexLabel?: string;
  swatchesLabel?: string;
  outerClass?: string;
}
