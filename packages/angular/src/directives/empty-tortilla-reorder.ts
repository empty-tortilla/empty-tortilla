/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaReorder } from '@empty-tortilla/core/components/empty-tortilla-reorder.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaReorder,
  inputs: ['ariaLabel', 'ariaLabelledby', 'disabled', 'dragToReorder', 'group', 'handleHint', 'handleLabel', 'listClass', 'live', 'locale', 'manual', 'moveButtons', 'moveFirstLabel', 'moveLastLabel', 'moveNextLabel', 'movePreviousLabel', 'movedLabel', 'movedToListLabel', 'orientation', 'outerClass'],
  methods: ['move', 'adopt']
})
@Component({
  selector: 'empty-tortilla-reorder',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'disabled', 'dragToReorder', 'group', 'handleHint', 'handleLabel', 'listClass', 'live', 'locale', 'manual', 'moveButtons', 'moveFirstLabel', 'moveLastLabel', 'moveNextLabel', 'movePreviousLabel', 'movedLabel', 'movedToListLabel', 'orientation', 'outerClass'],
  outputs: ['emptyTortillaReorderChange'],
})
export class EmptyTortillaReorder {
  protected el: HTMLEmptyTortillaReorderElement;
  @Output() emptyTortillaReorderChange = new EventEmitter<EmptyTortillaReorderCustomEvent<IEmptyTortillaReorderReorderChangeDetail>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaReorderCustomEvent } from '@empty-tortilla/core/components';
import type { ReorderChangeDetail as IEmptyTortillaReorderReorderChangeDetail } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaReorder extends Components.EmptyTortillaReorder {
  /**
   * Fires after an item moves, with the new order.
   */
  emptyTortillaReorderChange: EventEmitter<EmptyTortillaReorderCustomEvent<IEmptyTortillaReorderReorderChangeDetail>>;
}


