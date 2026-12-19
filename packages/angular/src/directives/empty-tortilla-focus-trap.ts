/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaFocusTrap } from '@empty-tortilla/core/components/empty-tortilla-focus-trap.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaFocusTrap,
  inputs: ['active', 'closeOnEscape', 'contents', 'lockScroll', 'outerClass', 'returnFocus']
})
@Component({
  selector: 'empty-tortilla-focus-trap',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['active', 'closeOnEscape', 'contents', 'lockScroll', 'outerClass', 'returnFocus'],
  outputs: ['emptyTortillaFocusTrapChange'],
})
export class EmptyTortillaFocusTrap {
  protected el: HTMLEmptyTortillaFocusTrapElement;
  @Output() emptyTortillaFocusTrapChange = new EventEmitter<EmptyTortillaFocusTrapCustomEvent<boolean>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaFocusTrapCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaFocusTrap extends Components.EmptyTortillaFocusTrap {
  /**
   * Fires when the user turns the trap off with Escape (`closeOnEscape`), with the new state.
Cancelable: the trap then stays on. A write of `active` from script fires nothing.
   */
  emptyTortillaFocusTrapChange: EventEmitter<EmptyTortillaFocusTrapCustomEvent<boolean>>;
}


