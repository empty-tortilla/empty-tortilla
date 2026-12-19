/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaListboxOption } from '@empty-tortilla/core/components/empty-tortilla-listbox-option.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaListboxOption,
  inputs: ['ariaDescribedby', 'ariaLabelledby', 'current', 'disabled', 'itemClass', 'label', 'value']
})
@Component({
  selector: 'empty-tortilla-listbox-option',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaDescribedby', 'ariaLabelledby', 'current', 'disabled', 'itemClass', 'label', { name: 'value', required: true }],
})
export class EmptyTortillaListboxOption {
  protected el: HTMLEmptyTortillaListboxOptionElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaListboxOption extends Components.EmptyTortillaListboxOption {}


