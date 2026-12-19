/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaTagInput } from '@empty-tortilla/core/components/empty-tortilla-tag-input.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaTagInput,
  inputs: ['addOnBlur', 'addOnPaste', 'addOnTab', 'allowDuplicates', 'ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'defaultValue', 'delimiter', 'disabled', 'duplicateTagText', 'editTagLabel', 'editable', 'editableTagHintText', 'errorClass', 'errorLive', 'errorText', 'helperClass', 'helperText', 'inputClass', 'inputHintText', 'inputId', 'invalid', 'invalidTagText', 'label', 'labelClass', 'live', 'locale', 'maxTags', 'maxTagsText', 'name', 'outerClass', 'placeholder', 'readonly', 'removeTagLabel', 'required', 'requiredMessage', 'tagAddedText', 'tagClass', 'tagEditInputClass', 'tagHintText', 'tagRemoveClass', 'tagRemovedText', 'tagsLabel', 'tagsSummaryText', 'tagsWrapperClass', 'validate', 'value'],
  methods: ['addTag', 'removeTag', 'clearTags', 'getTags', 'setFocus']
})
@Component({
  selector: 'empty-tortilla-tag-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['addOnBlur', 'addOnPaste', 'addOnTab', 'allowDuplicates', 'ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'defaultValue', 'delimiter', 'disabled', 'duplicateTagText', 'editTagLabel', 'editable', 'editableTagHintText', 'errorClass', 'errorLive', 'errorText', 'helperClass', 'helperText', 'inputClass', 'inputHintText', 'inputId', 'invalid', 'invalidTagText', 'label', 'labelClass', 'live', 'locale', 'maxTags', 'maxTagsText', 'name', 'outerClass', 'placeholder', 'readonly', 'removeTagLabel', 'required', 'requiredMessage', 'tagAddedText', 'tagClass', 'tagEditInputClass', 'tagHintText', 'tagRemoveClass', 'tagRemovedText', 'tagsLabel', 'tagsSummaryText', 'tagsWrapperClass', 'validate', 'value'],
  outputs: ['emptyTortillaTagInputChange', 'emptyTortillaTagInputAdd', 'emptyTortillaTagInputRemove', 'emptyTortillaTagInputReject', 'emptyTortillaTagInputEdit', 'emptyTortillaTagInputSubmit', 'emptyTortillaTagInputFocus', 'emptyTortillaTagInputBlur'],
})
export class EmptyTortillaTagInput {
  protected el: HTMLEmptyTortillaTagInputElement;
  @Output() emptyTortillaTagInputChange = new EventEmitter<EmptyTortillaTagInputCustomEvent<string[]>>();
  @Output() emptyTortillaTagInputAdd = new EventEmitter<EmptyTortillaTagInputCustomEvent<string>>();
  @Output() emptyTortillaTagInputRemove = new EventEmitter<EmptyTortillaTagInputCustomEvent<string>>();
  @Output() emptyTortillaTagInputReject = new EventEmitter<EmptyTortillaTagInputCustomEvent<IEmptyTortillaTagInputTagRejectDetail>>();
  @Output() emptyTortillaTagInputEdit = new EventEmitter<EmptyTortillaTagInputCustomEvent<IEmptyTortillaTagInputTagEditDetail>>();
  @Output() emptyTortillaTagInputSubmit = new EventEmitter<EmptyTortillaTagInputCustomEvent<string[]>>();
  @Output() emptyTortillaTagInputFocus = new EventEmitter<EmptyTortillaTagInputCustomEvent<FocusEvent>>();
  @Output() emptyTortillaTagInputBlur = new EventEmitter<EmptyTortillaTagInputCustomEvent<FocusEvent>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaTagInputCustomEvent } from '@empty-tortilla/core/components';
import type { TagRejectDetail as IEmptyTortillaTagInputTagRejectDetail } from '@empty-tortilla/core/components';
import type { TagEditDetail as IEmptyTortillaTagInputTagEditDetail } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaTagInput extends Components.EmptyTortillaTagInput {
  /**
   * Fires when the user adds, removes or edits a tag, with the new list. Cancelable:
`preventDefault()` puts the previous tags back. Also fires once after a form reset that
changed the tags.
   */
  emptyTortillaTagInputChange: EventEmitter<EmptyTortillaTagInputCustomEvent<string[]>>;
  /**
   * Fires after the user added a tag (and Change was not prevented), with the tag.
   */
  emptyTortillaTagInputAdd: EventEmitter<EmptyTortillaTagInputCustomEvent<string>>;
  /**
   * Fires after the user removed a tag (and Change was not prevented), with the tag.
   */
  emptyTortillaTagInputRemove: EventEmitter<EmptyTortillaTagInputCustomEvent<string>>;
  /**
   * Fires when a tag is refused — a duplicate, refused by `validate`, or past `maxTags`.
   */
  emptyTortillaTagInputReject: EventEmitter<EmptyTortillaTagInputCustomEvent<IEmptyTortillaTagInputTagRejectDetail>>;
  /**
   * Fires after the user committed an edited tag with new text.
   */
  emptyTortillaTagInputEdit: EventEmitter<EmptyTortillaTagInputCustomEvent<IEmptyTortillaTagInputTagEditDetail>>;
  /**
   * Fires on Enter in an empty input, with the tags. The form is then submitted, unless this
event is prevented.
   */
  emptyTortillaTagInputSubmit: EventEmitter<EmptyTortillaTagInputCustomEvent<string[]>>;
  /**
   * Fires when the input gains focus.
   */
  emptyTortillaTagInputFocus: EventEmitter<EmptyTortillaTagInputCustomEvent<FocusEvent>>;
  /**
   * Fires when the input loses focus.
   */
  emptyTortillaTagInputBlur: EventEmitter<EmptyTortillaTagInputCustomEvent<FocusEvent>>;
}


