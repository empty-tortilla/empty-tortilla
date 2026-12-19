/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaInputOtp } from '@empty-tortilla/core/components/empty-tortilla-input-otp.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaInputOtp,
  inputs: ['ariaLabel', 'ariaLabelledby', 'autosubmit', 'defaultValue', 'digitLabel', 'disabled', 'errorClass', 'errorLive', 'errorText', 'groupClass', 'helperClass', 'helperText', 'inputClass', 'inputMode', 'invalid', 'label', 'labelClass', 'length', 'locale', 'mask', 'maskChar', 'name', 'outerClass', 'placeholder', 'readonly', 'required', 'requiredMessage', 'value'],
  methods: ['setFocus']
})
@Component({
  selector: 'empty-tortilla-input-otp',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'autosubmit', 'defaultValue', 'digitLabel', 'disabled', 'errorClass', 'errorLive', 'errorText', 'groupClass', 'helperClass', 'helperText', 'inputClass', 'inputMode', 'invalid', 'label', 'labelClass', 'length', 'locale', 'mask', 'maskChar', 'name', 'outerClass', 'placeholder', 'readonly', 'required', 'requiredMessage', 'value'],
  outputs: ['emptyTortillaInputOtpChange', 'emptyTortillaInputOtpComplete'],
})
export class EmptyTortillaInputOtp {
  protected el: HTMLEmptyTortillaInputOtpElement;
  @Output() emptyTortillaInputOtpChange = new EventEmitter<EmptyTortillaInputOtpCustomEvent<string>>();
  @Output() emptyTortillaInputOtpComplete = new EventEmitter<EmptyTortillaInputOtpCustomEvent<string>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaInputOtpCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaInputOtp extends Components.EmptyTortillaInputOtp {
  /**
   * Fires on every edit by the user, with the characters typed so far. Cancelable:
`preventDefault()` puts the previous characters back.
   */
  emptyTortillaInputOtpChange: EventEmitter<EmptyTortillaInputOtpCustomEvent<string>>;
  /**
   * Fires once every box is filled, with the complete code.
   */
  emptyTortillaInputOtpComplete: EventEmitter<EmptyTortillaInputOtpCustomEvent<string>>;
}


