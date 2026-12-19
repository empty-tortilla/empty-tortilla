/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaOverflowList } from '@empty-tortilla/core/components/empty-tortilla-overflow-list.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaOverflowList,
  inputs: ['collapseFrom', 'gap', 'listClass', 'menuClass', 'menuItemClass', 'menuLabel', 'minVisible', 'moreLabel', 'outerClass', 'panelClass', 'triggerClass']
})
@Component({
  selector: 'empty-tortilla-overflow-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['collapseFrom', 'gap', 'listClass', 'menuClass', 'menuItemClass', 'menuLabel', 'minVisible', 'moreLabel', 'outerClass', 'panelClass', 'triggerClass'],
  outputs: ['emptyTortillaOverflowListSelect', 'emptyTortillaOverflowListChange'],
})
export class EmptyTortillaOverflowList {
  protected el: HTMLEmptyTortillaOverflowListElement;
  @Output() emptyTortillaOverflowListSelect = new EventEmitter<EmptyTortillaOverflowListCustomEvent<IEmptyTortillaOverflowListOverflowItem>>();
  @Output() emptyTortillaOverflowListChange = new EventEmitter<EmptyTortillaOverflowListCustomEvent<{ hidden: number }>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaOverflowListCustomEvent } from '@empty-tortilla/core/components';
import type { OverflowItem as IEmptyTortillaOverflowListOverflowItem } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaOverflowList extends Components.EmptyTortillaOverflowList {
  /**
   * A folded item was chosen from the menu (its own click handler has already run).
   */
  emptyTortillaOverflowListSelect: EventEmitter<EmptyTortillaOverflowListCustomEvent<IEmptyTortillaOverflowListOverflowItem>>;
  /**
   * The set of folded items changed. Payload: how many items are folded.
   */
  emptyTortillaOverflowListChange: EventEmitter<EmptyTortillaOverflowListCustomEvent<{ hidden: number }>>;
}


