/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaText } from '@empty-tortilla/core/components/empty-tortilla-text.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaText,
  inputs: ['as', 'label', 'outerClass', 'variant']
})
@Component({
  selector: 'empty-tortilla-text',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['as', 'label', 'outerClass', 'variant'],
})
export class EmptyTortillaText {
  protected el: HTMLEmptyTortillaTextElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaText extends Components.EmptyTortillaText {}


