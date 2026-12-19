/**
 * The edit events of every library control a form reads a value from: each one's
 * `…Input` (while typing, dragging, turning) and `…Change` (the committed value).
 *
 * Every event carries its component's name, so there is no one name a form could listen for
 * to hear "a control was edited" — `empty-tortilla-form` listens for each of these instead.
 * The list is every form-associated control, plus the presets that submit through a composed
 * one (`autocomplete`, `password-input`); `control-edit-events.spec.ts` fails when a control
 * that takes a `name` declares an `…Input`/`…Change` event missing here.
 */
export const CONTROL_EDIT_EVENTS: readonly string[] = [
  'emptyTortillaAutocompleteInput',
  'emptyTortillaAutocompleteChange',
  'emptyTortillaCalendarChange',
  'emptyTortillaCascaderChange',
  'emptyTortillaChatComposerInput',
  'emptyTortillaChatComposerChange',
  'emptyTortillaCheckboxChange',
  'emptyTortillaCheckboxGroupChange',
  'emptyTortillaColorPickerInput',
  'emptyTortillaColorPickerChange',
  'emptyTortillaComboboxChange',
  'emptyTortillaDatePickerChange',
  'emptyTortillaDateTimePickerChange',
  'emptyTortillaEditableChange',
  'emptyTortillaFileUploadChange',
  'emptyTortillaImageCropperInput',
  'emptyTortillaImageCropperChange',
  'emptyTortillaInputMaskInput',
  'emptyTortillaInputMaskChange',
  'emptyTortillaInputOtpChange',
  'emptyTortillaKnobInput',
  'emptyTortillaKnobChange',
  'emptyTortillaListboxChange',
  'emptyTortillaMentionInput',
  'emptyTortillaMentionChange',
  'emptyTortillaNumberFieldInput',
  'emptyTortillaNumberFieldChange',
  'emptyTortillaPasswordInputInput',
  'emptyTortillaPasswordInputChange',
  'emptyTortillaRadioChange',
  'emptyTortillaRadioGroupChange',
  'emptyTortillaRatingChange',
  'emptyTortillaRichTextInput',
  'emptyTortillaRichTextChange',
  'emptyTortillaSelectChange',
  'emptyTortillaSignaturePadChange',
  'emptyTortillaSliderInput',
  'emptyTortillaSliderChange',
  'emptyTortillaSwitchChange',
  'emptyTortillaTagInputChange',
  'emptyTortillaTextFieldInput',
  'emptyTortillaTextFieldChange',
  'emptyTortillaTextareaInput',
  'emptyTortillaTextareaChange',
  'emptyTortillaTimePickerChange',
  'emptyTortillaToggleGroupChange',
  'emptyTortillaTransferChange',
];
