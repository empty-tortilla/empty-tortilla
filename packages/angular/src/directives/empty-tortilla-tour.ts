/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaTour } from '@empty-tortilla/core/components/empty-tortilla-tour.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaTour,
  inputs: ['backdrop', 'backdropClass', 'bodyClass', 'closeOnEscape', 'controlsClass', 'defaultOpen', 'defaultStep', 'finishLabel', 'hideProgress', 'hideSkip', 'keyboardNavigation', 'label', 'live', 'locale', 'loop', 'nextButtonClass', 'nextLabel', 'offset', 'open', 'outerClass', 'placement', 'previousButtonClass', 'previousLabel', 'progressClass', 'progressLabel', 'skipButtonClass', 'skipLabel', 'spotlightClass', 'spotlightPadding', 'step', 'stepAnnouncement', 'stepPanelClass'],
  methods: ['start', 'next', 'previous', 'goTo', 'finish', 'skip', 'show', 'hide']
})
@Component({
  selector: 'empty-tortilla-tour',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['backdrop', 'backdropClass', 'bodyClass', 'closeOnEscape', 'controlsClass', 'defaultOpen', 'defaultStep', 'finishLabel', 'hideProgress', 'hideSkip', 'keyboardNavigation', 'label', 'live', 'locale', 'loop', 'nextButtonClass', 'nextLabel', 'offset', 'open', 'outerClass', 'placement', 'previousButtonClass', 'previousLabel', 'progressClass', 'progressLabel', 'skipButtonClass', 'skipLabel', 'spotlightClass', 'spotlightPadding', 'step', 'stepAnnouncement', 'stepPanelClass'],
  outputs: ['emptyTortillaTourChange', 'emptyTortillaTourOpen', 'emptyTortillaTourClose', 'emptyTortillaTourFinish', 'emptyTortillaTourSkip', 'emptyTortillaTourTargetMissing'],
})
export class EmptyTortillaTour {
  protected el: HTMLEmptyTortillaTourElement;
  @Output() emptyTortillaTourChange = new EventEmitter<EmptyTortillaTourCustomEvent<IEmptyTortillaTourTourChangeDetail>>();
  @Output() emptyTortillaTourOpen = new EventEmitter<EmptyTortillaTourCustomEvent<void>>();
  @Output() emptyTortillaTourClose = new EventEmitter<EmptyTortillaTourCustomEvent<void>>();
  @Output() emptyTortillaTourFinish = new EventEmitter<EmptyTortillaTourCustomEvent<void>>();
  @Output() emptyTortillaTourSkip = new EventEmitter<EmptyTortillaTourCustomEvent<{ index: number }>>();
  @Output() emptyTortillaTourTargetMissing = new EventEmitter<EmptyTortillaTourCustomEvent<IEmptyTortillaTourTourTargetMissingDetail>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaTourCustomEvent } from '@empty-tortilla/core/components';
import type { TourChangeDetail as IEmptyTortillaTourTourChangeDetail } from '@empty-tortilla/core/components';
import type { TourTargetMissingDetail as IEmptyTortillaTourTourTargetMissingDetail } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaTour extends Components.EmptyTortillaTour {
  /**
   * The active step changed (never for the step the tour loads on).
   */
  emptyTortillaTourChange: EventEmitter<EmptyTortillaTourCustomEvent<IEmptyTortillaTourTourChangeDetail>>;
  /**
   * The tour started, however it was started (never for a tour that loads open).
   */
  emptyTortillaTourOpen: EventEmitter<EmptyTortillaTourCustomEvent<void>>;
  /**
   * The tour stopped, for any reason. Follows `emptyTortillaTourFinish`/`Skip` when the user
ended it; `hide()` or `open = false` fires it alone.
   */
  emptyTortillaTourClose: EventEmitter<EmptyTortillaTourCustomEvent<void>>;
  /**
   * The user reached the end and completed the tour.
   */
  emptyTortillaTourFinish: EventEmitter<EmptyTortillaTourCustomEvent<void>>;
  /**
   * The user left before the end — Skip, Escape, or a programmatic `skip()`.
   */
  emptyTortillaTourSkip: EventEmitter<EmptyTortillaTourCustomEvent<{ index: number }>>;
  /**
   * A step's target cannot be shown — its selector matched nothing, it has no box, or it is
outside the viewport — emitted once each time such a step is shown. Reported rather than
handled: the useful response (scroll to it, open its container, skip the step) is
application-specific.
   */
  emptyTortillaTourTargetMissing: EventEmitter<EmptyTortillaTourCustomEvent<IEmptyTortillaTourTourTargetMissingDetail>>;
}


