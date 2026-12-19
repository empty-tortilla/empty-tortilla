/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaRadio } from '@empty-tortilla/core/components/empty-tortilla-radio.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaRadio,
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'checked', 'defaultChecked', 'disabled', 'fieldClass', 'inputClass', 'inputId', 'label', 'labelClass', 'name', 'outerClass', 'readonly', 'required', 'requiredMessage', 'value']
})
@Component({
  selector: 'empty-tortilla-radio',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'checked', 'defaultChecked', 'disabled', 'fieldClass', 'inputClass', 'inputId', 'label', 'labelClass', 'name', 'outerClass', 'readonly', 'required', 'requiredMessage', { name: 'value', required: true }],
  outputs: ['emptyTortillaRadioChange', 'emptyTortillaRadioFocus', 'emptyTortillaRadioBlur'],
})
export class EmptyTortillaRadio {
  protected el: HTMLEmptyTortillaRadioElement;
  @Output() emptyTortillaRadioChange = new EventEmitter<CustomEvent<string>>();
  @Output() emptyTortillaRadioFocus = new EventEmitter<CustomEvent<FocusEvent>>();
  @Output() emptyTortillaRadioBlur = new EventEmitter<CustomEvent<FocusEvent>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaRadio extends Components.EmptyTortillaRadio {
  /**
   * Fires when the user picks this radio, with its value. Cancelable: `preventDefault()` puts
the previous pick back.
   */
  emptyTortillaRadioChange: EventEmitter<CustomEvent<string>>;
  /**
   * Fires when the input gains focus.
   */
  emptyTortillaRadioFocus: EventEmitter<CustomEvent<FocusEvent>>;
  /**
   * Fires when the input loses focus.
   */
  emptyTortillaRadioBlur: EventEmitter<CustomEvent<FocusEvent>>;
}


