/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaMarquee } from '@empty-tortilla/core/components/empty-tortilla-marquee.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaMarquee,
  inputs: ['ariaLabel', 'controls', 'direction', 'disableAnimations', 'gap', 'outerClass', 'pauseLabel', 'pauseOnHover', 'paused', 'playLabel', 'playPauseButtonClass', 'speed', 'trackClass']
})
@Component({
  selector: 'empty-tortilla-marquee',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'controls', 'direction', 'disableAnimations', 'gap', 'outerClass', 'pauseLabel', 'pauseOnHover', 'paused', 'playLabel', 'playPauseButtonClass', 'speed', 'trackClass'],
  outputs: ['emptyTortillaMarqueePauseChange'],
})
export class EmptyTortillaMarquee {
  protected el: HTMLEmptyTortillaMarqueeElement;
  @Output() emptyTortillaMarqueePauseChange = new EventEmitter<EmptyTortillaMarqueeCustomEvent<boolean>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaMarqueeCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaMarquee extends Components.EmptyTortillaMarquee {
  /**
   * Fires when the user presses the play/pause button, with the new `paused` value.
   */
  emptyTortillaMarqueePauseChange: EventEmitter<EmptyTortillaMarqueeCustomEvent<boolean>>;
}


