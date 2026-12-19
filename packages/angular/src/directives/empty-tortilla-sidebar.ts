/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaSidebar } from '@empty-tortilla/core/components/empty-tortilla-sidebar.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaSidebar,
  inputs: ['ariaLabel', 'ariaLabelledby', 'collapsed', 'collapsible', 'contentClass', 'contentId', 'defaultCollapsed', 'footerClass', 'headerClass', 'keyboardShortcut', 'outerClass', 'side', 'toggleClass', 'toggleLabel'],
  methods: ['toggle']
})
@Component({
  selector: 'empty-tortilla-sidebar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'collapsed', 'collapsible', 'contentClass', 'contentId', 'defaultCollapsed', 'footerClass', 'headerClass', 'keyboardShortcut', 'outerClass', 'side', 'toggleClass', 'toggleLabel'],
  outputs: ['emptyTortillaSidebarChange'],
})
export class EmptyTortillaSidebar {
  protected el: HTMLEmptyTortillaSidebarElement;
  @Output() emptyTortillaSidebarChange = new EventEmitter<EmptyTortillaSidebarCustomEvent<boolean>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaSidebarCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaSidebar extends Components.EmptyTortillaSidebar {
  /**
   * Fires when the user collapses or expands the sidebar (the toggle, the shortcut), with the new
`collapsed` state. Cancelable: the sidebar then stays as it was.
   */
  emptyTortillaSidebarChange: EventEmitter<EmptyTortillaSidebarCustomEvent<boolean>>;
}


