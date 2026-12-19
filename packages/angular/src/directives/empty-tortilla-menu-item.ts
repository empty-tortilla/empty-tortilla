/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaMenuItem } from '@empty-tortilla/core/components/empty-tortilla-menu-item.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaMenuItem,
  inputs: ['checked', 'disabled', 'href', 'iconClass', 'outerClass', 'shortcutClass', 'type', 'value']
})
@Component({
  selector: 'empty-tortilla-menu-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['checked', 'disabled', 'href', 'iconClass', 'outerClass', 'shortcutClass', 'type', { name: 'value', required: true }],
})
export class EmptyTortillaMenuItem {
  protected el: HTMLEmptyTortillaMenuItemElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaMenuItem extends Components.EmptyTortillaMenuItem {}


