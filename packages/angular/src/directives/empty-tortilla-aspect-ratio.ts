/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaAspectRatio } from '@empty-tortilla/core/components/empty-tortilla-aspect-ratio.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaAspectRatio,
  inputs: ['outerClass', 'ratio']
})
@Component({
  selector: 'empty-tortilla-aspect-ratio',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['outerClass', 'ratio'],
})
export class EmptyTortillaAspectRatio {
  protected el: HTMLEmptyTortillaAspectRatioElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaAspectRatio extends Components.EmptyTortillaAspectRatio {}


