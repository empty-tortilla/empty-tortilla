/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaScrollArea } from '@empty-tortilla/core/components/empty-tortilla-scroll-area.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaScrollArea,
  inputs: ['ariaLabel', 'focusable', 'orientation', 'outerClass', 'type', 'viewportClass']
})
@Component({
  selector: 'empty-tortilla-scroll-area',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'focusable', 'orientation', 'outerClass', 'type', 'viewportClass'],
})
export class EmptyTortillaScrollArea {
  protected el: HTMLEmptyTortillaScrollAreaElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaScrollArea extends Components.EmptyTortillaScrollArea {}


