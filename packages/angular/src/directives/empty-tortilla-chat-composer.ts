/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaChatComposer } from '@empty-tortilla/core/components/empty-tortilla-chat-composer.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaChatComposer,
  inputs: ['accept', 'allowEmpty', 'ariaLabel', 'ariaLabelledby', 'attachButtonClass', 'attachLabel', 'attachmentLive', 'attachments', 'attachmentsClass', 'attachmentsName', 'busy', 'busyLabel', 'chipClass', 'clearOnSubmit', 'countClass', 'countLabel', 'defaultValue', 'disabled', 'editorClass', 'errorLive', 'errorText', 'fieldClass', 'footerClass', 'formatButtonClass', 'formatLabels', 'helperText', 'hideSendLabel', 'invalid', 'label', 'limitLive', 'linkButtonClass', 'linkInputClass', 'linkLabels', 'linkLive', 'linkPanelClass', 'locale', 'maxFiles', 'maxRows', 'maxSize', 'maxlength', 'mentionClass', 'mentionEmptyText', 'mentionListboxClass', 'mentionLive', 'mentionOptionClass', 'mentionOptions', 'mentionPlacement', 'mentionStatusTemplate', 'mentionTriggers', 'minRows', 'multiple', 'name', 'outerClass', 'overLimitLabel', 'placeholder', 'readonly', 'removeFileLabel', 'required', 'requiredMessage', 'richText', 'richToolbar', 'sanitize', 'sanitizeOptions', 'sendClass', 'sendLabel', 'sendLive', 'showCount', 'submitForm', 'submitOnEnter', 'textareaClass', 'toolbarClass', 'toolbarLabel', 'value'],
  methods: ['submit', 'clear', 'setFocus', 'getFiles', 'applyFormat', 'insertText', 'startMention']
})
@Component({
  selector: 'empty-tortilla-chat-composer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['accept', 'allowEmpty', 'ariaLabel', 'ariaLabelledby', 'attachButtonClass', 'attachLabel', 'attachmentLive', 'attachments', 'attachmentsClass', 'attachmentsName', 'busy', 'busyLabel', 'chipClass', 'clearOnSubmit', 'countClass', 'countLabel', 'defaultValue', 'disabled', 'editorClass', 'errorLive', 'errorText', 'fieldClass', 'footerClass', 'formatButtonClass', 'formatLabels', 'helperText', 'hideSendLabel', 'invalid', 'label', 'limitLive', 'linkButtonClass', 'linkInputClass', 'linkLabels', 'linkLive', 'linkPanelClass', 'locale', 'maxFiles', 'maxRows', 'maxSize', 'maxlength', 'mentionClass', 'mentionEmptyText', 'mentionListboxClass', 'mentionLive', 'mentionOptionClass', 'mentionOptions', 'mentionPlacement', 'mentionStatusTemplate', 'mentionTriggers', 'minRows', 'multiple', 'name', 'outerClass', 'overLimitLabel', 'placeholder', 'readonly', 'removeFileLabel', 'required', 'requiredMessage', 'richText', 'richToolbar', 'sanitize', 'sanitizeOptions', 'sendClass', 'sendLabel', 'sendLive', 'showCount', 'submitForm', 'submitOnEnter', 'textareaClass', 'toolbarClass', 'toolbarLabel', 'value'],
  outputs: ['emptyTortillaChatComposerInput', 'emptyTortillaChatComposerChange', 'emptyTortillaChatComposerSubmit', 'emptyTortillaChatComposerAttach'],
})
export class EmptyTortillaChatComposer {
  protected el: HTMLEmptyTortillaChatComposerElement;
  @Output() emptyTortillaChatComposerInput = new EventEmitter<EmptyTortillaChatComposerCustomEvent<string>>();
  @Output() emptyTortillaChatComposerChange = new EventEmitter<EmptyTortillaChatComposerCustomEvent<string>>();
  @Output() emptyTortillaChatComposerSubmit = new EventEmitter<EmptyTortillaChatComposerCustomEvent<IEmptyTortillaChatComposerChatComposerSubmit>>();
  @Output() emptyTortillaChatComposerAttach = new EventEmitter<EmptyTortillaChatComposerCustomEvent<{ files: File[] }>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaChatComposerCustomEvent } from '@empty-tortilla/core/components';
import type { ChatComposerSubmit as IEmptyTortillaChatComposerChatComposerSubmit } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaChatComposer extends Components.EmptyTortillaChatComposer {
  /**
   * Fires on every edit with the current value (text, or HTML in rich mode).
   */
  emptyTortillaChatComposerInput: EventEmitter<EmptyTortillaChatComposerCustomEvent<string>>;
  /**
   * Fires when the box loses focus after an edit, with the value. Cancelable:
`preventDefault()` puts back the value the box had when it was focused.
   */
  emptyTortillaChatComposerChange: EventEmitter<EmptyTortillaChatComposerCustomEvent<string>>;
  /**
   * Fires on send (Enter, the button, `submit()`); cancelable — `preventDefault()` keeps the
draft. `html` is set in rich mode only, and is the sanitised markup.
   */
  emptyTortillaChatComposerSubmit: EventEmitter<EmptyTortillaChatComposerCustomEvent<IEmptyTortillaChatComposerChatComposerSubmit>>;
  /**
   * Fires when the attachment list changes.
   */
  emptyTortillaChatComposerAttach: EventEmitter<EmptyTortillaChatComposerCustomEvent<{ files: File[] }>>;
}


