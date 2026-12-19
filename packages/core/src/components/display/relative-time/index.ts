export { EmptyTortillaRelativeTime } from './relative-time';
export type { RelativeDirection, RelativeTimeFace } from './relative-time';
export type { RelativeUnit, RelativeLabels } from '../../../utils/relative-format';

export interface RelativeTimeProps {
  datetime?: string;
  locale?: string;
  numeric?: 'always' | 'auto';
  unitStyle?: 'long' | 'short' | 'narrow';
  live?: boolean;
  absoluteAfter?: number;
  absoluteFormat?: Intl.DateTimeFormatOptions;
  labels?: import('../../../utils/relative-format').RelativeLabels;
  variant?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'body' | 'caption' | 'blockquote';
  outerClass?: string;
  textClass?: string;
}
