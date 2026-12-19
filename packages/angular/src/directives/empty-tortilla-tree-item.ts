/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaTreeItem } from '@empty-tortilla/core/components/empty-tortilla-tree-item.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaTreeItem,
  inputs: ['checkable', 'checkboxClass', 'checked', 'childrenClass', 'disabled', 'expanded', 'indeterminate', 'indicatorClass', 'itemClass', 'label', 'labelClass', 'outerClass', 'selected', 'value']
})
@Component({
  selector: 'empty-tortilla-tree-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['checkable', 'checkboxClass', 'checked', 'childrenClass', 'disabled', 'expanded', 'indeterminate', 'indicatorClass', 'itemClass', 'label', 'labelClass', 'outerClass', 'selected', { name: 'value', required: true }],
  outputs: ['emptyTortillaTreeItemClick', 'emptyTortillaTreeItemCheck'],
})
export class EmptyTortillaTreeItem {
  protected el: HTMLEmptyTortillaTreeItemElement;
  @Output() emptyTortillaTreeItemClick = new EventEmitter<EmptyTortillaTreeItemCustomEvent<{ value: string; label?: string; branch: boolean; }>>();
  @Output() emptyTortillaTreeItemCheck = new EventEmitter<EmptyTortillaTreeItemCustomEvent<{ value: string }>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaTreeItemCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaTreeItem extends Components.EmptyTortillaTreeItem {
  /**
   * The row was clicked, or activated with Enter (its keyboard equivalent). Fires before the
tree applies selection or expansion, on the item and bubbling up to the tree; the
indicator's own click (open/close only) does not fire it, nor does a disabled item.
   */
  emptyTortillaTreeItemClick: EventEmitter<EmptyTortillaTreeItemCustomEvent<{ value: string; label?: string; branch: boolean; }>>;
  /**
   * Internal: Space or the checkbox asked to toggle this row's check (`checkable`).
   */
  emptyTortillaTreeItemCheck: EventEmitter<EmptyTortillaTreeItemCustomEvent<{ value: string }>>;
}


