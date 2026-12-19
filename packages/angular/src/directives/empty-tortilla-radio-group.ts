/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaRadioGroup } from '@empty-tortilla/core/components/empty-tortilla-radio-group.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaRadioGroup,
  inputs: ['ariaLabel', 'ariaLabelledby', 'defaultValue', 'disabled', 'errorClass', 'errorLive', 'errorText', 'helperClass', 'helperText', 'invalid', 'itemsClass', 'label', 'legendClass', 'name', 'outerClass', 'readonly', 'required', 'requiredMessage', 'value']
})
@Component({
  selector: 'empty-tortilla-radio-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'defaultValue', 'disabled', 'errorClass', 'errorLive', 'errorText', 'helperClass', 'helperText', 'invalid', 'itemsClass', 'label', 'legendClass', 'name', 'outerClass', 'readonly', 'required', 'requiredMessage', 'value'],
  outputs: ['emptyTortillaRadioGroupChange'],
})
export class EmptyTortillaRadioGroup {
  protected el: HTMLEmptyTortillaRadioGroupElement;
  @Output() emptyTortillaRadioGroupChange = new EventEmitter<EmptyTortillaRadioGroupCustomEvent<string | null>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaRadioGroupCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaRadioGroup extends Components.EmptyTortillaRadioGroup {
  /**
   * Fires when the user picks a radio, with its value (`null` when a form reset leaves nothing
picked). Cancelable: `preventDefault()` puts the previous pick back.
   */
  emptyTortillaRadioGroupChange: EventEmitter<EmptyTortillaRadioGroupCustomEvent<string | null>>;
}


