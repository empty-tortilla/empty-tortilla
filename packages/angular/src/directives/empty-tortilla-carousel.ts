/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaCarousel } from '@empty-tortilla/core/components/empty-tortilla-carousel.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaCarousel,
  inputs: ['ariaLabel', 'ariaLabelledby', 'autoplay', 'autoplayInterval', 'destinationLabels', 'goToSlideLabel', 'indicatorClass', 'indicatorsClass', 'indicatorsLabel', 'live', 'locale', 'loop', 'nextButtonClass', 'nextDestinationLabel', 'nextSlideLabel', 'outerClass', 'pauseAutoplayLabel', 'playAutoplayLabel', 'playPauseButtonClass', 'previousButtonClass', 'previousDestinationLabel', 'previousSlideLabel', 'roleDescription', 'slideAnnouncement', 'slidePositionLabel', 'slideRoleDescription', 'swipe', 'viewportClass', 'viewportHint', 'viewportLabel'],
  methods: ['goToSlide', 'previous', 'next']
})
@Component({
  selector: 'empty-tortilla-carousel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'autoplay', 'autoplayInterval', 'destinationLabels', 'goToSlideLabel', 'indicatorClass', 'indicatorsClass', 'indicatorsLabel', 'live', 'locale', 'loop', 'nextButtonClass', 'nextDestinationLabel', 'nextSlideLabel', 'outerClass', 'pauseAutoplayLabel', 'playAutoplayLabel', 'playPauseButtonClass', 'previousButtonClass', 'previousDestinationLabel', 'previousSlideLabel', 'roleDescription', 'slideAnnouncement', 'slidePositionLabel', 'slideRoleDescription', 'swipe', 'viewportClass', 'viewportHint', 'viewportLabel'],
  outputs: ['emptyTortillaCarouselChange'],
})
export class EmptyTortillaCarousel {
  protected el: HTMLEmptyTortillaCarouselElement;
  @Output() emptyTortillaCarouselChange = new EventEmitter<EmptyTortillaCarouselCustomEvent<number>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaCarouselCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaCarousel extends Components.EmptyTortillaCarousel {
  /**
   * Fires when the user changes the slide (an arrow, an indicator, a key, a swipe) or autoplay
does, with the new slide's 0-based index. Not for `goToSlide()`, `previous()` or `next()`
calls, nor when slides are added, removed or reordered.
   */
  emptyTortillaCarouselChange: EventEmitter<EmptyTortillaCarouselCustomEvent<number>>;
}


