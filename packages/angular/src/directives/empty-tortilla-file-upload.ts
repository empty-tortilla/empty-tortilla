/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaFileUpload } from '@empty-tortilla/core/components/empty-tortilla-file-upload.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaFileUpload,
  inputs: ['accept', 'ariaLabel', 'ariaLabelledby', 'defaultValue', 'disabled', 'dropTarget', 'dropZoneEnterText', 'dropZoneLeaveText', 'dropzoneClass', 'dropzoneLabel', 'errorClass', 'errorLive', 'errorText', 'fileChipClass', 'fileListClass', 'fileRejectedText', 'fileRemoveClass', 'fileRemovedText', 'fileStateLabels', 'fileStateText', 'fileStatusClass', 'filesAddedText', 'filesChosenText', 'helperClass', 'helperText', 'invalid', 'label', 'labelClass', 'live', 'locale', 'maxFiles', 'maxSize', 'multiple', 'name', 'noFilesText', 'outerClass', 'readonly', 'rejectCountText', 'rejectSizeText', 'rejectTypeText', 'removeFileLabel', 'required', 'requiredLabel', 'requiredMessage', 'showDropzone', 'showStatus', 'sizeFormat', 'statusClass', 'value'],
  methods: ['clearFiles', 'openPicker', 'addFiles', 'setFileState', 'getFiles']
})
@Component({
  selector: 'empty-tortilla-file-upload',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['accept', 'ariaLabel', 'ariaLabelledby', 'defaultValue', 'disabled', 'dropTarget', 'dropZoneEnterText', 'dropZoneLeaveText', 'dropzoneClass', 'dropzoneLabel', 'errorClass', 'errorLive', 'errorText', 'fileChipClass', 'fileListClass', 'fileRejectedText', 'fileRemoveClass', 'fileRemovedText', 'fileStateLabels', 'fileStateText', 'fileStatusClass', 'filesAddedText', 'filesChosenText', 'helperClass', 'helperText', 'invalid', 'label', 'labelClass', 'live', 'locale', 'maxFiles', 'maxSize', 'multiple', 'name', 'noFilesText', 'outerClass', 'readonly', 'rejectCountText', 'rejectSizeText', 'rejectTypeText', 'removeFileLabel', 'required', 'requiredLabel', 'requiredMessage', 'showDropzone', 'showStatus', 'sizeFormat', 'statusClass', 'value'],
  outputs: ['emptyTortillaFileUploadChange', 'emptyTortillaFileUploadReject'],
})
export class EmptyTortillaFileUpload {
  protected el: HTMLEmptyTortillaFileUploadElement;
  @Output() emptyTortillaFileUploadChange = new EventEmitter<EmptyTortillaFileUploadCustomEvent<File[]>>();
  @Output() emptyTortillaFileUploadReject = new EventEmitter<EmptyTortillaFileUploadCustomEvent<IEmptyTortillaFileUploadFileUploadRejection[]>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaFileUploadCustomEvent } from '@empty-tortilla/core/components';
import type { FileUploadRejection as IEmptyTortillaFileUploadFileUploadRejection } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaFileUpload extends Components.EmptyTortillaFileUpload {
  /**
   * Fires when the user changes the accepted file list (a pick, a drop, `addFiles()`, a
removal), with the new `File[]`. Cancelable: `preventDefault()` puts the previous list back.
   */
  emptyTortillaFileUploadChange: EventEmitter<EmptyTortillaFileUploadCustomEvent<File[]>>;
  /**
   * Fires when files are rejected by `accept`, `maxSize`, or `maxFiles` constraints.
   */
  emptyTortillaFileUploadReject: EventEmitter<EmptyTortillaFileUploadCustomEvent<IEmptyTortillaFileUploadFileUploadRejection[]>>;
}


