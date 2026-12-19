/**
 * The invisible name of a group control that renders `empty-tortilla-fieldset` (checkbox-group,
 * radio-group). The `<fieldset>` is the element with the role (`group`, `radiogroup`), and
 * `empty-tortilla-fieldset` names it only from its legend, so the group's `ariaLabel` /
 * `ariaLabelledby` are written onto it here, after each render of the group.
 *
 * `ariaLabelledby` replaces the legend's id; `ariaLabel` names a group without a legend. What
 * this writes is marked `data-group-name`, so clearing a prop only removes (or, for
 * `aria-labelledby`, gives back to the legend) what was written here.
 */
export function nameInnerGroup(
  host: HTMLElement,
  ariaLabel: string | null | undefined,
  ariaLabelledby: string | null | undefined,
): void {
  const fieldset = host.querySelector<HTMLFieldSetElement>('fieldset');
  if (!fieldset) return;
  const owned = (fieldset.getAttribute('data-group-name') ?? '').split(' ').filter(Boolean);
  const next: string[] = [];

  if (ariaLabel) {
    if (fieldset.getAttribute('aria-label') !== ariaLabel)
      fieldset.setAttribute('aria-label', ariaLabel);
    next.push('label');
  } else if (owned.includes('label')) {
    fieldset.removeAttribute('aria-label');
  }

  if (ariaLabelledby) {
    if (fieldset.getAttribute('aria-labelledby') !== ariaLabelledby)
      fieldset.setAttribute('aria-labelledby', ariaLabelledby);
    next.push('labelledby');
  } else if (owned.includes('labelledby')) {
    // Back to the legend, when it has text (what empty-tortilla-fieldset renders).
    const legend = fieldset.querySelector('legend');
    if (legend?.id && legend.textContent?.trim())
      fieldset.setAttribute('aria-labelledby', legend.id);
    else fieldset.removeAttribute('aria-labelledby');
  }

  if (next.length) fieldset.setAttribute('data-group-name', next.join(' '));
  else fieldset.removeAttribute('data-group-name');
}
