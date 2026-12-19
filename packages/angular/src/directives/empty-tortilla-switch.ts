/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaSwitch } from '@empty-tortilla/core/components/empty-tortilla-switch.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaSwitch,
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'checked', 'defaultChecked', 'disabled', 'inputId', 'label', 'labelClass', 'name', 'outerClass', 'readonly', 'required', 'requiredMessage', 'thumbClass', 'trackClass', 'value']
})
@Component({
  selector: 'empty-tortilla-switch',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'checked', 'defaultChecked', 'disabled', 'inputId', 'label', 'labelClass', 'name', 'outerClass', 'readonly', 'required', 'requiredMessage', 'thumbClass', 'trackClass', 'value'],
  outputs: ['emptyTortillaSwitchChange', 'emptyTortillaSwitchFocus', 'emptyTortillaSwitchBlur'],
})
export class EmptyTortillaSwitch {
  protected el: HTMLEmptyTortillaSwitchElement;
  @Output() emptyTortillaSwitchChange = new EventEmitter<EmptyTortillaSwitchCustomEvent<boolean>>();
  @Output() emptyTortillaSwitchFocus = new EventEmitter<EmptyTortillaSwitchCustomEvent<FocusEvent>>();
  @Output() emptyTortillaSwitchBlur = new EventEmitter<EmptyTortillaSwitchCustomEvent<FocusEvent>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaSwitchCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaSwitch extends Components.EmptyTortillaSwitch {
  /**
   * Fires when the user flips the switch, with the new state. Cancelable:
`preventDefault()` flips it back.
   */
  emptyTortillaSwitchChange: EventEmitter<EmptyTortillaSwitchCustomEvent<boolean>>;
  /**
   * Fires when the track button gains focus.
   */
  emptyTortillaSwitchFocus: EventEmitter<EmptyTortillaSwitchCustomEvent<FocusEvent>>;
  /**
   * Fires when the track button loses focus.
   */
  emptyTortillaSwitchBlur: EventEmitter<EmptyTortillaSwitchCustomEvent<FocusEvent>>;
}


