/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaSheet } from '@empty-tortilla/core/components/empty-tortilla-sheet.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaSheet,
  inputs: ['activeSnapPoint', 'closeButtonClass', 'closeLabel', 'closeOnEscape', 'closeOnOverlayClick', 'defaultOpen', 'description', 'descriptionClass', 'disableAnimations', 'footerClass', 'handleClass', 'handleLabel', 'headerClass', 'heading', 'hideCloseButton', 'initialFocus', 'label', 'locale', 'modal', 'open', 'overlayClass', 'panelClass', 'side', 'snapPoints', 'swipeThreshold', 'swipeToDismiss', 'titleClass'],
  methods: ['show', 'hide', 'snapTo']
})
@Component({
  selector: 'empty-tortilla-sheet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['activeSnapPoint', 'closeButtonClass', 'closeLabel', 'closeOnEscape', 'closeOnOverlayClick', 'defaultOpen', 'description', 'descriptionClass', 'disableAnimations', 'footerClass', 'handleClass', 'handleLabel', 'headerClass', 'heading', 'hideCloseButton', 'initialFocus', 'label', 'locale', 'modal', 'open', 'overlayClass', 'panelClass', 'side', 'snapPoints', 'swipeThreshold', 'swipeToDismiss', 'titleClass'],
  outputs: ['emptyTortillaSheetOpen', 'emptyTortillaSheetClose', 'emptyTortillaSheetSnapChange'],
})
export class EmptyTortillaSheet {
  protected el: HTMLEmptyTortillaSheetElement;
  @Output() emptyTortillaSheetOpen = new EventEmitter<EmptyTortillaSheetCustomEvent<void>>();
  @Output() emptyTortillaSheetClose = new EventEmitter<EmptyTortillaSheetCustomEvent<void>>();
  @Output() emptyTortillaSheetSnapChange = new EventEmitter<EmptyTortillaSheetCustomEvent<number>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaSheetCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaSheet extends Components.EmptyTortillaSheet {
  /**
   * Fires when the sheet opens, however it was opened (never for the state it loads in).
   */
  emptyTortillaSheetOpen: EventEmitter<EmptyTortillaSheetCustomEvent<void>>;
  /**
   * Fires when the sheet closes, however it was closed, after any exit animation.
   */
  emptyTortillaSheetClose: EventEmitter<EmptyTortillaSheetCustomEvent<void>>;
  /**
   * Fires with the new `activeSnapPoint` index when a drag, the handle or `snapTo()` moves it.
   */
  emptyTortillaSheetSnapChange: EventEmitter<EmptyTortillaSheetCustomEvent<number>>;
}


