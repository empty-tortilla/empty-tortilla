/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaInfiniteScroll } from '@empty-tortilla/core/components/empty-tortilla-infinite-scroll.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaInfiniteScroll,
  inputs: ['contentClass', 'done', 'endLabel', 'focusNewItems', 'footerClass', 'itemSelector', 'live', 'loadMoreClass', 'loadMoreLabel', 'loadedEndLabel', 'loadedLabel', 'loadedRangeLabel', 'loading', 'loadingLabel', 'locale', 'manual', 'outerClass', 'root', 'rootMargin', 'spinnerClass']
})
@Component({
  selector: 'empty-tortilla-infinite-scroll',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['contentClass', 'done', 'endLabel', 'focusNewItems', 'footerClass', 'itemSelector', 'live', 'loadMoreClass', 'loadMoreLabel', 'loadedEndLabel', 'loadedLabel', 'loadedRangeLabel', 'loading', 'loadingLabel', 'locale', 'manual', 'outerClass', 'root', 'rootMargin', 'spinnerClass'],
  outputs: ['emptyTortillaInfiniteScrollLoadMore'],
})
export class EmptyTortillaInfiniteScroll {
  protected el: HTMLEmptyTortillaInfiniteScrollElement;
  @Output() emptyTortillaInfiniteScrollLoadMore = new EventEmitter<EmptyTortillaInfiniteScrollCustomEvent<void>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaInfiniteScrollCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaInfiniteScroll extends Components.EmptyTortillaInfiniteScroll {
  /**
   * Fires when more content is wanted — from the sentinel or the button.
   */
  emptyTortillaInfiniteScrollLoadMore: EventEmitter<EmptyTortillaInfiniteScrollCustomEvent<void>>;
}


