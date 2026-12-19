import { h, type VNode } from '@stencil/core';
import type { ResolvedIcon } from './store.js';

/**
 * Turns an icon body (SVG markup, from a registered set or a remote host) into virtual DOM,
 * keeping only what draws a shape. The markup is never given to `innerHTML` or `DOMParser`:
 * a small parser reads it and the renderer builds each element itself, so nothing the markup
 * says is run, and a Trusted Types policy has nothing to approve.
 *
 * What is kept:
 * - elements on the list below (shapes, groups, gradients, clip paths, masks, filters,
 *   animation). Anything else (`script`, `style`, `foreignObject`, `a`, `image`, `iframe`,
 *   unknown tags) is dropped with everything inside it;
 * - attributes, except event handlers (`on*`), namespace declarations, other namespaced
 *   names, `src`-like names, an `href` that is not a `#fragment`, and any value with a `url()`
 *   that points outside the icon;
 * - `style` attributes, set one property at a time through CSSOM (so `style-src` in a
 *   Content Security Policy does not apply), minus any `url()` outside the icon;
 * - animation elements, unless they target an event handler or an `href`.
 *
 * Markup the parser cannot read draws nothing at all.
 */

export interface SvgNode {
  tag: string;
  attrs: Record<string, string>;
  style?: Record<string, string>;
  children: Array<SvgNode | string>;
}

const ELEMENTS = new Set([
  'g',
  'defs',
  'symbol',
  'use',
  'path',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'text',
  'tspan',
  'textPath',
  'title',
  'desc',
  'linearGradient',
  'radialGradient',
  'stop',
  'pattern',
  'clipPath',
  'mask',
  'marker',
  'filter',
  'feBlend',
  'feColorMatrix',
  'feComponentTransfer',
  'feComposite',
  'feConvolveMatrix',
  'feDiffuseLighting',
  'feDisplacementMap',
  'feDistantLight',
  'feDropShadow',
  'feFlood',
  'feFuncA',
  'feFuncB',
  'feFuncG',
  'feFuncR',
  'feGaussianBlur',
  'feMerge',
  'feMergeNode',
  'feMorphology',
  'feOffset',
  'fePointLight',
  'feSpecularLighting',
  'feSpotLight',
  'feTile',
  'feTurbulence',
  'animate',
  'animateMotion',
  'animateTransform',
  'mpath',
  'set',
]);
const ANIMATIONS = new Set(['animate', 'animateMotion', 'animateTransform', 'set']);
const TEXT_PARENTS = new Set(['text', 'tspan', 'textPath', 'title', 'desc']);
/** Names that load or run something, or that the renderer reserves. */
const DENIED_ATTRS = new Set([
  'src',
  'srcdoc',
  'action',
  'formaction',
  'data',
  'is',
  'key',
  'ref',
  'autofocus',
  'tabindex',
]);

