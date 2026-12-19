/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaAffix } from '@empty-tortilla/core/components/empty-tortilla-affix.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaAffix,
  inputs: ['contentClass', 'disabled', 'offset', 'outerClass']
})
@Component({
  selector: 'empty-tortilla-affix',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['contentClass', 'disabled', 'offset', 'outerClass'],
  outputs: ['emptyTortillaAffixChange'],
})
export class EmptyTortillaAffix {
  protected el: HTMLEmptyTortillaAffixElement;
  @Output() emptyTortillaAffixChange = new EventEmitter<EmptyTortillaAffixCustomEvent<boolean>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaAffixCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaAffix extends Components.EmptyTortillaAffix {
  /**
   * Fires whenever the pinned state changes, with the new value.
   */
  emptyTortillaAffixChange: EventEmitter<EmptyTortillaAffixCustomEvent<boolean>>;
}


