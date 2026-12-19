/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaMenubar } from '@empty-tortilla/core/components/empty-tortilla-menubar.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaMenubar,
  inputs: ['ariaLabel', 'ariaLabelledby', 'defaultValue', 'listClass', 'outerClass', 'value']
})
@Component({
  selector: 'empty-tortilla-menubar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'defaultValue', 'listClass', 'outerClass', 'value'],
  outputs: ['emptyTortillaMenubarChange', 'emptyTortillaMenubarSelect'],
})
export class EmptyTortillaMenubar {
  protected el: HTMLEmptyTortillaMenubarElement;
  @Output() emptyTortillaMenubarChange = new EventEmitter<EmptyTortillaMenubarCustomEvent<string | null>>();
  @Output() emptyTortillaMenubarSelect = new EventEmitter<EmptyTortillaMenubarCustomEvent<{ value: string }>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaMenubarCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaMenubar extends Components.EmptyTortillaMenubar {
  /**
   * Fires when the user opens, closes or switches a menu, with the open menu's `value` (`null`
when every menu is closed). Cancelable: the menus then go back.
   */
  emptyTortillaMenubarChange: EventEmitter<EmptyTortillaMenubarCustomEvent<string | null>>;
  /**
   * Fires when an item in any menu is selected, with its `value`.
   */
  emptyTortillaMenubarSelect: EventEmitter<EmptyTortillaMenubarCustomEvent<{ value: string }>>;
}


