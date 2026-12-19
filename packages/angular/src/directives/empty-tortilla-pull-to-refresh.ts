/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaPullToRefresh } from '@empty-tortilla/core/components/empty-tortilla-pull-to-refresh.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaPullToRefresh,
  inputs: ['contentClass', 'contentLabel', 'disabled', 'indicatorClass', 'live', 'maxPull', 'outerClass', 'pullLabel', 'refreshButton', 'refreshButtonClass', 'refreshLabel', 'refreshing', 'refreshingLabel', 'releaseLabel', 'resistance', 'threshold']
})
@Component({
  selector: 'empty-tortilla-pull-to-refresh',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['contentClass', 'contentLabel', 'disabled', 'indicatorClass', 'live', 'maxPull', 'outerClass', 'pullLabel', 'refreshButton', 'refreshButtonClass', 'refreshLabel', 'refreshing', 'refreshingLabel', 'releaseLabel', 'resistance', 'threshold'],
  outputs: ['emptyTortillaPullToRefreshRefresh', 'emptyTortillaPullToRefreshChange'],
})
export class EmptyTortillaPullToRefresh {
  protected el: HTMLEmptyTortillaPullToRefreshElement;
  @Output() emptyTortillaPullToRefreshRefresh = new EventEmitter<EmptyTortillaPullToRefreshCustomEvent<void>>();
  @Output() emptyTortillaPullToRefreshChange = new EventEmitter<EmptyTortillaPullToRefreshCustomEvent<IEmptyTortillaPullToRefreshPullToRefreshState>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaPullToRefreshCustomEvent } from '@empty-tortilla/core/components';
import type { PullToRefreshState as IEmptyTortillaPullToRefreshPullToRefreshState } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaPullToRefresh extends Components.EmptyTortillaPullToRefresh {
  /**
   * A refresh was asked for: a pull released past the threshold, or the button.
   */
  emptyTortillaPullToRefreshRefresh: EventEmitter<EmptyTortillaPullToRefreshCustomEvent<void>>;
  /**
   * The state changed (`idle`, `pulling`, `ready`, `refreshing`).
   */
  emptyTortillaPullToRefreshChange: EventEmitter<EmptyTortillaPullToRefreshCustomEvent<IEmptyTortillaPullToRefreshPullToRefreshState>>;
}


