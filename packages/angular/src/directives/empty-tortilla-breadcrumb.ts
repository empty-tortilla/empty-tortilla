/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaBreadcrumb } from '@empty-tortilla/core/components/empty-tortilla-breadcrumb.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaBreadcrumb,
  inputs: ['ariaLabel', 'listClass', 'maxVisible', 'outerClass', 'overflowClass', 'overflowItemClass', 'overflowLabel', 'overflowMenuClass', 'overflowMenuItemClass', 'overflowMenuLabel', 'overflowPanelClass', 'overflowText', 'overflowTriggerClass']
})
@Component({
  selector: 'empty-tortilla-breadcrumb',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'listClass', 'maxVisible', 'outerClass', 'overflowClass', 'overflowItemClass', 'overflowLabel', 'overflowMenuClass', 'overflowMenuItemClass', 'overflowMenuLabel', 'overflowPanelClass', 'overflowText', 'overflowTriggerClass'],
})
export class EmptyTortillaBreadcrumb {
  protected el: HTMLEmptyTortillaBreadcrumbElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaBreadcrumb extends Components.EmptyTortillaBreadcrumb {}


