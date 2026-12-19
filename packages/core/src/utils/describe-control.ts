import { joinIds } from './form-control';

/**
 * A slotted control's description, written from outside it — the helper and error of
 * `empty-tortilla-field`, the prefix and suffix of `empty-tortilla-input-group`.
 *
 * A native control takes `aria-describedby` on itself. A library control's role sits on an
 * element inside its host, where a host attribute describes nothing, so it is written through
 * the control's `ariaDescribedby` prop, which the control renders on that element.
 */

/** A library control: an `empty-tortilla-*` element with `ariaLabelledby` / `ariaDescribedby` props. */
export interface ForwardingControl extends HTMLElement {
  ariaLabelledby?: string;
  ariaDescribedby?: string;
  ariaLabel: string | null;
}

/**
 * One of this library's controls, defined, with both an `ariaLabelledby` and an
 * `ariaDescribedby` prop. (No platform property has these names: the platform's own are
 * `ariaLabelledByElements` / `ariaDescribedByElements`, so only a component's prop answers.)
 */
export function isForwardingControl(el: Element): el is ForwardingControl {
  return (
    el.tagName.toLowerCase().startsWith('empty-tortilla-') &&
    'ariaLabelledby' in el &&
    'ariaDescribedby' in el
  );
}

/** What an `empty-tortilla-input-group` holds: its addon wrappers and the one control between them. */
export interface InputGroupLayout {
  /** The `start` and `end` wrappers the group renders, in that order (those that exist). */
  addons: HTMLElement[];
  /** The single wrapped control; `undefined` with none or several. */
  control?: HTMLElement;
}

/**
 * Reads an input-group's rendered root (`[data-empty-tortilla-component-name="input-group"]`):
 * the control is its one child that is neither addon wrapper nor a slot fallback. Shared by
 * the group, which describes that control by its addons, and by `empty-tortilla-field`, which
 * labels and describes the control inside the group, never the group's own box.
 */
export function inputGroupLayout(root: Element): InputGroupLayout {
  const children = Array.from(root.children) as HTMLElement[];
  const addons = ['start', 'end']
    .map((part) => children.find((el) => el.getAttribute('data-part') === part))
    .filter((el): el is HTMLElement => !!el);
  const controls = children.filter(
    (el) => !addons.includes(el) && el.tagName.toLowerCase() !== 'slot-fb',
  );
  return { addons, control: controls.length === 1 ? controls[0] : undefined };
}

/**
 * Puts `ids` into `control`'s description, after the ids it already holds; the ones in `ours`
 * (what an earlier call wrote) are replaced, every other id is the consumer's and is kept.
 * Through the `ariaDescribedby` prop of a library control, else the `aria-describedby`
 * attribute. Writes only when the value changes.
 */
export function writeDescription(control: HTMLElement, ours: Set<string>, ids: string[]): void {
  const forwarding = isForwardingControl(control);
  const current = forwarding
    ? (control.ariaDescribedby ?? '')
    : (control.getAttribute('aria-describedby') ?? '');
  const own = current.split(/\s+/).filter((id) => id && !ours.has(id));
  const next = joinIds(...own, ...ids);
  if ((current || undefined) === next) return;
  if (forwarding) control.ariaDescribedby = next;
  else if (next) control.setAttribute('aria-describedby', next);
  else control.removeAttribute('aria-describedby');
}
