/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaStatus } from '@empty-tortilla/core/components/empty-tortilla-status.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaStatus,
  inputs: ['anchorClass', 'dotClass', 'indicator', 'label', 'labelClass', 'live', 'offset', 'outerClass', 'placement', 'status', 'statusLabel']
})
@Component({
  selector: 'empty-tortilla-status',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['anchorClass', 'dotClass', 'indicator', 'label', 'labelClass', 'live', 'offset', 'outerClass', 'placement', 'status', 'statusLabel'],
})
export class EmptyTortillaStatus {
  protected el: HTMLEmptyTortillaStatusElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaStatus extends Components.EmptyTortillaStatus {}


