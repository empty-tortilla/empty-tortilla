/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaSeparator } from '@empty-tortilla/core/components/empty-tortilla-separator.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaSeparator,
  inputs: ['decorative', 'orientation', 'outerClass']
})
@Component({
  selector: 'empty-tortilla-separator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['decorative', 'orientation', 'outerClass'],
})
export class EmptyTortillaSeparator {
  protected el: HTMLEmptyTortillaSeparatorElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaSeparator extends Components.EmptyTortillaSeparator {}


