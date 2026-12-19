/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaPagination } from '@empty-tortilla/core/components/empty-tortilla-pagination.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaPagination,
  inputs: ['ariaLabel', 'ariaLabelledby', 'defaultPage', 'ellipsisClass', 'itemClass', 'listClass', 'locale', 'nextButtonClass', 'nextLabel', 'numberFormat', 'outerClass', 'page', 'pageButtonClass', 'pageLabel', 'previousButtonClass', 'previousLabel', 'showFirstLast', 'siblingCount', 'totalPages']
})
@Component({
  selector: 'empty-tortilla-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'defaultPage', 'ellipsisClass', 'itemClass', 'listClass', 'locale', 'nextButtonClass', 'nextLabel', 'numberFormat', 'outerClass', 'page', 'pageButtonClass', 'pageLabel', 'previousButtonClass', 'previousLabel', 'showFirstLast', 'siblingCount', { name: 'totalPages', required: true }],
  outputs: ['emptyTortillaPaginationChange'],
})
export class EmptyTortillaPagination {
  protected el: HTMLEmptyTortillaPaginationElement;
  @Output() emptyTortillaPaginationChange = new EventEmitter<EmptyTortillaPaginationCustomEvent<number>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaPaginationCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaPagination extends Components.EmptyTortillaPagination {
  /**
   * Fires when the user chooses a page, with the new page number. Cancelable: the previous page
then stays current.
   */
  emptyTortillaPaginationChange: EventEmitter<EmptyTortillaPaginationCustomEvent<number>>;
}


