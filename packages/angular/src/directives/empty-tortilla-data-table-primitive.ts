/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaDataTablePrimitive } from '@empty-tortilla/core/components/empty-tortilla-data-table-primitive.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaDataTablePrimitive,
  inputs: ['caption', 'captionClass', 'empty', 'emptyClass', 'emptyText', 'label', 'loading', 'loadingClass', 'outerClass', 'tableClass', 'wrapperClass']
})
@Component({
  selector: 'empty-tortilla-data-table-primitive',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['caption', 'captionClass', 'empty', 'emptyClass', 'emptyText', 'label', 'loading', 'loadingClass', 'outerClass', 'tableClass', 'wrapperClass'],
})
export class EmptyTortillaDataTablePrimitive {
  protected el: HTMLEmptyTortillaDataTablePrimitiveElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaDataTablePrimitive extends Components.EmptyTortillaDataTablePrimitive {}


