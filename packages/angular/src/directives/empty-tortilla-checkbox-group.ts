/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaCheckboxGroup } from '@empty-tortilla/core/components/empty-tortilla-checkbox-group.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaCheckboxGroup,
  inputs: ['ariaLabel', 'ariaLabelledby', 'defaultValue', 'disabled', 'errorClass', 'errorLive', 'errorText', 'helperClass', 'helperText', 'invalid', 'itemsClass', 'label', 'legendClass', 'name', 'outerClass', 'readonly', 'required', 'requiredMessage', 'requiredText', 'value']
})
@Component({
  selector: 'empty-tortilla-checkbox-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'defaultValue', 'disabled', 'errorClass', 'errorLive', 'errorText', 'helperClass', 'helperText', 'invalid', 'itemsClass', 'label', 'legendClass', 'name', 'outerClass', 'readonly', 'required', 'requiredMessage', 'requiredText', 'value'],
  outputs: ['emptyTortillaCheckboxGroupChange'],
})
export class EmptyTortillaCheckboxGroup {
  protected el: HTMLEmptyTortillaCheckboxGroupElement;
  @Output() emptyTortillaCheckboxGroupChange = new EventEmitter<EmptyTortillaCheckboxGroupCustomEvent<string[]>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaCheckboxGroupCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaCheckboxGroup extends Components.EmptyTortillaCheckboxGroup {
  /**
   * Fires when the user checks or unchecks a box, with the new list of checked values.
Cancelable: `preventDefault()` puts the previous list back.
   */
  emptyTortillaCheckboxGroupChange: EventEmitter<EmptyTortillaCheckboxGroupCustomEvent<string[]>>;
}


