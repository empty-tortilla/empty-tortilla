import axeCore from 'axe-core';

export type AxeResults = axeCore.AxeResults;
export type AxeTarget = axeCore.ElementContext | string;

/** Run axe-core against an element, Document, or HTML string. */
export async function axe(target: AxeTarget, options?: axeCore.RunOptions): Promise<AxeResults> {
  ensureAxeGlobals();
  const context = typeof target === 'string' ? htmlToElement(target) : target;
  return axeCore.run(context, options ?? {});
}

function ensureAxeGlobals(): void {
  const g = globalThis as unknown as {
    window?: unknown;
    document?: { documentElement?: unknown };
    screen?: { orientation?: unknown };
    navigator?: { userAgent?: string };
    location?: { href?: string };
    getComputedStyle?: (el: unknown) => unknown;
  };
  if (typeof g.window === 'undefined' && typeof g.document !== 'undefined') {
    g.window = g;
  }
  if (typeof g.screen === 'undefined') {
    g.screen = { orientation: { type: 'landscape-primary', angle: 0 } };
  } else if (!g.screen.orientation) {
    g.screen.orientation = { type: 'landscape-primary', angle: 0 };
  }
  if (typeof g.navigator === 'undefined') {
    g.navigator = { userAgent: 'node' };
  }
  if (typeof g.location === 'undefined') {
    g.location = { href: 'http://localhost/' };
  }
  if (typeof g.getComputedStyle !== 'function') {
    g.getComputedStyle = () =>
      ({
        getPropertyValue: () => '',
      }) as unknown;
  }
}

function htmlToElement(html: string): Element {
  const doc = globalThis.document;
  const wrapper = doc.createElement('div');
  wrapper.innerHTML = html.trim();
  const child = wrapper.firstElementChild;
  if (!child) throw new Error(`axe(): could not parse HTML: ${html.slice(0, 80)}…`);
  // axe walks children from the document, so attach the parsed fragment.
  if (!child.ownerDocument || !child.ownerDocument.body.contains(child)) {
    doc.body.appendChild(child);
  }
  return child;
}

/** Vitest matcher — asserts the AxeResults has no violations. */
export function toHaveNoViolations(received: AxeResults) {
  const pass = received.violations.length === 0;
  if (pass) {
    return { pass: true, message: () => 'expected axe violations, but found none' };
  }
  const lines = received.violations.map((v) => {
    const nodes = v.nodes.map((n) => `    - ${n.target.join(' > ')}`).join('\n');
    return `  [${v.id}] ${v.help}\n${nodes}`;
  });
  return {
    pass: false,
    message: () =>
      `expected no axe violations, but got ${received.violations.length}:\n${lines.join('\n')}`,
  };
}
