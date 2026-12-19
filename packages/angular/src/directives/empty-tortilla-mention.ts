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
  @Output() emptyTortillaMentionInput = new EventEmitter<EmptyTortillaMentionCustomEvent<string>>();
  @Output() emptyTortillaMentionChange = new EventEmitter<EmptyTortillaMentionCustomEvent<string>>();
  @Output() emptyTortillaMentionSubmit = new EventEmitter<EmptyTortillaMentionCustomEvent<string>>();
  @Output() emptyTortillaMentionSearch = new EventEmitter<EmptyTortillaMentionCustomEvent<IEmptyTortillaMentionMentionQuery>>();
  @Output() emptyTortillaMention = new EventEmitter<EmptyTortillaMentionCustomEvent<IEmptyTortillaMentionMentionInsert>>();
  @Output() emptyTortillaMentionFocus = new EventEmitter<EmptyTortillaMentionCustomEvent<FocusEvent>>();
  @Output() emptyTortillaMentionBlur = new EventEmitter<EmptyTortillaMentionCustomEvent<FocusEvent>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaMentionCustomEvent } from '@empty-tortilla/core/components';
import type { MentionQuery as IEmptyTortillaMentionMentionQuery } from '@empty-tortilla/core/components';
import type { MentionInsert as IEmptyTortillaMentionMentionInsert } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaMention extends Components.EmptyTortillaMention {
  /**
   * Fires on every keystroke with the whole field text.
   */
  emptyTortillaMentionInput: EventEmitter<EmptyTortillaMentionCustomEvent<string>>;
  /**
   * Fires when the user leaves the field with a changed text, with the text. Cancelable:
`preventDefault()` restores the text committed before. Also fires once after a form reset
that changed the text.
   */
  emptyTortillaMentionChange: EventEmitter<EmptyTortillaMentionCustomEvent<string>>;
  /**
   * Fires on Enter in a single-line field (`multiline` off) when Enter inserts no mention, with
the text. The form is then submitted, unless this event is prevented.
   */
  emptyTortillaMentionSubmit: EventEmitter<EmptyTortillaMentionCustomEvent<string>>;
  /**
   * Fires whenever the active query changes — the hook for fetching matches.
   */
  emptyTortillaMentionSearch: EventEmitter<EmptyTortillaMentionCustomEvent<IEmptyTortillaMentionMentionQuery>>;
  /**
   * Fires when a mention is inserted.
   */
  emptyTortillaMention: EventEmitter<EmptyTortillaMentionCustomEvent<IEmptyTortillaMentionMentionInsert>>;
  /**
   * Fires when the field gains focus.
   */
  emptyTortillaMentionFocus: EventEmitter<EmptyTortillaMentionCustomEvent<FocusEvent>>;
  /**
   * Fires when the field loses focus.
   */
  emptyTortillaMentionBlur: EventEmitter<EmptyTortillaMentionCustomEvent<FocusEvent>>;
}


