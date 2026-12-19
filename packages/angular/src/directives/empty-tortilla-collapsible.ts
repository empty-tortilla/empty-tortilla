/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaCollapsible } from '@empty-tortilla/core/components/empty-tortilla-collapsible.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaCollapsible,
  inputs: ['contentClass', 'defaultOpen', 'disableAnimations', 'disabled', 'headingClass', 'headingLevel', 'hiddenUntilFound', 'manual', 'open', 'outerClass', 'syncHash', 'triggerClass', 'triggerIconClass', 'triggerText'],
  methods: ['show', 'hide']
})
@Component({
  selector: 'empty-tortilla-collapsible',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['contentClass', 'defaultOpen', 'disableAnimations', 'disabled', 'headingClass', 'headingLevel', 'hiddenUntilFound', 'manual', 'open', 'outerClass', 'syncHash', 'triggerClass', 'triggerIconClass', 'triggerText'],
  outputs: ['emptyTortillaCollapsibleOpen', 'emptyTortillaCollapsibleClose'],
})
export class EmptyTortillaCollapsible {
  protected el: HTMLEmptyTortillaCollapsibleElement;
  @Output() emptyTortillaCollapsibleOpen = new EventEmitter<EmptyTortillaCollapsibleCustomEvent<void>>();
  @Output() emptyTortillaCollapsibleClose = new EventEmitter<EmptyTortillaCollapsibleCustomEvent<void>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaCollapsibleCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaCollapsible extends Components.EmptyTortillaCollapsible {
  /**
   * Fires when the collapsible opens (or, in `manual` mode, when opening is requested — the
consumer must then set `open` itself).
   */
  emptyTortillaCollapsibleOpen: EventEmitter<EmptyTortillaCollapsibleCustomEvent<void>>;
  /**
   * Fires when the collapsible closes (or, in `manual` mode, when closing is requested — the
consumer must then set `open` itself).
   */
  emptyTortillaCollapsibleClose: EventEmitter<EmptyTortillaCollapsibleCustomEvent<void>>;
}


