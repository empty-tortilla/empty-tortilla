/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaTabs } from '@empty-tortilla/core/components/empty-tortilla-tabs.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaTabs,
  inputs: ['activationMode', 'ariaLabel', 'ariaLabelledby', 'defaultValue', 'hiddenUntilFound', 'indicatorClass', 'listClass', 'orientation', 'outerClass', 'syncHash', 'tabClass', 'value'],
  methods: ['setActiveTab']
})
@Component({
  selector: 'empty-tortilla-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['activationMode', 'ariaLabel', 'ariaLabelledby', 'defaultValue', 'hiddenUntilFound', 'indicatorClass', 'listClass', 'orientation', 'outerClass', 'syncHash', 'tabClass', 'value'],
  outputs: ['emptyTortillaTabsChange'],
})
export class EmptyTortillaTabs {
  protected el: HTMLEmptyTortillaTabsElement;
  @Output() emptyTortillaTabsChange = new EventEmitter<EmptyTortillaTabsCustomEvent<string>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaTabsCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaTabs extends Components.EmptyTortillaTabs {
  /**
   * Fires when the user selects a tab, with its `data-tab-id`. Cancelable: the previous tab then
stays selected.
   */
  emptyTortillaTabsChange: EventEmitter<EmptyTortillaTabsCustomEvent<string>>;
}


