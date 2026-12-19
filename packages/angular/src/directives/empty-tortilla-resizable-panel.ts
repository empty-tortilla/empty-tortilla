/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaResizablePanel } from '@empty-tortilla/core/components/empty-tortilla-resizable-panel.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaResizablePanel,
  inputs: ['collapsedSize', 'collapsible', 'defaultSize', 'maxSize', 'minSize', 'outerClass'],
  methods: ['collapse', 'expand']
})
@Component({
  selector: 'empty-tortilla-resizable-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['collapsedSize', 'collapsible', 'defaultSize', 'maxSize', 'minSize', 'outerClass'],
})
export class EmptyTortillaResizablePanel {
  protected el: HTMLEmptyTortillaResizablePanelElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaResizablePanel extends Components.EmptyTortillaResizablePanel {}


