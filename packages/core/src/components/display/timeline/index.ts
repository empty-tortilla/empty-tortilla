export { EmptyTortillaTimeline } from './timeline';
export { EmptyTortillaTimelineItem } from './timeline-item';

export interface TimelineProps {
  orientation?: 'vertical' | 'horizontal';
  ariaLabel?: string;
  outerClass?: string;
  listClass?: string;
}

export interface TimelineItemProps {
  label?: string;
  outerClass?: string;
  markerClass?: string;
  connectorClass?: string;
  contentClass?: string;
}
