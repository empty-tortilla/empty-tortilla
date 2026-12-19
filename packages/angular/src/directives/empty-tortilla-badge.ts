/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaBadge } from '@empty-tortilla/core/components/empty-tortilla-badge.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaBadge,
  inputs: ['ariaLabel', 'label', 'outerClass', 'role']
})
@Component({
  selector: 'empty-tortilla-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'label', 'outerClass', 'role'],
})
export class EmptyTortillaBadge {
  protected el: HTMLEmptyTortillaBadgeElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaBadge extends Components.EmptyTortillaBadge {}


