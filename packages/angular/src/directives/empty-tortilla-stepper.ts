/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaStepper } from '@empty-tortilla/core/components/empty-tortilla-stepper.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaStepper,
  inputs: ['ariaLabel', 'ariaLabelledby', 'completedLabel', 'defaultStep', 'linear', 'orientation', 'outerClass', 'step']
})
@Component({
  selector: 'empty-tortilla-stepper',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'completedLabel', 'defaultStep', 'linear', 'orientation', 'outerClass', 'step'],
  outputs: ['emptyTortillaStepperChange'],
})
export class EmptyTortillaStepper {
  protected el: HTMLEmptyTortillaStepperElement;
  @Output() emptyTortillaStepperChange = new EventEmitter<EmptyTortillaStepperCustomEvent<number>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaStepperCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaStepper extends Components.EmptyTortillaStepper {
  /**
   * Fires when the user chooses a step, with its index. Cancelable: the current step then
stays.
   */
  emptyTortillaStepperChange: EventEmitter<EmptyTortillaStepperCustomEvent<number>>;
}


