import { h, type FunctionalComponent } from '@stencil/core';
import { hasSlotContent } from './slots';
import type { TypeableTrigger } from './typeable-trigger';
import { NO_FORM } from './form-control';
import { ChevronDownIcon } from './icons';

/**
 * The markup of a typeable picker trigger — what `date-picker` and `time-picker` each wrote
 * out in full: the `input-wrapper` slotted into the composed popover's `trigger` slot, holding
 * either the `role="combobox"` text input, or (`inputMode="segmented"`) the owner's segment
 * groups, each followed by the `open-button` that holds the `icon`. The gestures are
 * `createTypeableTrigger`'s (utils/typeable-trigger); this draws the elements they bind to,
 * with the same `data-part` names and class props in both pickers.
 *
 * The input is `role="combobox"` (not the default textbox role): that is what allows
 * `aria-expanded` on it — the WAI-ARIA APG "Date Picker Combobox" (a typeable trigger that
 * opens a dialog, not a listbox): `aria-haspopup="dialog"` + `aria-expanded` +
 * `aria-controls`, no `aria-activedescendant`/`aria-autocomplete`, since no listbox is
 * involved.
 *
 * ## The open button
 * Both modes end in a real `<button>` named after the panel. In text mode it is the APG
 * example's "Choose Date" button: `tabindex="-1"`, so the field stays one Tab stop (the input
 * opens the panel itself: a click, Enter, ArrowDown), and a pointer or a screen reader's own
 * cursor still reaches it. It is there because a click on the input is not a way in for
 * everyone: a touch screen reader's activation of an edit field focuses it and brings up the
 * keyboard, and the browser sends the page no click (TalkBack with Chrome), so without a
 * button the panel could not be opened by touch at all. Activating it opens the panel with
 * focus moving in, as Enter on the input does. In segmented mode there is no input to open
 * from, and the button is a Tab stop.
 *
 * The button holds the `icon` part, and the part the `icon` slot. With nothing slotted the
 * part draws the library's chevron (the glyph `combobox`'s open button draws), so the button
 * is never an empty box; a slotted calendar or clock takes its place.
 */
export interface TypeableTriggerShellProps {
  trigger: TypeableTrigger;
  /** Segments (the children are the segment groups) instead of the input. */
  segmented: boolean;
  /** The `data-state` the owner publishes. */
  state: string;
  open: boolean;
  /** The popover panel's id: `aria-controls` while it is open. */
  panelId: string;
  disabled: boolean;
  readonly?: boolean;
  required?: boolean;
  invalid?: boolean;
  /** The text input's id — the field's label points at it. */
  triggerId: string;
  /** What the text input shows. */
  text: string;
  placeholder?: string;
  describedBy?: string;
  /** The text input's name when it has no visible label (the owner's `ariaLabel`). */
  ariaLabel?: string | null;
  /** Ids naming the text input instead (the owner's `ariaLabelledby`, or a `<label for>`). */
  ariaLabelledby?: string;
  inputRef: (el: HTMLInputElement | undefined) => void;
  /** The open button's name: the panel's own full name. */
  dialogName: string;
  /** Whether the `icon` slot is filled: the open button draws a chevron when it is not. */
  hasIcon: boolean;
  inputWrapperClass?: string;
  triggerClass?: string;
  iconClass?: string;
  openButtonClass?: string;
}

/**
 * The button that opens (or closes) the panel, holding the `icon` slot. `inTabOrder` is the
 * segmented field's; the text field's button is reached by pointer or reading cursor only.
 */
