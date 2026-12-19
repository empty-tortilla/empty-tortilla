/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaSlider } from '@empty-tortilla/core/components/empty-tortilla-slider.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaSlider,
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'controlClass', 'defaultValue', 'disabled', 'disabledReason', 'endThumbLabel', 'focusableWhenDisabled', 'inputClass', 'inputId', 'label', 'labelClass', 'largeStep', 'locale', 'markClass', 'markLabelClass', 'marks', 'marksClass', 'max', 'min', 'minStepsBetweenThumbs', 'name', 'numberFormat', 'orientation', 'outerClass', 'outputClass', 'outputLive', 'range', 'rangeClass', 'rangeOutputFormat', 'readonly', 'restrictToMarks', 'showOutput', 'startThumbLabel', 'step', 'thumbClass', 'trackClass', 'value']
})
@Component({
  selector: 'empty-tortilla-slider',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'controlClass', 'defaultValue', 'disabled', 'disabledReason', 'endThumbLabel', 'focusableWhenDisabled', 'inputClass', 'inputId', 'label', 'labelClass', 'largeStep', 'locale', 'markClass', 'markLabelClass', 'marks', 'marksClass', 'max', 'min', 'minStepsBetweenThumbs', 'name', 'numberFormat', 'orientation', 'outerClass', 'outputClass', 'outputLive', 'range', 'rangeClass', 'rangeOutputFormat', 'readonly', 'restrictToMarks', 'showOutput', 'startThumbLabel', 'step', 'thumbClass', 'trackClass', 'value'],
  outputs: ['emptyTortillaSliderInput', 'emptyTortillaSliderChange', 'emptyTortillaSliderFocus', 'emptyTortillaSliderBlur'],
})
export class EmptyTortillaSlider {
  protected el: HTMLEmptyTortillaSliderElement;
  @Output() emptyTortillaSliderInput = new EventEmitter<EmptyTortillaSliderCustomEvent<IEmptyTortillaSliderSliderValue>>();
  @Output() emptyTortillaSliderChange = new EventEmitter<EmptyTortillaSliderCustomEvent<IEmptyTortillaSliderSliderValue>>();
  @Output() emptyTortillaSliderFocus = new EventEmitter<EmptyTortillaSliderCustomEvent<FocusEvent>>();
  @Output() emptyTortillaSliderBlur = new EventEmitter<EmptyTortillaSliderCustomEvent<FocusEvent>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaSliderCustomEvent } from '@empty-tortilla/core/components';
import type { SliderValue as IEmptyTortillaSliderSliderValue } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaSlider extends Components.EmptyTortillaSlider {
  /**
   * Fires continuously as the slider is dragged, with the value: a number, or the
`[start, end]` pair with `range`.
   */
  emptyTortillaSliderInput: EventEmitter<EmptyTortillaSliderCustomEvent<IEmptyTortillaSliderSliderValue>>;
  /**
   * Fires when the user commits a new value (the end of a drag, a key press), with the value.
Cancelable: `preventDefault()` restores the value from before the gesture.
   */
  emptyTortillaSliderChange: EventEmitter<EmptyTortillaSliderCustomEvent<IEmptyTortillaSliderSliderValue>>;
  /**
   * Fires when an input (a thumb) gains focus.
   */
  emptyTortillaSliderFocus: EventEmitter<EmptyTortillaSliderCustomEvent<FocusEvent>>;
  /**
   * Fires when an input (a thumb) loses focus.
   */
  emptyTortillaSliderBlur: EventEmitter<EmptyTortillaSliderCustomEvent<FocusEvent>>;
}


