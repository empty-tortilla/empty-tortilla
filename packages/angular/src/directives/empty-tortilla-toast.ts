/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaToast } from '@empty-tortilla/core/components/empty-tortilla-toast.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaToast,
  inputs: ['actionButtonClass', 'actionLabel', 'closeButtonClass', 'closeLabel', 'description', 'descriptionClass', 'disableAnimations', 'dismissible', 'duration', 'heading', 'iconClass', 'live', 'outerClass', 'paused', 'progressBarClass', 'titleClass', 'toastId', 'toastState', 'variant']
})
@Component({
  selector: 'empty-tortilla-toast',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['actionButtonClass', 'actionLabel', 'closeButtonClass', 'closeLabel', 'description', 'descriptionClass', 'disableAnimations', 'dismissible', 'duration', 'heading', 'iconClass', 'live', 'outerClass', 'paused', 'progressBarClass', 'titleClass', { name: 'toastId', required: true }, 'toastState', 'variant'],
  outputs: ['emptyTortillaToastDismiss', 'emptyTortillaToastAction'],
})
export class EmptyTortillaToast {
  protected el: HTMLEmptyTortillaToastElement;
  @Output() emptyTortillaToastDismiss = new EventEmitter<EmptyTortillaToastCustomEvent<{ id: string }>>();
  @Output() emptyTortillaToastAction = new EventEmitter<EmptyTortillaToastCustomEvent<{ id: string }>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaToastCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaToast extends Components.EmptyTortillaToast {
  /**
   * Fires when the user manually dismisses this toast. `detail.id` is the `toastId`.
   */
  emptyTortillaToastDismiss: EventEmitter<EmptyTortillaToastCustomEvent<{ id: string }>>;
  /**
   * Fires when the action button is pressed. `detail.id` is the `toastId`.
   */
  emptyTortillaToastAction: EventEmitter<EmptyTortillaToastCustomEvent<{ id: string }>>;
}


