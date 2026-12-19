/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaImage } from '@empty-tortilla/core/components/empty-tortilla-image.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaImage,
  inputs: ['alt', 'fallbackClass', 'imageClass', 'live', 'loading', 'outerClass', 'showSkeleton', 'skeletonClass', 'skeletonVariant', 'src']
})
@Component({
  selector: 'empty-tortilla-image',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['alt', 'fallbackClass', 'imageClass', 'live', 'loading', 'outerClass', 'showSkeleton', 'skeletonClass', 'skeletonVariant', 'src'],
  outputs: ['emptyTortillaImageLoad', 'emptyTortillaImageError'],
})
export class EmptyTortillaImage {
  protected el: HTMLEmptyTortillaImageElement;
  @Output() emptyTortillaImageLoad = new EventEmitter<EmptyTortillaImageCustomEvent<void>>();
  @Output() emptyTortillaImageError = new EventEmitter<EmptyTortillaImageCustomEvent<void>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaImageCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaImage extends Components.EmptyTortillaImage {
  /**
   * Fires when the image finishes loading.
   */
  emptyTortillaImageLoad: EventEmitter<EmptyTortillaImageCustomEvent<void>>;
  /**
   * Fires when the image fails to load.
   */
  emptyTortillaImageError: EventEmitter<EmptyTortillaImageCustomEvent<void>>;
}


