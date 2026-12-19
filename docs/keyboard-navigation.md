# Keyboard navigation rules

These rules define expected keyboard behavior for interactive components. They are grounded in ARIA authoring practices and user muscle memory — deviate only when a pattern is explicitly established.

## Core model

| Component type                    | Tab behavior                                                  | Arrow key behavior                                                                                  |
| --------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Radio group                       | Enter the group once (focus lands on selected item, or first) | Move between options (and select as you move)                                                       |
| Checkbox group (standard)         | Move to each checkbox individually                            | No effect                                                                                           |
| Checkbox group (composite)        | Enter the group once                                          | Move between checkboxes                                                                             |
| Toggle group — single selection   | Enter the group once (focus lands on selected item, or first) | Move between options (and select as you move); with `deselectable`, only move (Space/Enter toggles) |
| Toggle group — multiple selection | Enter the group once                                          | Move between toggles (Space/Enter to activate)                                                      |
| Breadcrumb                        | Move through each link                                        | No effect                                                                                           |
| Menu, tablist, toolbar            | Enter/exit the group                                          | Navigate inside                                                                                     |

Use the composite checkbox pattern only when explicitly implementing a roving `tabindex` widget. The standard pattern is the default.

## Rule of thumb

Ask: **"Is this a single logical control with multiple options?"**

- **Yes** → Tab enters/exits the group, arrows navigate inside (radio group, toggle group, tablist)
- **No** (independent items) → Tab moves through each item (checkboxes, breadcrumbs, links)

## Space / Enter inside groups

- **Space** — activates the focused option (toggle, checkbox)
- **Enter** — activates or confirms (button-like items)
- **Escape** — exits the group and returns focus to the trigger (menus, dialogs)

## One Escape closes one layer

Layers nest: a popover in a dialog, a floating panel opened from a dialog, a confirm inside a
floating panel, a tour over a dialog. Each Escape closes only the top-most of them. Every open
layer (a popover and everything composing one, a modal or non-modal dialog, a focus trap, a
tour) puts itself on one shared stack in `packages/core/src/utils/escape.ts`
(`openEscapeLayer`) and acts on Escape only when the stack names it the top one (`isTop(e)`):
the layer opened last, except that a modal layer blocks every layer beneath it that it does not
contain, and that a layer inside the one opened last goes first. A popover closes at once and
calls `preventDefault`. The focus trap, the dialog and the tour wait until the key's dispatch
has finished (`afterEscapeDispatch`), so a control inside them that is not a layer of its own (a
date grid, a mention list) can still take the key with `preventDefault`; the first of them to
close claims the key, and the others find it claimed.

## Modifiers and IME composition

A keyboard handler asks two questions first, through `utils/keys.ts` (in the same folder, as
are the other `utils/…` files named below). The text inputs
(combobox, autocomplete, tag-input, mention, rich-text, editable, chat-composer, command-palette,
number-field, input-otp, input-mask, color-picker, the typeable date and time triggers and the
date/time segments) ask the first. The second is asked by combobox, tag-input, mention,
rich-text, command-palette, listbox, menu, menubar, navigation-menu, stepper, resizable (Shift
is its 10% step), tabs, toolbar, toggle-group, tree, timeline, reorder, calendar, data-table,
scheduler, carousel, tour, number-field, input-otp, the date/time segments, the typeahead, and
the range controls — slider and knob (through `rangeKeyMove` in `utils/range-value.ts`), the
colour picker's area and the image cropper (which owns Ctrl/⌘ for resizing and leaves Alt). The
slider's focus is a native `<input type="range">`, so a modified key it does not handle gets that
input's own default: Chromium still steps it (and keeps Alt+ArrowLeft from the browser), Firefox
leaves it to the browser. Knob, colour area and cropper are not native inputs, so the browser gets
those keys.

- **Is an IME composing?** (`isComposing(e)`) While a Japanese, Chinese or Korean IME composes,
  Enter accepts a candidate, the arrows walk the candidates and Escape dismisses them. A text
  input's handler returns before it reads the key, so the Enter that confirms a word never
  commits, picks or submits.
- **Is a modifier held that this binding does not own?** (`hasModifier(e, allowed)`) Alt+ArrowLeft
  is Back on Windows and Linux, Cmd+Arrow moves the caret on macOS, Ctrl+P prints. Bindings act
  on the bare key, plus only the modifiers their pattern defines — Shift for a range or a large
  step, Ctrl+Shift+Home/End in a multi-select list, Alt+ArrowDown to open a combobox, Ctrl/Cmd to
  move a reorder item to another list. Everything else is left uncancelled.

Typeahead in `tree`, `listbox` and `menu` is `utils/typeahead.ts`: the same letter again cycles
through the items starting with it; a longer query keeps the item that already matches.
`pnpm audit:composition` fails on a hand-written composition check, a typeahead buffer of its
own, or an Enter handler in a text-input component with no `isComposing` guard.

## Data table

`data-table` keeps every action on a real control. A sortable column's header holds a
`<button data-part="sort-button">` (Enter/Space; `aria-sort` stays on the `<th>`). A resize grip is
a `role="separator"` in the Tab order: the inline arrows resize by a step (Shift for a larger one,
mirrored under RTL), Home/End go to the column's minimum/maximum. A reorder handle moves its column
with the inline arrows and opens its menu with ArrowDown. With `selectionMode` the table is a
`grid` whose rows are one Tab stop (ArrowUp/ArrowDown/Home/End, Space to select); the arrows
stop at the first and the last row, as the APG grid's do, rather than wrapping. Under
`virtualize` Home/End reach the ends of the whole set, not of the rendered window.

## Why this matters

- Tab-only navigation in grouped controls forces users to press Tab repeatedly — slow and frustrating.
- Arrow-only navigation can trap users or leave them unable to exit the group.
- The Tab-in / arrows-inside combination is what assistive technologies expect and what users rely on through muscle memory.

## Common mistakes to avoid

- Don't invent custom keyboard behavior that doesn't match an established ARIA pattern.
- Don't use arrow keys on breadcrumbs or plain link lists — they are not composite widgets.
- Don't implement the composite checkbox pattern unless the component is explicitly documented as one.
