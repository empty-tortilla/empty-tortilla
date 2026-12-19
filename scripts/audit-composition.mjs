#!/usr/bin/env node
/**
 * Composition audit — adoption rules that are easy to break by hand, as a check that runs with
 * `audit:parts` and `audit:i18n`.
 *
 * Each rule names a mechanism that has one home in `packages/core/src/utils` and flags a
 * component that re-implements it. The point is not the ten lines each copy costs; it is that
 * the copies drift — three state-ladder orders, two close glyphs, announcers with and without a
 * role — and a search does not show the drift: only reading every file does.
 *
 * Usage:
 *   pnpm audit:composition
 */

import { readFileSync, readdirSync, statSync } from 'fs';
import { createRequire } from 'module';
import { join, dirname, relative } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const COMPONENTS = join(ROOT, 'packages/core/src/components');

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (entry.endsWith('.tsx')) out.push(full);
  }
  return out;
}

// Comments become blank lines rather than vanishing, so a reported line number is the file's.
const stripComments = (src) =>
  src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, '')).replace(/^[ \t]*\/\/.*$/gm, '');

/**
 * `reconnect`: a DOM move (a keyed re-order, a drag-and-drop list, a portal) fires
 * `disconnectedCallback` then `connectedCallback`, and `componentDidLoad` never runs again. So
 * every teardown in `disconnectedCallback` needs its way back on connect, and this checks each
 * one against what `connectedCallback` (and the methods it calls) puts back:
 * - `x.removeEventListener(type, handler)` — `addEventListener(type, handler` comes back;
 * - `this.x?.disconnect()` (any teardown verb on a field: an observer, a `whileConnected`
 *   handle, a controller, a portal's `remove()`) — `this.x = …` is reassigned, or
 *   `this.x.resume()` / `.observe()` / `.start()` runs;
 * - `clearTimeout(this.x)` / `clearInterval(this.x)` — `this.x = …` is reassigned; a timer
 *   cleared through another expression (a loop over a map) — a `setTimeout` / `setInterval`
 *   runs on connect;
 * - `this.stopX()` — a stored teardown function is reassigned (`this.stopX = …`);
 * - any method called there (`this._removeListeners()`, `this.holdTimers()`, leading
 *   underscores aside) has its own teardowns checked the same way, and a teardown-named one with
 *   nothing checkable inside needs a sibling call on connect (`this.startX()`); a method with a
 *   teardown inside but no teardown name needs a sibling on the same noun (`holdTimers` →
 *   `resumeTimers`) when the check cannot see the way back;
 * - anything else that looks like a teardown fails, and so does any teardown at all in a
 *   component with no `connectedCallback`.
 * A teardown that needs no re-wiring (a pending hover delay, a debounce) is marked with a
 * `// reconnect: <why>` comment heading its paragraph (the statements up to the next blank
 * line), here or in the method it sits in; the rest of the body is still checked. Child observers (`observeChildren`) are
 * the `child-observer` rule's. Returns the offending index, or -1.
 */
