/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaCard } from '@empty-tortilla/core/components/empty-tortilla-card.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaCard,
  inputs: ['bodyClass', 'footerClass', 'headerClass', 'outerClass']
})
@Component({
  selector: 'empty-tortilla-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['bodyClass', 'footerClass', 'headerClass', 'outerClass'],
})
export class EmptyTortillaCard {
  protected el: HTMLEmptyTortillaCardElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaCard extends Components.EmptyTortillaCard {}


