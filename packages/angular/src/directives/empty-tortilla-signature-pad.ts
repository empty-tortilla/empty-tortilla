/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaSignaturePad } from '@empty-tortilla/core/components/empty-tortilla-signature-pad.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaSignaturePad,
  inputs: ['actionsClass', 'ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'canvasClass', 'clearButtonClass', 'clearLabel', 'clearedLabel', 'crossOrigin', 'defaultValue', 'disabled', 'emptyLabel', 'errorClass', 'errorLive', 'errorText', 'height', 'helperClass', 'helperText', 'invalid', 'label', 'labelClass', 'live', 'name', 'outerClass', 'padId', 'penColor', 'penWidth', 'readonly', 'required', 'requiredLabel', 'requiredMessage', 'signedLabel', 'strokeLabel', 'value', 'width'],
  methods: ['clear', 'toDataURL', 'toSVG']
})
@Component({
  selector: 'empty-tortilla-signature-pad',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['actionsClass', 'ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'canvasClass', 'clearButtonClass', 'clearLabel', 'clearedLabel', 'crossOrigin', 'defaultValue', 'disabled', 'emptyLabel', 'errorClass', 'errorLive', 'errorText', 'height', 'helperClass', 'helperText', 'invalid', 'label', 'labelClass', 'live', 'name', 'outerClass', 'padId', 'penColor', 'penWidth', 'readonly', 'required', 'requiredLabel', 'requiredMessage', 'signedLabel', 'strokeLabel', 'value', 'width'],
  outputs: ['emptyTortillaSignaturePadChange', 'emptyTortillaSignaturePadClear', 'emptyTortillaSignaturePadError'],
})
export class EmptyTortillaSignaturePad {
  protected el: HTMLEmptyTortillaSignaturePadElement;
  @Output() emptyTortillaSignaturePadChange = new EventEmitter<EmptyTortillaSignaturePadCustomEvent<string>>();
  @Output() emptyTortillaSignaturePadClear = new EventEmitter<EmptyTortillaSignaturePadCustomEvent<void>>();
  @Output() emptyTortillaSignaturePadError = new EventEmitter<EmptyTortillaSignaturePadCustomEvent<IEmptyTortillaSignaturePadSignaturePadError>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaSignaturePadCustomEvent } from '@empty-tortilla/core/components';
import type { SignaturePadError as IEmptyTortillaSignaturePadSignaturePadError } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaSignaturePad extends Components.EmptyTortillaSignaturePad {
  /**
   * Fires after the user ends a stroke or clears the pad, with the data URL (empty when
cleared). Cancelable: `preventDefault()` takes the stroke (or the clear) back.
   */
  emptyTortillaSignaturePadChange: EventEmitter<EmptyTortillaSignaturePadCustomEvent<string>>;
  /**
   * Fires when the user clears the pad (after a Change that was not prevented).
   */
  emptyTortillaSignaturePadClear: EventEmitter<EmptyTortillaSignaturePadCustomEvent<void>>;
  /**
   * Fires when the drawing cannot be exported: a cross-origin `value` without CORS tainted
the canvas. The restored image is dropped, and the value is the strokes alone.
   */
  emptyTortillaSignaturePadError: EventEmitter<EmptyTortillaSignaturePadCustomEvent<IEmptyTortillaSignaturePadSignaturePadError>>;
}


