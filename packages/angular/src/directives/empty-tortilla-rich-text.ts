/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaRichText } from '@empty-tortilla/core/components/empty-tortilla-rich-text.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaRichText,
  inputs: ['allowSpaces', 'ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'defaultValue', 'disabled', 'editorClass', 'editorId', 'emptyClass', 'emptyText', 'errorClass', 'errorLive', 'errorText', 'filterMode', 'helperClass', 'helperText', 'insertSpace', 'invalid', 'label', 'labelClass', 'listboxClass', 'live', 'locale', 'manualFilter', 'maxResults', 'mentionClass', 'name', 'optionClass', 'options', 'outerClass', 'placeholder', 'placeholderClass', 'popupPlacement', 'readonly', 'required', 'requiredMessage', 'sanitize', 'sanitizeOptions', 'searchDescription', 'statusTemplate', 'toolbarClass', 'toolbarLabel', 'triggers', 'value'],
  methods: ['format', 'insertHtml', 'setFocus']
})
@Component({
  selector: 'empty-tortilla-rich-text',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['allowSpaces', 'ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'defaultValue', 'disabled', 'editorClass', 'editorId', 'emptyClass', 'emptyText', 'errorClass', 'errorLive', 'errorText', 'filterMode', 'helperClass', 'helperText', 'insertSpace', 'invalid', 'label', 'labelClass', 'listboxClass', 'live', 'locale', 'manualFilter', 'maxResults', 'mentionClass', 'name', 'optionClass', 'options', 'outerClass', 'placeholder', 'placeholderClass', 'popupPlacement', 'readonly', 'required', 'requiredMessage', 'sanitize', 'sanitizeOptions', 'searchDescription', 'statusTemplate', 'toolbarClass', 'toolbarLabel', 'triggers', 'value'],
  outputs: ['emptyTortillaRichTextInput', 'emptyTortillaRichTextChange', 'emptyTortillaRichTextSearch', 'emptyTortillaRichTextMention', 'emptyTortillaRichTextMentionClick', 'emptyTortillaRichTextFocus', 'emptyTortillaRichTextBlur'],
})
export class EmptyTortillaRichText {
  protected el: HTMLEmptyTortillaRichTextElement;
  @Output() emptyTortillaRichTextInput = new EventEmitter<EmptyTortillaRichTextCustomEvent<string>>();
  @Output() emptyTortillaRichTextChange = new EventEmitter<EmptyTortillaRichTextCustomEvent<string>>();
  @Output() emptyTortillaRichTextSearch = new EventEmitter<EmptyTortillaRichTextCustomEvent<IEmptyTortillaRichTextMentionQuery>>();
  @Output() emptyTortillaRichTextMention = new EventEmitter<EmptyTortillaRichTextCustomEvent<IEmptyTortillaRichTextMentionInsert>>();
  @Output() emptyTortillaRichTextMentionClick = new EventEmitter<EmptyTortillaRichTextCustomEvent<IEmptyTortillaRichTextRichTextMentionClick>>();
  @Output() emptyTortillaRichTextFocus = new EventEmitter<EmptyTortillaRichTextCustomEvent<FocusEvent>>();
  @Output() emptyTortillaRichTextBlur = new EventEmitter<EmptyTortillaRichTextCustomEvent<FocusEvent>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaRichTextCustomEvent } from '@empty-tortilla/core/components';
import type { MentionQuery as IEmptyTortillaRichTextMentionQuery } from '@empty-tortilla/core/components';
import type { MentionInsert as IEmptyTortillaRichTextMentionInsert } from '@empty-tortilla/core/components';
import type { RichTextMentionClick as IEmptyTortillaRichTextRichTextMentionClick } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaRichText extends Components.EmptyTortillaRichText {
  /**
   * Fires on every edit, with the HTML.
   */
  emptyTortillaRichTextInput: EventEmitter<EmptyTortillaRichTextCustomEvent<string>>;
  /**
   * Fires when the editor loses focus after edits, with the HTML. Cancelable:
`preventDefault()` puts back the HTML the editor had when it was focused.
   */
  emptyTortillaRichTextChange: EventEmitter<EmptyTortillaRichTextCustomEvent<string>>;
  /**
   * Fires whenever the active mention query changes — the hook for fetching matches.
   */
  emptyTortillaRichTextSearch: EventEmitter<EmptyTortillaRichTextCustomEvent<IEmptyTortillaRichTextMentionQuery>>;
  /**
   * Fires when a mention chip is inserted; `value` is the HTML after insertion.
   */
  emptyTortillaRichTextMention: EventEmitter<EmptyTortillaRichTextCustomEvent<IEmptyTortillaRichTextMentionInsert>>;
  /**
   * Fires when a mention chip is clicked (which also selects it and opens the list, so a
choice or typing replaces it), or when a selected chip is activated with Enter.
   */
  emptyTortillaRichTextMentionClick: EventEmitter<EmptyTortillaRichTextCustomEvent<IEmptyTortillaRichTextRichTextMentionClick>>;
  /**
   * Fires when the editor gains focus.
   */
  emptyTortillaRichTextFocus: EventEmitter<EmptyTortillaRichTextCustomEvent<FocusEvent>>;
  /**
   * Fires when the editor loses focus.
   */
  emptyTortillaRichTextBlur: EventEmitter<EmptyTortillaRichTextCustomEvent<FocusEvent>>;
}


