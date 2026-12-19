/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaReorderItem } from '@empty-tortilla/core/components/empty-tortilla-reorder-item.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaReorderItem,
  inputs: ['contentClass', 'disabled', 'dragState', 'groupDisabled', 'handleClass', 'handleHint', 'handleLabel', 'label', 'moveBtnClass', 'moveButtons', 'outerClass', 'value']
})
@Component({
  selector: 'empty-tortilla-reorder-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['contentClass', 'disabled', 'dragState', 'groupDisabled', 'handleClass', 'handleHint', 'handleLabel', 'label', 'moveBtnClass', 'moveButtons', 'outerClass', { name: 'value', required: true }],
})
export class EmptyTortillaReorderItem {
  protected el: HTMLEmptyTortillaReorderItemElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaReorderItem extends Components.EmptyTortillaReorderItem {}


