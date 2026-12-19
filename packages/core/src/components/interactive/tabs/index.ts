export { EmptyTortillaTabs } from './tabs';
export { EmptyTortillaTabPanel } from './tab-panel';

export interface TabsProps {
  value?: string;
  defaultValue?: string;
  orientation?: 'horizontal' | 'vertical';
  activationMode?: 'automatic' | 'manual';
  outerClass?: string;
  listClass?: string;
  tabClass?: string;
  indicatorClass?: string;
}

export interface TabPanelProps {
  tabId: string;
  outerClass?: string;
}
