/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaAvatarGroup } from '@empty-tortilla/core/components/empty-tortilla-avatar-group.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaAvatarGroup,
  inputs: ['collapseLabel', 'defaultOpen', 'locale', 'max', 'offset', 'open', 'outerClass', 'overflowAction', 'overflowAvatarClass', 'overflowClass', 'overflowHeading', 'overflowLabel', 'overflowListClass', 'overflowOverlayClass', 'overflowPanelClass', 'overflowWrapperClass', 'strategy', 'zIndex'],
  methods: ['show', 'hide']
})
@Component({
  selector: 'empty-tortilla-avatar-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['collapseLabel', 'defaultOpen', 'locale', 'max', 'offset', 'open', 'outerClass', 'overflowAction', 'overflowAvatarClass', 'overflowClass', 'overflowHeading', 'overflowLabel', 'overflowListClass', 'overflowOverlayClass', 'overflowPanelClass', 'overflowWrapperClass', 'strategy', 'zIndex'],
  outputs: ['emptyTortillaAvatarGroupOverflowClick', 'emptyTortillaAvatarGroupOpenChange'],
})
export class EmptyTortillaAvatarGroup {
  protected el: HTMLEmptyTortillaAvatarGroupElement;
  @Output() emptyTortillaAvatarGroupOverflowClick = new EventEmitter<CustomEvent<{ count: number }>>();
  @Output() emptyTortillaAvatarGroupOpenChange = new EventEmitter<CustomEvent<boolean>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaAvatarGroup extends Components.EmptyTortillaAvatarGroup {
  /**
   * Fires when the `+N` overflow indicator is clicked or activated via keyboard —
for every `overflowAction`, including the built-in ones.
   */
  emptyTortillaAvatarGroupOverflowClick: EventEmitter<CustomEvent<{ count: number }>>;
  /**
   * Fires when the user opens or closes the overflow reveal; the detail is the new state.
Never fires at load or for a change made from script.
   */
  emptyTortillaAvatarGroupOpenChange: EventEmitter<CustomEvent<boolean>>;
}


