/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaLink } from '@empty-tortilla/core/components/empty-tortilla-link.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaLink,
  inputs: ['ariaDescribedby', 'ariaLabel', 'current', 'disabled', 'endIconClass', 'external', 'href', 'label', 'outerClass', 'rel', 'startIconClass', 'target']
})
@Component({
  selector: 'empty-tortilla-link',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaDescribedby', 'ariaLabel', 'current', 'disabled', 'endIconClass', 'external', 'href', 'label', 'outerClass', 'rel', 'startIconClass', 'target'],
  outputs: ['emptyTortillaLinkClick'],
})
export class EmptyTortillaLink {
  protected el: HTMLEmptyTortillaLinkElement;
  @Output() emptyTortillaLinkClick = new EventEmitter<EmptyTortillaLinkCustomEvent<MouseEvent>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaLinkCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaLink extends Components.EmptyTortillaLink {
  /**
   * Fires on click of the rendered `<a>`. Never fires when `disabled` (no `<a>` is rendered).
   */
  emptyTortillaLinkClick: EventEmitter<EmptyTortillaLinkCustomEvent<MouseEvent>>;
}


