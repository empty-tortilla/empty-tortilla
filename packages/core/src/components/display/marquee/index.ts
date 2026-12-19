export { EmptyTortillaMarquee } from './marquee';
export type { MarqueeDirection } from './marquee';
import type { MarqueeDirection } from './marquee';

export interface MarqueeProps {
  speed?: number;
  direction?: MarqueeDirection;
  gap?: string | number;
  pauseOnHover?: boolean;
  paused?: boolean;
  controls?: boolean;
  pauseLabel?: string;
  playLabel?: string;
  ariaLabel?: string | null;
  disableAnimations?: boolean;
  outerClass?: string;
  trackClass?: string;
}
