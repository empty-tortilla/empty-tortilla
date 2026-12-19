/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaButtonGroup } from '@empty-tortilla/core/components/empty-tortilla-button-group.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaButtonGroup,
  inputs: ['ariaLabel', 'ariaLabelledby', 'disabled', 'orientation', 'outerClass']
})
@Component({
  selector: 'empty-tortilla-button-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'disabled', 'orientation', 'outerClass'],
})
export class EmptyTortillaButtonGroup {
  protected el: HTMLEmptyTortillaButtonGroupElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaButtonGroup extends Components.EmptyTortillaButtonGroup {}


