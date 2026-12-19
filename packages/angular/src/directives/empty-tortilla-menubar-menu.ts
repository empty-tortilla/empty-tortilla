/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaMenubarMenu } from '@empty-tortilla/core/components/empty-tortilla-menubar-menu.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaMenubarMenu,
  inputs: ['disabled', 'itemClass', 'menuClass', 'open', 'outerClass', 'panelClass', 'strategy', 'triggerButtonClass', 'triggerText', 'value', 'zIndex']
})
@Component({
  selector: 'empty-tortilla-menubar-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['disabled', 'itemClass', 'menuClass', 'open', 'outerClass', 'panelClass', 'strategy', 'triggerButtonClass', 'triggerText', { name: 'value', required: true }, 'zIndex'],
})
export class EmptyTortillaMenubarMenu {
  protected el: HTMLEmptyTortillaMenubarMenuElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaMenubarMenu extends Components.EmptyTortillaMenubarMenu {}


