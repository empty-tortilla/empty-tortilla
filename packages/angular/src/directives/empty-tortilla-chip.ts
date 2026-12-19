/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaChip } from '@empty-tortilla/core/components/empty-tortilla-chip.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaChip,
  inputs: ['closeButtonClass', 'disabled', 'label', 'outerClass', 'removable', 'removeAriaLabel', 'removeUntabbable']
})
@Component({
  selector: 'empty-tortilla-chip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['closeButtonClass', 'disabled', 'label', 'outerClass', 'removable', 'removeAriaLabel', 'removeUntabbable'],
  outputs: ['emptyTortillaChipRemove'],
})
export class EmptyTortillaChip {
  protected el: HTMLEmptyTortillaChipElement;
  @Output() emptyTortillaChipRemove = new EventEmitter<EmptyTortillaChipCustomEvent<void>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaChipCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaChip extends Components.EmptyTortillaChip {
  /**
   * Fires when the close button is clicked. Never fires when `disabled` (native `disabled` blocks the click).
   */
  emptyTortillaChipRemove: EventEmitter<EmptyTortillaChipCustomEvent<void>>;
}


