import { beforeAll, expect } from 'vitest';
import { toHaveNoViolations } from './test-utils/axe';

declare module 'vitest' {
  // The type parameters repeat vitest's own declaration: TypeScript merges the two only when
  // they are identical.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- T is part of that declaration
  interface Matchers<R extends void | Promise<void> = void | Promise<void>, T = unknown> {
    toHaveNoViolations(): R;
  }
}

import * as mockDoc from '@stencil/core/mock-doc';

// ─── Stencil mock-DOM patches required by axe-core ───────────────────────────
//
// Stencil's testing bundle inlines its own copy of mock-doc (CJS), which is a
// separate module instance from the ESM @stencil/core/mock-doc imported here.
// Patching the ESM copy at module-evaluation time has no effect on the CJS copy
// that the Stencil runtime actually uses.
//
// Solution: apply the same patches BOTH at module level (for any ESM consumers)
// AND inside a beforeAll hook (where globalThis.HTMLElement and
// globalThis.document already point to the Stencil-runtime classes).

function applyMockDocPatches() {
  // ── getAttributeNames ─────────────────────────────────────────────────────
  // mock-doc elements have no getAttributeNames(); Stencil's slot relocation reaches for it
  // on forwarded `<slot slot="…">` elements. Derived from `attributes`, like the real thing.
  const elProto = (globalThis as any).HTMLElement?.prototype;
  if (elProto && typeof elProto.getAttributeNames !== 'function') {
    elProto.getAttributeNames = function getAttributeNames(this: Element) {
      return Array.from((this as any).attributes ?? []).map((a: any) => a.name);
    };
  }

  // ── NamedNodeMap ──────────────────────────────────────────────────────────
  // axe-core checks `window.NamedNodeMap instanceof`; the mock window must
  // expose it. Patch it both on globalThis and on the MockWindow prototype so
  // all instances (current and future) inherit it.
  const MockNamedNodeMap = (globalThis as any).NamedNodeMap ?? class NamedNodeMap {};
  if (typeof (globalThis as any).NamedNodeMap === 'undefined') {
    (globalThis as any).NamedNodeMap = MockNamedNodeMap;
  }
  const win = (globalThis as any).window;
  if (win && !Object.prototype.hasOwnProperty.call(Object.getPrototypeOf(win), 'NamedNodeMap')) {
    Object.defineProperty(Object.getPrototypeOf(win), 'NamedNodeMap', {
      get: () => MockNamedNodeMap,
      configurable: true,
      enumerable: false,
    });
  }

  // ── document.implementation.createHTMLDocument ────────────────────────────
  // axe-core calls document.implementation.createHTMLDocument() to preload
  // CSSOM. Patch via the MockDocument prototype rather than the instance:
  // newSpecPage calls resetDocument() before each test which deletes all own
  // properties off the document, so an instance-level patch is wiped every
  // time. A prototype-level patch survives those resets.
  if (globalThis.document) {
    const docProto = Object.getPrototypeOf(globalThis.document) as any;
    if (docProto && typeof docProto.implementation?.createHTMLDocument !== 'function') {
      docProto.implementation = {
        createHTMLDocument: () => new (globalThis.document.constructor as any)(),
      };
    }
  }

  // ── hasAttributes ─────────────────────────────────────────────────────────
  // axe-core calls node.hasAttributes(); Stencil's MockHTMLElement omits it.
  if (globalThis.HTMLElement && !globalThis.HTMLElement.prototype.hasAttributes) {
    globalThis.HTMLElement.prototype.hasAttributes = function (this: Element) {
      return this.attributes.length > 0;
    };
  }
  // MockSVGElement extends MockElement directly, NOT MockHTMLElement — the patch above
  // never reaches it, so any axe-audited render containing a real <svg> (a chevron icon,
  // say) crashes axe-core's own selector-data walk with "node.hasAttributes is not a
  // function" the moment it reaches that node. There's no globalThis.SVGElement to patch
  // directly (mock-doc doesn't expose one) — instead walk up from HTMLElement.prototype,
  // which shares that same MockElement ancestor, and patch it there once, covering every
  // element subtype (HTML and SVG alike) through inheritance.
  if (globalThis.HTMLElement) {
    let proto: any = globalThis.HTMLElement.prototype;
    while (proto && proto.constructor?.name !== 'MockElement') {
      proto = Object.getPrototypeOf(proto);
    }
    if (proto && !Object.prototype.hasOwnProperty.call(proto, 'hasAttributes')) {
      proto.hasAttributes = function (this: Element) {
        return this.attributes.length > 0;
      };
    }
  }

  // ── Node-type constants ───────────────────────────────────────────────────
  // axe-core's _getFlattenedTree checks node.nodeType === document.ELEMENT_NODE.
  // Stencil's MockDocument omits these constants, so every comparison returns
  // false, flattenTree returns undefined, and axe crashes with:
  //   "Cannot read properties of undefined (reading '0')"
  if (globalThis.document) {
    const proto = Object.getPrototypeOf(globalThis.document) as any;
    if (proto && proto.ELEMENT_NODE === undefined) {
      Object.assign(proto, {
        ELEMENT_NODE: 1,
        ATTRIBUTE_NODE: 2,
        TEXT_NODE: 3,
        CDATA_SECTION_NODE: 4,
        COMMENT_NODE: 8,
        DOCUMENT_NODE: 9,
        DOCUMENT_FRAGMENT_NODE: 11,
      });
    }
  }

  // ── ElementInternals stub ─────────────────────────────────────────────────
  // Stencil's mock-doc attachInternals() returns a Proxy whose get trap
  // unconditionally returns undefined, causing setValidity() to throw.
  // Replace it on the actual runtime HTMLElement prototype with a plain stub.
  if (
    globalThis.HTMLElement &&
    typeof (globalThis.HTMLElement.prototype as any).attachInternals === 'function'
  ) {
    (globalThis.HTMLElement.prototype as any).attachInternals = function () {
      return {
        setValidity: () => {},
        setFormValue: () => {},
        validity: { valid: true, customError: false, valueMissing: false },
        validationMessage: '',
      };
    };
  }
}