const TOKEN =
  /<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<\/([A-Za-z][\w.:-]*)\s*>|<([A-Za-z][\w.:-]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>|([^<]+)/y;
const ATTR = /\s+([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/y;
const ATTR_NAME = /^[A-Za-z_][\w.:-]*$/;
/** A `url()` that points inside the icon: `url(#id)`. */
const LOCAL_URL = /url\(\s*(['"]?)#[^'")\s]*\1\s*\)/gi;

function decode(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|lt|gt|amp|quot|apos);/gi, (m, e: string) => {
    const lower = e.toLowerCase();
    if (lower === 'lt') return '<';
    if (lower === 'gt') return '>';
    if (lower === 'amp') return '&';
    if (lower === 'quot') return '"';
    if (lower === 'apos') return "'";
    const code = lower[1] === 'x' ? parseInt(lower.slice(2), 16) : parseInt(lower.slice(1), 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m;
  });
}

/** Whether every `url()` in `value` points inside the icon, and nothing names a script. */
function safeValue(value: string): boolean {
  if (/url\s*\(/i.test(value.replace(LOCAL_URL, ''))) return false;
  return !/(?:java|vb)script:|expression\s*\(/i.test(value);
}

function cleanStyle(value: string): Record<string, string> | undefined {
  const style: Record<string, string> = {};
  let any = false;
  for (const declaration of value.split(';')) {
    const i = declaration.indexOf(':');
    if (i < 0) continue;
    const prop = declaration.slice(0, i).trim().toLowerCase();
    const val = declaration.slice(i + 1).trim();
    if (!/^-?[a-z][a-z-]*$/.test(prop) || !val) continue;
    if (!safeValue(val) || /[\\<>@{}]/.test(val)) continue;
    style[prop] = val;
    any = true;
  }
  return any ? style : undefined;
}

/**
 * Reads one element's attributes into `node`. Returns false when the element itself must go
 * (an animation that targets an event handler or a link).
 */
function readAttrs(tag: string, source: string, node: SvgNode): boolean {
  ATTR.lastIndex = 0;
  let pos = 0;
  while (pos < source.length) {
    ATTR.lastIndex = pos;
    const m = ATTR.exec(source);
    if (!m) break;
    pos = ATTR.lastIndex;
    let name = m[1];
    const value = decode(m[2] ?? m[3] ?? m[4] ?? '');
    let lower = name.toLowerCase();
    if (!ATTR_NAME.test(name) || lower.startsWith('on') || DENIED_ATTRS.has(lower)) continue;
    if (lower === 'xlink:href') name = lower = 'href';
    if (lower === 'xmlns' || lower.includes(':')) continue;
    if (ANIMATIONS.has(tag) && lower === 'attributename') {
      const target = value.trim().toLowerCase();
      if (target.startsWith('on') || target.endsWith('href')) return false;
    }
    if (lower === 'href') {
      if (!value.trim().startsWith('#')) continue;
      node.attrs.href = value.trim();
      continue;
    }
    if (lower === 'style') {
      node.style = cleanStyle(value);
      continue;
    }
    if (!safeValue(value)) continue;
    node.attrs[name] = value;
  }
  return true;
}

const cache = new Map<string, Array<SvgNode | string> | null>();

/**
 * Parses and cleans an icon body. `null` when the markup is not well formed. Results are
 * cached per body, so a hundred copies of one icon parse it once.
 */
export function parseIconBody(body: string): Array<SvgNode | string> | null {
  const hit = cache.get(body);
  if (hit !== undefined) return hit;
  const result = parse(body);
  if (cache.size > 2000) cache.clear();
  cache.set(body, result);
  return result;
}

function parse(body: string): Array<SvgNode | string> | null {
  const root: SvgNode = { tag: '#root', attrs: {}, children: [] };
  // `null` marks a dropped element: everything up to its closing tag is skipped.
  const stack: Array<{ tag: string; node: SvgNode | null }> = [{ tag: '#root', node: root }];
  let pos = 0;
  while (pos < body.length) {
    TOKEN.lastIndex = pos;
    const m = TOKEN.exec(body);
    if (!m) return null;
    pos = TOKEN.lastIndex;
    const top = stack[stack.length - 1];
    const [, cdata, close, open, attrs, selfClose, text] = m;
    if (close !== undefined) {
      if (stack.length === 1 || top.tag !== close) return null;
      stack.pop();
    } else if (open !== undefined) {
      let node: SvgNode | null = null;
      if (top.node && ELEMENTS.has(open)) {
        node = { tag: open, attrs: {}, children: [] };
        if (readAttrs(open, attrs ?? '', node)) top.node.children.push(node);
        else node = null;
      }
      if (!selfClose) stack.push({ tag: open, node });
    } else {
      const content = cdata ?? decode(text ?? '');
      if (top.node && TEXT_PARENTS.has(top.node.tag) && content) top.node.children.push(content);
    }
  }
  return stack.length === 1 ? root.children : null;
}

/** Rewrites the icon's own `#id` references to the per-instance ids. */
function remap(name: string, value: string, ids: Map<string, string>): string {
  if (!ids.size) return value;
  if (name === 'href') return ids.has(value.slice(1)) ? `#${ids.get(value.slice(1))}` : value;
  let next = value.replace(LOCAL_URL, (m) => {
    const id = m.replace(/^url\(\s*['"]?#|['"]?\s*\)$/g, '');
    return ids.has(id) ? `url(#${ids.get(id)})` : m;
  });
  if (name === 'begin' || name === 'end') {
    next = next.replace(
      /(^|;)(\s*)([A-Za-z_][\w-]*)\./g,
      (m, sep: string, sp: string, id: string) => (ids.has(id) ? `${sep}${sp}${ids.get(id)}.` : m),
    );
  }
  return next;
}

function collectIds(nodes: Array<SvgNode | string>, into: Set<string>): void {
  for (const n of nodes) {
    if (typeof n === 'string') continue;
    if (n.attrs.id) into.add(n.attrs.id);
    collectIds(n.children, into);
  }
}

function toVNodes(nodes: Array<SvgNode | string>, ids: Map<string, string>): Array<VNode | string> {
  return nodes.map((n) => {
    if (typeof n === 'string') return n;
    const props: Record<string, unknown> = {};
    for (const [name, value] of Object.entries(n.attrs)) {
      props[name] = name === 'id' ? (ids.get(value) ?? value) : remap(name, value, ids);
    }
    if (n.style) {
      const style: Record<string, string> = {};
      for (const [prop, value] of Object.entries(n.style)) style[prop] = remap(prop, value, ids);
      props.style = style;
    }
    return h(n.tag, props, ...toVNodes(n.children, ids));
  });
}

const round = (n: number) => Math.round(n * 1e4) / 1e4;

export interface IconSvg {
  viewBox: string;
  /** Width over height, for a `1em`-high icon. */
  ratio: number;
  /** The icon's content, ready to go inside `<svg>`. */
  children: Array<VNode | string>;
}

/**
 * Builds the `<svg>` content for a registered icon: its box, its turns and flips, and its
 * cleaned body. `uid` keeps ids unique when the same icon is on the page more than once.
 * `null` when the body cannot be read.
 */
export function iconToSvg(icon: ResolvedIcon, uid: string): IconSvg | null {
  const nodes = parseIconBody(icon.body);
  if (!nodes) return null;

  // The same steps as Iconify's `iconToSVG`, so a turned or flipped alias draws the same.
  const box = { left: icon.left, top: icon.top, width: icon.width, height: icon.height };
  const transforms: string[] = [];
  let rotation = icon.rotate;
  if (icon.hFlip) {
    if (icon.vFlip) rotation += 2;
    else {
      transforms.push(`translate(${box.width + box.left} ${0 - box.top})`, 'scale(-1 1)');
      box.top = box.left = 0;
    }
  } else if (icon.vFlip) {
    transforms.push(`translate(${0 - box.left} ${box.height + box.top})`, 'scale(1 -1)');
    box.top = box.left = 0;
  }
  rotation = ((rotation % 4) + 4) % 4;
  if (rotation === 1) {
    const c = box.height / 2 + box.top;
    transforms.unshift(`rotate(90 ${c} ${c})`);
  } else if (rotation === 2) {
    transforms.unshift(`rotate(180 ${box.width / 2 + box.left} ${box.height / 2 + box.top})`);
  } else if (rotation === 3) {
    const c = box.width / 2 + box.left;
    transforms.unshift(`rotate(-90 ${c} ${c})`);
  }
  if (rotation % 2 === 1) {
    [box.left, box.top] = [box.top, box.left];
    [box.width, box.height] = [box.height, box.width];
  }

  const found = new Set<string>();
  collectIds(nodes, found);
  const ids = new Map([...found].map((id) => [id, `${uid}-${id}`]));
  const content = toVNodes(nodes, ids);
  return {
    viewBox: `${box.left} ${box.top} ${box.width} ${box.height}`,
    ratio: box.height ? round(box.width / box.height) : 1,
    children: transforms.length
      ? [h('g', { transform: transforms.join(' ') }, ...content)]
      : content,
  };
}
