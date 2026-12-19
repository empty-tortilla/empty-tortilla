/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaTextField } from '@empty-tortilla/core/components/empty-tortilla-text-field.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaTextField,
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'autocomplete', 'cols', 'countClass', 'countLabel', 'defaultValue', 'disabled', 'errorClass', 'errorLive', 'errorText', 'fieldInputMode', 'helperClass', 'helperText', 'inputClass', 'inputId', 'inputWrapperClass', 'invalid', 'label', 'labelClass', 'live', 'locale', 'max', 'maxlength', 'maxwords', 'min', 'minlength', 'multiline', 'name', 'outerClass', 'overLimitLabel', 'pattern', 'placeholder', 'prefixClass', 'readonly', 'required', 'requiredMessage', 'resize', 'rows', 'showCount', 'step', 'suffixClass', 'threshold', 'type', 'value'],
  methods: ['getInputElement']
})
@Component({
  selector: 'empty-tortilla-text-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'autocomplete', 'cols', 'countClass', 'countLabel', 'defaultValue', 'disabled', 'errorClass', 'errorLive', 'errorText', 'fieldInputMode', 'helperClass', 'helperText', 'inputClass', 'inputId', 'inputWrapperClass', 'invalid', 'label', 'labelClass', 'live', 'locale', 'max', 'maxlength', 'maxwords', 'min', 'minlength', 'multiline', 'name', 'outerClass', 'overLimitLabel', 'pattern', 'placeholder', 'prefixClass', 'readonly', 'required', 'requiredMessage', 'resize', 'rows', 'showCount', 'step', 'suffixClass', 'threshold', 'type', 'value'],
  outputs: ['emptyTortillaTextFieldInput', 'emptyTortillaTextFieldBlur', 'emptyTortillaTextFieldFocus', 'emptyTortillaTextFieldChange', 'emptyTortillaTextFieldSubmit'],
})
export class EmptyTortillaTextField {
  protected el: HTMLEmptyTortillaTextFieldElement;
  @Output() emptyTortillaTextFieldInput = new EventEmitter<CustomEvent<string>>();
  @Output() emptyTortillaTextFieldBlur = new EventEmitter<CustomEvent<FocusEvent>>();
  @Output() emptyTortillaTextFieldFocus = new EventEmitter<CustomEvent<FocusEvent>>();
  @Output() emptyTortillaTextFieldChange = new EventEmitter<CustomEvent<string>>();
  @Output() emptyTortillaTextFieldSubmit = new EventEmitter<CustomEvent<string>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaTextField extends Components.EmptyTortillaTextField {
  /**
   * Fires on every edit while typing, with the current text.
   */
  emptyTortillaTextFieldInput: EventEmitter<CustomEvent<string>>;
  /**
   * Fires when the input loses focus.
   */
  emptyTortillaTextFieldBlur: EventEmitter<CustomEvent<FocusEvent>>;
  /**
   * Fires when the input gains focus.
   */
  emptyTortillaTextFieldFocus: EventEmitter<CustomEvent<FocusEvent>>;
  /**
   * Fires when the user commits the text (leaving the field, Enter), with the text.
Cancelable: `preventDefault()` restores the text committed before.
   */
  emptyTortillaTextFieldChange: EventEmitter<CustomEvent<string>>;
  /**
   * Fires on Enter in a single-line field, with the text. The form is then submitted, unless
this event is prevented.
   */
  emptyTortillaTextFieldSubmit: EventEmitter<CustomEvent<string>>;
}