const OpenButton: FunctionalComponent<{ p: TypeableTriggerShellProps; inTabOrder: boolean }> = ({
  p,
  inTabOrder,
}) => (
  <button
    type="button"
    data-part="open-button"
    data-state={p.state}
    class={p.openButtonClass}
    aria-label={p.dialogName}
    aria-haspopup="dialog"
    aria-expanded={p.open ? 'true' : 'false'}
    aria-controls={p.open ? p.panelId : undefined}
    disabled={p.disabled}
    tabIndex={inTabOrder ? undefined : -1}
    onClick={p.trigger.toggle}
  >
    <span data-part="icon" class={p.iconClass}>
      <slot name="icon" />
      {!p.hasIcon && <ChevronDownIcon part="" open={p.open} size="1em" />}
    </span>
  </button>
);

export const TypeableTriggerShell: FunctionalComponent<TypeableTriggerShellProps> = (
  p,
  children,
) => (
  <div slot="trigger" data-part="input-wrapper" data-state={p.state} class={p.inputWrapperClass}>
    {p.segmented ? (
      [...children, <OpenButton p={p} inTabOrder={true} />]
    ) : (
      <div data-part="text-input" style={{ display: 'contents' }}>
        <input
          data-part="trigger"
          data-state={p.state}
          class={p.triggerClass}
          id={p.triggerId}
          type="text"
          // No form owner: the picker's host submits, resets and validates (utils/form-control).
          form={NO_FORM}
          autoComplete="off"
          value={p.text}
          ref={(el) => p.inputRef(el as HTMLInputElement | undefined)}
          placeholder={p.placeholder}
          disabled={p.disabled}
          readOnly={p.readonly}
          role="combobox"
          aria-haspopup="dialog"
          aria-expanded={p.open ? 'true' : 'false'}
          aria-controls={p.open ? p.panelId : undefined}
          aria-label={p.ariaLabel ?? undefined}
          aria-labelledby={p.ariaLabelledby}
          aria-describedby={p.describedBy}
          aria-readonly={p.readonly ? 'true' : undefined}
          aria-required={p.required ? 'true' : undefined}
          aria-invalid={p.invalid ? 'true' : undefined}
          onFocus={p.trigger.handleFocus}
          onClick={p.trigger.handleClick}
          onInput={p.trigger.handleInput}
          onBlur={p.trigger.handleBlur}
          onKeyDown={p.trigger.handleKeyDown}
        />
        <OpenButton p={p} inTabOrder={false} />
      </div>
    )}
  </div>
);

/**
 * The id of the segmented field's span label, or `undefined` (text mode, or no label). A
 * group is not labelable, so in segmented mode the composed field's `for` label is hidden
 * and a span label with this id names the segment group by reference. The `label` slot names
 * it as well as the `label` prop does.
 */
export function segmentedLabelId(
  host: HTMLElement,
  id: string | undefined,
  segmented: boolean,
  label: string | undefined,
): string | undefined {
  return segmented && (!!label || hasSlotContent(host, 'label')) ? `${id}-label` : undefined;
}

export interface TypeableTriggerLabelProps {
  host: HTMLElement;
  segmented: boolean;
  /** From `segmentedLabelId`. */
  labelId: string | undefined;
  label?: string;
  required?: boolean;
  state: string;
  labelClass?: string;
}

/**
 * The picker's label, a child of its composed `empty-tortilla-field`. Text mode: the `label`
 * slot, forwarded to the field's own `<label for>`. Segmented: a span label carrying
 * `labelId` (the field's label is hidden — see `segmentedLabelId`) that holds the `label`
 * slot, and whose click focuses the first enabled segment, as a `<label>` click focuses its
 * input.
 */
export const TypeableTriggerLabel: FunctionalComponent<TypeableTriggerLabelProps> = (p) => {
  if (!p.segmented) return <slot name="label" slot="label" />;
  if (!p.labelId) return null;
  return (
    <empty-tortilla-label
      as="span"
      labelId={p.labelId}
      label={p.label}
      required={p.required}
      state={p.state}
      outerClass={p.labelClass}
      onClick={() =>
        p.host.querySelector<HTMLElement>('[data-part="segment"]:not([aria-disabled])')?.focus()
      }
    >
      <slot name="label" slot="label" />
    </empty-tortilla-label>
  );
};
