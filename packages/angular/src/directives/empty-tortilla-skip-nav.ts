/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaSkipNav } from '@empty-tortilla/core/components/empty-tortilla-skip-nav.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaSkipNav,
  inputs: ['hideUntilFocus', 'label', 'linkClass', 'outerClass', 'target']
})
@Component({
  selector: 'empty-tortilla-skip-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['hideUntilFocus', 'label', 'linkClass', 'outerClass', 'target'],
  outputs: ['emptyTortillaSkipNavSkip'],
})
export class EmptyTortillaSkipNav {
  protected el: HTMLEmptyTortillaSkipNavElement;
  @Output() emptyTortillaSkipNavSkip = new EventEmitter<EmptyTortillaSkipNavCustomEvent<HTMLElement>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaSkipNavCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaSkipNav extends Components.EmptyTortillaSkipNav {
  /**
   * Fires after the target received focus. Payload: the target element.
   */
  emptyTortillaSkipNavSkip: EventEmitter<EmptyTortillaSkipNavCustomEvent<HTMLElement>>;
}


