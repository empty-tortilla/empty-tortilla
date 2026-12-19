/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaCarouselSlide } from '@empty-tortilla/core/components/empty-tortilla-carousel-slide.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaCarouselSlide,
  inputs: ['active', 'locale', 'outerClass', 'positionLabel', 'roleDescription', 'slideIndex', 'slideTotal']
})
@Component({
  selector: 'empty-tortilla-carousel-slide',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['active', 'locale', 'outerClass', 'positionLabel', 'roleDescription', 'slideIndex', 'slideTotal'],
})
export class EmptyTortillaCarouselSlide {
  protected el: HTMLEmptyTortillaCarouselSlideElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaCarouselSlide extends Components.EmptyTortillaCarouselSlide {}


