/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaMasonry } from '@empty-tortilla/core/components/empty-tortilla-masonry.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaMasonry,
  inputs: ['columns', 'dense', 'gap', 'minColumnWidth', 'outerClass', 'placement', 'rowUnit']
})
@Component({
  selector: 'empty-tortilla-masonry',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['columns', 'dense', 'gap', 'minColumnWidth', 'outerClass', 'placement', 'rowUnit'],
  outputs: ['emptyTortillaMasonryChange'],
})
export class EmptyTortillaMasonry {
  protected el: HTMLEmptyTortillaMasonryElement;
  @Output() emptyTortillaMasonryChange = new EventEmitter<EmptyTortillaMasonryCustomEvent<{ items: number; columns: number }>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaMasonryCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaMasonry extends Components.EmptyTortillaMasonry {
  /**
   * Fires when the number of columns in use changes, the first layout included (it reports the
layout, not a user action). Payload: the item count and the column count.
   */
  emptyTortillaMasonryChange: EventEmitter<EmptyTortillaMasonryCustomEvent<{ items: number; columns: number }>>;
}


