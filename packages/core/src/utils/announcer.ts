import { liveMode, type LiveMode } from './live';

/**
 * An announcer: the one way a component speaks a message that fills in over several DOM
 * mutations — a toast or an alert as Stencil renders it, a chat reply streamed token by token, a
 * form's error summary written as focus moves.
 *
 * Live regions are read differently by every screen reader and browser pair. What they all read
 * the same way is one node, holding its whole text, added to a live region that has been in the
 * accessibility tree for a while (Scott O'Hara, "Are we live?"; the pattern behind the
 * announcers of Angular CDK, React Aria and Radix). What they do not read the same way is:
 *
 * - content that is already there when its region is inserted (often silent),
 * - a subtree that fills in over several mutations (read in pieces, or twice),
 * - an entry that is itself several nodes: Chromium reports the insertion of the entry and of
 *   each child node, and a reader speaks the whole entry, then a child again (Orca read
 *   "Hello! This is a default toast." and then "Hello!"; the other readers answer per-node
 *   insertions the same way),
 * - `aria-busy` on a region or inside one (honoured by some readers only),
 * - a region whose `role` or `aria-live` changes (read under its old or new urgency, or not).
 *
 * So the element the user sees is never the live region. The component renders an empty
 * container from its first render (`attach` as its `ref`, `SR_ONLY_STYLE` on it), and this
 * class builds two lanes inside it once — `aria-live="polite"` and `aria-live="assertive"`,
 * neither ever changed. `announce()` adds one entry with the complete text to the lane of the
 * urgency it is given (the component's own `live` prop), in a single mutation, as a single
 * text node: several parts (a heading and its description) are one string. A lane never
 * changes its urgency, so a component can speak politely and assertively without touching an
 * existing region. Entries are kept `KEEP_MS`, then removed (removals are not read), so a
 * browse-mode reader does not find a stale copy of the text for long.
 *
 * Nothing is written before the lanes have existed for `READY_MS`: a container inserted with
 * its component (an alert added to the page) is registered as a live region by the browser and
 * the reader before its first entry arrives.
 */

/** How long a new container exists before its first entry is written. */
export const READY_MS = 150;

/** How long an entry stays in its lane. */
export const KEEP_MS = 5000;

/**
 * How long a confirmation waits after a change that makes the screen reader present a control
 * again — a list or a panel closing, focus coming back to an input or a trigger. Every reader
 * answers that change by presenting the focused control, which drops a message written at the
 * same moment; written once that presentation has begun, a polite message is queued behind it
 * instead, in every reader. The combobox's and date picker's picks and the command palette's
 * closing selection wait this long.
 */
export const COMMIT_SETTLE_MS = 400;

type Lane = 'polite' | 'assertive';

export class Announcer {
  private root?: HTMLElement;
  private lanes: Partial<Record<Lane, HTMLElement>> = {};
  private readyAt = 0;
  private timers = new Set<ReturnType<typeof setTimeout>>();

  /**
   * The container, as a `ref`: an element the component renders with no children of its own
   * (the lanes are this class's, and the renderer leaves them alone). Idempotent, so it can be
   * the ref of every render.
   */
  attach = (el: HTMLElement | null | undefined): void => {
    if (!el || el === this.root) return;
    this.root = el;
    this.lanes = {};
    for (const lane of ['polite', 'assertive'] as const) {
      // A server render or an earlier attach already made it: reuse it, never duplicate it.
      let node = Array.from(el.children).find((c) => c.getAttribute('data-lane') === lane) as
        | HTMLElement
        | undefined;
      if (!node) {
        node = el.ownerDocument.createElement('div');
        node.setAttribute('data-lane', lane);
        node.setAttribute('aria-live', lane);
        node.setAttribute('aria-atomic', 'false');
        el.appendChild(node);
      }
      this.lanes[lane] = node;
    }
    this.readyAt = Date.now() + READY_MS;
  };

