/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaTextarea } from '@empty-tortilla/core/components/empty-tortilla-textarea.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaTextarea,
  inputs: ['animateInitialValue', 'ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'autocomplete', 'cols', 'countClass', 'countLabel', 'defaultValue', 'disabled', 'errorClass', 'errorLive', 'errorText', 'helperClass', 'helperText', 'initialValueAnimationDuration', 'inputClass', 'inputId', 'invalid', 'label', 'labelClass', 'live', 'locale', 'maxlength', 'maxwords', 'minlength', 'name', 'outerClass', 'overLimitLabel', 'placeholder', 'readonly', 'required', 'requiredMessage', 'resize', 'rows', 'showCount', 'threshold', 'value'],
  methods: ['getInputElement', 'setFocus']
})
@Component({
  selector: 'empty-tortilla-textarea',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['animateInitialValue', 'ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'autocomplete', 'cols', 'countClass', 'countLabel', 'defaultValue', 'disabled', 'errorClass', 'errorLive', 'errorText', 'helperClass', 'helperText', 'initialValueAnimationDuration', 'inputClass', 'inputId', 'invalid', 'label', 'labelClass', 'live', 'locale', 'maxlength', 'maxwords', 'minlength', 'name', 'outerClass', 'overLimitLabel', 'placeholder', 'readonly', 'required', 'requiredMessage', 'resize', 'rows', 'showCount', 'threshold', 'value'],
  outputs: ['emptyTortillaTextareaInput', 'emptyTortillaTextareaBlur', 'emptyTortillaTextareaFocus', 'emptyTortillaTextareaChange'],
})
export class EmptyTortillaTextarea {
  protected el: HTMLEmptyTortillaTextareaElement;
  @Output() emptyTortillaTextareaInput = new EventEmitter<CustomEvent<string>>();
  @Output() emptyTortillaTextareaBlur = new EventEmitter<CustomEvent<FocusEvent>>();
  @Output() emptyTortillaTextareaFocus = new EventEmitter<CustomEvent<FocusEvent>>();
  @Output() emptyTortillaTextareaChange = new EventEmitter<CustomEvent<string>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaTextarea extends Components.EmptyTortillaTextarea {
  /**
   * Fires on every edit while typing, with the current text.
   */
  emptyTortillaTextareaInput: EventEmitter<CustomEvent<string>>;
  /**
   * Fires when the textarea loses focus.
   */
  emptyTortillaTextareaBlur: EventEmitter<CustomEvent<FocusEvent>>;
  /**
   * Fires when the textarea gains focus.
   */
  emptyTortillaTextareaFocus: EventEmitter<CustomEvent<FocusEvent>>;
  /**
   * Fires when the user commits the text (leaving the textarea after a change), with the
text. Cancelable: `preventDefault()` restores the text committed before.
   */
  emptyTortillaTextareaChange: EventEmitter<CustomEvent<string>>;
}


