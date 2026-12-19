/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaContextMenu } from '@empty-tortilla/core/components/empty-tortilla-context-menu.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaContextMenu,
  inputs: ['ariaLabel', 'defaultOpen', 'itemClass', 'longPressDelay', 'menuClass', 'open', 'outerClass', 'panelClass', 'triggerClass', 'triggerHint', 'triggerLabel'],
  methods: ['show', 'hide']
})
@Component({
  selector: 'empty-tortilla-context-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'defaultOpen', 'itemClass', 'longPressDelay', 'menuClass', 'open', 'outerClass', 'panelClass', 'triggerClass', 'triggerHint', 'triggerLabel'],
  outputs: ['emptyTortillaContextMenuSelect', 'emptyTortillaContextMenuOpen', 'emptyTortillaContextMenuClose'],
})
export class EmptyTortillaContextMenu {
  protected el: HTMLEmptyTortillaContextMenuElement;
  @Output() emptyTortillaContextMenuSelect = new EventEmitter<CustomEvent<{ value: string; checked?: boolean }>>();
  @Output() emptyTortillaContextMenuOpen = new EventEmitter<CustomEvent<void>>();
  @Output() emptyTortillaContextMenuClose = new EventEmitter<CustomEvent<void>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaContextMenu extends Components.EmptyTortillaContextMenu {
  /**
   * Fires when a menu item is selected, with its `value` (and `checked`, for toggle items) —
the same detail as `empty-tortilla-menu` and `empty-tortilla-dropdown-menu`.
   */
  emptyTortillaContextMenuSelect: EventEmitter<CustomEvent<{ value: string; checked?: boolean }>>;
  /**
   * Fires when the menu opens, however it was opened (never for the state it loads in).
   */
  emptyTortillaContextMenuOpen: EventEmitter<CustomEvent<void>>;
  /**
   * Fires when the menu closes, however it was closed.
   */
  emptyTortillaContextMenuClose: EventEmitter<CustomEvent<void>>;
}


