/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaTree } from '@empty-tortilla/core/components/empty-tortilla-tree.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaTree,
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'checkable', 'defaultChecked', 'defaultExpanded', 'defaultSelected', 'disabled', 'expandOnSelect', 'multiple', 'orientation', 'outerClass'],
  methods: ['expandAll', 'collapseAll']
})
@Component({
  selector: 'empty-tortilla-tree',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'checkable', 'defaultChecked', 'defaultExpanded', 'defaultSelected', 'disabled', 'expandOnSelect', 'multiple', 'orientation', 'outerClass'],
  outputs: ['emptyTortillaTreeChange', 'emptyTortillaTreeCheck'],
})
export class EmptyTortillaTree {
  protected el: HTMLEmptyTortillaTreeElement;
  @Output() emptyTortillaTreeChange = new EventEmitter<EmptyTortillaTreeCustomEvent<string | string[] | null>>();
  @Output() emptyTortillaTreeCheck = new EventEmitter<EmptyTortillaTreeCustomEvent<string[]>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaTreeCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaTree extends Components.EmptyTortillaTree {
  /**
   * Fires when the user changes the selection: the selected value (`null` once nothing is
selected), or the array of values with `multiple`.
   */
  emptyTortillaTreeChange: EventEmitter<EmptyTortillaTreeCustomEvent<string | string[] | null>>;
  /**
   * Fires when the user changes the checked leaves (`checkable`): the checked values.
   */
  emptyTortillaTreeCheck: EventEmitter<EmptyTortillaTreeCustomEvent<string[]>>;
}


