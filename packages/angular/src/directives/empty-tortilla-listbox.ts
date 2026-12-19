/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaListbox } from '@empty-tortilla/core/components/empty-tortilla-listbox.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaListbox,
  inputs: ['activeIndex', 'activeIsSelected', 'ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'busy', 'columns', 'defaultValue', 'disabled', 'layout', 'listboxId', 'managedFocus', 'multiple', 'name', 'optionClass', 'optionHeight', 'options', 'orientation', 'outerClass', 'overscan', 'readonly', 'renderOption', 'required', 'requiredMessage', 'selectionFollowsFocus', 'value', 'virtualize']
})
@Component({
  selector: 'empty-tortilla-listbox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['activeIndex', 'activeIsSelected', 'ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'busy', 'columns', 'defaultValue', 'disabled', 'layout', 'listboxId', 'managedFocus', 'multiple', 'name', 'optionClass', 'optionHeight', 'options', 'orientation', 'outerClass', 'overscan', 'readonly', 'renderOption', 'required', 'requiredMessage', 'selectionFollowsFocus', 'value', 'virtualize'],
  outputs: ['emptyTortillaListboxChange', 'emptyTortillaListboxActiveChange'],
})
export class EmptyTortillaListbox {
  protected el: HTMLEmptyTortillaListboxElement;
  @Output() emptyTortillaListboxChange = new EventEmitter<EmptyTortillaListboxCustomEvent<string | string[]>>();
  @Output() emptyTortillaListboxActiveChange = new EventEmitter<EmptyTortillaListboxCustomEvent<{ index: number }>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaListboxCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaListbox extends Components.EmptyTortillaListbox {
  /**
   * Fires when the user changes the selection, with the new `value`: a string, or with
`multiple` the array, in option order. Cancelable: `preventDefault()` puts the previous
value back.
   */
  emptyTortillaListboxChange: EventEmitter<EmptyTortillaListboxCustomEvent<string | string[]>>;
  /**
   * `managedFocus={false}` only: the pointer moved over an option, or a screen reader put
focus on it (the listbox hands that focus back to the owner's input), so the owner may
make it the active one.
   */
  emptyTortillaListboxActiveChange: EventEmitter<EmptyTortillaListboxCustomEvent<{ index: number }>>;
}


