/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaMention } from '@empty-tortilla/core/components/empty-tortilla-mention.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaMention,
  inputs: ['allowSpaces', 'ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'defaultValue', 'disabled', 'emptyClass', 'emptyText', 'errorClass', 'errorLive', 'errorText', 'filterMode', 'helperClass', 'helperText', 'inputClass', 'inputId', 'inputWrapperClass', 'insertSpace', 'invalid', 'label', 'labelClass', 'listboxClass', 'live', 'locale', 'manualFilter', 'maxResults', 'multiline', 'name', 'optionClass', 'options', 'outerClass', 'placeholder', 'popupAnchor', 'readonly', 'required', 'requiredMessage', 'rows', 'searchDescription', 'statusTemplate', 'triggers', 'value'],
  methods: ['setFocus']
})
@Component({
  selector: 'empty-tortilla-mention',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['allowSpaces', 'ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'defaultValue', 'disabled', 'emptyClass', 'emptyText', 'errorClass', 'errorLive', 'errorText', 'filterMode', 'helperClass', 'helperText', 'inputClass', 'inputId', 'inputWrapperClass', 'insertSpace', 'invalid', 'label', 'labelClass', 'listboxClass', 'live', 'locale', 'manualFilter', 'maxResults', 'multiline', 'name', 'optionClass', 'options', 'outerClass', 'placeholder', 'popupAnchor', 'readonly', 'required', 'requiredMessage', 'rows', 'searchDescription', 'statusTemplate', 'triggers', 'value'],
  outputs: ['emptyTortillaMentionInput', 'emptyTortillaMentionChange', 'emptyTortillaMentionSubmit', 'emptyTortillaMentionSearch', 'emptyTortillaMention', 'emptyTortillaMentionFocus', 'emptyTortillaMentionBlur'],
})
export class EmptyTortillaMention {
  protected el: HTMLEmptyTortillaMentionElement;
  @Output() emptyTortillaMentionInput = new EventEmitter<CustomEvent<string>>();
  @Output() emptyTortillaMentionChange = new EventEmitter<CustomEvent<string>>();
  @Output() emptyTortillaMentionSubmit = new EventEmitter<CustomEvent<string>>();
  @Output() emptyTortillaMentionSearch = new EventEmitter<CustomEvent<IEmptyTortillaMentionMentionQuery>>();
  @Output() emptyTortillaMention = new EventEmitter<CustomEvent<IEmptyTortillaMentionMentionInsert>>();
  @Output() emptyTortillaMentionFocus = new EventEmitter<CustomEvent<FocusEvent>>();
  @Output() emptyTortillaMentionBlur = new EventEmitter<CustomEvent<FocusEvent>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { MentionQuery as IEmptyTortillaMentionMentionQuery } from '@empty-tortilla/core/components';
import type { MentionInsert as IEmptyTortillaMentionMentionInsert } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaMention extends Components.EmptyTortillaMention {
  /**
   * Fires on every keystroke with the whole field text.
   */
  emptyTortillaMentionInput: EventEmitter<CustomEvent<string>>;
  /**
   * Fires when the user leaves the field with a changed text, with the text. Cancelable:
`preventDefault()` restores the text committed before. Also fires once after a form reset
that changed the text.
   */
  emptyTortillaMentionChange: EventEmitter<CustomEvent<string>>;
  /**
   * Fires on Enter in a single-line field (`multiline` off) when Enter inserts no mention, with
the text. The form is then submitted, unless this event is prevented.
   */
  emptyTortillaMentionSubmit: EventEmitter<CustomEvent<string>>;
  /**
   * Fires whenever the active query changes — the hook for fetching matches.
   */
  emptyTortillaMentionSearch: EventEmitter<CustomEvent<IEmptyTortillaMentionMentionQuery>>;
  /**
   * Fires when a mention is inserted.
   */
  emptyTortillaMention: EventEmitter<CustomEvent<IEmptyTortillaMentionMentionInsert>>;
  /**
   * Fires when the field gains focus.
   */
  emptyTortillaMentionFocus: EventEmitter<CustomEvent<FocusEvent>>;
  /**
   * Fires when the field loses focus.
   */
  emptyTortillaMentionBlur: EventEmitter<CustomEvent<FocusEvent>>;
}


