/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaTableOfContents } from '@empty-tortilla/core/components/empty-tortilla-table-of-contents.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaTableOfContents,
  inputs: ['activeId', 'ariaLabel', 'ariaLabelledby', 'content', 'itemClass', 'items', 'levels', 'linkClass', 'listClass', 'manualActive', 'outerClass', 'scrollOffset']
})
@Component({
  selector: 'empty-tortilla-table-of-contents',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['activeId', 'ariaLabel', 'ariaLabelledby', 'content', 'itemClass', 'items', 'levels', 'linkClass', 'listClass', 'manualActive', 'outerClass', 'scrollOffset'],
  outputs: ['emptyTortillaTableOfContentsChange'],
})
export class EmptyTortillaTableOfContents {
  protected el: HTMLEmptyTortillaTableOfContentsElement;
  @Output() emptyTortillaTableOfContentsChange = new EventEmitter<EmptyTortillaTableOfContentsCustomEvent<string>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaTableOfContentsCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaTableOfContents extends Components.EmptyTortillaTableOfContents {
  /**
   * Fires when the active entry changes, with its id.
   */
  emptyTortillaTableOfContentsChange: EventEmitter<EmptyTortillaTableOfContentsCustomEvent<string>>;
}