// Apply to ESM mock-doc instance at module-evaluation time (may help in some
// configurations where both ESM and CJS resolve to the same instance).
if (mockDoc.MockWindow) {
  const MockNamedNodeMap = class NamedNodeMap {};
  if (!Object.prototype.hasOwnProperty.call(mockDoc.MockWindow.prototype, 'NamedNodeMap')) {
    Object.defineProperty(mockDoc.MockWindow.prototype, 'NamedNodeMap', {
      get: () => MockNamedNodeMap,
      configurable: true,
      enumerable: false,
    });
  }
}

// mock-doc's classes do not declare the members patched in below.
const mockDocProto = (cls: { prototype: object } | undefined) =>
  cls?.prototype as Record<string, unknown> | undefined;

if (mockDoc.MockDocument && !mockDocProto(mockDoc.MockDocument)!.implementation) {
  mockDocProto(mockDoc.MockDocument)!.implementation = {
    createHTMLDocument: () => new mockDoc.MockDocument(),
  };
}

if (mockDoc.MockHTMLElement && !mockDocProto(mockDoc.MockHTMLElement)!.hasAttributes) {
  mockDocProto(mockDoc.MockHTMLElement)!.hasAttributes = function (this: Element) {
    return this.attributes.length > 0;
  };
}

// See the matching MockElement-ancestor patch in applyMockDocPatches() above for why SVG
// elements need their own coverage — MockSVGElement extends MockElement directly, not
// MockHTMLElement, so the patch above never reaches it. MockElement itself IS exported
// here, so no prototype-walk is needed for this ESM copy.
if (mockDoc.MockElement && !mockDocProto(mockDoc.MockElement)!.hasAttributes) {
  mockDocProto(mockDoc.MockElement)!.hasAttributes = function (this: Element) {
    return this.attributes.length > 0;
  };
}

if (mockDoc.MockDocument) {
  const proto = mockDoc.MockDocument.prototype as any;
  if (proto.ELEMENT_NODE === undefined) {
    Object.assign(proto, {
      ELEMENT_NODE: 1,
      ATTRIBUTE_NODE: 2,
      TEXT_NODE: 3,
      CDATA_SECTION_NODE: 4,
      COMMENT_NODE: 8,
      DOCUMENT_NODE: 9,
      DOCUMENT_FRAGMENT_NODE: 11,
    });
  }
}

if (mockDoc.MockHTMLElement) {
  mockDocProto(mockDoc.MockHTMLElement)!.attachInternals = function () {
    return {
      setValidity: () => {},
      setFormValue: () => {},
      validity: { valid: true, customError: false, valueMissing: false },
      validationMessage: '',
    };
  };
}

// ─── Missing browser globals ──────────────────────────────────────────────────

if (typeof (global as any).InputEvent === 'undefined') {
  (global as any).InputEvent = class InputEvent {
    type: string;
    bubbles: boolean;
    cancelable: boolean;
    target: EventTarget | null = null;

    constructor(type: string, init?: { bubbles?: boolean; cancelable?: boolean }) {
      this.type = type;
      this.bubbles = init?.bubbles ?? false;
      this.cancelable = init?.cancelable ?? false;
    }
  };
}

// ─── Runtime patches via beforeAll ───────────────────────────────────────────
// By the time beforeAll runs, @stencil/core/internal/testing has already
// executed its top-level code (setupGlobal), so globalThis.HTMLElement and
// globalThis.document point to the Stencil runtime's own MockHTMLElement /
// MockDocument — the classes that are actually used when running components.
beforeAll(() => {
  applyMockDocPatches();
});

expect.extend({ toHaveNoViolations });
