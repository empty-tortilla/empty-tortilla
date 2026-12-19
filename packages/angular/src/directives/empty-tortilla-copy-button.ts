/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaCopyButton } from '@empty-tortilla/core/components/empty-tortilla-copy-button.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaCopyButton,
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'copiedLabel', 'disabled', 'endIconClass', 'errorLabel', 'label', 'labelClass', 'live', 'outerClass', 'resetDelay', 'startIconClass', 'value']
})
@Component({
  selector: 'empty-tortilla-copy-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'copiedLabel', 'disabled', 'endIconClass', 'errorLabel', 'label', 'labelClass', 'live', 'outerClass', 'resetDelay', 'startIconClass', { name: 'value', required: true }],
  outputs: ['emptyTortillaCopyButtonCopy', 'emptyTortillaCopyButtonError'],
})
export class EmptyTortillaCopyButton {
  protected el: HTMLEmptyTortillaCopyButtonElement;
  @Output() emptyTortillaCopyButtonCopy = new EventEmitter<EmptyTortillaCopyButtonCustomEvent<string>>();
  @Output() emptyTortillaCopyButtonError = new EventEmitter<EmptyTortillaCopyButtonCustomEvent<unknown>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaCopyButtonCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaCopyButton extends Components.EmptyTortillaCopyButton {
  /**
   * Fires after a successful copy, with the copied value.
   */
  emptyTortillaCopyButtonCopy: EventEmitter<EmptyTortillaCopyButtonCustomEvent<string>>;
  /**
   * Fires when `navigator.clipboard.writeText()` throws or is unavailable.
   */
  emptyTortillaCopyButtonError: EventEmitter<EmptyTortillaCopyButtonCustomEvent<unknown>>;
}


