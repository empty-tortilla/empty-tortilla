/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaKbd } from '@empty-tortilla/core/components/empty-tortilla-kbd.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaKbd,
  inputs: ['ariaLabel', 'label', 'outerClass']
})
@Component({
  selector: 'empty-tortilla-kbd',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'label', 'outerClass'],
})
export class EmptyTortillaKbd {
  protected el: HTMLEmptyTortillaKbdElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaKbd extends Components.EmptyTortillaKbd {}


