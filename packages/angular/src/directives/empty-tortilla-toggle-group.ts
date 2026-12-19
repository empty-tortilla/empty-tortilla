/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaToggleGroup } from '@empty-tortilla/core/components/empty-tortilla-toggle-group.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaToggleGroup,
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'defaultValue', 'deselectable', 'disabled', 'disabledReason', 'focusableWhenDisabled', 'name', 'orientation', 'outerClass', 'readonly', 'required', 'requiredMessage', 'type', 'value']
})
@Component({
  selector: 'empty-tortilla-toggle-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'defaultValue', 'deselectable', 'disabled', 'disabledReason', 'focusableWhenDisabled', 'name', 'orientation', 'outerClass', 'readonly', 'required', 'requiredMessage', 'type', 'value'],
  outputs: ['emptyTortillaToggleGroupChange'],
})
export class EmptyTortillaToggleGroup {
  protected el: HTMLEmptyTortillaToggleGroupElement;
  @Output() emptyTortillaToggleGroupChange = new EventEmitter<EmptyTortillaToggleGroupCustomEvent<string[]>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaToggleGroupCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaToggleGroup extends Components.EmptyTortillaToggleGroup {
  /**
   * Fires when the user changes the selection, with the selected values (`string[]`, in
`single` mode too). Cancelable: `preventDefault()` puts the previous selection back.
   */
  emptyTortillaToggleGroupChange: EventEmitter<EmptyTortillaToggleGroupCustomEvent<string[]>>;
}


