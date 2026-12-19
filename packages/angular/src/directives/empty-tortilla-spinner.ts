/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaSpinner } from '@empty-tortilla/core/components/empty-tortilla-spinner.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaSpinner,
  inputs: ['disableAnimations', 'live', 'loadingLabel', 'outerClass', 'size']
})
@Component({
  selector: 'empty-tortilla-spinner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['disableAnimations', 'live', 'loadingLabel', 'outerClass', 'size'],
})
export class EmptyTortillaSpinner {
  protected el: HTMLEmptyTortillaSpinnerElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaSpinner extends Components.EmptyTortillaSpinner {}


