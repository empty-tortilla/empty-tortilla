/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaFab } from '@empty-tortilla/core/components/empty-tortilla-fab.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaFab,
  inputs: ['ariaLabel', 'ariaLabelledby', 'disabled', 'endIconClass', 'label', 'labelClass', 'offset', 'outerClass', 'position', 'revealAfter', 'scrollAction', 'scrollTarget', 'startIconClass']
})
@Component({
  selector: 'empty-tortilla-fab',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'disabled', 'endIconClass', 'label', 'labelClass', 'offset', 'outerClass', 'position', 'revealAfter', 'scrollAction', 'scrollTarget', 'startIconClass'],
  outputs: ['emptyTortillaFabClick'],
})
export class EmptyTortillaFab {
  protected el: HTMLEmptyTortillaFabElement;
  @Output() emptyTortillaFabClick = new EventEmitter<EmptyTortillaFabCustomEvent<MouseEvent>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaFabCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaFab extends Components.EmptyTortillaFab {
  /**
   * Fires when the button is clicked (not fired when disabled).
   */
  emptyTortillaFabClick: EventEmitter<EmptyTortillaFabCustomEvent<MouseEvent>>;
}


