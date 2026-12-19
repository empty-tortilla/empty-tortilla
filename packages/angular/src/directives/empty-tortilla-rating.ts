/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaRating } from '@empty-tortilla/core/components/empty-tortilla-rating.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaRating,
  inputs: ['ariaLabel', 'ariaLabelledby', 'defaultValue', 'disabled', 'emptyValueText', 'errorClass', 'errorLive', 'errorText', 'helperClass', 'helperText', 'invalid', 'itemClass', 'label', 'labelClass', 'locale', 'max', 'name', 'numberFormat', 'outerClass', 'readonly', 'required', 'requiredMessage', 'requiredText', 'starsClass', 'value', 'valueText']
})
@Component({
  selector: 'empty-tortilla-rating',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'defaultValue', 'disabled', 'emptyValueText', 'errorClass', 'errorLive', 'errorText', 'helperClass', 'helperText', 'invalid', 'itemClass', 'label', 'labelClass', 'locale', 'max', 'name', 'numberFormat', 'outerClass', 'readonly', 'required', 'requiredMessage', 'requiredText', 'starsClass', 'value', 'valueText'],
  outputs: ['emptyTortillaRatingChange', 'emptyTortillaRatingFocus', 'emptyTortillaRatingBlur'],
})
export class EmptyTortillaRating {
  protected el: HTMLEmptyTortillaRatingElement;
  @Output() emptyTortillaRatingChange = new EventEmitter<EmptyTortillaRatingCustomEvent<number>>();
  @Output() emptyTortillaRatingFocus = new EventEmitter<EmptyTortillaRatingCustomEvent<FocusEvent>>();
  @Output() emptyTortillaRatingBlur = new EventEmitter<EmptyTortillaRatingCustomEvent<FocusEvent>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaRatingCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaRating extends Components.EmptyTortillaRating {
  /**
   * Fires when the user changes the rating, with the new value (0 for none). Cancelable:
`preventDefault()` puts the previous value back.
   */
  emptyTortillaRatingChange: EventEmitter<EmptyTortillaRatingCustomEvent<number>>;
  /**
   * Fires when the stars gain focus.
   */
  emptyTortillaRatingFocus: EventEmitter<EmptyTortillaRatingCustomEvent<FocusEvent>>;
  /**
   * Fires when the stars lose focus.
   */
  emptyTortillaRatingBlur: EventEmitter<EmptyTortillaRatingCustomEvent<FocusEvent>>;
}


