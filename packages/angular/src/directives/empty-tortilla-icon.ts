/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaIcon } from '@empty-tortilla/core/components/empty-tortilla-icon.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaIcon,
  inputs: ['ariaLabel', 'color', 'icon', 'outerClass', 'size']
})
@Component({
  selector: 'empty-tortilla-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'color', { name: 'icon', required: true }, 'outerClass', 'size'],
})
export class EmptyTortillaIcon {
  protected el: HTMLEmptyTortillaIconElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaIcon extends Components.EmptyTortillaIcon {}


