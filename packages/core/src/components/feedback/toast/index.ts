import type { LiveMode } from '../../../utils/live';
import type { ToastPlacement, ToastVariant } from './toast-provider';
export { EmptyTortillaToast } from './toast';
export { EmptyTortillaToastProvider } from './toast-provider';
export type { ToastOptions, ToastPlacement, ToastVariant } from './toast-provider';

export interface ToastProps {
  toastId: string;
  variant?: ToastVariant;
  heading?: string;
  description?: string;
  toastState?: 'entering' | 'visible' | 'leaving';
  duration?: number;
  dismissible?: boolean;
  actionLabel?: string;
  live?: LiveMode;
  paused?: boolean;
  closeLabel?: string;
  regionLabel?: string;
  outerClass?: string;
  iconClass?: string;
  titleClass?: string;
  descriptionClass?: string;
  closeButtonClass?: string;
  progressBarClass?: string;
  actionButtonClass?: string;
}

export interface ToastProviderProps {
  placement?: ToastPlacement;
  maxVisible?: number;
  defaultDuration?: number;
  outerClass?: string;
  pauseOnInteraction?: boolean;
  pauseOnWindowBlur?: boolean;
  hotkey?: string;
  actionButtonClass?: string;
  live?: LiveMode;
}