  /**
   * Speaks `text` once, at the urgency `live` (`fallback` when it is not a mode; `'off'` says
   * nothing). An array is one entry, still one text node: its parts joined by `joinParts`, so a
   * reader pauses between a heading and its description; empty parts are dropped. Whitespace is
   * collapsed.
   */
  announce(text: string | string[], live: LiveMode | undefined, fallback: LiveMode = 'polite') {
    const mode = liveMode(live, fallback);
    if (mode === 'off') return;
    const parts = (Array.isArray(text) ? text : [text])
      .map((t) => (t ?? '').replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    if (!parts.length || !this.root) return;
    const whole = joinParts(parts);
    const write = () => {
      const lane = this.lanes[mode];
      if (!lane) return;
      const entry = lane.ownerDocument.createElement('div');
      // One text node, built off the document and added whole: one mutation, one insertion, the
      // complete text. Child blocks would each be reported inserted, and read again.
      entry.textContent = whole;
      lane.appendChild(entry);
      this.later(() => entry.remove(), KEEP_MS);
    };
    const wait = this.readyAt - Date.now();
    if (wait > 0) this.later(write, wait);
    else write();
  }

  /** Drops what is waiting to be written and every entry, e.g. on disconnect. */
  stop(): void {
    this.timers.forEach((t) => clearTimeout(t));
    this.timers.clear();
    for (const lane of Object.values(this.lanes)) lane?.replaceChildren?.();
  }

  private later(fn: () => void, ms: number) {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      fn();
    }, ms);
    this.timers.add(timer);
  }
}

/** Sentence punctuation a part may end in already, full-width forms included. */
const ENDS_SENTENCE = /[.!?:…。！？：．]$/u;

/**
 * Several parts as one text, for one text node: ". " after a part that does not already end in
 * sentence punctuation (". ! ? : …", and their full-width forms), so a reader still pauses
 * between a heading and its description; a single space after one that does.
 * `['Heads up!', 'Read this']` → "Heads up! Read this"; `['Saved', 'All done.']` → "Saved. All done."
 */
export function joinParts(parts: string[]): string {
  return parts.reduce(
    (out, part) => (out ? `${out}${ENDS_SENTENCE.test(out) ? ' ' : '. '}${part}` : part),
    '',
  );
}

/** Elements whose content is never read: not rendered, or not text. */
const SKIPPED = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT']);

/** Elements laid out inline by default: no word break at their edges. */
const INLINE = new Set([
  'A',
  'ABBR',
  'B',
  'BDI',
  'BDO',
  'CITE',
  'CODE',
  'DATA',
  'DFN',
  'EM',
  'I',
  'IMG',
  'KBD',
  'LABEL',
  'MARK',
  'Q',
  'S',
  'SAMP',
  'SMALL',
  'SPAN',
  'STRONG',
  'SUB',
  'SUP',
  'TIME',
  'U',
  'VAR',
  'WBR',
]);

function computed(el: Element): CSSStyleDeclaration | undefined {
  try {
    const view = el.ownerDocument?.defaultView;
    return typeof view?.getComputedStyle === 'function' ? view.getComputedStyle(el) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The text a reader gets from an element's content, for an announcement made of it: what is
 * hidden (`hidden`, `aria-hidden="true"`, `display: none`, `visibility: hidden`) is left out, an
 * `aria-label` stands for the content it labels, an image is its `alt`, and a block's edges
 * break words (`<b>Ana</b><p>Hi</p>` is "Ana Hi"). A small reading of the accessible-name
 * computation's text-from-content step, not all of it.
 */
export function contentText(node: Node | null | undefined): string {
  if (!node) return '';
  const out: string[] = [];
  const walk = (n: Node) => {
    if (n.nodeType === 3) {
      out.push(n.textContent ?? '');
      return;
    }
    if (n.nodeType !== 1 && n.nodeType !== 11) return;
    if (n.nodeType === 11) {
      n.childNodes.forEach(walk);
      return;
    }
    const el = n as Element;
    if (SKIPPED.has(el.tagName)) return;
    if (el.hasAttribute('hidden') || el.getAttribute('aria-hidden') === 'true') return;
    const style = computed(el);
    if (style && (style.display === 'none' || style.visibility === 'hidden')) return;
    const display = style?.display || '';
    const block = display
      ? !display.startsWith('inline') && display !== 'contents'
      : !INLINE.has(el.tagName);
    if (block) out.push(' ');
    const label = el.getAttribute('aria-label')?.trim();
    if (label) out.push(label);
    else if (el.tagName === 'IMG') out.push(el.getAttribute('alt') ?? '');
    else el.childNodes.forEach(walk);
    if (block) out.push(' ');
  };
  walk(node);
  return out.join('').replace(/\s+/g, ' ').trim();
}
