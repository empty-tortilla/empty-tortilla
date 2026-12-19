/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaAccordion } from '@empty-tortilla/core/components/empty-tortilla-accordion.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaAccordion,
  inputs: ['defaultValue', 'headingLevel', 'hiddenUntilFound', 'maxOpen', 'multiple', 'outerClass', 'syncHash', 'value'],
  methods: ['openAll', 'closeAll']
})
@Component({
  selector: 'empty-tortilla-accordion',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['defaultValue', 'headingLevel', 'hiddenUntilFound', 'maxOpen', 'multiple', 'outerClass', 'syncHash', 'value'],
  outputs: ['emptyTortillaAccordionChange'],
})
export class EmptyTortillaAccordion {
  protected el: HTMLEmptyTortillaAccordionElement;
  @Output() emptyTortillaAccordionChange = new EventEmitter<EmptyTortillaAccordionCustomEvent<string[]>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaAccordionCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaAccordion extends Components.EmptyTortillaAccordion {
  /**
   * Fires after the user changes which items are open (a trigger, find-in-page, or the URL
fragment with `syncHash`), with every `value` that is open now — so an item that `multiple`
off or `maxOpen` closed is reported by its absence. Cancelable: the items then go back. Not
fired by `openAll()`, `closeAll()` or a prop change. A nested accordion's own event bubbles
through: compare `event.target`.
   */
  emptyTortillaAccordionChange: EventEmitter<EmptyTortillaAccordionCustomEvent<string[]>>;
}


