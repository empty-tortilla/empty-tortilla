/**
 * Centres an element inside its own scroll box — and nowhere else.
 *
 * `el.scrollIntoView({ block: 'center' })` centres the element in *every* scrollable ancestor,
 * the document included: a picker opening its panel scrolled the whole page so the selected
 * option sat mid-viewport, and the field the user had just tapped jumped away under the finger.
 * This walks up from the element to `boundary` (inclusive) and scrolls only the first box that
 * actually scrolls — overflow-y `auto`/`scroll` with content taller than the box, which may be
 * the list, its host or a wrapper, wherever the consumer's stylesheet put the scroll — and
 * stops there. No box that scrolls inside `boundary`: nothing moves.
 */
export function centerInScrollBox(el: Element, boundary: Element | null | undefined): void {
  if (!boundary || typeof getComputedStyle === 'undefined') return;
  let box: Element | null = el.parentElement;
  while (box) {
    const overflow = getComputedStyle(box).overflowY;
    if ((overflow === 'auto' || overflow === 'scroll') && box.scrollHeight > box.clientHeight) {
      break;
    }
    box = box === boundary ? null : box.parentElement;
  }
  if (!box) return;
  const boxRect = box.getBoundingClientRect();
  const rect = el.getBoundingClientRect();
  box.scrollTop += rect.top - boxRect.top - box.clientTop - (box.clientHeight - rect.height) / 2;
}
