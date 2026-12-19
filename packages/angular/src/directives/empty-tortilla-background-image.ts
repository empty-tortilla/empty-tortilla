/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaBackgroundImage } from '@empty-tortilla/core/components/empty-tortilla-background-image.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaBackgroundImage,
  inputs: ['alt', 'contentClass', 'fallbackSrc', 'imageClass', 'live', 'loading', 'minHeight', 'outerClass', 'overlay', 'overlayClass', 'position', 'repeat', 'showSkeleton', 'size', 'skeletonClass', 'skeletonVariant', 'src']
})
@Component({
  selector: 'empty-tortilla-background-image',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['alt', 'contentClass', 'fallbackSrc', 'imageClass', 'live', 'loading', 'minHeight', 'outerClass', 'overlay', 'overlayClass', 'position', 'repeat', 'showSkeleton', 'size', 'skeletonClass', 'skeletonVariant', 'src'],
  outputs: ['emptyTortillaBackgroundImageLoad', 'emptyTortillaBackgroundImageError'],
})
export class EmptyTortillaBackgroundImage {
  protected el: HTMLEmptyTortillaBackgroundImageElement;
  @Output() emptyTortillaBackgroundImageLoad = new EventEmitter<EmptyTortillaBackgroundImageCustomEvent<void>>();
  @Output() emptyTortillaBackgroundImageError = new EventEmitter<EmptyTortillaBackgroundImageCustomEvent<string>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaBackgroundImageCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaBackgroundImage extends Components.EmptyTortillaBackgroundImage {
  /**
   * Fires when the image finishes loading.
   */
  emptyTortillaBackgroundImageLoad: EventEmitter<EmptyTortillaBackgroundImageCustomEvent<void>>;
  /**
   * Fires when the image fails to load, with the URL that failed.
   */
  emptyTortillaBackgroundImageError: EventEmitter<EmptyTortillaBackgroundImageCustomEvent<string>>;
}


