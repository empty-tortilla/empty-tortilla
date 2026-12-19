/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaCommandPalette } from '@empty-tortilla/core/components/empty-tortilla-command-palette.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaCommandPalette,
  inputs: ['bodyClass', 'caseSensitive', 'clearButtonClass', 'clearSearchLabel', 'closeOnEscape', 'closeOnOverlayClick', 'defaultInputValue', 'defaultOpen', 'diacriticInsensitive', 'disableAnimations', 'emptyClass', 'emptyLive', 'emptyText', 'filterMode', 'groupClass', 'initialFocus', 'inputClass', 'inputValue', 'inputWrapperClass', 'itemDescriptionClass', 'itemLabelClass', 'itemShortcutClass', 'keepOpen', 'label', 'listClass', 'live', 'loading', 'loadingClass', 'loadingText', 'locale', 'maxResults', 'minQueryLength', 'multiTerm', 'open', 'optionClass', 'overlayClass', 'panelClass', 'placeholder', 'recentValues', 'resultsLabel', 'selectedAnnouncement', 'shortcut'],
  methods: ['show', 'hide', 'focusInput', 'clearSearch']
})
@Component({
  selector: 'empty-tortilla-command-palette',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['bodyClass', 'caseSensitive', 'clearButtonClass', 'clearSearchLabel', 'closeOnEscape', 'closeOnOverlayClick', 'defaultInputValue', 'defaultOpen', 'diacriticInsensitive', 'disableAnimations', 'emptyClass', 'emptyLive', 'emptyText', 'filterMode', 'groupClass', 'initialFocus', 'inputClass', 'inputValue', 'inputWrapperClass', 'itemDescriptionClass', 'itemLabelClass', 'itemShortcutClass', 'keepOpen', 'label', 'listClass', 'live', 'loading', 'loadingClass', 'loadingText', 'locale', 'maxResults', 'minQueryLength', 'multiTerm', 'open', 'optionClass', 'overlayClass', 'panelClass', 'placeholder', 'recentValues', 'resultsLabel', 'selectedAnnouncement', 'shortcut'],
  outputs: ['emptyTortillaCommandPaletteOpen', 'emptyTortillaCommandPaletteClose', 'emptyTortillaCommandPaletteSearch', 'emptyTortillaCommandPaletteSelect', 'emptyTortillaCommandPaletteHighlight'],
})
export class EmptyTortillaCommandPalette {
  protected el: HTMLEmptyTortillaCommandPaletteElement;
  @Output() emptyTortillaCommandPaletteOpen = new EventEmitter<EmptyTortillaCommandPaletteCustomEvent<void>>();
  @Output() emptyTortillaCommandPaletteClose = new EventEmitter<EmptyTortillaCommandPaletteCustomEvent<void>>();
  @Output() emptyTortillaCommandPaletteSearch = new EventEmitter<EmptyTortillaCommandPaletteCustomEvent<{ value: string; }>>();
  @Output() emptyTortillaCommandPaletteSelect = new EventEmitter<EmptyTortillaCommandPaletteCustomEvent<{ value: string; label: string; group?: string; }>>();
  @Output() emptyTortillaCommandPaletteHighlight = new EventEmitter<EmptyTortillaCommandPaletteCustomEvent<{ value: string; label: string; }>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaCommandPaletteCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaCommandPalette extends Components.EmptyTortillaCommandPalette {
  /**
   * Fires when the palette opens, however it was opened (never for the state it loads in).
   */
  emptyTortillaCommandPaletteOpen: EventEmitter<EmptyTortillaCommandPaletteCustomEvent<void>>;
  /**
   * Fires when the palette closes, however it was closed, after any exit animation.
   */
  emptyTortillaCommandPaletteClose: EventEmitter<EmptyTortillaCommandPaletteCustomEvent<void>>;
  /**
   * Fires on every search input change (keystroke or clear). Use with `filterMode="none"` for async search.
   */
  emptyTortillaCommandPaletteSearch: EventEmitter<EmptyTortillaCommandPaletteCustomEvent<{ value: string; }>>;
  /**
   * Fires when an item is selected.
   */
  emptyTortillaCommandPaletteSelect: EventEmitter<EmptyTortillaCommandPaletteCustomEvent<{ value: string; label: string; group?: string; }>>;
  /**
   * Fires when the keyboard highlight moves to a new item.
   */
  emptyTortillaCommandPaletteHighlight: EventEmitter<EmptyTortillaCommandPaletteCustomEvent<{ value: string; label: string; }>>;
}


