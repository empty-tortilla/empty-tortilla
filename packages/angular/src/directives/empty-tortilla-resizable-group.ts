/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaResizableGroup } from '@empty-tortilla/core/components/empty-tortilla-resizable-group.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaResizableGroup,
  inputs: ['orientation', 'outerClass', 'resetOnDoubleClick'],
  methods: ['collapse', 'expand', 'resizeBy', 'reset']
})
@Component({
  selector: 'empty-tortilla-resizable-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['orientation', 'outerClass', 'resetOnDoubleClick'],
  outputs: ['emptyTortillaResizableGroupChange', 'emptyTortillaResizableGroupCollapseChange'],
})
export class EmptyTortillaResizableGroup {
  protected el: HTMLEmptyTortillaResizableGroupElement;
  @Output() emptyTortillaResizableGroupChange = new EventEmitter<EmptyTortillaResizableGroupCustomEvent<number[]>>();
  @Output() emptyTortillaResizableGroupCollapseChange = new EventEmitter<EmptyTortillaResizableGroupCustomEvent<{ index: number; collapsed: boolean }>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaResizableGroupCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaResizableGroup extends Components.EmptyTortillaResizableGroup {
  /**
   * Fires with the new array of panel sizes (percentages) when a drag ends, a key moves a
handle, or a panel collapses, expands or resets.
   */
  emptyTortillaResizableGroupChange: EventEmitter<EmptyTortillaResizableGroupCustomEvent<number[]>>;
  /**
   * Fires when a collapsible panel collapses or expands, with its index.
   */
  emptyTortillaResizableGroupCollapseChange: EventEmitter<EmptyTortillaResizableGroupCustomEvent<{ index: number; collapsed: boolean }>>;
}


