/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaBleed } from '@empty-tortilla/core/components/empty-tortilla-bleed.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaBleed,
  inputs: ['block', 'inline', 'outerClass']
})
@Component({
  selector: 'empty-tortilla-bleed',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['block', 'inline', 'outerClass'],
})
export class EmptyTortillaBleed {
  protected el: HTMLEmptyTortillaBleedElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaBleed extends Components.EmptyTortillaBleed {}


