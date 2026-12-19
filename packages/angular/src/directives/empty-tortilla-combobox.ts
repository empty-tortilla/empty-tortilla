/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaCombobox } from '@empty-tortilla/core/components/empty-tortilla-combobox.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaCombobox,
  inputs: ['allowCustomValue', 'ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'autocomplete', 'caseSensitive', 'chevronClass', 'chipClass', 'chipHint', 'chipRemoveClass', 'chipsLabel', 'clearButtonClass', 'clearLabel', 'clearable', 'clearedAnnouncement', 'closeLabel', 'createLabel', 'createLabelClass', 'createdAnnouncement', 'defaultOpen', 'defaultValue', 'deselectedAnnouncement', 'diacriticInsensitive', 'disableAnimations', 'disabled', 'emptyClass', 'emptyText', 'errorClass', 'errorLive', 'errorText', 'filterMode', 'groupClass', 'helperClass', 'helperText', 'hideTriggerButton', 'highlightMatches', 'inputClass', 'inputId', 'inputValue', 'inputWrapperClass', 'invalid', 'label', 'labelClass', 'live', 'loading', 'loadingClass', 'loadingText', 'locale', 'matchClass', 'maxResults', 'minQueryLength', 'multiTerm', 'multiple', 'name', 'offset', 'open', 'openLabel', 'openOnFocus', 'optionClass', 'options', 'outerClass', 'panelClass', 'placeholder', 'placement', 'promptClass', 'promptText', 'readonly', 'removeLabel', 'required', 'requiredMessage', 'resultsLabel', 'selectedAnnouncement', 'selectionHint', 'strategy', 'triggerButtonClass', 'value', 'virtualize', 'zIndex'],
  methods: ['show', 'hide']
})
@Component({
  selector: 'empty-tortilla-combobox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['allowCustomValue', 'ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'autocomplete', 'caseSensitive', 'chevronClass', 'chipClass', 'chipHint', 'chipRemoveClass', 'chipsLabel', 'clearButtonClass', 'clearLabel', 'clearable', 'clearedAnnouncement', 'closeLabel', 'createLabel', 'createLabelClass', 'createdAnnouncement', 'defaultOpen', 'defaultValue', 'deselectedAnnouncement', 'diacriticInsensitive', 'disableAnimations', 'disabled', 'emptyClass', 'emptyText', 'errorClass', 'errorLive', 'errorText', 'filterMode', 'groupClass', 'helperClass', 'helperText', 'hideTriggerButton', 'highlightMatches', 'inputClass', 'inputId', 'inputValue', 'inputWrapperClass', 'invalid', 'label', 'labelClass', 'live', 'loading', 'loadingClass', 'loadingText', 'locale', 'matchClass', 'maxResults', 'minQueryLength', 'multiTerm', 'multiple', 'name', 'offset', 'open', 'openLabel', 'openOnFocus', 'optionClass', 'options', 'outerClass', 'panelClass', 'placeholder', 'placement', 'promptClass', 'promptText', 'readonly', 'removeLabel', 'required', 'requiredMessage', 'resultsLabel', 'selectedAnnouncement', 'selectionHint', 'strategy', 'triggerButtonClass', 'value', 'virtualize', 'zIndex'],
  outputs: ['emptyTortillaComboboxChange', 'emptyTortillaComboboxInputChange', 'emptyTortillaComboboxOpen', 'emptyTortillaComboboxClose', 'emptyTortillaComboboxFocus', 'emptyTortillaComboboxBlur'],
})
export class EmptyTortillaCombobox {
  protected el: HTMLEmptyTortillaComboboxElement;
  @Output() emptyTortillaComboboxChange = new EventEmitter<EmptyTortillaComboboxCustomEvent<IEmptyTortillaComboboxComboboxValue>>();
  @Output() emptyTortillaComboboxInputChange = new EventEmitter<EmptyTortillaComboboxCustomEvent<{ value: string }>>();
  @Output() emptyTortillaComboboxOpen = new EventEmitter<EmptyTortillaComboboxCustomEvent<void>>();
  @Output() emptyTortillaComboboxClose = new EventEmitter<EmptyTortillaComboboxCustomEvent<void>>();
  @Output() emptyTortillaComboboxFocus = new EventEmitter<EmptyTortillaComboboxCustomEvent<FocusEvent>>();
  @Output() emptyTortillaComboboxBlur = new EventEmitter<EmptyTortillaComboboxCustomEvent<FocusEvent>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaComboboxCustomEvent } from '@empty-tortilla/core/components';
import type { ComboboxValue as IEmptyTortillaComboboxComboboxValue } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaCombobox extends Components.EmptyTortillaCombobox {
  /**
   * Fires when the user changes the value, with the new `value`: the option's value (or the
text, with `allowCustomValue`), the whole array in `multiple`, `null` once cleared.
Cancelable: `preventDefault()` puts the previous value back.
   */
  emptyTortillaComboboxChange: EventEmitter<EmptyTortillaComboboxCustomEvent<IEmptyTortillaComboboxComboboxValue>>;
  /**
   * Fires on every input keystroke (for async filtering).
   */
  emptyTortillaComboboxInputChange: EventEmitter<EmptyTortillaComboboxCustomEvent<{ value: string }>>;
  /**
   * Fires when the list opens (a gesture, `open`, `show()`); never at load.
   */
  emptyTortillaComboboxOpen: EventEmitter<EmptyTortillaComboboxCustomEvent<void>>;
  /**
   * Fires when the list closes (a gesture, a pick, `open`, `hide()`).
   */
  emptyTortillaComboboxClose: EventEmitter<EmptyTortillaComboboxCustomEvent<void>>;
  /**
   * Fires when the input gains focus.
   */
  emptyTortillaComboboxFocus: EventEmitter<EmptyTortillaComboboxCustomEvent<FocusEvent>>;
  /**
   * Fires when the input loses focus.
   */
  emptyTortillaComboboxBlur: EventEmitter<EmptyTortillaComboboxCustomEvent<FocusEvent>>;
}


