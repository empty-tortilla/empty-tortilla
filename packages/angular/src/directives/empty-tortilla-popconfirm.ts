/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaPopconfirm } from '@empty-tortilla/core/components/empty-tortilla-popconfirm.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaPopconfirm,
  inputs: ['actionsClass', 'cancelButtonClass', 'cancelLabel', 'confirmButtonClass', 'confirmLabel', 'defaultOpen', 'description', 'descriptionClass', 'heading', 'headingClass', 'initialFocus', 'offset', 'open', 'outerClass', 'panelClass', 'pendingOnConfirm', 'placement', 'promptClass', 'strategy', 'zIndex'],
  methods: ['resolve', 'show', 'hide']
})
@Component({
  selector: 'empty-tortilla-popconfirm',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['actionsClass', 'cancelButtonClass', 'cancelLabel', 'confirmButtonClass', 'confirmLabel', 'defaultOpen', 'description', 'descriptionClass', 'heading', 'headingClass', 'initialFocus', 'offset', 'open', 'outerClass', 'panelClass', 'pendingOnConfirm', 'placement', 'promptClass', 'strategy', 'zIndex'],
  outputs: ['emptyTortillaPopconfirmConfirm', 'emptyTortillaPopconfirmCancel', 'emptyTortillaPopconfirmOpen', 'emptyTortillaPopconfirmClose'],
})
export class EmptyTortillaPopconfirm {
  protected el: HTMLEmptyTortillaPopconfirmElement;
  @Output() emptyTortillaPopconfirmConfirm = new EventEmitter<CustomEvent<void>>();
  @Output() emptyTortillaPopconfirmCancel = new EventEmitter<CustomEvent<{ reason: 'cancel' | 'dismiss' }>>();
  @Output() emptyTortillaPopconfirmOpen = new EventEmitter<CustomEvent<void>>();
  @Output() emptyTortillaPopconfirmClose = new EventEmitter<CustomEvent<void>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaPopconfirm extends Components.EmptyTortillaPopconfirm {
  /**
   * Fires when the action is confirmed.
   */
  emptyTortillaPopconfirmConfirm: EventEmitter<CustomEvent<void>>;
  /**
   * Fires when the prompt is abandoned, saying how.
   */
  emptyTortillaPopconfirmCancel: EventEmitter<CustomEvent<{ reason: 'cancel' | 'dismiss' }>>;
  /**
   * Fires when the prompt opens, however it was opened (never for the state it loads in).
   */
  emptyTortillaPopconfirmOpen: EventEmitter<CustomEvent<void>>;
  /**
   * Fires when the prompt closes, however it was closed.
   */
  emptyTortillaPopconfirmClose: EventEmitter<CustomEvent<void>>;
}


