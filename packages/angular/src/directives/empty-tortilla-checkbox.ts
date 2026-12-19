/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaCheckbox } from '@empty-tortilla/core/components/empty-tortilla-checkbox.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaCheckbox,
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'checked', 'defaultChecked', 'disabled', 'errorClass', 'errorLive', 'errorText', 'fieldClass', 'helperClass', 'helperText', 'indeterminate', 'inputClass', 'inputId', 'invalid', 'label', 'labelClass', 'name', 'outerClass', 'readonly', 'required', 'requiredMessage', 'value']
})
@Component({
  selector: 'empty-tortilla-checkbox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'checked', 'defaultChecked', 'disabled', 'errorClass', 'errorLive', 'errorText', 'fieldClass', 'helperClass', 'helperText', 'indeterminate', 'inputClass', 'inputId', 'invalid', 'label', 'labelClass', 'name', 'outerClass', 'readonly', 'required', 'requiredMessage', 'value'],
  outputs: ['emptyTortillaCheckboxChange', 'emptyTortillaCheckboxFocus', 'emptyTortillaCheckboxBlur'],
})
export class EmptyTortillaCheckbox {
  protected el: HTMLEmptyTortillaCheckboxElement;
  @Output() emptyTortillaCheckboxChange = new EventEmitter<EmptyTortillaCheckboxCustomEvent<boolean>>();
  @Output() emptyTortillaCheckboxFocus = new EventEmitter<EmptyTortillaCheckboxCustomEvent<FocusEvent>>();
  @Output() emptyTortillaCheckboxBlur = new EventEmitter<EmptyTortillaCheckboxCustomEvent<FocusEvent>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaCheckboxCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaCheckbox extends Components.EmptyTortillaCheckbox {
  /**
   * Fires when the user flips the box, with the new state. Cancelable: `preventDefault()`
puts the box back as it was.
   */
  emptyTortillaCheckboxChange: EventEmitter<EmptyTortillaCheckboxCustomEvent<boolean>>;
  /**
   * Fires when the input gains focus.
   */
  emptyTortillaCheckboxFocus: EventEmitter<EmptyTortillaCheckboxCustomEvent<FocusEvent>>;
  /**
   * Fires when the input loses focus.
   */
  emptyTortillaCheckboxBlur: EventEmitter<EmptyTortillaCheckboxCustomEvent<FocusEvent>>;
}


