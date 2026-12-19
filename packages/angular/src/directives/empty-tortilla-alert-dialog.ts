/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaAlertDialog } from '@empty-tortilla/core/components/empty-tortilla-alert-dialog.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaAlertDialog,
  inputs: ['bodyClass', 'closeButtonClass', 'closeLabel', 'closeOnEscape', 'closeOnOverlayClick', 'defaultOpen', 'description', 'descriptionClass', 'disableAnimations', 'footerClass', 'headerClass', 'heading', 'hideCloseButton', 'initialFocus', 'open', 'overlayClass', 'panelClass', 'titleClass'],
  methods: ['show', 'hide']
})
@Component({
  selector: 'empty-tortilla-alert-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['bodyClass', 'closeButtonClass', 'closeLabel', 'closeOnEscape', 'closeOnOverlayClick', 'defaultOpen', 'description', 'descriptionClass', 'disableAnimations', 'footerClass', 'headerClass', 'heading', 'hideCloseButton', 'initialFocus', 'open', 'overlayClass', 'panelClass', 'titleClass'],
  outputs: ['emptyTortillaAlertDialogOpen', 'emptyTortillaAlertDialogClose'],
})
export class EmptyTortillaAlertDialog {
  protected el: HTMLEmptyTortillaAlertDialogElement;
  @Output() emptyTortillaAlertDialogOpen = new EventEmitter<EmptyTortillaAlertDialogCustomEvent<void>>();
  @Output() emptyTortillaAlertDialogClose = new EventEmitter<EmptyTortillaAlertDialogCustomEvent<void>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaAlertDialogCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaAlertDialog extends Components.EmptyTortillaAlertDialog {
  /**
   * Fires when the dialog opens, however it was opened (never for the state it loads in).
   */
  emptyTortillaAlertDialogOpen: EventEmitter<EmptyTortillaAlertDialogCustomEvent<void>>;
  /**
   * Fires when the dialog closes, however it was closed, after any exit animation.
   */
  emptyTortillaAlertDialogClose: EventEmitter<EmptyTortillaAlertDialogCustomEvent<void>>;
}


