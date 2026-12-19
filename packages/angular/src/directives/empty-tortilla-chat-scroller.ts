/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaChatScroller } from '@empty-tortilla/core/components/empty-tortilla-chat-scroller.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaChatScroller,
  inputs: ['anchorTurns', 'behavior', 'contentClass', 'follow', 'jumpClass', 'jumpLabel', 'jumpLabelRead', 'jumpMode', 'label', 'live', 'loadOlder', 'loadingOlder', 'locale', 'logLive', 'outerClass', 'threshold', 'topSentinelClass', 'unreadLabel', 'viewportClass'],
  methods: ['scrollToBottom', 'markRead']
})
@Component({
  selector: 'empty-tortilla-chat-scroller',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['anchorTurns', 'behavior', 'contentClass', 'follow', 'jumpClass', 'jumpLabel', 'jumpLabelRead', 'jumpMode', 'label', 'live', 'loadOlder', 'loadingOlder', 'locale', 'logLive', 'outerClass', 'threshold', 'topSentinelClass', 'unreadLabel', 'viewportClass'],
  outputs: ['emptyTortillaChatScrollerChange', 'emptyTortillaChatScrollerLoadOlder'],
})
export class EmptyTortillaChatScroller {
  protected el: HTMLEmptyTortillaChatScrollerElement;
  @Output() emptyTortillaChatScrollerChange = new EventEmitter<EmptyTortillaChatScrollerCustomEvent<{ follow: boolean; unread: number }>>();
  @Output() emptyTortillaChatScrollerLoadOlder = new EventEmitter<EmptyTortillaChatScrollerCustomEvent<void>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaChatScrollerCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaChatScroller extends Components.EmptyTortillaChatScroller {
  /**
   * `follow` or the unread count changed.
   */
  emptyTortillaChatScrollerChange: EventEmitter<EmptyTortillaChatScrollerCustomEvent<{ follow: boolean; unread: number }>>;
  /**
   * The reader is near the top and older messages are wanted (`loadOlder` only).
   */
  emptyTortillaChatScrollerLoadOlder: EventEmitter<EmptyTortillaChatScrollerCustomEvent<void>>;
}


