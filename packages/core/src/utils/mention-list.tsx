import { h, type FunctionalComponent } from '@stencil/core';
import type { Placement } from '@floating-ui/dom';
import type { ReferenceElement } from './floating';
import type { MentionOption } from './mention';
import { SR_ONLY_STYLE } from './visually-hidden';

/** The id `empty-tortilla-listbox` gives option `index` of the list with id `listboxId`. */
export function mentionOptionId(listboxId: string, index: number): string {
  return `${listboxId}-option-${index}`;
}

/**
 * The slot names a host forwards into the list for projected option rows — every option's,
 * not only the matching ones', so each forwarded slot exists from the moment its option does.
 */
export function mentionSlotNames(options: MentionOption[] | undefined): string[] {
  return Array.from(new Set((options ?? []).map((o) => o.slot).filter((s): s is string => !!s)));
}

/** Where the pointer last moved over each list (forgotten when it leaves). */
const lastPointer = new WeakMap<Element, { x: number; y: number }>();

/** Whether `e` moved the pointer: a `pointermove` at the point of the list's last one did not. */
function pointerMoved(e: PointerEvent): boolean {
  const list = e.currentTarget as Element | null;
  if (!list) return true;
  const last = lastPointer.get(list);
  lastPointer.set(list, { x: e.clientX, y: e.clientY });
  return !last || last.x !== e.clientX || last.y !== e.clientY;
}

/**
 * One option row's content: label and description, or the projected slot. The label part names
 * the row and the description describes it (`data-option-label` / `data-option-description`,
 * linked by the listbox): "Ada Lovelace", then "Mathematician", never "• Ada
 * LovelaceMathematician" run together with the list marker.
 */
const renderRow = (option: MentionOption | undefined) => {
  if (!option) return null;
  const label = option.label ?? option.value;
  if (option.slot) {
    // Projected markup does not reliably produce a usable accessible name (an avatar and a
    // status dot could announce as anything): the label is the name, the markup is for eyes.
    return [
      <span style={SR_ONLY_STYLE} data-option-label>
        {label}
      </span>,
      <span aria-hidden="true">
        <slot name={option.slot} />
      </span>,
    ];
  }
  return [
    <span data-part="option-label" data-option-label>
      {label}
    </span>,
    option.description && (
      <span data-part="option-description" data-option-description>
        {option.description}
      </span>
    ),
  ];
};

/**
 * The @mention popup: an `empty-tortilla-popover` in manual mode holding the composed
 * `empty-tortilla-listbox` in its data-driven, externally-focused mode (`managedFocus={false}`,
 * as `empty-tortilla-combobox` composes it), anchored to the caret (a virtual element) or to
 * the field.
 *
 * The caret stays in the text: the host keeps DOM focus and *points* at the active option with
 * `aria-activedescendant` (`mentionOptionId`), and drives the list through `activeIndex`. The
 * listbox renders the `<li role="option">`s, their ids and `data-state`, scrolls the active
 * option into view, and reports a click back; hover is taken from real pointer moves over the
 * rows. The press on the popup is cancelled, so the field never blurs and the pick happens on
 * the click — a press can still be abandoned by sliding off (WCAG 2.5.2).
 *
 * The active option — the one `aria-activedescendant` names — carries `aria-selected="true"`
 * and every other `"false"` (the listbox's `activeIsSelected`, as the APG listbox-popup examples
 * and combobox's list do; VoiceOver reads the active option by it). Its `data-state` stays
 * `active`: a mention list has no selection of its own (the value is let go after each pick),
 * so no option is ever `selected` for a stylesheet.
 *
 * The `listbox` part is a `<div>` around the composed listbox (its `<ul role="listbox">` one
 * level deeper) and the `empty` part, so a stylesheet styles one box whether options or the
 * empty text show. With nothing matching, the listbox itself is hidden — a listbox must own
 * options, not a message — and the empty text shows beside it; the host's live region
 * announces it.
 *
 * An option naming `slot` renders the host's light-DOM child carrying that `slot` inside its
 * row: the host forwards the slot into the listbox (`slots`), and the listbox projects it into
 * the `<li>`. Projection rather than a child component, because a listbox's options must be
 * its owned children.
 *
 * Shared by `empty-tortilla-mention` and `empty-tortilla-rich-text`.
 *
 * The panel is `position: fixed` (so no `overflow` on the way up can clip it) with a z-index:
 * a fixed panel without one is painted in DOM order among its stacking context's positioned
 * boxes, so anything positioned *after* the field — a composer's toolbar buttons, a footer —
 * would paint over the options. A stacking requirement, as for the data table's menus. The
 * popover flips to the other side of the caret when the preferred side has no room.
 */
