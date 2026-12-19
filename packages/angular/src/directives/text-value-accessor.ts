import { Directive, ElementRef, forwardRef } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';

import { ValueAccessor } from './value-accessor';

@Directive({
  /* tslint:disable-next-line:directive-selector */
  selector: 'empty-tortilla-text-field, empty-tortilla-color-picker, empty-tortilla-textarea, empty-tortilla-password-input, empty-tortilla-editable, empty-tortilla-autocomplete, empty-tortilla-rich-text, empty-tortilla-signature-pad, empty-tortilla-date-picker, empty-tortilla-time-picker, empty-tortilla-date-time-picker, empty-tortilla-input-otp, empty-tortilla-input-mask, empty-tortilla-mention, empty-tortilla-chat-composer, empty-tortilla-calendar, empty-tortilla-tabs, empty-tortilla-navigation-menu, empty-tortilla-menubar',
  host: {
    '(emptyTortillaTextFieldChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaColorPickerChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaTextareaChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaPasswordInputChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaEditableChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaAutocompleteChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaRichTextChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaSignaturePadChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaDatePickerChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaTimePickerChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaDateTimePickerChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaInputOtpChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaInputMaskChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaMentionChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaChatComposerChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaCalendarChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaTabsChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaNavigationMenuChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaMenubarChange)': 'handleChangeEvent($event.target?.["value"])'
  },
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TextValueAccessor),
      multi: true
    }
  ]
})
export class TextValueAccessor extends ValueAccessor {
  constructor(el: ElementRef) {
    super(el);
  }
}
