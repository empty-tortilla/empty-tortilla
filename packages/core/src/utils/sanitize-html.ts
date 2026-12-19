/**
 * `sanitizeHtml` — an allowlist HTML sanitiser that works on the DOM, never on strings.
 *
 * The input is parsed once (an inert `DOMParser` document where there is one, so nothing
 * loads or runs while parsing), then a fresh tree is built from the nodes that pass: allowed
 * elements are re-created in the current document with only their allowed attributes,
 * everything else is unwrapped down to its text, and a short list of elements that carry
 * executable or parser-changing content (`script`, `style`, `iframe`, `svg`, `math`,
 * `noscript`, comments, …) is dropped with all of its content. The result is the new tree's
 * serialisation, so text is always escaped by the browser and never spliced by hand — the
 * mutation-XSS tricks that survive regex sanitisers (raw-text elements, foreign content,
 * `<noscript>` parsed differently with scripting on and off) have nothing to land on.
 *
 * Unwrapped structure keeps its shape: a table row, a definition or a section becomes a block
 * of its own, and table cells are kept apart by a tab, so a pasted spreadsheet still reads as
 * rows and columns. The output is stable: sanitising it again gives the same string, so an
 * editor holding it and the value it reports never disagree.
 *
 * URLs are checked after entity decoding: `&#106;avascript:` reads `javascript:` here. Tabs,
 * newlines and leading control characters — which browsers strip before resolving a URL — are
 * removed first, so `java\tscript:` is refused as well. Only `http:`, `https:`, `mailto:`,
 * `tel:` and scheme-less (relative) URLs survive by default.
 *
 * Only the `data-*` attributes the library's own markup uses (`data-part`, `data-trigger`,
 * `data-value`, for mention chips) are kept by default: others can be script gadgets for a
 * library on the page (`data-bind`, `data-hx-get`, `data-bs-html`). `allowDataAttributes`
 * keeps more.
 *
 * This is protection for the editor and the consumer's DOM. **It is not a substitute for
 * sanitising again on the server**: the browser is the attacker's machine, and the value it
 * sends can be anything. Never trust client HTML. A mention chip in particular can be forged
 * by pasting one: the server must check that a chip's text matches its `data-value`.
 *
 * ## Trusted Types
 * Under a `require-trusted-types-for 'script'` CSP, every string written as markup goes
 * through one policy named `empty-tortilla` (allow it with `trusted-types empty-tortilla`).
 * The policy passes strings through unchanged: it is only ever given markup this file has
 * sanitised, or untrusted markup to parse into an inert document.
 */

import { DEFAULT_ALLOWED_SCHEMES, sanitizeUrl } from './sanitize-href';

export interface SanitizeHtmlOptions {
  /** Replaces the default allowlist of element names (lower case). */
  allowedTags?: readonly string[];
  /**
   * Replaces the default per-element attribute allowlist (lower case). `'*'` lists attributes
   * allowed on every element.
   */
  allowedAttributes?: Readonly<Record<string, readonly string[]>>;
  /** Replaces the default URL schemes accepted on `href` / `src` (with the trailing colon). */
  allowedSchemes?: readonly string[];
  /**
   * Which `data-*` attributes are kept: `true` keeps every one, `false` none, a list those
   * names. The default is `DEFAULT_DATA_ATTRIBUTES` (what mention chips carry).
   */
  allowDataAttributes?: boolean | readonly string[];
}

/** The formatting a `contenteditable` toolbar produces. Extend through `allowedTags`. */
export const DEFAULT_ALLOWED_TAGS: readonly string[] = [
  'p',
  'div',
  'br',
  'hr',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'strike',
  'del',
  'ins',
  'sub',
  'sup',
  'code',
  'pre',
  'blockquote',
  'ul',
  'ol',
  'li',
  'a',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'span',
];

export const DEFAULT_ALLOWED_ATTRIBUTES: Readonly<Record<string, readonly string[]>> = {
  '*': ['class', 'title', 'dir', 'lang', 'contenteditable'],
  a: ['href', 'target', 'rel'],
  ol: ['start', 'reversed'],
};

/** The `data-*` attributes kept by default: the ones a mention chip carries. */
export const DEFAULT_DATA_ATTRIBUTES: readonly string[] = [
  'data-part',
  'data-trigger',
  'data-value',
];