export const MentionList: FunctionalComponent<{
  /** Id of the `<ul role="listbox">`; the host's `aria-controls` points at it. */
  id: string;
  open: boolean;
  /** What the popover positions against; unset while there is nothing to anchor to. */
  anchor?: ReferenceElement;
  /** `caret` or `field`, published on the list for a stylesheet. */
  anchored: 'caret' | 'field';
  /** Preferred side of the caret; flips when it has no room. Default `bottom-start`. */
  placement?: Placement;
  /** The matching options, in the order shown. */
  options: MentionOption[];
  activeIndex: number;
  /** Slot names to forward for projected rows (`mentionSlotNames` of every option). */
  slots?: string[];
  /** Id of the element naming the listbox (the host's visible label); wins over `label`. */
  labelledby?: string;
  /** Accessible name of the listbox when there is no visible label to point at. */
  label?: string;
  /** Shown in place of the options when nothing matches; the list closes without it. */
  emptyText?: string;
  listboxClass?: string;
  optionClass?: string;
  emptyClass?: string;
  /** An option was chosen with the pointer (on click; the press never takes focus). */
  onPick: (option: MentionOption) => void;
  /** The pointer moved onto an enabled option. */
  onHover: (index: number) => void;
  /** The composed popover's own open/close events, stopped so they never leave the host. */
  onPopoverEvent: (e: CustomEvent<void>) => void;
}> = ({
  id,
  open,
  anchor,
  anchored,
  placement,
  options,
  activeIndex,
  slots,
  labelledby,
  label,
  emptyText,
  listboxClass,
  optionClass,
  emptyClass,
  onPick,
  onHover,
  onPopoverEvent,
}) => (
  <empty-tortilla-popover
    openOn="manual"
    open={open}
    anchor={anchor}
    placement={placement ?? 'bottom-start'}
    offset={0}
    strategy="fixed"
    zIndex={10}
    closeOnOutsideClick={false}
    closeOnEscape={false}
    // The press would blur the field (and close the list) before the click could pick:
    // cancelling it keeps focus and the caret where they are, as combobox does.
    onMouseDown={(e: MouseEvent) => e.preventDefault()}
    onEmptyTortillaPopoverOpen={onPopoverEvent}
    onEmptyTortillaPopoverClose={onPopoverEvent}
  >
    <div
      data-part="listbox"
      data-anchor={anchored}
      class={listboxClass}
      hidden={!open}
      // Hover follows the pointer's own moves, not the listbox's mouseenter: the keys scroll the
      // active option into view, rows slide under a pointer resting on the list, and taking each
      // of those as a hover would move the active option off the keys' (and, re-scrolling
      // every time, never settle). WebKit even sends a `pointermove` when the rows slide, at
      // the point the pointer rests on: a move to where the last one was is not a move.
      onPointerMove={(e: PointerEvent) => {
        if (!pointerMoved(e)) return;
        const row = (e.target as Element | null)?.closest?.('[role="option"][data-index]');
        if (!row) return;
        const index = Number(row.getAttribute('data-index'));
        // Out of range, the row is from the longer list the listbox has not re-rendered yet.
        if (index === activeIndex || !(index >= 0 && index < options.length)) return;
        if (!options[index].disabled) onHover(index);
      }}
      onPointerLeave={(e: PointerEvent) => lastPointer.delete(e.currentTarget as Element)}
    >
      <empty-tortilla-listbox
        listboxId={id}
        managedFocus={false}
        hidden={options.length === 0}
        options={options.map((o) => ({
          value: o.value,
          label: o.label ?? o.value,
          disabled: o.disabled,
        }))}
        activeIndex={activeIndex}
        activeIsSelected
        renderOption={(_row: unknown, index: number) => renderRow(options[index])}
        ariaLabelledby={labelledby}
        ariaLabel={labelledby ? undefined : label}
        optionClass={optionClass}
        onEmptyTortillaListboxChange={(e: CustomEvent<string | string[]>) => {
          e.stopPropagation();
          // The listbox keeps what was clicked as its own value; a mention list has no
          // selection, so it is let go again before the next query renders it "selected".
          (e.currentTarget as HTMLElement & { value?: string }).value = undefined;
          const picked = typeof e.detail === 'string' ? e.detail : undefined;
          const option = options.find((o) => o.value === picked);
          if (option) onPick(option);
        }}
        // The listbox's own hover report (mouseenter) is not used: see `onPointerMove` above.
        onEmptyTortillaListboxActiveChange={(e: CustomEvent<{ index: number }>) =>
          e.stopPropagation()
        }
      >
        {(slots ?? []).map((name) => (
          <slot name={name} slot={name} />
        ))}
      </empty-tortilla-listbox>
      {/* Only while nothing matches: the part's presence is the "no results" signal. */}
      {options.length === 0 && emptyText && (
        <div data-part="empty" class={emptyClass}>
          {emptyText}
        </div>
      )}
    </div>
  </empty-tortilla-popover>
);
