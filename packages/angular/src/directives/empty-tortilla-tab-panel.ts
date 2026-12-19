/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaTabPanel } from '@empty-tortilla/core/components/empty-tortilla-tab-panel.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaTabPanel,
  inputs: ['outerClass', 'tabId']
})
@Component({
  selector: 'empty-tortilla-tab-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['outerClass', { name: 'tabId', required: true }],
})
export class EmptyTortillaTabPanel {
  protected el: HTMLEmptyTortillaTabPanelElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaTabPanel extends Components.EmptyTortillaTabPanel {}


