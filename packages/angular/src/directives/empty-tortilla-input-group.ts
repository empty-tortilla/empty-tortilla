/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaInputGroup } from '@empty-tortilla/core/components/empty-tortilla-input-group.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaInputGroup,
  inputs: ['disabled', 'endClass', 'invalid', 'outerClass', 'startClass']
})
@Component({
  selector: 'empty-tortilla-input-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['disabled', 'endClass', 'invalid', 'outerClass', 'startClass'],
})
export class EmptyTortillaInputGroup {
  protected el: HTMLEmptyTortillaInputGroupElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaInputGroup extends Components.EmptyTortillaInputGroup {}


