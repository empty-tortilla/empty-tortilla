export { EmptyTortillaSkipNav } from './skip-nav';

export interface SkipNavProps {
  target?: string;
  label?: string;
  hideUntilFocus?: boolean;
  outerClass?: string;
  linkClass?: string;
}
