/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaColorPicker } from '@empty-tortilla/core/components/empty-tortilla-color-picker.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaColorPicker,
  inputs: ['ariaLabel', 'ariaLabelledby', 'defaultValue', 'disabled', 'errorClass', 'errorLive', 'errorText', 'helperClass', 'helperText', 'hexLabel', 'hueLabel', 'invalid', 'invalidHexText', 'label', 'labelClass', 'locale', 'name', 'opacityLabel', 'outerClass', 'readonly', 'saturationLabel', 'saturationValueText', 'showAlpha', 'showInput', 'statusLive', 'swatchClass', 'swatches', 'swatchesLabel', 'value']
})
@Component({
  selector: 'empty-tortilla-color-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'defaultValue', 'disabled', 'errorClass', 'errorLive', 'errorText', 'helperClass', 'helperText', 'hexLabel', 'hueLabel', 'invalid', 'invalidHexText', 'label', 'labelClass', 'locale', 'name', 'opacityLabel', 'outerClass', 'readonly', 'saturationLabel', 'saturationValueText', 'showAlpha', 'showInput', 'statusLive', 'swatchClass', 'swatches', 'swatchesLabel', 'value'],
  outputs: ['emptyTortillaColorPickerInput', 'emptyTortillaColorPickerChange', 'emptyTortillaColorPickerFocus', 'emptyTortillaColorPickerBlur'],
})
export class EmptyTortillaColorPicker {
  protected el: HTMLEmptyTortillaColorPickerElement;
  @Output() emptyTortillaColorPickerInput = new EventEmitter<EmptyTortillaColorPickerCustomEvent<string>>();
  @Output() emptyTortillaColorPickerChange = new EventEmitter<EmptyTortillaColorPickerCustomEvent<string>>();
  @Output() emptyTortillaColorPickerFocus = new EventEmitter<EmptyTortillaColorPickerCustomEvent<FocusEvent>>();
  @Output() emptyTortillaColorPickerBlur = new EventEmitter<EmptyTortillaColorPickerCustomEvent<FocusEvent>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaColorPickerCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaColorPicker extends Components.EmptyTortillaColorPicker {
  /**
   * Fires on every move while the user drags the area or a strip, with the hex.
   */
  emptyTortillaColorPickerInput: EventEmitter<EmptyTortillaColorPickerCustomEvent<string>>;
  /**
   * Fires when the user commits a colour, with the hex. Cancelable: `preventDefault()` puts
the colour from before the edit back.
   */
  emptyTortillaColorPickerChange: EventEmitter<EmptyTortillaColorPickerCustomEvent<string>>;
  /**
   * Fires when focus enters the picker.
   */
  emptyTortillaColorPickerFocus: EventEmitter<EmptyTortillaColorPickerCustomEvent<FocusEvent>>;
  /**
   * Fires when focus leaves the picker.
   */
  emptyTortillaColorPickerBlur: EventEmitter<EmptyTortillaColorPickerCustomEvent<FocusEvent>>;
}


