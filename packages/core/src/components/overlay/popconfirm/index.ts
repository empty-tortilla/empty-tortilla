export { EmptyTortillaPopconfirm } from './popconfirm';

export interface PopconfirmProps {
  open?: boolean;
  defaultOpen?: boolean;
  heading?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  initialFocus?: 'cancel' | 'confirm';
  pendingOnConfirm?: boolean;
  placement?: import('../../../utils/floating').Placement;
  offset?: number;
  strategy?: 'absolute' | 'fixed';
  zIndex?: number;
  outerClass?: string;
  panelClass?: string;
  promptClass?: string;
  headingClass?: string;
  descriptionClass?: string;
  actionsClass?: string;
  confirmButtonClass?: string;
  cancelButtonClass?: string;
}