// The URL policy has one home (utils/sanitize-href); re-exported here for the rich-text API.
export { DEFAULT_ALLOWED_SCHEMES, sanitizeUrl };

// --- Trusted Types ----------------------------------------------------------------------

/** The name of the library's Trusted Types policy (`trusted-types empty-tortilla`). */
export const TRUSTED_TYPES_POLICY = 'empty-tortilla';

interface HtmlPolicy {
  createHTML(input: string): unknown;
}

let policy: HtmlPolicy | null | undefined;

function htmlPolicy(): HtmlPolicy | null {
  if (policy !== undefined) return policy;
  const tt = (
    globalThis as { trustedTypes?: { createPolicy?: (name: string, rules: object) => unknown } }
  ).trustedTypes;
  try {
    policy = tt?.createPolicy
      ? (tt.createPolicy(TRUSTED_TYPES_POLICY, { createHTML: (s: string) => s }) as HtmlPolicy)
      : null;
  } catch {
    // The CSP does not allow the policy name (or a second copy of the library made it).
    policy = null;
  }
  return policy;
}

/**
 * `html` as a value a Trusted Types HTML sink accepts (`innerHTML`, `insertHTML`,
 * `DOMParser`): a `TrustedHTML` from the `empty-tortilla` policy where the page enforces
 * Trusted Types, the string itself elsewhere. Only for markup that is already sanitised (or
 * is parsed into an inert document): the policy does not clean anything itself.
 */
export function trustedHTML(html: string): string {
  const p = htmlPolicy();
  return (p ? p.createHTML(html) : html) as string;
}

/** Writes sanitised markup into `el` (through `trustedHTML`). */
export function setTrustedHTML(el: Element, html: string): void {
  el.innerHTML = trustedHTML(html);
}

// --- The policy -------------------------------------------------------------------------

/** Dropped with their whole content: what they hold is code, or changes how the rest parses. */
const DROP_WITH_CONTENT = new Set([
  'script',
  'style',
  'iframe',
  'frame',
  'frameset',
  'object',
  'embed',
  'applet',
  'svg',
  'math',
  'template',
  'noscript',
  'noembed',
  'noframes',
  'link',
  'meta',
  'base',
  'title',
  'head',
  'xmp',
  'plaintext',
  'listing',
]);

/** Unwrapped into a block of their own, so their content keeps its line. */
const UNWRAP_AS_BLOCK = new Set([
  'tr',
  'caption',
  'dt',
  'dd',
  'figure',
  'figcaption',
  'section',
  'article',
  'header',
  'footer',
  'main',
  'aside',
  'nav',
  'address',
  'details',
  'summary',
  'hgroup',
  'center',
  'fieldset',
  'legend',
]);

const CELLS = new Set(['td', 'th']);

/** Start tags that close an open `<p>`: one inside a `p` would not survive a re-parse. */
const CLOSES_P = new Set([
  'address',
  'article',
  'aside',
  'blockquote',
  'center',
  'details',
  'dialog',
  'dir',
  'div',
  'dl',
  'fieldset',
  'figcaption',
  'figure',
  'footer',
  'form',
  'header',
  'hgroup',
  'hr',
  'li',
  'dd',
  'dt',
  'main',
  'menu',
  'nav',
  'ol',
  'p',
  'pre',
  'section',
  'summary',
  'table',
  'ul',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
]);

const HEADINGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

const URL_ATTRIBUTES = new Set(['href', 'src', 'xlink:href', 'action', 'formaction', 'poster']);

/** Attributes never copied, whatever the allowlist says. */
const ALWAYS_DROPPED = new Set(['style', 'srcdoc', 'formaction', 'action', 'id', 'name', 'is']);

const XHTML = 'http://www.w3.org/1999/xhtml';

interface Policy {
  tags: Set<string>;
  attrs: Readonly<Record<string, readonly string[]>>;
  global: Set<string>;
  schemes: readonly string[];
  data: boolean | Set<string>;
}

