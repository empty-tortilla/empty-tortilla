/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaResizableHandle } from '@empty-tortilla/core/components/empty-tortilla-resizable-handle.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaResizableHandle,
  inputs: ['controls', 'disabled', 'dragging', 'orientation', 'outerClass', 'resizeLabel', 'value', 'valueMax', 'valueMin']
})
@Component({
  selector: 'empty-tortilla-resizable-handle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['controls', 'disabled', 'dragging', 'orientation', 'outerClass', 'resizeLabel', 'value', 'valueMax', 'valueMin'],
})
export class EmptyTortillaResizableHandle {
  protected el: HTMLEmptyTortillaResizableHandleElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaResizableHandle extends Components.EmptyTortillaResizableHandle {}


