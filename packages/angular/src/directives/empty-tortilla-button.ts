/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaButton } from '@empty-tortilla/core/components/empty-tortilla-button.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaButton,
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'disabled', 'disabledReason', 'endIconClass', 'focusableWhenDisabled', 'label', 'labelClass', 'outerClass', 'role', 'startIconClass', 'type']
})
@Component({
  selector: 'empty-tortilla-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'disabled', 'disabledReason', 'endIconClass', 'focusableWhenDisabled', 'label', 'labelClass', 'outerClass', 'role', 'startIconClass', 'type'],
  outputs: ['emptyTortillaButtonClick'],
})
export class EmptyTortillaButton {
  protected el: HTMLEmptyTortillaButtonElement;
  @Output() emptyTortillaButtonClick = new EventEmitter<EmptyTortillaButtonCustomEvent<MouseEvent>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaButtonCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaButton extends Components.EmptyTortillaButton {
  /**
   * Fires when the button is clicked (not fired when disabled).
   */
  emptyTortillaButtonClick: EventEmitter<EmptyTortillaButtonCustomEvent<MouseEvent>>;
}


