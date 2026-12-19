import { h, type FunctionalComponent } from '@stencil/core';

/**
 * The glyphs this library draws itself. Each is decoration (`aria-hidden`): the control that
 * shows one carries the accessible name.
 */

/**
 * The chevron every trigger in this library draws — `select`'s custom trigger and `cascader`'s
 * share one path rather than each carrying a copy. Purely decorative (`aria-hidden`); the
 * trigger's own text and `aria-expanded` carry the meaning. It carries `data-state="open"` or
 * `"closed"`, the vocabulary every other disclosure part uses, and while open also
 * `data-open="true"` (kept for existing stylesheets); turning it over is the consumer's styling
 * (`[data-part="chevron"][data-state="open"] { rotate: 180deg }`, or Tailwind
 * `data-[state=open]:rotate-180`).
 * It used to rotate itself with an inline `transform`, which no stylesheet could override and
 * which stacked with a consumer's own rotation into a full turn (2026-11-15). `size` sets the
 * `width`/`height` attributes (`1em` for an icon-only button, so an unstyled one shows a glyph the
 * size of its text rather than the box an SVG with no dimensions fills); a stylesheet still
 * overrides them. `part=""` draws it as plain content of another part (a picker's `icon`).
 */
export const ChevronDownIcon: FunctionalComponent<{
  open?: boolean;
  class?: string;
  part?: string;
  size?: string;
}> = ({ open, class: className, part = 'chevron', size }) => (
  <svg
    data-part={part || undefined}
    data-state={open ? 'open' : 'closed'}
    data-open={open ? 'true' : undefined}
    class={className}
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 20 20"
    width={size}
    height={size}
    fill="currentColor"
    aria-hidden="true"
  >
    <path
      fill-rule="evenodd"
      d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
      clip-rule="evenodd"
    />
  </svg>
);

/**
 * The close/clear/remove glyph — U+2715, the multiplication X — on `chip`, `alert`, `dialog`,
 * `combobox`'s clear button, `command-palette`'s clear button and `file-upload`'s remove
 * button. Six sites carried it as a bare character, and one of them a different character;
 * one glyph now, and the slot that replaces it (`close-icon`, `remove-icon`) stays a slot.
 */
export const CloseIcon: FunctionalComponent<{ part?: string; class?: string }> = ({
  part,
  class: className,
}) => (
  <span data-part={part} class={className} aria-hidden="true">
    {'\u2715'}
  </span>
);

/**
 * The grip glyph on a drag handle — six dots, the shape every OS uses for "you can drag this".
 * `reorder-item` draws it; a consumer who wants another one slots it in over the top.
 */
export const GripIcon: FunctionalComponent<{ part?: string; class?: string }> = ({
  part = 'grip',
  class: className,
}) => (
  <svg
    data-part={part}
    class={className}
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 20 20"
    // 1em, so an unstyled handle shows a glyph the size of its text rather than the 300×150
    // an SVG with no dimensions defaults to; a stylesheet still sets width/height freely.
    width="1em"
    height="1em"
    fill="currentColor"
    aria-hidden="true"
  >
    <circle cx="7" cy="5" r="1.5" />
    <circle cx="13" cy="5" r="1.5" />
    <circle cx="7" cy="10" r="1.5" />
    <circle cx="13" cy="10" r="1.5" />
    <circle cx="7" cy="15" r="1.5" />
    <circle cx="13" cy="15" r="1.5" />
  </svg>
);
