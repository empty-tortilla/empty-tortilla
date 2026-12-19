/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaPopover } from '@empty-tortilla/core/components/empty-tortilla-popover.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaPopover,
  inputs: ['anchor', 'arrowClass', 'closeDelay', 'closeOnEscape', 'closeOnOutsideClick', 'defaultOpen', 'disableAnimations', 'focusOnOpen', 'label', 'offset', 'open', 'openDelay', 'openOn', 'outerClass', 'panelClass', 'placement', 'popoverId', 'showArrow', 'strategy', 'triggerClass', 'zIndex'],
  methods: ['show', 'hide', 'reposition']
})
@Component({
  selector: 'empty-tortilla-popover',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['anchor', 'arrowClass', 'closeDelay', 'closeOnEscape', 'closeOnOutsideClick', 'defaultOpen', 'disableAnimations', 'focusOnOpen', 'label', 'offset', 'open', 'openDelay', 'openOn', 'outerClass', 'panelClass', 'placement', 'popoverId', 'showArrow', 'strategy', 'triggerClass', 'zIndex'],
  outputs: ['emptyTortillaPopoverOpen', 'emptyTortillaPopoverClose'],
})
export class EmptyTortillaPopover {
  protected el: HTMLEmptyTortillaPopoverElement;
  @Output() emptyTortillaPopoverOpen = new EventEmitter<EmptyTortillaPopoverCustomEvent<void>>();
  @Output() emptyTortillaPopoverClose = new EventEmitter<EmptyTortillaPopoverCustomEvent<void>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaPopoverCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaPopover extends Components.EmptyTortillaPopover {
  /**
   * Fires when the panel opens, however it was opened (never for the state it loads in).
   */
  emptyTortillaPopoverOpen: EventEmitter<EmptyTortillaPopoverCustomEvent<void>>;
  /**
   * Fires when the panel closes, however it was closed.
   */
  emptyTortillaPopoverClose: EventEmitter<EmptyTortillaPopoverCustomEvent<void>>;
}


