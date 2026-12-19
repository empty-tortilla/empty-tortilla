/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaMeter } from '@empty-tortilla/core/components/empty-tortilla-meter.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaMeter,
  inputs: ['ariaLabel', 'ariaLabelledby', 'fillClass', 'high', 'label', 'labelClass', 'locale', 'low', 'max', 'min', 'numberFormat', 'optimum', 'outerClass', 'segments', 'trackClass', 'value', 'valueText', 'valueTextClass']
})
@Component({
  selector: 'empty-tortilla-meter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'fillClass', 'high', 'label', 'labelClass', 'locale', 'low', 'max', 'min', 'numberFormat', 'optimum', 'outerClass', 'segments', 'trackClass', 'value', 'valueText', 'valueTextClass'],
})
export class EmptyTortillaMeter {
  protected el: HTMLEmptyTortillaMeterElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaMeter extends Components.EmptyTortillaMeter {}


