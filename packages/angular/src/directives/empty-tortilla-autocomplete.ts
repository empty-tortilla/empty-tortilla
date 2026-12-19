/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaAutocomplete } from '@empty-tortilla/core/components/empty-tortilla-autocomplete.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaAutocomplete,
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'autocomplete', 'defaultValue', 'disabled', 'errorClass', 'errorLive', 'errorText', 'filterMode', 'helperClass', 'helperText', 'highlightMatches', 'inputClass', 'inputId', 'inputWrapperClass', 'invalid', 'label', 'labelClass', 'live', 'loading', 'loadingClass', 'loadingText', 'locale', 'matchClass', 'maxResults', 'minQueryLength', 'name', 'optionClass', 'outerClass', 'panelClass', 'placeholder', 'placement', 'readonly', 'required', 'requiredMessage', 'resultsLabel', 'selectedAnnouncement', 'strategy', 'suggestions', 'value', 'zIndex']
})
@Component({
  selector: 'empty-tortilla-autocomplete',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'autocomplete', 'defaultValue', 'disabled', 'errorClass', 'errorLive', 'errorText', 'filterMode', 'helperClass', 'helperText', 'highlightMatches', 'inputClass', 'inputId', 'inputWrapperClass', 'invalid', 'label', 'labelClass', 'live', 'loading', 'loadingClass', 'loadingText', 'locale', 'matchClass', 'maxResults', 'minQueryLength', 'name', 'optionClass', 'outerClass', 'panelClass', 'placeholder', 'placement', 'readonly', 'required', 'requiredMessage', 'resultsLabel', 'selectedAnnouncement', 'strategy', 'suggestions', 'value', 'zIndex'],
  outputs: ['emptyTortillaAutocompleteInput', 'emptyTortillaAutocompleteChange', 'emptyTortillaAutocompleteFocus', 'emptyTortillaAutocompleteBlur'],
})
export class EmptyTortillaAutocomplete {
  protected el: HTMLEmptyTortillaAutocompleteElement;
  @Output() emptyTortillaAutocompleteInput = new EventEmitter<EmptyTortillaAutocompleteCustomEvent<string>>();
  @Output() emptyTortillaAutocompleteChange = new EventEmitter<EmptyTortillaAutocompleteCustomEvent<string>>();
  @Output() emptyTortillaAutocompleteFocus = new EventEmitter<EmptyTortillaAutocompleteCustomEvent<FocusEvent>>();
  @Output() emptyTortillaAutocompleteBlur = new EventEmitter<EmptyTortillaAutocompleteCustomEvent<FocusEvent>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaAutocompleteCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaAutocomplete extends Components.EmptyTortillaAutocomplete {
  /**
   * Fires on every keystroke with the current input text.
   */
  emptyTortillaAutocompleteInput: EventEmitter<EmptyTortillaAutocompleteCustomEvent<string>>;
  /**
   * Fires when the user commits the text — a suggestion is chosen, or the input is
blurred/Enter is pressed with no suggestion highlighted. Cancelable: `preventDefault()`
puts the last committed text back.
   */
  emptyTortillaAutocompleteChange: EventEmitter<EmptyTortillaAutocompleteCustomEvent<string>>;
  /**
   * Fires when the input gains focus.
   */
  emptyTortillaAutocompleteFocus: EventEmitter<EmptyTortillaAutocompleteCustomEvent<FocusEvent>>;
  /**
   * Fires when the input loses focus.
   */
  emptyTortillaAutocompleteBlur: EventEmitter<EmptyTortillaAutocompleteCustomEvent<FocusEvent>>;
}


