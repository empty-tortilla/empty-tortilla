/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaToastProvider } from '@empty-tortilla/core/components/empty-tortilla-toast-provider.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaToastProvider,
  inputs: ['actionButtonClass', 'closeButtonClass', 'closeLabel', 'defaultDuration', 'descriptionClass', 'disableAnimations', 'hotkey', 'iconClass', 'live', 'maxVisible', 'outerClass', 'pauseOnInteraction', 'pauseOnWindowBlur', 'placement', 'progressBarClass', 'regionLabel', 'titleClass', 'toastClass'],
  methods: ['add', 'update', 'dismiss']
})
@Component({
  selector: 'empty-tortilla-toast-provider',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['actionButtonClass', 'closeButtonClass', 'closeLabel', 'defaultDuration', 'descriptionClass', 'disableAnimations', 'hotkey', 'iconClass', 'live', 'maxVisible', 'outerClass', 'pauseOnInteraction', 'pauseOnWindowBlur', 'placement', 'progressBarClass', 'regionLabel', 'titleClass', 'toastClass'],
  outputs: ['emptyTortillaToastProviderAction'],
})
export class EmptyTortillaToastProvider {
  protected el: HTMLEmptyTortillaToastProviderElement;
  @Output() emptyTortillaToastProviderAction = new EventEmitter<EmptyTortillaToastProviderCustomEvent<{ id: string }>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaToastProviderCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaToastProvider extends Components.EmptyTortillaToastProvider {
  /**
   * Fires when a toast's action button is pressed. `detail.id` is the toast's id.
   */
  emptyTortillaToastProviderAction: EventEmitter<EmptyTortillaToastProviderCustomEvent<{ id: string }>>;
}


