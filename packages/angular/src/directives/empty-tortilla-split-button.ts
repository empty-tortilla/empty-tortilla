/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaSplitButton } from '@empty-tortilla/core/components/empty-tortilla-split-button.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaSplitButton,
  inputs: ['buttonClass', 'disabled', 'groupLabel', 'itemClass', 'label', 'menuAriaLabel', 'menuClass', 'menuLabel', 'outerClass', 'panelClass', 'placement', 'strategy', 'triggerClass', 'type', 'zIndex']
})
@Component({
  selector: 'empty-tortilla-split-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['buttonClass', 'disabled', 'groupLabel', 'itemClass', 'label', 'menuAriaLabel', 'menuClass', 'menuLabel', 'outerClass', 'panelClass', 'placement', 'strategy', 'triggerClass', 'type', 'zIndex'],
  outputs: ['emptyTortillaSplitButtonClick', 'emptyTortillaSplitButtonSelect'],
})
export class EmptyTortillaSplitButton {
  protected el: HTMLEmptyTortillaSplitButtonElement;
  @Output() emptyTortillaSplitButtonClick = new EventEmitter<EmptyTortillaSplitButtonCustomEvent<MouseEvent>>();
  @Output() emptyTortillaSplitButtonSelect = new EventEmitter<EmptyTortillaSplitButtonCustomEvent<{ value: string; checked?: boolean }>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaSplitButtonCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaSplitButton extends Components.EmptyTortillaSplitButton {
  /**
   * Fires when the primary action is clicked.
   */
  emptyTortillaSplitButtonClick: EventEmitter<EmptyTortillaSplitButtonCustomEvent<MouseEvent>>;
  /**
   * Fires when a menu item is chosen. Detail matches `empty-tortilla-dropdown-menu`'s exactly
— a composite that reshapes its child's payload makes the two impossible to handle with
one function.
   */
  emptyTortillaSplitButtonSelect: EventEmitter<EmptyTortillaSplitButtonCustomEvent<{ value: string; checked?: boolean }>>;
}


