/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaDropdownMenu } from '@empty-tortilla/core/components/empty-tortilla-dropdown-menu.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaDropdownMenu,
  inputs: ['anchor', 'closeOnSelect', 'defaultOpen', 'disableAnimations', 'disabled', 'focusOnOpen', 'itemClass', 'label', 'menuClass', 'menuLabel', 'open', 'openOn', 'outerClass', 'panelClass', 'placement', 'strategy', 'triggerAriaLabel', 'triggerButtonClass', 'zIndex'],
  methods: ['show', 'hide']
})
@Component({
  selector: 'empty-tortilla-dropdown-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['anchor', 'closeOnSelect', 'defaultOpen', 'disableAnimations', 'disabled', 'focusOnOpen', 'itemClass', 'label', 'menuClass', 'menuLabel', 'open', 'openOn', 'outerClass', 'panelClass', 'placement', 'strategy', 'triggerAriaLabel', 'triggerButtonClass', 'zIndex'],
  outputs: ['emptyTortillaDropdownMenuSelect', 'emptyTortillaDropdownMenuOpen', 'emptyTortillaDropdownMenuClose'],
})
export class EmptyTortillaDropdownMenu {
  protected el: HTMLEmptyTortillaDropdownMenuElement;
  @Output() emptyTortillaDropdownMenuSelect = new EventEmitter<EmptyTortillaDropdownMenuCustomEvent<{ value: string; checked?: boolean }>>();
  @Output() emptyTortillaDropdownMenuOpen = new EventEmitter<EmptyTortillaDropdownMenuCustomEvent<void>>();
  @Output() emptyTortillaDropdownMenuClose = new EventEmitter<EmptyTortillaDropdownMenuCustomEvent<void>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaDropdownMenuCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaDropdownMenu extends Components.EmptyTortillaDropdownMenu {
  /**
   * Fires when an item is activated, with its `value` (and `checked`, for toggle items).
   */
  emptyTortillaDropdownMenuSelect: EventEmitter<EmptyTortillaDropdownMenuCustomEvent<{ value: string; checked?: boolean }>>;
  /**
   * Fires when the menu opens, however it was opened (never for the state it loads in).
   */
  emptyTortillaDropdownMenuOpen: EventEmitter<EmptyTortillaDropdownMenuCustomEvent<void>>;
  /**
   * Fires when the menu closes, however it was closed.
   */
  emptyTortillaDropdownMenuClose: EventEmitter<EmptyTortillaDropdownMenuCustomEvent<void>>;
}


