/**
 * The clip-rect recipe for text that exists only to be read aloud.
 *
 * Inline rather than a class on purpose: a live region, a hidden label or a status announcement
 * cannot depend on the consumer having shipped an `.sr-only` rule, and `display: none` or
 * `visibility: hidden` would remove the text from the accessibility tree — the one thing it is
 * for. Fifteen components carried their own copy of this object, in two slightly different
 * variants; this is the complete one.
 */
export const SR_ONLY_STYLE: Record<string, string> = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  padding: '0',
  margin: '-1px',
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap',
  border: '0',
};

/**
 * How a node handed to a composed component's slot is kept from being drawn when it may join
 * after that component's first render: an inline `display: none`, never the `hidden`
 * attribute. The runtime that places slotted nodes writes `hidden` itself each time it moves
 * one: back to what the node had when the component first rendered, or off for a node that
 * came later. It does so over whatever the owner's render asked for, and nothing puts it back:
 * a "Required" text meant only for `aria-describedby` was drawn once `required` was set after
 * load, and a count switched on late showed under its threshold. An inline style is left
 * alone, and holds against a consumer's own `display` rule on the part as well. Text that is
 * not displayed still describes the element that points at it.
 */
export const NOT_DRAWN_STYLE: Record<string, string> = { display: 'none' };
