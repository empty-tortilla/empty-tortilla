export { EmptyTortillaSpoiler } from './spoiler';

export interface SpoilerProps {
  revealed?: boolean;
  defaultRevealed?: boolean;
  label?: string;
  hideLabel?: string;
  blurRadius?: number;
  reHideable?: boolean;
  outerClass?: string;
  triggerClass?: string;
  contentClass?: string;
}
