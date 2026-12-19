/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaRollingNumber } from '@empty-tortilla/core/components/empty-tortilla-rolling-number.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaRollingNumber,
  inputs: ['charClass', 'digitClass', 'disableAnimations', 'duration', 'locale', 'numberFormat', 'outerClass', 'stripClass', 'value']
})
@Component({
  selector: 'empty-tortilla-rolling-number',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['charClass', 'digitClass', 'disableAnimations', 'duration', 'locale', 'numberFormat', 'outerClass', 'stripClass', 'value'],
})
export class EmptyTortillaRollingNumber {
  protected el: HTMLEmptyTortillaRollingNumberElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaRollingNumber extends Components.EmptyTortillaRollingNumber {}


