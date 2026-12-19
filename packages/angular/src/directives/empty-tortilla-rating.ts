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
  @Output() emptyTortillaRatingChange = new EventEmitter<CustomEvent<number>>();
  @Output() emptyTortillaRatingFocus = new EventEmitter<CustomEvent<FocusEvent>>();
  @Output() emptyTortillaRatingBlur = new EventEmitter<CustomEvent<FocusEvent>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaRating extends Components.EmptyTortillaRating {
  /**
   * Fires when the user changes the rating, with the new value (0 for none). Cancelable:
`preventDefault()` puts the previous value back.
   */
  emptyTortillaRatingChange: EventEmitter<CustomEvent<number>>;
  /**
   * Fires when the stars gain focus.
   */
  emptyTortillaRatingFocus: EventEmitter<CustomEvent<FocusEvent>>;
  /**
   * Fires when the stars lose focus.
   */
  emptyTortillaRatingBlur: EventEmitter<CustomEvent<FocusEvent>>;
}


