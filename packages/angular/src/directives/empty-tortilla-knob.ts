/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaKnob } from '@empty-tortilla/core/components/empty-tortilla-knob.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaKnob,
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'defaultValue', 'dialClass', 'disabled', 'headerClass', 'indicatorClass', 'label', 'labelClass', 'largeStep', 'locale', 'max', 'min', 'name', 'numberFormat', 'outerClass', 'outputClass', 'outputLive', 'readonly', 'required', 'showOutput', 'startAngle', 'step', 'sweep', 'trackClass', 'value', 'valueText']
})
@Component({
  selector: 'empty-tortilla-knob',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'defaultValue', 'dialClass', 'disabled', 'headerClass', 'indicatorClass', 'label', 'labelClass', 'largeStep', 'locale', 'max', 'min', 'name', 'numberFormat', 'outerClass', 'outputClass', 'outputLive', 'readonly', 'required', 'showOutput', 'startAngle', 'step', 'sweep', 'trackClass', 'value', 'valueText'],
  outputs: ['emptyTortillaKnobInput', 'emptyTortillaKnobChange', 'emptyTortillaKnobFocus', 'emptyTortillaKnobBlur'],
})
export class EmptyTortillaKnob {
  protected el: HTMLEmptyTortillaKnobElement;
  @Output() emptyTortillaKnobInput = new EventEmitter<EmptyTortillaKnobCustomEvent<number>>();
  @Output() emptyTortillaKnobChange = new EventEmitter<EmptyTortillaKnobCustomEvent<number>>();
  @Output() emptyTortillaKnobFocus = new EventEmitter<EmptyTortillaKnobCustomEvent<FocusEvent>>();
  @Output() emptyTortillaKnobBlur = new EventEmitter<EmptyTortillaKnobCustomEvent<FocusEvent>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaKnobCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaKnob extends Components.EmptyTortillaKnob {
  /**
   * Fires while the dial turns (pointer or keys), with the value.
   */
  emptyTortillaKnobInput: EventEmitter<EmptyTortillaKnobCustomEvent<number>>;
  /**
   * Fires when a turn is committed (pointer release, or any key that moves the value), with the
value. Cancelable: `preventDefault()` puts back the value from before the turn.
   */
  emptyTortillaKnobChange: EventEmitter<EmptyTortillaKnobCustomEvent<number>>;
  /**
   * Fires when the dial gains focus.
   */
  emptyTortillaKnobFocus: EventEmitter<EmptyTortillaKnobCustomEvent<FocusEvent>>;
  /**
   * Fires when the dial loses focus.
   */
  emptyTortillaKnobBlur: EventEmitter<EmptyTortillaKnobCustomEvent<FocusEvent>>;
}


