/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaCascaderOption } from '@empty-tortilla/core/components/empty-tortilla-cascader-option.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaCascaderOption,
  inputs: ['disabled', 'label', 'value']
})
@Component({
  selector: 'empty-tortilla-cascader-option',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['disabled', 'label', { name: 'value', required: true }],
})
export class EmptyTortillaCascaderOption {
  protected el: HTMLEmptyTortillaCascaderOptionElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaCascaderOption extends Components.EmptyTortillaCascaderOption {}