function policyOf(options: SanitizeHtmlOptions): Policy {
  const attrs = options.allowedAttributes ?? DEFAULT_ALLOWED_ATTRIBUTES;
  const data = options.allowDataAttributes ?? DEFAULT_DATA_ATTRIBUTES;
  return {
    tags: new Set(options.allowedTags ?? DEFAULT_ALLOWED_TAGS),
    attrs,
    global: new Set(attrs['*'] ?? []),
    schemes: options.allowedSchemes ?? DEFAULT_ALLOWED_SCHEMES,
    data: typeof data === 'boolean' ? data : new Set(data.map((d) => d.toLowerCase())),
  };
}

/** The value an attribute keeps on `tag` under the policy, or `undefined` when it goes. */
function keptValue(p: Policy, tag: string, rawName: string, value: string): string | undefined {
  const name = rawName.toLowerCase();
  if (name.startsWith('on') || ALWAYS_DROPPED.has(name)) return undefined;
  const isData = name.startsWith('data-');
  const allowed =
    (p.attrs[tag] ?? []).includes(name) ||
    p.global.has(name) ||
    (isData && (p.data === true || (p.data instanceof Set && p.data.has(name))));
  if (!allowed) return undefined;
  if (URL_ATTRIBUTES.has(name)) return sanitizeUrl(value, p.schemes);
  if (name === 'target' && value !== '_blank' && value !== '_self') return undefined;
  if (name === 'contenteditable' && value !== 'false') return undefined;
  return value;
}

function tagOf(el: Element): string {
  return el.localName?.toLowerCase() ?? el.nodeName.toLowerCase();
}

/** Parses untrusted markup into a detached tree, inert where the platform allows. */
function parse(html: string): ParentNode {
  try {
    if (typeof DOMParser === 'function') {
      // No-quirks mode, so a table closes an open paragraph as it does on a real page.
      return new DOMParser().parseFromString(
        trustedHTML(`<!doctype html><body>${html}`),
        'text/html',
      ).body;
    }
    // No DOMParser (mock-doc): a detached element parses without running anything either.
    const div = document.createElement('div');
    div.innerHTML = html;
    return div;
  } catch {
    // A parser that refuses the markup (mock-doc rejects malformed tag names): fail closed.
    return document.createElement('div');
  }
}

/** One pass: the clean markup, and whether its nesting may change when it is parsed again. */
function build(html: string, p: Policy): { html: string; unstable: boolean } {
  const source = parse(html);
  const out = document.createElement('div');
  let unstable = false;

  /** Whether appending `tag` into `into` makes nesting the HTML parser would not keep. */
  const misnested = (tag: string, into: Node) => {
    for (let n: Node | null = into; n && n !== out; n = n.parentNode) {
      const t = (n as Element).localName;
      if (t === 'p' && CLOSES_P.has(tag)) return true;
      if (t === 'a' && tag === 'a') return true;
      if (HEADINGS.has(t) && HEADINGS.has(tag) && n === into) return true;
      if (t === 'li' && tag === 'li') return true;
      if ((t === 'ul' || t === 'ol') && tag === 'li') return false;
    }
    return false;
  };

  const copyAttributes = (from: Element, to: Element, tag: string) => {
    for (const attr of Array.from(from.attributes)) {
      const value = keptValue(p, tag, attr.name, attr.value);
      if (value !== undefined) to.setAttribute(attr.name.toLowerCase(), value);
    }
    if (tag === 'a' && to.getAttribute('target') === '_blank') {
      const rel = new Set((to.getAttribute('rel') ?? '').split(/\s+/).filter(Boolean));
      rel.add('noopener');
      rel.add('noreferrer');
      to.setAttribute('rel', Array.from(rel).join(' '));
    }
  };

  const append = (tag: string, into: Node): Element => {
    if (misnested(tag, into)) unstable = true;
    const el = document.createElement(tag);
    into.appendChild(el);
    return el;
  };

  const walk = (from: Node, into: Node) => {
    for (const child of Array.from(from.childNodes)) {
      switch (child.nodeType) {
        case 3: // text
          into.appendChild(document.createTextNode((child as Text).data));
          break;
        case 1: {
          const el = child as Element;
          const tag = tagOf(el);
          if (DROP_WITH_CONTENT.has(tag)) break;
          const foreign = el.namespaceURI && el.namespaceURI !== XHTML;
          if (!foreign && p.tags.has(tag)) {
            const clone = append(tag, into);
            copyAttributes(el, clone, tag);
            walk(el, clone);
          } else if (!foreign && CELLS.has(tag)) {
            // A cell keeps its distance from the one before it.
            const prev = el.previousElementSibling;
            if (prev && CELLS.has(tagOf(prev))) into.appendChild(document.createTextNode('\t'));
            walk(el, into);
          } else if (!foreign && UNWRAP_AS_BLOCK.has(tag)) {
            const block = p.tags.has('div') ? 'div' : p.tags.has('p') ? 'p' : null;
            if (block) {
              walk(el, append(block, into));
            } else {
              walk(el, into);
              into.appendChild(document.createTextNode(' '));
            }
          } else {
            // Unknown or foreign element: keep what it says, lose what it is.
            walk(el, into);
          }
          break;
        }
        default:
          // Comments, processing instructions, CDATA, doctype: nothing to keep.
          break;
      }
    }
  };

  walk(source, out);
  return { html: out.innerHTML, unstable };
}

