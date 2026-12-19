export { EmptyTortillaCarousel } from './carousel';
export { EmptyTortillaCarouselSlide } from './carousel-slide';

export interface CarouselProps {
  ariaLabel?: string;
  loop?: boolean;
  autoplay?: boolean;
  autoplayInterval?: number;
  previousSlideLabel?: string;
  nextSlideLabel?: string;
  indicatorsLabel?: string;
  outerClass?: string;
  viewportClass?: string;
  previousButtonClass?: string;
  nextButtonClass?: string;
  indicatorsClass?: string;
}

export interface CarouselSlideProps {
  active?: boolean;
  slideIndex?: number;
  slideTotal?: number;
  outerClass?: string;
}
