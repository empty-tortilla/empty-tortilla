/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaSpoiler } from '@empty-tortilla/core/components/empty-tortilla-spoiler.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaSpoiler,
  inputs: ['blurRadius', 'contentClass', 'defaultRevealed', 'label', 'outerClass', 'reHideable', 'revealed', 'triggerClass'],
  methods: ['reveal', 'hide', 'toggle']
})
@Component({
  selector: 'empty-tortilla-spoiler',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['blurRadius', 'contentClass', 'defaultRevealed', 'label', 'outerClass', 'reHideable', 'revealed', 'triggerClass'],
  outputs: ['emptyTortillaSpoilerChange', 'emptyTortillaSpoilerReveal', 'emptyTortillaSpoilerHide'],
})
export class EmptyTortillaSpoiler {
  protected el: HTMLEmptyTortillaSpoilerElement;
  @Output() emptyTortillaSpoilerChange = new EventEmitter<EmptyTortillaSpoilerCustomEvent<boolean>>();
  @Output() emptyTortillaSpoilerReveal = new EventEmitter<EmptyTortillaSpoilerCustomEvent<void>>();
  @Output() emptyTortillaSpoilerHide = new EventEmitter<EmptyTortillaSpoilerCustomEvent<void>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaSpoilerCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaSpoiler extends Components.EmptyTortillaSpoiler {
  /**
   * Fires when the user reveals or conceals the content, with the new state. Never at load,
nor for `revealed`, `reveal()`, `hide()` or `toggle()` from script.
   */
  emptyTortillaSpoilerChange: EventEmitter<EmptyTortillaSpoilerCustomEvent<boolean>>;
  /**
   * Fires when the user reveals the content.
   */
  emptyTortillaSpoilerReveal: EventEmitter<EmptyTortillaSpoilerCustomEvent<void>>;
  /**
   * Fires when the user conceals the content again.
   */
  emptyTortillaSpoilerHide: EventEmitter<EmptyTortillaSpoilerCustomEvent<void>>;
}


