/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaActionBar } from '@empty-tortilla/core/components/empty-tortilla-action-bar.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaActionBar,
  inputs: ['actionsClass', 'closeOnEscape', 'count', 'countLabel', 'dismissButtonClass', 'dismissLabel', 'dismissible', 'label', 'labelClass', 'live', 'locale', 'open', 'outerClass', 'toolbar']
})
@Component({
  selector: 'empty-tortilla-action-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['actionsClass', 'closeOnEscape', 'count', 'countLabel', 'dismissButtonClass', 'dismissLabel', 'dismissible', 'label', 'labelClass', 'live', 'locale', 'open', 'outerClass', 'toolbar'],
  outputs: ['emptyTortillaActionBarDismiss'],
})
export class EmptyTortillaActionBar {
  protected el: HTMLEmptyTortillaActionBarElement;
  @Output() emptyTortillaActionBarDismiss = new EventEmitter<EmptyTortillaActionBarCustomEvent<void>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaActionBarCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaActionBar extends Components.EmptyTortillaActionBar {
  /**
   * Fires when the clear-selection control is used, or Escape is pressed inside the bar.
   */
  emptyTortillaActionBarDismiss: EventEmitter<EmptyTortillaActionBarCustomEvent<void>>;
}


