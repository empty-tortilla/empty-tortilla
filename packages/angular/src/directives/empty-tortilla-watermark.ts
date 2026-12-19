/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaWatermark } from '@empty-tortilla/core/components/empty-tortilla-watermark.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaWatermark,
  inputs: ['announce', 'announceLabel', 'color', 'fontFamily', 'fontSize', 'fontWeight', 'gapX', 'gapY', 'image', 'imageHeight', 'imageWidth', 'offsetX', 'offsetY', 'opacity', 'outerClass', 'overlayClass', 'rotate', 'text', 'texts', 'zIndex']
})
@Component({
  selector: 'empty-tortilla-watermark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['announce', 'announceLabel', 'color', 'fontFamily', 'fontSize', 'fontWeight', 'gapX', 'gapY', 'image', 'imageHeight', 'imageWidth', 'offsetX', 'offsetY', 'opacity', 'outerClass', 'overlayClass', 'rotate', 'text', 'texts', 'zIndex'],
  outputs: ['emptyTortillaWatermarkError'],
})
export class EmptyTortillaWatermark {
  protected el: HTMLEmptyTortillaWatermarkElement;
  @Output() emptyTortillaWatermarkError = new EventEmitter<EmptyTortillaWatermarkCustomEvent<string>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaWatermarkCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaWatermark extends Components.EmptyTortillaWatermark {
  /**
   * Fires when `image` could not be fetched and inlined.
   */
  emptyTortillaWatermarkError: EventEmitter<EmptyTortillaWatermarkCustomEvent<string>>;
}


