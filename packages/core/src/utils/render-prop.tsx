import { h, type VNode } from '@stencil/core';

/** The child-index path from `root` down to `node` (`node` inside `root`). */
function pathTo(root: Node, node: Node): number[] {
  const path: number[] = [];
  for (let n: Node = node; n !== root && n.parentNode; n = n.parentNode) {
    path.unshift(Array.prototype.indexOf.call(n.parentNode.childNodes, n));
  }
  return path;
}

function nodeAt(root: Node, path: number[]): Node | null {
  let n: Node | null = root;
  for (const i of path) n = n?.childNodes[i] ?? null;
  return n;
}

/** `isEqualNode`, with a markup comparison where the DOM lacks it (Stencil's mock-doc). */
function equalNodes(a: Node, b: Node): boolean {
  if (typeof a.isEqualNode === 'function') return a.isEqualNode(b);
  const markup = (n: Node) => (n as Element).outerHTML ?? `${n.nodeType}:${n.nodeValue}`;
  return markup(a) === markup(b);
}

/**
 * Puts `result` in the wrapper `el`, unless what is there already is it or equal to it
 * (`isEqualNode`: same tags, attributes and text). Keeping an equal node is what lets focus, a
 * typed value, a scroll position or a running animation inside it survive a re-render that
 * did not change it — a scroll of a virtual window, an unrelated prop. When the content did
 * change and focus was inside it, focus moves to the node at the same place in the new
 * content (the "Edit Alice" button that became "Edit Alicia"), so it does not fall to <body>.
 */
function place(el: HTMLElement, result: Node) {
  const current = el.firstChild;
  if (current && el.childNodes.length === 1 && (current === result || equalNodes(current, result)))
    return;
  const active = el.ownerDocument?.activeElement;
  const path = active && active !== el && el.contains(active) ? pathTo(el, active) : null;
  while (el.firstChild) el.removeChild(el.firstChild);
  el.appendChild(result);
  if (!path) return;
  const target = nodeAt(el, path) as HTMLElement | null;
  if (target && typeof target.focus === 'function') target.focus({ preventScroll: true });
}

/**
 * The value a render-prop returns, made renderable by Stencil.
 *
 * A consumer's `renderCell`/`renderDay` may hand back a string, a number, a VNode, or a real
 * DOM `Node` built with `document.createElement` (the natural thing outside a framework).
 * Stencil renders the first three as they are. A Node is rendered **as itself** — placed inside
 * a wrapper `<span>` — so whatever the consumer wired on it (event listeners, properties set as
 * properties: `input.checked`, a `dataset` written later, a stored reference) keeps working. It
 * used to be serialised to markup, which left an "Edit" button in a cell rendering but dead.
 *
 * A Node lives in one place, so a render prop returns a **fresh node on every call**: a single
 * cached node handed to many cells would move into the last of them. On a re-render the node
 * already in place is **kept when the new one is equal to it** (same markup), so focus and
 * state inside an unchanged cell survive — together with the listeners wired on that earlier
 * node, which therefore should not close over data that can change without changing the
 * markup. A changed node replaces it; if focus was inside, it moves to the same spot in the
 * replacement.
 *
 * `data-table` (cells, headers, group rows, column-group headers) and the calendar's
 * `renderDay` are the callers.
 */
export function renderProp(result: unknown): string | number | boolean | null | undefined | VNode {
  if (typeof Node !== 'undefined' && result instanceof Node) {
    return <span ref={(el?: HTMLElement) => el && place(el, result)} />;
  }
  return result as string | number | boolean | null | undefined;
}
