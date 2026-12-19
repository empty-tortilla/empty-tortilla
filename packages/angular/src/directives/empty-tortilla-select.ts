/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaSelect } from '@empty-tortilla/core/components/empty-tortilla-select.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaSelect,
  inputs: ['allSelectedLabel', 'ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'chevronClass', 'defaultOpen', 'defaultValue', 'deselectAllLabel', 'disabled', 'errorClass', 'errorLive', 'errorText', 'groupClass', 'groupLabelClass', 'helperClass', 'helperText', 'inputId', 'invalid', 'label', 'labelClass', 'listboxClass', 'locale', 'multiple', 'name', 'native', 'open', 'optionClass', 'outerClass', 'panelClass', 'placeholder', 'placement', 'readonly', 'required', 'requiredMessage', 'selectAllCheckboxClass', 'selectAllFieldClass', 'selectAllLabel', 'selectAllLabelClass', 'selectAllRowClass', 'selectClass', 'selectWrapperClass', 'selectedCountLabel', 'size', 'strategy', 'triggerButtonClass', 'triggerLabelClass', 'value', 'virtualize', 'zIndex'],
  methods: ['show', 'hide']
})
@Component({
  selector: 'empty-tortilla-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['allSelectedLabel', 'ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'chevronClass', 'defaultOpen', 'defaultValue', 'deselectAllLabel', 'disabled', 'errorClass', 'errorLive', 'errorText', 'groupClass', 'groupLabelClass', 'helperClass', 'helperText', 'inputId', 'invalid', 'label', 'labelClass', 'listboxClass', 'locale', 'multiple', 'name', 'native', 'open', 'optionClass', 'outerClass', 'panelClass', 'placeholder', 'placement', 'readonly', 'required', 'requiredMessage', 'selectAllCheckboxClass', 'selectAllFieldClass', 'selectAllLabel', 'selectAllLabelClass', 'selectAllRowClass', 'selectClass', 'selectWrapperClass', 'selectedCountLabel', 'size', 'strategy', 'triggerButtonClass', 'triggerLabelClass', 'value', 'virtualize', 'zIndex'],
  outputs: ['emptyTortillaSelectChange', 'emptyTortillaSelectOpen', 'emptyTortillaSelectClose', 'emptyTortillaSelectFocus', 'emptyTortillaSelectBlur'],
})
export class EmptyTortillaSelect {
  protected el: HTMLEmptyTortillaSelectElement;
  @Output() emptyTortillaSelectChange = new EventEmitter<EmptyTortillaSelectCustomEvent<IEmptyTortillaSelectSelectValue>>();
  @Output() emptyTortillaSelectOpen = new EventEmitter<EmptyTortillaSelectCustomEvent<void>>();
  @Output() emptyTortillaSelectClose = new EventEmitter<EmptyTortillaSelectCustomEvent<void>>();
  @Output() emptyTortillaSelectFocus = new EventEmitter<EmptyTortillaSelectCustomEvent<FocusEvent>>();
  @Output() emptyTortillaSelectBlur = new EventEmitter<EmptyTortillaSelectCustomEvent<FocusEvent>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaSelectCustomEvent } from '@empty-tortilla/core/components';
import type { SelectValue as IEmptyTortillaSelectSelectValue } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaSelect extends Components.EmptyTortillaSelect {
  /**
   * Fires when the user changes the selection, with the new `value` (a string, or the array in
`multiple`, in option order). Cancelable: `preventDefault()` puts the previous value back.
   */
  emptyTortillaSelectChange: EventEmitter<EmptyTortillaSelectCustomEvent<IEmptyTortillaSelectSelectValue>>;
  /**
   * Custom mode: the panel opened (a gesture, `open`, `show()`); never at load.
   */
  emptyTortillaSelectOpen: EventEmitter<EmptyTortillaSelectCustomEvent<void>>;
  /**
   * Custom mode: the panel closed (a gesture, a pick, `open`, `hide()`).
   */
  emptyTortillaSelectClose: EventEmitter<EmptyTortillaSelectCustomEvent<void>>;
  /**
   * Fires when the select gains focus.
   */
  emptyTortillaSelectFocus: EventEmitter<EmptyTortillaSelectCustomEvent<FocusEvent>>;
  /**
   * Fires when the select loses focus.
   */
  emptyTortillaSelectBlur: EventEmitter<EmptyTortillaSelectCustomEvent<FocusEvent>>;
}


