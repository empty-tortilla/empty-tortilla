/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaAlert } from '@empty-tortilla/core/components/empty-tortilla-alert.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaAlert,
  inputs: ['actionsClass', 'closeButtonClass', 'descriptionClass', 'disableAnimations', 'dismissLabel', 'dismissible', 'heading', 'iconClass', 'live', 'manual', 'outerClass', 'titleClass', 'variant']
})
@Component({
  selector: 'empty-tortilla-alert',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['actionsClass', 'closeButtonClass', 'descriptionClass', 'disableAnimations', 'dismissLabel', 'dismissible', 'heading', 'iconClass', 'live', 'manual', 'outerClass', 'titleClass', 'variant'],
  outputs: ['emptyTortillaAlertDismiss'],
})
export class EmptyTortillaAlert {
  protected el: HTMLEmptyTortillaAlertElement;
  @Output() emptyTortillaAlertDismiss = new EventEmitter<EmptyTortillaAlertCustomEvent<void>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaAlertCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaAlert extends Components.EmptyTortillaAlert {
  /**
   * Fires when the user dismisses the alert.
   */
  emptyTortillaAlertDismiss: EventEmitter<EmptyTortillaAlertCustomEvent<void>>;
}


