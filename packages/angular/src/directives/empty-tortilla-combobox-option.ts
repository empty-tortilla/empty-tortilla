/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaComboboxOption } from '@empty-tortilla/core/components/empty-tortilla-combobox-option.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaComboboxOption,
  inputs: ['disabled', 'group', 'label', 'value']
})
@Component({
  selector: 'empty-tortilla-combobox-option',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['disabled', 'group', 'label', { name: 'value', required: true }],
})
export class EmptyTortillaComboboxOption {
  protected el: HTMLEmptyTortillaComboboxOptionElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaComboboxOption extends Components.EmptyTortillaComboboxOption {}


