/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaBlockUi } from '@empty-tortilla/core/components/empty-tortilla-block-ui.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaBlockUi,
  inputs: ['blocked', 'contentClass', 'fullscreen', 'label', 'live', 'outerClass', 'overlayClass', 'spinnerClass']
})
@Component({
  selector: 'empty-tortilla-block-ui',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['blocked', 'contentClass', 'fullscreen', 'label', 'live', 'outerClass', 'overlayClass', 'spinnerClass'],
})
export class EmptyTortillaBlockUi {
  protected el: HTMLEmptyTortillaBlockUiElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaBlockUi extends Components.EmptyTortillaBlockUi {}


