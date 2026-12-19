/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaMenu } from '@empty-tortilla/core/components/empty-tortilla-menu.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaMenu,
  inputs: ['ariaLabel', 'ariaLabelledby', 'itemClass', 'orientation', 'outerClass'],
  methods: ['focusFirst', 'focusLast', 'focusItem']
})
@Component({
  selector: 'empty-tortilla-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'itemClass', 'orientation', 'outerClass'],
  outputs: ['emptyTortillaMenuSelect'],
})
export class EmptyTortillaMenu {
  protected el: HTMLEmptyTortillaMenuElement;
  @Output() emptyTortillaMenuSelect = new EventEmitter<EmptyTortillaMenuCustomEvent<{ value: string; checked?: boolean }>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaMenuCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaMenu extends Components.EmptyTortillaMenu {
  /**
   * Fires when an item is activated, with its `value` (and `checked`, for toggle items).
   */
  emptyTortillaMenuSelect: EventEmitter<EmptyTortillaMenuCustomEvent<{ value: string; checked?: boolean }>>;
}


