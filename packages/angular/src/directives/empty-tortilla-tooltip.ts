/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaTooltip } from '@empty-tortilla/core/components/empty-tortilla-tooltip.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaTooltip,
  inputs: ['arrowClass', 'closeDelay', 'defaultOpen', 'disableAnimations', 'offset', 'open', 'openDelay', 'outerClass', 'panelClass', 'placement', 'showArrow', 'strategy', 'touchCloseDelay', 'touchDelay', 'zIndex'],
  methods: ['show', 'hide']
})
@Component({
  selector: 'empty-tortilla-tooltip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['arrowClass', 'closeDelay', 'defaultOpen', 'disableAnimations', 'offset', 'open', 'openDelay', 'outerClass', 'panelClass', 'placement', 'showArrow', 'strategy', 'touchCloseDelay', 'touchDelay', 'zIndex'],
  outputs: ['emptyTortillaTooltipOpen', 'emptyTortillaTooltipClose'],
})
export class EmptyTortillaTooltip {
  protected el: HTMLEmptyTortillaTooltipElement;
  @Output() emptyTortillaTooltipOpen = new EventEmitter<CustomEvent<void>>();
  @Output() emptyTortillaTooltipClose = new EventEmitter<CustomEvent<void>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaTooltip extends Components.EmptyTortillaTooltip {
  /**
   * Fires when the tooltip opens, however it was opened (never for the state it loads in).
   */
  emptyTortillaTooltipOpen: EventEmitter<CustomEvent<void>>;
  /**
   * Fires when the tooltip closes, however it was closed.
   */
  emptyTortillaTooltipClose: EventEmitter<CustomEvent<void>>;
}


