// Hand-written (not generated): the output target's boolean accessor writes `checked`, and a
// toggle's state is `pressed`.
import { Directive, ElementRef, forwardRef } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';

import { ValueAccessor } from './value-accessor.js';

/** `ngModel` / `formControl` for the toggle: a boolean bound to `pressed`. */
@Directive({
  /* tslint:disable-next-line:directive-selector */
  selector: 'empty-tortilla-toggle',
  host: {
    '(emptyTortillaToggleChange)': 'handleChangeEvent($event.target?.["pressed"])',
  },
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => PressedValueAccessor),
      multi: true,
    },
  ],
})
export class PressedValueAccessor extends ValueAccessor {
  constructor(el: ElementRef) {
    super(el);
  }
  override writeValue(value: boolean | null | undefined) {
    this.el.nativeElement.pressed = this.lastValue = value == null ? false : value;
  }
}
