/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaProgress } from '@empty-tortilla/core/components/empty-tortilla-progress.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaProgress,
  inputs: ['ariaLabel', 'barClass', 'label', 'labelClass', 'locale', 'max', 'min', 'numberFormat', 'outerClass', 'trackClass', 'value', 'valueText']
})
@Component({
  selector: 'empty-tortilla-progress',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'barClass', 'label', 'labelClass', 'locale', 'max', 'min', 'numberFormat', 'outerClass', 'trackClass', 'value', 'valueText'],
})
export class EmptyTortillaProgress {
  protected el: HTMLEmptyTortillaProgressElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaProgress extends Components.EmptyTortillaProgress {}


