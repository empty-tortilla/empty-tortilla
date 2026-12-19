/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaToolbar } from '@empty-tortilla/core/components/empty-tortilla-toolbar.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaToolbar,
  inputs: ['ariaLabel', 'ariaLabelledby', 'label', 'orientation', 'outerClass']
})
@Component({
  selector: 'empty-tortilla-toolbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'label', 'orientation', 'outerClass'],
})
export class EmptyTortillaToolbar {
  protected el: HTMLEmptyTortillaToolbarElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaToolbar extends Components.EmptyTortillaToolbar {}


