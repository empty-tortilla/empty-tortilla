/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaToggle } from '@empty-tortilla/core/components/empty-tortilla-toggle.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaToggle,
  inputs: ['ariaLabel', 'ariaLabelledby', 'defaultPressed', 'disabled', 'label', 'manual', 'outerClass', 'pressed', 'pressedRole', 'readonly', 'toggleId', 'value']
})
@Component({
  selector: 'empty-tortilla-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'defaultPressed', 'disabled', 'label', 'manual', 'outerClass', 'pressed', 'pressedRole', 'readonly', 'toggleId', 'value'],
  outputs: ['emptyTortillaToggleChange', 'emptyTortillaToggleFocus', 'emptyTortillaToggleBlur'],
})
export class EmptyTortillaToggle {
  protected el: HTMLEmptyTortillaToggleElement;
  @Output() emptyTortillaToggleChange = new EventEmitter<EmptyTortillaToggleCustomEvent<boolean>>();
  @Output() emptyTortillaToggleFocus = new EventEmitter<EmptyTortillaToggleCustomEvent<FocusEvent>>();
  @Output() emptyTortillaToggleBlur = new EventEmitter<EmptyTortillaToggleCustomEvent<FocusEvent>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaToggleCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaToggle extends Components.EmptyTortillaToggle {
  /**
   * Fires when the user flips the toggle, with the new state; cancelable (the toggle then goes
back). In `manual` mode it fires with the *requested* state, which is not applied.
   */
  emptyTortillaToggleChange: EventEmitter<EmptyTortillaToggleCustomEvent<boolean>>;
  /**
   * Fires when the button gains focus.
   */
  emptyTortillaToggleFocus: EventEmitter<EmptyTortillaToggleCustomEvent<FocusEvent>>;
  /**
   * Fires when the button loses focus.
   */
  emptyTortillaToggleBlur: EventEmitter<EmptyTortillaToggleCustomEvent<FocusEvent>>;
}


