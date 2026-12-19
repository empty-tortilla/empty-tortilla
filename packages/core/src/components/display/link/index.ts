export { EmptyTortillaLink } from './link';

export interface LinkProps {
  href?: string;
  label?: string;
  target?: '_self' | '_blank' | '_parent' | '_top';
  rel?: string;
  external?: boolean;
  disabled?: boolean;
  outerClass?: string;
  startIconClass?: string;
  endIconClass?: string;
  ariaLabel?: string;
  ariaDescribedby?: string;
}
