// `Env` is filled in by the build (stencil.config.ts `env`); the spec gives it the two values.
vi.mock('@stencil/core', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@stencil/core')>()),
  Env: {
    PREHYDRATE_KEYFRAMES: '@keyframes empty-tortilla-prehydrate{to{visibility:visible}}',
    PREHYDRATE_HIDE: 'visibility:hidden',
  },
}));

import { hidePrehydration } from './prehydrate';

const SHEET = Symbol.for('empty-tortilla.prehydrate');

/** A constructable stylesheet as far as `hidePrehydration` uses one. */
class FakeSheet {
  cssRules: string[] = [];
  insertRule(rule: string, index = 0) {
    this.cssRules.splice(index, 0, rule);
    return index;
  }
}

describe('hidePrehydration', () => {
  let adopted: FakeSheet[];
  beforeEach(() => {
    adopted = [];
    delete (globalThis as Record<symbol, unknown>)[SHEET];
    vi.stubGlobal('CSSStyleSheet', FakeSheet);
    vi.stubGlobal('document', {
      get adoptedStyleSheets() {
        return adopted;
      },
      set adoptedStyleSheets(v: FakeSheet[]) {
        adopted = v;
      },
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete (globalThis as Record<symbol, unknown>)[SHEET];
  });

  it('adopts one sheet for the page and adds a rule per tag, keyframes first', () => {
    hidePrehydration('empty-tortilla-button');
    hidePrehydration('empty-tortilla-dialog');
    expect(adopted).toHaveLength(1);
    const rules = adopted[0].cssRules;
    expect(rules).toHaveLength(3);
    expect(rules[0]).toBe('@keyframes empty-tortilla-prehydrate{to{visibility:visible}}');
    expect(rules[1]).toBe(
      ':where(empty-tortilla-button):where(:defined:not(.hydrated)){visibility:hidden}',
    );
    expect(rules[2]).toContain(':where(empty-tortilla-dialog)');
  });

  it('keeps the page’s own adopted sheets', () => {
    const theirs = new FakeSheet();
    adopted = [theirs];
    hidePrehydration('empty-tortilla-switch');
    expect(adopted[0]).toBe(theirs);
    expect(adopted).toHaveLength(2);
  });

  it('shares the sheet through the global, so two copies of the library add to one', () => {
    hidePrehydration('empty-tortilla-a');
    const sheet = (globalThis as Record<symbol, unknown>)[SHEET];
    hidePrehydration('empty-tortilla-b');
    expect((globalThis as Record<symbol, unknown>)[SHEET]).toBe(sheet);
    expect(adopted).toEqual([sheet]);
  });

  it('skips the hiding where constructable stylesheets are missing', () => {
    vi.stubGlobal('CSSStyleSheet', undefined);
    expect(() => hidePrehydration('empty-tortilla-x')).not.toThrow();
    expect(adopted).toEqual([]);
  });
});
