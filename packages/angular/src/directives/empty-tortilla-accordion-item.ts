/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaAccordionItem } from '@empty-tortilla/core/components/empty-tortilla-accordion-item.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaAccordionItem,
  inputs: ['contentClass', 'disableAnimations', 'disabled', 'headingClass', 'headingLevel', 'hiddenUntilFound', 'open', 'outerClass', 'triggerClass', 'triggerIconClass', 'triggerText', 'value']
})
@Component({
  selector: 'empty-tortilla-accordion-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['contentClass', 'disableAnimations', 'disabled', 'headingClass', 'headingLevel', 'hiddenUntilFound', 'open', 'outerClass', 'triggerClass', 'triggerIconClass', 'triggerText', { name: 'value', required: true }],
  outputs: ['emptyTortillaAccordionItemTrigger'],
})
export class EmptyTortillaAccordionItem {
  protected el: HTMLEmptyTortillaAccordionItemElement;
  @Output() emptyTortillaAccordionItemTrigger = new EventEmitter<EmptyTortillaAccordionItemCustomEvent<{ value: string }>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaAccordionItemCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaAccordionItem extends Components.EmptyTortillaAccordionItem {
  /**
   * Internal event consumed by the parent `empty-tortilla-accordion`.
Do not listen to this directly — use the parent's events.
   */
  emptyTortillaAccordionItemTrigger: EventEmitter<EmptyTortillaAccordionItemCustomEvent<{ value: string }>>;
}


