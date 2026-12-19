/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaPasswordInput } from '@empty-tortilla/core/components/empty-tortilla-password-input.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaPasswordInput,
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'autocomplete', 'defaultValue', 'disabled', 'errorClass', 'errorLive', 'errorText', 'helperClass', 'helperText', 'hiddenAnnouncement', 'hideLabel', 'hideOnSubmit', 'inputClass', 'inputId', 'inputWrapperClass', 'invalid', 'label', 'labelClass', 'live', 'maxlength', 'minlength', 'name', 'outerClass', 'placeholder', 'prefixClass', 'readonly', 'required', 'requiredMessage', 'revealed', 'revealedAnnouncement', 'showLabel', 'strengthClass', 'toggleButtonClass', 'value'],
  methods: ['setFocus']
})
@Component({
  selector: 'empty-tortilla-password-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'autocomplete', 'defaultValue', 'disabled', 'errorClass', 'errorLive', 'errorText', 'helperClass', 'helperText', 'hiddenAnnouncement', 'hideLabel', 'hideOnSubmit', 'inputClass', 'inputId', 'inputWrapperClass', 'invalid', 'label', 'labelClass', 'live', 'maxlength', 'minlength', 'name', 'outerClass', 'placeholder', 'prefixClass', 'readonly', 'required', 'requiredMessage', 'revealed', 'revealedAnnouncement', 'showLabel', 'strengthClass', 'toggleButtonClass', 'value'],
  outputs: ['emptyTortillaPasswordInputInput', 'emptyTortillaPasswordInputChange', 'emptyTortillaPasswordInputSubmit', 'emptyTortillaPasswordInputFocus', 'emptyTortillaPasswordInputBlur', 'emptyTortillaPasswordInputRevealedChange'],
})
export class EmptyTortillaPasswordInput {
  protected el: HTMLEmptyTortillaPasswordInputElement;
  @Output() emptyTortillaPasswordInputInput = new EventEmitter<EmptyTortillaPasswordInputCustomEvent<string>>();
  @Output() emptyTortillaPasswordInputChange = new EventEmitter<EmptyTortillaPasswordInputCustomEvent<string>>();
  @Output() emptyTortillaPasswordInputSubmit = new EventEmitter<EmptyTortillaPasswordInputCustomEvent<string>>();
  @Output() emptyTortillaPasswordInputFocus = new EventEmitter<EmptyTortillaPasswordInputCustomEvent<FocusEvent>>();
  @Output() emptyTortillaPasswordInputBlur = new EventEmitter<EmptyTortillaPasswordInputCustomEvent<FocusEvent>>();
  @Output() emptyTortillaPasswordInputRevealedChange = new EventEmitter<EmptyTortillaPasswordInputCustomEvent<boolean>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaPasswordInputCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaPasswordInput extends Components.EmptyTortillaPasswordInput {
  /**
   * Fires on every edit while typing, with the current text.
   */
  emptyTortillaPasswordInputInput: EventEmitter<EmptyTortillaPasswordInputCustomEvent<string>>;
  /**
   * Fires when the user commits the text (leaving the field, Enter), with the text.
Cancelable: `preventDefault()` restores the text committed before.
   */
  emptyTortillaPasswordInputChange: EventEmitter<EmptyTortillaPasswordInputCustomEvent<string>>;
  /**
   * Fires on Enter, with the text. The form is then submitted, unless this event is
prevented.
   */
  emptyTortillaPasswordInputSubmit: EventEmitter<EmptyTortillaPasswordInputCustomEvent<string>>;
  /**
   * Fires when the input gains focus.
   */
  emptyTortillaPasswordInputFocus: EventEmitter<EmptyTortillaPasswordInputCustomEvent<FocusEvent>>;
  /**
   * Fires when the input loses focus.
   */
  emptyTortillaPasswordInputBlur: EventEmitter<EmptyTortillaPasswordInputCustomEvent<FocusEvent>>;
  /**
   * Fires when the toggle is clicked, with the new `revealed` value.
   */
  emptyTortillaPasswordInputRevealedChange: EventEmitter<EmptyTortillaPasswordInputCustomEvent<boolean>>;
}


