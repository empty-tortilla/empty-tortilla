/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaInputMask } from '@empty-tortilla/core/components/empty-tortilla-input-mask.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaInputMask,
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'autocomplete', 'defaultValue', 'disabled', 'errorClass', 'errorLive', 'errorText', 'fieldInputMode', 'helperClass', 'helperText', 'inputClass', 'inputId', 'inputWrapperClass', 'invalid', 'label', 'labelClass', 'live', 'mask', 'maskPlaceholder', 'name', 'outerClass', 'placeholder', 'readonly', 'required', 'requiredMessage', 'unmask', 'value'],
  methods: ['getRawValue', 'setFocus']
})
@Component({
  selector: 'empty-tortilla-input-mask',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'autocomplete', 'defaultValue', 'disabled', 'errorClass', 'errorLive', 'errorText', 'fieldInputMode', 'helperClass', 'helperText', 'inputClass', 'inputId', 'inputWrapperClass', 'invalid', 'label', 'labelClass', 'live', 'mask', 'maskPlaceholder', 'name', 'outerClass', 'placeholder', 'readonly', 'required', 'requiredMessage', 'unmask', 'value'],
  outputs: ['emptyTortillaInputMaskInput', 'emptyTortillaInputMaskChange', 'emptyTortillaInputMaskSubmit', 'emptyTortillaInputMaskComplete', 'emptyTortillaInputMaskFocus', 'emptyTortillaInputMaskBlur'],
})
export class EmptyTortillaInputMask {
  protected el: HTMLEmptyTortillaInputMaskElement;
  @Output() emptyTortillaInputMaskInput = new EventEmitter<EmptyTortillaInputMaskCustomEvent<string>>();
  @Output() emptyTortillaInputMaskChange = new EventEmitter<EmptyTortillaInputMaskCustomEvent<string>>();
  @Output() emptyTortillaInputMaskSubmit = new EventEmitter<EmptyTortillaInputMaskCustomEvent<string>>();
  @Output() emptyTortillaInputMaskComplete = new EventEmitter<EmptyTortillaInputMaskCustomEvent<string>>();
  @Output() emptyTortillaInputMaskFocus = new EventEmitter<EmptyTortillaInputMaskCustomEvent<FocusEvent>>();
  @Output() emptyTortillaInputMaskBlur = new EventEmitter<EmptyTortillaInputMaskCustomEvent<FocusEvent>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaInputMaskCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaInputMask extends Components.EmptyTortillaInputMask {
  /**
   * Fires on every edit while typing, with the formatted text.
   */
  emptyTortillaInputMaskInput: EventEmitter<EmptyTortillaInputMaskCustomEvent<string>>;
  /**
   * Fires when the user commits the text (leaving the field, Enter), with the formatted text.
Cancelable: `preventDefault()` restores the text committed before.
   */
  emptyTortillaInputMaskChange: EventEmitter<EmptyTortillaInputMaskCustomEvent<string>>;
  /**
   * Fires on Enter, with the formatted text. The form is then submitted, unless this event is
prevented.
   */
  emptyTortillaInputMaskSubmit: EventEmitter<EmptyTortillaInputMaskCustomEvent<string>>;
  /**
   * Fires when the user fills the last slot of the mask, with the raw typed characters.
   */
  emptyTortillaInputMaskComplete: EventEmitter<EmptyTortillaInputMaskCustomEvent<string>>;
  /**
   * Fires when the input gains focus.
   */
  emptyTortillaInputMaskFocus: EventEmitter<EmptyTortillaInputMaskCustomEvent<FocusEvent>>;
  /**
   * Fires when the input loses focus.
   */
  emptyTortillaInputMaskBlur: EventEmitter<EmptyTortillaInputMaskCustomEvent<FocusEvent>>;
}


