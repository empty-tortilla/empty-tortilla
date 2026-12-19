export { EmptyTortillaTour } from './tour';
export { EmptyTortillaTourStep } from './tour-step';
export type { TourChangeDetail, TourTargetMissingDetail, TourPlacement } from './tour';

export interface TourProps {
  open?: boolean;
  defaultOpen?: boolean;
  step?: number;
  defaultStep?: number;
  placement?: import('./tour').TourPlacement;
  offset?: number;
  backdrop?: boolean;
  spotlightPadding?: number;
  closeOnEscape?: boolean;
  keyboardNavigation?: boolean;
  loop?: boolean;
  label?: string;
  previousLabel?: string;
  nextLabel?: string;
  finishLabel?: string;
  skipLabel?: string;
  hideProgress?: boolean;
  hideSkip?: boolean;
  outerClass?: string;
  stepPanelClass?: string;
  backdropClass?: string;
  spotlightClass?: string;
  bodyClass?: string;
  controlsClass?: string;
  progressClass?: string;
  nextButtonClass?: string;
  previousButtonClass?: string;
  skipButtonClass?: string;
  locale?: string;
  live?: 'polite' | 'assertive' | 'off';
}

export interface TourStepProps {
  target?: string;
  heading?: string;
  description?: string;
  placement?: import('./tour').TourPlacement;
  value?: string;
  active?: boolean;
  outerClass?: string;
  titleClass?: string;
  descriptionClass?: string;
}
