/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaToggleGroupItem } from '@empty-tortilla/core/components/empty-tortilla-toggle-group-item.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaToggleGroupItem,
  inputs: ['ariaLabel', 'ariaLabelledby', 'buttonClass', 'disabled', 'groupDisabled', 'groupFocusableWhenDisabled', 'label', 'outerClass', 'pressed', 'pressedRole', 'value']
})
@Component({
  selector: 'empty-tortilla-toggle-group-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'buttonClass', 'disabled', 'groupDisabled', 'groupFocusableWhenDisabled', 'label', 'outerClass', 'pressed', 'pressedRole', { name: 'value', required: true }],
})
export class EmptyTortillaToggleGroupItem {
  protected el: HTMLEmptyTortillaToggleGroupItemElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaToggleGroupItem extends Components.EmptyTortillaToggleGroupItem {}