const TEARDOWN =
  /removeEventListener|\.disconnect\(|(?:^|[^A-Za-z])(?:stop|disconnect|unwatch|unwire|teardown|detach)\w*\??\.?\(|\.deactivate\(|\b_remove\w*\??\.?\(|\bclear(?:Timeout|Interval)\(/g;
const TEARDOWN_VERB =
  /^(?:stop|disconnect|unwatch|unwire|teardown|detach|deactivate|unobserve|cleanup|destroy|unsubscribe|abort|remove(?!EventListener|Attribute|Child|Property))/;
const REWIRE_VERB = '(?:observe|start|resume|activate|connect)';
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Index just past the bracket that closes the one at `open`; skips string and template literals.
function closeOf(src, open) {
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if (c === '"' || c === "'" || c === '`') {
      for (i++; i < src.length && src[i] !== c; i++) if (src[i] === '\\') i++;
    } else if (c === '(' || c === '{' || c === '[') depth++;
    else if (c === ')' || c === '}' || c === ']') {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return src.length;
}

// The body of a class method or arrow-function field `name`, as { start, end } in `src`.
function memberBody(src, name) {
  const decl = new RegExp(
    `^[ \\t]*(?:(?:private|protected|public|static|readonly|async)\\s+)*${esc(name)}\\??\\s*` +
      `(?:=\\s*(?:async\\s*)?(?:\\([^)]*\\)|\\w+)\\s*(?::[^=>{]+)?=>\\s*|\\([^)]*\\)\\s*(?::[^{;]+)?)\\{`,
    'm',
  );
  const m = decl.exec(src);
  if (!m) return null;
  const open = m.index + m[0].length - 1;
  return { start: open + 1, end: closeOf(src, open) - 1 };
}

// The given ranges plus the bodies of every method they call (`this.name(`), transitively.
function reachable(src, ranges, depth = 4) {
  const out = [...ranges];
  const seen = new Set();
  let frontier = ranges;
  for (let d = 0; d < depth && frontier.length; d++) {
    const next = [];
    for (const r of frontier) {
      for (const [, name] of src.slice(r.start, r.end).matchAll(/this\.(\w+)\(/g)) {
        if (seen.has(name)) continue;
        seen.add(name);
        const body = memberBody(src, name);
        if (body) next.push(body);
      }
    }
    out.push(...next);
    frontier = next;
  }
  return out;
}

const within = (ranges, i) => ranges.some((r) => i >= r.start && i < r.end);
const lineOf = (src, i) => src.slice(0, i).split('\n').length;

// The raw lines of the file being checked, for `// reconnect: <why>` marks.
let rawLines = [];

// A method (or arrow-function field) declaration line: where a mark's reach ends going up.
const DECLARATION =
  /^\s*(?:(?:private|protected|public|static|readonly|async)\s+)*[\w$]+\??\s*(?:=\s*(?:async\s*)?\([^)]*\)\s*(?::[^=]+)?=>|\([^)]*\)\s*(?::[^{]+)?)\s*\{\s*$/;

// Line `line` (1-based) is in a paragraph headed by a `reconnect:` mark: going up, a mark comes
// before a blank line or the enclosing method's declaration.
function markedAbove(line) {
  for (let l = line - 2; l >= 0; l--) {
    const text = rawLines[l];
    if (!text.trim() || DECLARATION.test(text)) return false;
    if (/\/[/*].*reconnect: |^\s*\*.*reconnect: /.test(text)) return true;
  }
  return false;
}

// A teardown at `i` needs no way back: its statement carries a mark, on its line or heading
// its paragraph.
const exempt = (src, i) => {
  const line = lineOf(src, i);
  return /reconnect: /.test(rawLines[line - 1] ?? '') || markedAbove(line);
};

// First teardown in src[start, end) that `rewire` does not put back, as an index; or -1.
function unrestored(src, { start, end }, rewire, seen = new Set()) {
  const body = src.slice(start, end);
  const claimed = [];
  const claim = (m) => claimed.push({ start: m.index, end: m.index + m[0].length });
  for (const m of body.matchAll(/\.removeEventListener\(\s*([^,]+?)\s*,\s*([^,)]+?)\s*[,)]/g)) {
    claim(m);
    const back = new RegExp(`addEventListener\\(\\s*${esc(m[1])}\\s*,\\s*${esc(m[2])}\\s*[,)]`);
    if (!back.test(rewire) && !exempt(src, start + m.index)) return start + m.index;
  }
  for (const m of body.matchAll(/this\.(\w+)\??\.(\w+)\??\.?\(/g)) {
    if (!TEARDOWN_VERB.test(m[2])) continue;
    claim(m);
    const x = esc(m[1]);
    const back = new RegExp(`this\\.${x}\\s*=[^=]|this\\.${x}\\??\\.${REWIRE_VERB}\\w*\\(`);
    if (!back.test(rewire) && !exempt(src, start + m.index)) return start + m.index;
  }
  for (const m of body.matchAll(/\bclear(?:Timeout|Interval)\(\s*([^)]*?)\s*\)/g)) {
    claim(m);
    const field = /^this\.(\w+)$/.exec(m[1]);
    const back = field
      ? new RegExp(`this\\.${esc(field[1])}\\s*=[^=]`)
      : /\bset(?:Timeout|Interval)\(/;
    if (!back.test(rewire) && !exempt(src, start + m.index)) return start + m.index;
  }
  for (const m of body.matchAll(/this\.(\w+)(?:\?\.)?\(/g)) {
    const name = m[1];
    const bare = name.replace(/^_+/, '');
    const verb = bare.match(TEARDOWN_VERB);
    const member = memberBody(src, name);
    if (!verb && !member) continue;
    claim(m);
    if (!member) {
      // A stored teardown (`this.stopWatching?.()`): the wiring must store a new one.
      if (!new RegExp(`this\\.${esc(name)}\\s*=[^=]`).test(rewire) && !exempt(src, start + m.index))
        return start + m.index;
      continue;
    }
    if (seen.has(name)) continue;
    seen.add(name);
    const inner = src.slice(member.start, member.end);
    TEARDOWN.lastIndex = 0;
    const tearsDown = TEARDOWN.test(inner);
    // A sibling on the same noun runs on connect (`stopTimers` → `startTimers`,
    // `holdTimers` → `resumeTimers`).
    const noun = esc(bare.slice(verb ? verb[0].length : (/^[a-z]+/.exec(bare)?.[0].length ?? 0)));
    const sibling = !!noun && new RegExp(`this\\.(?!${esc(name)}\\()_*\\w*${noun}\\(`).test(rewire);
    if (!verb && !tearsDown) continue; // An ordinary method: nothing to put back.
    if (exempt(src, start + m.index)) continue;
    if (unrestored(src, member, rewire, seen) !== -1 && !sibling) return start + m.index;
    // Nothing checkable inside: a sibling must run on connect.
    if (verb && !tearsDown && !sibling) return start + m.index;
  }
  for (const m of body.matchAll(TEARDOWN)) {
    if (!within(claimed, m.index + 1) && !exempt(src, start + m.index)) return start + m.index;
  }
  return -1;
}

function reconnectCheck(src, raw) {
  rawLines = raw.split('\n');

  const connected = [
    ...src.matchAll(/^[ \t]*(?:async\s+)?connectedCallback\(\)\s*(?::[^{]+)?\{/gm),
  ];
  const rewireRanges = reachable(
    src,
    connected.map((m) => {
      const open = m.index + m[0].length - 1;
      return { start: open + 1, end: closeOf(src, open) - 1 };
    }),
  );
  const rewire = rewireRanges.map((r) => src.slice(r.start, r.end)).join('\n');
  for (const m of src.matchAll(/^[ \t]*disconnectedCallback\(\)\s*(?::[^{]+)?\{/gm)) {
    const open = m.index + m[0].length - 1;
    const range = { start: open + 1, end: closeOf(src, open) - 1 };
    // No connectedCallback at all: whatever this tears down (directly or through a method it
    // calls) stays down after a move.
    if (connected.length === 0) {
      for (const r of reachable(src, [range])) {
        TEARDOWN.lastIndex = 0;
        const t = TEARDOWN.exec(src.slice(r.start, r.end));
        if (!t || exempt(src, r.start + t.index)) continue;
        return within([range], r.start + t.index) ? r.start + t.index : m.index;
      }
    }
    const at = unrestored(src, range, rewire);
    if (at !== -1) return at;
  }
  return -1;
}

/**
 * `child-observer`: child observers (`observeChildren`) always go through `whileConnected`,
 * inside its setup or in a method that setup calls, wherever else they are also called from
 * (`componentDidLoad` runs once, so an observer wired there is gone after the first move). An
 * exception is marked `// reconnect: <why>` on the observer's line or the line above. Unlike
 * `reconnect`, this has no baseline. Returns the offending index, or -1.
 */
function childObserverCheck(src, raw) {
  const rawLines = raw.split('\n');
  const setups = [...src.matchAll(/whileConnected\(/g)].map((m) => {
    const open = m.index + m[0].length - 1;
    return { start: open, end: closeOf(src, open) };
  });
  const wired = reachable(src, setups);
  for (const m of src.matchAll(/observeChildren\(/g)) {
    if (within(wired, m.index)) continue;
    const line = lineOf(src, m.index);
    if (rawLines.slice(Math.max(0, line - 2), line).some((l) => /reconnect: /.test(l))) continue;
    return m.index;
  }
  return -1;
}

/**
 * Components that tore down without re-wiring before the `reconnect` rule existed and are not
 * yet migrated to `whileConnected` (each wants its own move test first). Do not add to this
 * list: a new component uses `whileConnected`.
 */
const RECONNECT_BASELINE = new Set([
  'display/data-table/empty-tortilla-data-table.tsx',
  'display/data-table-primitive/empty-tortilla-data-table-primitive.tsx',
  'form/chat-composer/chat-composer.tsx',
]);

/**
 * Sentinel observers written before `utils/sentinel.ts` existed and not yet migrated. Do not add
 * to this list: a new sentinel uses `observeSentinel`.
 */
const SENTINEL_BASELINE = new Set(['layout/affix/affix.tsx']);

/**
 * `field-chrome`: the label / helper / error trio around one control is `empty-tortilla-field`'s
 * (a group's, `empty-tortilla-fieldset`'s). signature-pad and image-cropper once hand-rolled it,
 * without the `helper`/`error` slots or the required indicator the other controls have.
 * time-picker's inline columns are the one exception: a composed field (always or only with
 * something to show) either left an empty helper that composing pickers styled, or moved the
 * columns to a new parent when `invalid` / `helperText` changed, so focus fell to <body>.
 * Its spans keep the field's slots and `${id}-helper` / `${id}-error` ids.
 */
const FIELD_CHROME_HOMES = new Set([
  'form/field/field.tsx',
  'form/fieldset/fieldset.tsx',
  'form/time-picker/time-picker.tsx',
]);

/**
 * `composed-own-event`: a component composing `empty-tortilla-dialog` or `empty-tortilla-popover`
 * mirrors that overlay's `…Open` / `…Close` events onto its own state. An overlay nested in the
 * composed one (a consumer's confirm or tooltip in the panel, another composer's own overlay)
 * emits the same names and they bubble through it, so each handler bound there must return
 * early unless `isOwnEvent(e)` (utils/shield-events) — else closing the inner overlay closes
 * the composer. A handler is `this.name` (its body is read), an inline arrow (read as written),
 * or a trigger helper's `this.x.relayPopoverOpen` / `relayPopoverClose` (utils/select-trigger,
 * utils/typeable-trigger; their own bodies are read below). `<MentionList onPopoverEvent={…}>`
 * binds both popover events. Returns the offending binding's index, or -1.
 */
const RELAY_UTILS = ['utils/select-trigger.tsx', 'utils/typeable-trigger.ts'];
const relaysOwnEvent = RELAY_UTILS.every((file) => {
  const src = stripComments(readFileSync(join(ROOT, 'packages/core/src', file), 'utf8'));
  return ['relayPopoverOpen', 'relayPopoverClose'].every((name) => {
    const m = new RegExp(`\\b${name}:\\s*\\([^)]*\\)\\s*=>\\s*\\{`).exec(src);
    if (!m) return false;
    const open = m.index + m[0].length - 1;
    return /\bisOwnEvent\(/.test(src.slice(open, closeOf(src, open)));
  });
});
const COMPOSED_OVERLAYS = [
  { when: /<empty-tortilla-dialog\b/, binding: /onEmptyTortillaDialog(?:Open|Close)=\{/g },
  { when: /<empty-tortilla-popover\b/, binding: /onEmptyTortillaPopover(?:Open|Close)=\{/g },
  { when: /<MentionList\b/, binding: /\bonPopoverEvent=\{/g },
];

function composedOwnEventCheck(src) {
  for (const { when, binding } of COMPOSED_OVERLAYS) {
    if (!when.test(src)) continue;
    for (const m of src.matchAll(binding)) {
      const open = m.index + m[0].length - 1;
      const expr = src.slice(open + 1, closeOf(src, open) - 1).trim();
      const member = /^this\.(\w+)$/.exec(expr);
      if (member) {
        const body = memberBody(src, member[1]);
        if (!body || !/\bisOwnEvent\(/.test(src.slice(body.start, body.end))) return m.index;
      } else if (/^this\.\w+\.relayPopover(?:Open|Close)$/.test(expr)) {
        if (!relaysOwnEvent) return m.index;
      } else if (!/=>/.test(expr) || !/\bisOwnEvent\(/.test(expr)) return m.index;
    }
  }
  return -1;
}

/** Each rule: what to grep for, and where the one implementation lives. */
/**
 * `slotted-hidden`: a node carrying `hidden` that is handed to a composed component's slot and
 * can join after that component's first render (it sits under a condition: `&&`, `?:`, a
 * mapped list). The runtime that places slotted nodes writes `hidden` itself when it moves one,
 * off for a node that came late, over what the owner's render asked for, and nothing puts it
 * back: a "Required" meant only for `aria-describedby` was drawn once `required` was set after
 * load. Such a node is kept from being drawn by `NOT_DRAWN_STYLE` (utils/visually-hidden)
 * instead. A node that is always rendered is left alone by the runtime and may keep `hidden`.
 * Returns the offending index in `src`, or -1.
 */
let tsApi;
function slottedHiddenCheck(src, raw) {
  if (!/\bhidden\b/.test(src)) return -1;
  tsApi ??= createRequire(join(ROOT, 'packages/core/package.json'))('typescript');
  const ts = tsApi;
  const file = ts.createSourceFile('x.tsx', raw, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const K = ts.SyntaxKind;
  let found = -1;
  const visit = (node) => {
    if (found !== -1) return;
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const opening = ts.isJsxElement(node) ? node.openingElement : node;
      const hidden = opening.attributes.properties.some(
        (a) => ts.isJsxAttribute(a) && a.name.getText() === 'hidden',
      );
      if (hidden) {
        let p = node.parent;
        let late = false;
        while (p && !ts.isJsxElement(p) && !ts.isJsxFragment(p)) {
          if (
            ts.isConditionalExpression(p) ||
            ts.isFunctionLike(p) ||
            (ts.isBinaryExpression(p) &&
              [K.AmpersandAmpersandToken, K.BarBarToken, K.QuestionQuestionToken].includes(
                p.operatorToken.kind,
              ))
          )
            late = true;
          p = p.parent;
        }
        const parent = p && ts.isJsxElement(p) ? p.openingElement.tagName.getText() : '';
        if (late && (/^empty-tortilla-/.test(parent) || /^[A-Z]/.test(parent))) {
          const line = file.getLineAndCharacterOfPosition(opening.getStart()).line;
          // The same line in `src` (comments blanked, lines kept).
          found = src.split('\n').slice(0, line).join('\n').length + (line > 0 ? 1 : 0);
          return;
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

const RULES = [
  {
    id: 'form-internals',
    re: /\.attachInternals\?\.\(\)/,
    message: 'raw `attachInternals` — use `formControl` from utils/form-control',
  },
  {
    id: 'form-validity',
    re: /\.setValidity\(/,
    message:
      'hand-rolled `setValidity` — use the `validity` option of `formControl` (utils/form-control)',
  },
  {
    id: 'validity-anchor',
    // A raising `syncValidity` call with two to four arguments: no anchor, so a blocked native
    // submit cannot focus the control (`syncValidity(internals, false)` only clears).
    re: /syncValidity\(\s*this\._?internals,(?!\s*false\b)\s*[^,;]*(?:,[^,;]*){0,2}\);/,
    message:
      '`syncValidity` without an anchor — pass the focusable element the browser should focus and report against',
  },
  {
    id: 'helper-slot',
    // Either spelling: `describedBy`'s `helper: !!this.helperText`, or a hand-built id list's
    // `if (this.helperText) ids.push(`…-helper`)`.
    re: /helper:\s*!!this\.helperText\s*[,}\n]|if \(this\.helperText\)[^\n;]*-helper/,
    message:
      'helper presence from the prop alone — use `hasHelper(this.host, this.helperText)` from utils/form-control so slotted helper text is described too (a component with no helper slot marks it `// helper: no slot`)',
    allow: /helper: no slot/,
  },
  {
    id: 'state-ladder',
    re: /\?\s*'disabled'\s*:\s*this\.readonly\s*\?\s*'readonly'|if \(this\.(?:isDisabled|disabled)\) return 'disabled';\s*\n\s*if \(this\.(?:readonly|invalid)\) return/,
    message: 'hand-written state ladder — use `controlState` from utils/form-control',
  },
  {
    id: 'slot-presence',
    // A presence *check* (`!!…` or a `null` comparison), not a fetch of the slotted element.
    re: /!!\s*(?:\(?[^;]*?\|\|\s*)?this\.host\.querySelector\(['`]\[slot=|querySelector\(['`]\[slot=[^)]*\)\s*(?:!==|===)\s*null/,
    message: 'slot-presence check — use `hasSlotContent` from utils/slots',
  },
  {
    id: 'default-slot-detection',
    re: /host\.childNodes\)\.some\(/,
    message: 'default-slot detection — use `hasDefaultSlotContent` from utils/slots',
  },
  {
    id: 'child-observer',
    re: /new MutationObserver\(/,
    message: 'child-registry observer — use `observeChildren` from utils/observe-children',
  },
  {
    id: 'reduced-motion',
    re: /matchMedia\(/,
    message: 'reduced-motion query — use utils/reduced-motion',
  },
  {
    id: 'announcer',
    re: /aria-live=(?:"polite"|"assertive"|\{)[^\n]*style=\{SR_ONLY_STYLE\}|style=\{SR_ONLY_STYLE\}[^\n]*aria-live=/,
    message: 'visually-hidden live region — use `SrStatus` from utils/sr-status',
  },
  {
    id: 'clock-face',
    // The digit clock's two-digit padding, or the live-region repeat padding.
    re: /minimumIntegerDigits:\s*2|\\u200B`/,
    message:
      'digit clock or repeated-announcement padding by hand — use `clockParts` / `ClockFace` / `repeatableAnnouncement` from utils/clock-face',
  },
  {
    id: 'close-glyph',
    re: /&#x2715;|&#215;|&times;|✕|×/,
    message: 'close glyph — use `CloseIcon` from utils/icons',
  },
  {
    id: 'selector-escape',
    re: /\.replace\(\/\\\\\/g, '\\\\\\\\'\)/,
    message: 'selector escaping by hand — use `quoteSelectorValue` from utils/selector',
  },
  {
    id: 'token-template',
    re: /\.replace\('\{\w+\}'/,
    message: '`{token}` substitution by hand — use `fillTemplate` from utils/format',
  },
  {
    id: 'scroll-lock',
    re: /document\.body\.style\.overflow\s*=(?!=)/,
    message:
      "body scroll lock by hand — use `createFocusTrap` from utils/focus-trap (reference-counted across stacked modals, restores the page's own value)",
  },
  {
    id: 'focus-return',
    re: /[tT]rigger(?:El)?\??\.focus\(\)/,
    message:
      'focus returned to the trigger by hand — use `createFocusReturn` from utils/focusable (remembers the opener, finds the real focusable inside a wrapper, never steals focus from the page)',
  },
  {
    id: 'pointer-capture',
    re: /\.setPointerCapture\(|addEventListener\(\s*'pointermove'/,
    message:
      'hand-rolled pointer drag (capture / window move listeners) — use `startPointerDrag` from utils/drag (its `activation` covers a drag that waits for a threshold or a hold)',
  },
  {
    id: 'pointer-drag-result',
    // A bare `startPointerDrag(…);` statement: the caller set its drag state regardless.
    re: /^\s*startPointerDrag\(/m,
    message:
      '`startPointerDrag` result ignored — it refuses a second pointer; set drag state only when it returns true',
  },
  {
    id: 'long-press',
    // A touch timer started by hand: the pointer type tested for touch, then a timeout.
    re: /pointerType\s*[!=]==\s*'touch'[\s\S]{0,300}?setTimeout\(/,
    message:
      'touch long press by hand — use `onLongPress` from utils/long-press (move tolerance, pointercancel, the trailing click swallowed)',
  },
  {
    id: 'outside-dismiss',
    re: /(?:document|window)\.addEventListener\(\s*'pointerdown'/,
    message:
      'outside-press dismissal by hand — use `onPointerDownOutside` from utils/dismiss (a touch waits for a tap, so a scroll starting outside does not dismiss)',
  },
  {
    id: 'typeahead',
    re: /TYPEAHEAD_RESET_MS\s*=|[tT]ypeahead(?:Query|Buffer)\s*\+=/,
    message: 'typeahead buffer by hand — use `createTypeahead` from utils/typeahead',
  },
  {
    id: 'scroll-into-view',
    // `block: 'center'` centres in every scrollable ancestor, the page included.
    re: /scrollIntoView\(\{\s*block:\s*'center'/,
    message:
      "`scrollIntoView({ block: 'center' })` scrolls the page too — use `centerInScrollBox` from utils/scroll-within to scroll only the element's own box",
  },
  {
    id: 'ime-composition',
    re: /\.isComposing\b|keyCode\s*===?\s*229/,
    message: 'IME composition check by hand — use `isComposing` from utils/keys',
  },
  {
    // A live region reads only a change, so a repeated phrase is made to differ by a trailing
    // no-break space — once, in utils/sr-status (two local copies of it went silent on the
    // third repeat).
    id: 'announcement-repeat',
    re: /\\u00a0\$\/|\$\{\w+\}\\u00a0/,
    message:
      'repeat-announcement no-break-space trick by hand — use `nextAnnouncement` from utils/sr-status',
  },
  {
    // A component with a text input (or a contenteditable) and an Enter binding: the Enter an
    // IME sends to accept a candidate must not commit, pick or submit, so the file returns on
    // `isComposing(e)` somewhere. A file whose Enter handler is not on a text input says so.
    id: 'ime-guard',
    re: /key\s*[!=]==\s*'Enter'|case 'Enter'/,
    when: /<input\b|<textarea\b|contentEditable|contenteditable/,
    unless: /\bisComposing\(/,
    message:
      'Enter handler in a file with a text input but no `isComposing(e)` guard (utils/keys) — a composing IME’s Enter would commit; mark a non-text handler with `// keys: not a text input`',
    allow: /keys: not a text input/,
  },
  {
    // Reading digits in any script (`٢٠٢٦`, `２０２６`) back as ASCII — the inverse of what
    // `formatNumber` prints in such a locale.
    id: 'ascii-digits',
    re: /\\p\{Nd\}/,
    message: 'digits of another script read by hand — use `toAsciiDigits` from utils/number-format',
  },
  {
    id: 'reconnect',
    check: reconnectCheck,
    message:
      'torn down in `disconnectedCallback` with no way back after a DOM move — wire it through `whileConnected` from utils/while-connected (a teardown that needs no re-wiring is marked with a `// reconnect: <why>` comment heading its paragraph)',
    baseline: RECONNECT_BASELINE,
  },
  {
    id: 'child-observer',
    check: childObserverCheck,
    message:
      'child observer outside a `whileConnected` setup — it is gone after a DOM move; wire it through `whileConnected` from utils/while-connected',
  },
  {
    // A Tab stop and a region granted on a guess (`tabindex={canScroll ? '0' : undefined}` next
    // to `role={canScroll ? 'region' : …}`): code-block made every short block a stop and a
    // landmark that way. Whether a box scrolls is measured, by `ScrollRegion`.
    id: 'scroll-region',
    re: /tab[iI]ndex=\{[^{}]*\?[^{}]*\}\s+role=\{[^{}]*'region'|role=\{[^{}]*'region'[^{}]*\}\s+tab[iI]ndex=\{[^{}]*\?/,
    message:
      'scroll region granted by a static guess — use `ScrollRegion` from utils/scroll-region (tabindex, role and name only while the box really overflows)',
  },
  {
    id: 'select-trigger',
    // A `<button role="combobox">`: the select-only combobox trigger, built by hand.
    re: /<button\b[^<]*?\brole="combobox"/,
    message:
      'select-only combobox trigger by hand — use `SelectTrigger` and `createSelectTrigger` from utils/select-trigger (arrow keys open, focus leaving closes, the popover events are contained)',
  },
  {
    id: 'typeable-trigger-shell',
    // The typeable picker's `<input … aria-haspopup="dialog">` or its segmented open button,
    // written out again: date-picker and time-picker each carried a copy of this markup.
    re: /<input\b[^<]*?\baria-haspopup="dialog"|data-part="open-button"/,
    message:
      'typeable picker trigger markup by hand — use `TypeableTriggerShell` / `TypeableTriggerLabel` from utils/typeable-trigger-shell (input-wrapper, combobox input and icon, segmented open button and label)',
  },
  {
    id: 'range-value',
    // A step's decimals counted by hand (`String(step).split('.')`), or a value rounded to them
    // (`.toFixed(decimals)`): the precision a stepped value keeps lives in one place.
    re: /String\(\s*(?:this\.)?step\s*\)\.split\(|\.toFixed\(\s*decimals\s*\)/,
    message:
      'step precision by hand — use `snapToStep` / `stepFrom` / `roundToPrecision` from utils/range-value (the slider and the knob share it)',
  },
  {
    id: 'sentinel-observer',
    re: /new IntersectionObserver\(/,
    when: /data-part="[^"]*sentinel/,
    message:
      'sentinel `IntersectionObserver` by hand — use `observeSentinel` from utils/sentinel (resolved root, `rearm()` to report the current state, one teardown)',
    baseline: SENTINEL_BASELINE,
  },
  {
    id: 'slotted-hidden',
    check: slottedHiddenCheck,
    message:
      "a `hidden` node that can join a composed component's slot after its first render: the runtime writes `hidden` off when it places it, and the text is drawn — use `style={NOT_DRAWN_STYLE}` from utils/visually-hidden (and a `key`)",
  },
  {
    id: 'composed-own-event',
    check: composedOwnEventCheck,
    message:
      "composed dialog's or popover's open/close handled without `isOwnEvent(e)` (utils/shield-events) — a nested overlay's bubbling close would close this component too, and be hidden from the page",
  },
  {
    // Two copies of the count once disagreed on the unit (code points vs UTF-16 units), so the
    // count and Send told different stories about the same text.
    id: 'char-count',
    re: /fillTemplate\([^;]*\{\s*over:|Math\.max\(0,\s*this\.charCount\(\)\s*-/,
    message:
      'character count or over-limit wording by hand — use `countUnits`/`overBy`/`countText` from utils/char-count',
  },
  {
    id: 'field-chrome',
    re: /data-part="(?:helper|error)"/,
    message:
      'helper / error part rendered by hand — compose `empty-tortilla-field` (or `empty-tortilla-fieldset` for a group): its label, helper and error slots, ids and required indicator',
    baseline: FIELD_CHROME_HOMES,
  },
  {
    id: 'roving-tabindex',
    re: /tabIndex=\{[^}]*\?\s*0\s*:\s*-1\}/,
    message:
      'roving tabindex written per item — prefer `applyRovingTabindex` from utils/roving-focus (a declarative indicator list is the one accepted exception; mark it with `// roving: declarative`)',
    allow: /roving: declarative/,
  },
];

const findings = [];

// Id generation is checked over all of src (utils and plain `.ts` too, not only component
// `.tsx`) and the scaffold template, since a util or a generated component can reintroduce it.
// `crypto.randomUUID` exists only in a secure context: on a plain-http origin it throws.
const SRC = join(ROOT, 'packages/core/src');
const ID_UTIL = join(SRC, 'utils/id.ts');
const RANDOM_UUID = /crypto\??\.randomUUID\b/;
const walkSource = (dir) =>
  readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) return walkSource(full);
    return /\.tsx?$/.test(entry) && !/\.(?:stories|spec|e2e)\.tsx?$/.test(entry) ? [full] : [];
  });
for (const file of [...walkSource(SRC), join(ROOT, 'scripts/generate.mjs')]) {
  if (file === ID_UTIL) continue;
  const src = stripComments(readFileSync(file, 'utf8'));
  const m = src.match(RANDOM_UUID);
  if (!m) continue;
  findings.push({
    name: relative(ROOT, file),
    line: src.slice(0, m.index).split('\n').length,
    rule: {
      id: 'unique-id',
      message:
        '`crypto.randomUUID` (secure contexts only — throws on plain http) — use `uniqueId` from utils/id',
    },
  });
}

// The URL policy is checked over all of src too: a second scheme check (a safe-scheme list, a
// scheme-grammar regex, an `indexOf(':')` scheme test) drifts from the first — one read
// `?t=10:30` as a scheme and dropped valid links.
const URL_POLICY_UTIL = join(SRC, 'utils/sanitize-href.ts');
const URL_POLICY = /\[\s*'https?:',\s*'https?:'|\[a-z\]\[a-z0-9\+\.-\]\*\)?:/;
for (const file of walkSource(SRC)) {
  if (file === URL_POLICY_UTIL) continue;
  const src = stripComments(readFileSync(file, 'utf8'));
  const m = src.match(URL_POLICY);
  if (!m) continue;
  findings.push({
    name: relative(ROOT, file),
    line: src.slice(0, m.index).split('\n').length,
    rule: {
      id: 'url-policy',
      message:
        'a URL scheme check by hand — use `sanitizeHref` / `sanitizeUrl` from utils/sanitize-href (the one URL policy)',
    },
  });
}

for (const file of walk(COMPONENTS)) {
  if (/\.(?:stories|spec|e2e)\.tsx$/.test(file)) continue;
  const src = stripComments(readFileSync(file, 'utf8'));
  const raw = readFileSync(file, 'utf8');
  const name = relative(COMPONENTS, file);
  for (const rule of RULES) {
    const index = rule.check ? rule.check(src, raw) : (src.match(rule.re)?.index ?? -1);
    if (index === -1) continue;
    if (rule.when && !rule.when.test(src)) continue;
    if (rule.unless && rule.unless.test(src)) continue;
    if (rule.allow && rule.allow.test(raw)) continue;
    if (rule.baseline?.has(name.split('\\').join('/'))) continue;
    const line = src.slice(0, index).split('\n').length;
    findings.push({ name, line, rule });
  }
}

if (findings.length === 0) {
  console.log('No re-implemented mechanism found.');
} else {
  for (const f of findings.sort((a, b) => a.name.localeCompare(b.name))) {
    console.log(`${f.name}:${f.line}  [${f.rule.id}] ${f.rule.message}`);
  }
}
console.log(`${findings.length} finding(s).`);
process.exit(findings.length > 0 ? 1 : 0);
