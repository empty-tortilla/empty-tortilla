/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaNumberField } from '@empty-tortilla/core/components/empty-tortilla-number-field.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaNumberField,
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'badInputMessage', 'decimals', 'decrementButtonClass', 'decrementLabel', 'defaultValue', 'disabled', 'errorClass', 'errorLive', 'errorText', 'fieldInputMode', 'helperClass', 'helperText', 'incrementButtonClass', 'incrementLabel', 'inputClass', 'inputId', 'inputWrapperClass', 'invalid', 'label', 'labelClass', 'largeStep', 'live', 'locale', 'max', 'min', 'name', 'numberFormat', 'outerClass', 'rangeOverflowMessage', 'rangeUnderflowMessage', 'readonly', 'required', 'requiredMessage', 'step', 'value'],
  methods: ['setFocus']
})
@Component({
  selector: 'empty-tortilla-number-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'badInputMessage', 'decimals', 'decrementButtonClass', 'decrementLabel', 'defaultValue', 'disabled', 'errorClass', 'errorLive', 'errorText', 'fieldInputMode', 'helperClass', 'helperText', 'incrementButtonClass', 'incrementLabel', 'inputClass', 'inputId', 'inputWrapperClass', 'invalid', 'label', 'labelClass', 'largeStep', 'live', 'locale', 'max', 'min', 'name', 'numberFormat', 'outerClass', 'rangeOverflowMessage', 'rangeUnderflowMessage', 'readonly', 'required', 'requiredMessage', 'step', 'value'],
  outputs: ['emptyTortillaNumberFieldInput', 'emptyTortillaNumberFieldChange', 'emptyTortillaNumberFieldSubmit', 'emptyTortillaNumberFieldBlur', 'emptyTortillaNumberFieldFocus'],
})
export class EmptyTortillaNumberField {
  protected el: HTMLEmptyTortillaNumberFieldElement;
  @Output() emptyTortillaNumberFieldInput = new EventEmitter<EmptyTortillaNumberFieldCustomEvent<number | null>>();
  @Output() emptyTortillaNumberFieldChange = new EventEmitter<EmptyTortillaNumberFieldCustomEvent<number | null>>();
  @Output() emptyTortillaNumberFieldSubmit = new EventEmitter<EmptyTortillaNumberFieldCustomEvent<number | null>>();
  @Output() emptyTortillaNumberFieldBlur = new EventEmitter<EmptyTortillaNumberFieldCustomEvent<FocusEvent>>();
  @Output() emptyTortillaNumberFieldFocus = new EventEmitter<EmptyTortillaNumberFieldCustomEvent<FocusEvent>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaNumberFieldCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaNumberField extends Components.EmptyTortillaNumberField {
  /**
   * Fires while typing, whenever the typed number changes, with it (`null` when empty or not a number).
   */
  emptyTortillaNumberFieldInput: EventEmitter<EmptyTortillaNumberFieldCustomEvent<number | null>>;
  /**
   * Fires when the user commits a number (leaving the field, Enter, a step), with it (`null`
when empty). Cancelable: `preventDefault()` restores the number committed before.
   */
  emptyTortillaNumberFieldChange: EventEmitter<EmptyTortillaNumberFieldCustomEvent<number | null>>;
  /**
   * Fires on Enter, with the committed number. The form is then submitted, unless this event
is prevented.
   */
  emptyTortillaNumberFieldSubmit: EventEmitter<EmptyTortillaNumberFieldCustomEvent<number | null>>;
  /**
   * Fires when the input loses focus.
   */
  emptyTortillaNumberFieldBlur: EventEmitter<EmptyTortillaNumberFieldCustomEvent<FocusEvent>>;
  /**
   * Fires when the input gains focus.
   */
  emptyTortillaNumberFieldFocus: EventEmitter<EmptyTortillaNumberFieldCustomEvent<FocusEvent>>;
}