export function sanitizeHtml(html: string, options: SanitizeHtmlOptions = {}): string {
  if (!html) return '';
  const p = policyOf(options);
  let pass = build(html, p);
  // Unwrapping can leave nesting the parser rewrites (a block inside a paragraph, a link in a
  // link): once more from the parsed form, which is stable.
  for (let i = 0; pass.unstable && i < 2; i++) pass = build(pass.html, p);
  return pass.html;
}

/**
 * Whether `root` (and everything inside it) is already what `sanitizeHtml` would keep with
 * these `options` — every element allowed, every attribute allowed with the value it would
 * keep. Lets an editor skip a full sanitise after an edit that added only clean nodes.
 * `root` itself is checked unless it is the container (`self: false`).
 */
export function isSanitized(
  root: Node,
  options: SanitizeHtmlOptions = {},
  self: boolean = true,
): boolean {
  const p = policyOf(options);
  const check = (node: Node): boolean => {
    if (node.nodeType === 3) return true;
    if (node.nodeType !== 1) return false;
    const el = node as Element;
    const tag = tagOf(el);
    if (!p.tags.has(tag) || (el.namespaceURI && el.namespaceURI !== XHTML)) return false;
    for (const attr of Array.from(el.attributes)) {
      if (keptValue(p, tag, attr.name, attr.value) !== attr.value) return false;
    }
    if (tag === 'a' && el.getAttribute('target') === '_blank') {
      const rel = (el.getAttribute('rel') ?? '').split(/\s+/);
      if (!rel.includes('noopener') || !rel.includes('noreferrer')) return false;
    }
    return Array.from(el.childNodes).every(check);
  };
  return self ? check(root) : Array.from(root.childNodes).every(check);
}

/** Block boundaries for `htmlToText`: each starts and ends a line. */
const TEXT_BLOCKS = new Set([
  'p',
  'div',
  'li',
  'ul',
  'ol',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'blockquote',
  'pre',
  'hr',
  'table',
  'dl',
  ...UNWRAP_AS_BLOCK,
]);

/**
 * The text a reader would see: block boundaries and `<br>` become newlines, table cells are
 * separated by a tab, everything else is the text content. Built on the DOM as well, so
 * entities decode and tags never leak.
 */
export function htmlToText(html: string): string {
  if (!html) return '';
  const source = parse(html);
  let text = '';
  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === 3) {
        text += (child as Text).data;
      } else if (child.nodeType === 1) {
        const el = child as Element;
        const tag = tagOf(el);
        if (tag === 'br') {
          text += '\n';
          continue;
        }
        if (DROP_WITH_CONTENT.has(tag)) continue;
        if (CELLS.has(tag)) {
          const prev = el.previousElementSibling;
          if (prev && CELLS.has(tagOf(prev))) text += '\t';
          walk(el);
          continue;
        }
        const block = TEXT_BLOCKS.has(tag);
        if (block && text && !text.endsWith('\n')) text += '\n';
        walk(el);
        if (block && !text.endsWith('\n')) text += '\n';
      }
    }
  };
  walk(source);
  // A trailing line break is the editor's, not the message's.
  return text.split(' ').join(' ').replace(/\n$/, '');
}
