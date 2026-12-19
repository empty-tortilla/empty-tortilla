export { EmptyTortillaFocusTrap } from './focus-trap';

export interface FocusTrapProps {
  active?: boolean;
  returnFocus?: boolean;
  closeOnEscape?: boolean;
  lockScroll?: boolean;
  outerClass?: string;
}
