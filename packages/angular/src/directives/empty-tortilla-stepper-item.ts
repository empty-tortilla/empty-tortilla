/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaStepperItem } from '@empty-tortilla/core/components/empty-tortilla-stepper-item.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaStepperItem,
  inputs: ['description', 'disabled', 'itemClass', 'label', 'outerClass', 'value']
})
@Component({
  selector: 'empty-tortilla-stepper-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['description', 'disabled', 'itemClass', { name: 'label', required: true }, 'outerClass', 'value'],
  outputs: ['emptyTortillaStepperItemClick'],
})
export class EmptyTortillaStepperItem {
  protected el: HTMLEmptyTortillaStepperItemElement;
  @Output() emptyTortillaStepperItemClick = new EventEmitter<EmptyTortillaStepperItemCustomEvent<{ value: string }>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaStepperItemCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaStepperItem extends Components.EmptyTortillaStepperItem {
  /**
   * Fired on click (when not disabled). Intercepted by the parent stepper to
update step state and emit `emptyTortillaStepperChange`.
   */
  emptyTortillaStepperItemClick: EventEmitter<EmptyTortillaStepperItemCustomEvent<{ value: string }>>;
}


