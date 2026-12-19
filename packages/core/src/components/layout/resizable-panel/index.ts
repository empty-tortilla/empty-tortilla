export { EmptyTortillaResizableGroup } from './resizable-group';
export { EmptyTortillaResizablePanel } from './resizable-panel';
export { EmptyTortillaResizableHandle } from './resizable-handle';

export interface ResizableGroupProps {
  orientation?: 'horizontal' | 'vertical';
  resetOnDoubleClick?: boolean;
  outerClass?: string;
}

export interface ResizablePanelProps {
  defaultSize?: number;
  minSize?: number;
  maxSize?: number;
  collapsible?: boolean;
  collapsedSize?: number;
  outerClass?: string;
}

export interface ResizableHandleProps {
  disabled?: boolean;
  resizeLabel?: string;
  outerClass?: string;
}
