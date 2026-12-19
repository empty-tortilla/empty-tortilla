import { layersOver, watchEscapeLayers } from './escape';
import { isRendered } from './focusable';

/**
 * While a modal dialog is open, the page behind it is `inert`.
 *
 * A focus trap answers Tab, and `aria-modal="true"` tells a screen reader that the rest of the
 * page is out of reach. Neither holds for a reader that moves by touch: TalkBack sends no Tab
 * and does not honour `aria-modal`, so a swipe back from the dialog's first element went on to
 * the page underneath ("Open dialog, button"), and VoiceOver's support for `aria-modal` has
 * had gaps of its own. `inert` is the platform's answer and what `<dialog>.showModal()` does
 * to everything outside the dialog: an inert subtree takes no focus and no click, is skipped
 * by find-in-page, and is left out of the accessibility tree, in every browser and for every
 * reader alike.
 *
 * ## What is made inert
 * Everything that is not the panel, an ancestor of the panel, or kept (below): walking up
 * from the panel, the siblings at each level. Shadow trees are followed as they are rendered
 * (a slotted panel's path runs through its slot), and an element that is already `inert` is
 * left to whoever made it so. Children added beside the path while the dialog is open are
 * made inert as they arrive. Only the attribute this module set is removed again.
 *
 * ## What stays usable
 * - **A layer drawn over the dialog**: a tour started over it, a second dialog that lives
 *   elsewhere in the page (`layersOver`, the shared Escape stack). With several modal dialogs
 *   open the last one opened is the one the page is inert around, the others included.
 * - **`[data-no-inert]`**: an element marked so, and everything in it, at any depth. The toast
 *   region marks itself (toasts are still read and reached while a dialog is open, as its
 *   hotkey already allowed), and a consumer marks what must outlive a dialog: a chat widget, a
 *   third-party overlay opened from inside the dialog but rendered at the end of `<body>`.
 *
 * ## When
 * The holder (the dialog) asks for it once focus is inside the panel, not at the instant it
 * opens: making the page inert takes focus off the element that opened the dialog, and with
 * nothing focused yet a screen reader announces the document. It lets go at the start of the
 * close, before focus goes back to the opener.
 */
export interface OutsideInert {
  /** Make the page outside the panel inert. Idempotent. */
  hold(): void;
  /** Give the page back (when no other modal still holds it). Idempotent. */
  release(): void;
  readonly held: boolean;
}

interface Holder {
  panel: () => HTMLElement | null;
}

const KEEP = '[data-no-inert]';

/**
 * Who asked, in the order they asked: the last one whose panel is in the page and laid out
 * decides. A dialog left open inside another that closed around it is hidden with it, and
 * holds nothing while it is.
 */
const holders: Holder[] = [];
/** The elements this module made inert. */
const marked = new Set<Element>();
let observer: MutationObserver | null = null;
let stopWatching: (() => void) | null = null;
let frame: number | null = null;

/** The node above `node` in the tree as rendered: its slot, its parent, or its shadow host. */
function flatParent(node: Node): Node | null {
  const slot = (node as Element).assignedSlot;
  if (slot) return slot;
  return node.parentNode ?? (node as Partial<ShadowRoot>).host ?? null;
}

function sync() {
  if (typeof document === 'undefined') return;
  const top = [...holders].reverse().find((h) => {
    const el = h.panel();
    return !!el && el.isConnected && isRendered(el);
  });
  const panel = top?.panel() ?? null;
  const target = new Set<Element>();
  const containers: Node[] = [];

  if (panel) {
    const kept = new Set<Node>([panel, ...layersOver(panel)]);
    document.querySelectorAll(KEEP).forEach((el) => kept.add(el));
    // Every node on the way from a kept element up to the document.
    const path = new Set<Node>();
    for (const k of kept) {
      for (let n: Node | null = k; n && n !== document && !path.has(n); n = flatParent(n))
        path.add(n);
    }
    for (const n of path) {
      // Nothing inside a kept element is touched.
      if ([...kept].some((k) => k === n || k.contains(n))) continue;
      containers.push(n);
      const children = Array.from((n as ParentNode).children ?? []);
      for (const child of children) {
        if (path.has(child) || child.tagName === 'HEAD') continue;
        if (child.hasAttribute('inert') && !marked.has(child)) continue;
        target.add(child);
      }
    }
  }

  for (const el of marked) {
    if (target.has(el)) continue;
    el.removeAttribute('inert');
    marked.delete(el);
  }
  for (const el of target) {
    if (marked.has(el)) continue;
    el.setAttribute('inert', '');
    marked.add(el);
  }

  observer?.disconnect();
  if (panel && typeof MutationObserver === 'function') {
    observer ??= new MutationObserver(sync);
    for (const n of containers) observer.observe(n, { childList: true });
  }
}

/** Now, and once more a frame on: a layer that has just opened may not be rendered yet. */
function syncSoon() {
  sync();
  if (typeof requestAnimationFrame !== 'function' || frame !== null) return;
  frame = requestAnimationFrame(() => {
    frame = null;
    sync();
  });
}

/** `panel` is resolved on every use: it is looked up after render and may be re-created. */
export function createOutsideInert(panel: () => HTMLElement | null): OutsideInert {
  const holder: Holder = { panel };
  return {
    get held() {
      return holders.includes(holder);
    },
    hold() {
      if (holders.includes(holder)) return;
      holders.push(holder);
      stopWatching ??= watchEscapeLayers(() => {
        if (holders.length) syncSoon();
      });
      sync();
    },
    release() {
      const at = holders.indexOf(holder);
      if (at === -1) return;
      holders.splice(at, 1);
      sync();
      if (!holders.length) {
        stopWatching?.();
        stopWatching = null;
      }
    },
  };
}
