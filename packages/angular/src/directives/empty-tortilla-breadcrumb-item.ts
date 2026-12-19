/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaBreadcrumbItem } from '@empty-tortilla/core/components/empty-tortilla-breadcrumb-item.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaBreadcrumbItem,
  inputs: ['current', 'href', 'label', 'linkClass', 'outerClass', 'separatorClass']
})
@Component({
  selector: 'empty-tortilla-breadcrumb-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['current', 'href', 'label', 'linkClass', 'outerClass', 'separatorClass'],
})
export class EmptyTortillaBreadcrumbItem {
  protected el: HTMLEmptyTortillaBreadcrumbItemElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaBreadcrumbItem extends Components.EmptyTortillaBreadcrumbItem {}


