/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaSkeleton } from '@empty-tortilla/core/components/empty-tortilla-skeleton.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaSkeleton,
  inputs: ['disableAnimations', 'height', 'live', 'loadingLabel', 'outerClass', 'variant', 'width']
})
@Component({
  selector: 'empty-tortilla-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['disableAnimations', 'height', 'live', 'loadingLabel', 'outerClass', 'variant', 'width'],
})
export class EmptyTortillaSkeleton {
  protected el: HTMLEmptyTortillaSkeletonElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaSkeleton extends Components.EmptyTortillaSkeleton {}


