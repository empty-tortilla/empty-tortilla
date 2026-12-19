/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaNavigationMenu } from '@empty-tortilla/core/components/empty-tortilla-navigation-menu.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaNavigationMenu,
  inputs: ['ariaLabel', 'ariaLabelledby', 'defaultValue', 'delayDuration', 'listClass', 'orientation', 'outerClass', 'skipDelayDuration', 'value'],
  methods: ['show', 'hide']
})
@Component({
  selector: 'empty-tortilla-navigation-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'defaultValue', 'delayDuration', 'listClass', 'orientation', 'outerClass', 'skipDelayDuration', 'value'],
  outputs: ['emptyTortillaNavigationMenuChange'],
})
export class EmptyTortillaNavigationMenu {
  protected el: HTMLEmptyTortillaNavigationMenuElement;
  @Output() emptyTortillaNavigationMenuChange = new EventEmitter<EmptyTortillaNavigationMenuCustomEvent<string | null>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaNavigationMenuCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaNavigationMenu extends Components.EmptyTortillaNavigationMenu {
  /**
   * Fires when the user opens, closes or switches an item, with the open item's `value` (`null`
when every item is closed). Cancelable: the item then goes back.
   */
  emptyTortillaNavigationMenuChange: EventEmitter<EmptyTortillaNavigationMenuCustomEvent<string | null>>;
}


