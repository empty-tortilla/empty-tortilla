/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaDialog } from '@empty-tortilla/core/components/empty-tortilla-dialog.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaDialog,
  inputs: ['bodyClass', 'closeButtonClass', 'closeLabel', 'closeOnEscape', 'closeOnOverlayClick', 'defaultOpen', 'description', 'descriptionClass', 'disableAnimations', 'footerClass', 'headerClass', 'heading', 'hideCloseButton', 'initialFocus', 'label', 'modal', 'open', 'overlayClass', 'panelClass', 'side', 'titleClass', 'variant'],
  methods: ['show', 'hide']
})
@Component({
  selector: 'empty-tortilla-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['bodyClass', 'closeButtonClass', 'closeLabel', 'closeOnEscape', 'closeOnOverlayClick', 'defaultOpen', 'description', 'descriptionClass', 'disableAnimations', 'footerClass', 'headerClass', 'heading', 'hideCloseButton', 'initialFocus', 'label', 'modal', 'open', 'overlayClass', 'panelClass', 'side', 'titleClass', 'variant'],
  outputs: ['emptyTortillaDialogOpen', 'emptyTortillaDialogClose'],
})
export class EmptyTortillaDialog {
  protected el: HTMLEmptyTortillaDialogElement;
  @Output() emptyTortillaDialogOpen = new EventEmitter<EmptyTortillaDialogCustomEvent<void>>();
  @Output() emptyTortillaDialogClose = new EventEmitter<EmptyTortillaDialogCustomEvent<void>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaDialogCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaDialog extends Components.EmptyTortillaDialog {
  /**
   * Fires when the dialog opens, however it was opened (never for the state it loads in).
   */
  emptyTortillaDialogOpen: EventEmitter<EmptyTortillaDialogCustomEvent<void>>;
  /**
   * Fires when the dialog closes, however it was closed, after any exit animation has
finished.
   */
  emptyTortillaDialogClose: EventEmitter<EmptyTortillaDialogCustomEvent<void>>;
}


