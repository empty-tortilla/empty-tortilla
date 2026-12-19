/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaDescriptions } from '@empty-tortilla/core/components/empty-tortilla-descriptions.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaDescriptions,
  inputs: ['columns', 'descriptionClass', 'gap', 'itemClass', 'items', 'layout', 'orientation', 'outerClass', 'termClass']
})
@Component({
  selector: 'empty-tortilla-descriptions',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['columns', 'descriptionClass', 'gap', 'itemClass', 'items', 'layout', 'orientation', 'outerClass', 'termClass'],
})
export class EmptyTortillaDescriptions {
  protected el: HTMLEmptyTortillaDescriptionsElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaDescriptions extends Components.EmptyTortillaDescriptions {}


