/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaNavigationMenuItem } from '@empty-tortilla/core/components/empty-tortilla-navigation-menu-item.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaNavigationMenuItem,
  inputs: ['contentClass', 'disabled', 'open', 'triggerClass', 'triggerIconClass', 'value']
})
@Component({
  selector: 'empty-tortilla-navigation-menu-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['contentClass', 'disabled', 'open', 'triggerClass', 'triggerIconClass', { name: 'value', required: true }],
})
export class EmptyTortillaNavigationMenuItem {
  protected el: HTMLEmptyTortillaNavigationMenuItemElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaNavigationMenuItem extends Components.EmptyTortillaNavigationMenuItem {}


