import { newSpecPage } from '@stencil/core/testing';
import { readHash, setDisclosureHidden, supportsUntilFound, writeHash } from './disclosure';

async function panel() {
  const page = await newSpecPage({ components: [], html: `<div id="p">Body</div>` });
  return page.doc.querySelector('#p') as HTMLElement;
}

/** Pretends the engine implements `beforematch` (mock-doc does not), until `afterEach`. */
const fakeBeforematch = () =>
  ((HTMLElement.prototype as unknown as Record<string, unknown>).onbeforematch = null);
const removeBeforematch = () => {
  if (typeof HTMLElement !== 'undefined')
    delete (HTMLElement.prototype as unknown as Record<string, unknown>).onbeforematch;
};

describe('supportsUntilFound', () => {
  afterEach(removeBeforematch);

  it('is false without HTMLElement, and where it has no onbeforematch (mock-doc)', async () => {
    const hadElement = typeof HTMLElement !== 'undefined';
    if (!hadElement) expect(supportsUntilFound()).toBe(false);
    await panel();
    expect(supportsUntilFound()).toBe(false);
  });

  it('is true where it has', async () => {
    await panel();
    fakeBeforematch();
    expect(supportsUntilFound()).toBe(true);
  });
});

describe('setDisclosureHidden', () => {
  afterEach(removeBeforematch);

  it('hides with a plain hidden where until-found is not supported', async () => {
    const el = await panel();
    setDisclosureHidden(el, true, true);
    expect(el.getAttribute('hidden')).toBe('');
  });

  it('hides with until-found when asked and supported, plain hidden when not asked', async () => {
    const el = await panel();
    fakeBeforematch();
    setDisclosureHidden(el, true, true);
    expect(el.getAttribute('hidden')).toBe('until-found');
    setDisclosureHidden(el, true, false);
    expect(el.getAttribute('hidden')).toBe('');
  });

  it('shows by removing hidden', async () => {
    const el = await panel();
    setDisclosureHidden(el, true, false);
    setDisclosureHidden(el, false, false);
    expect(el.hasAttribute('hidden')).toBe(false);
  });

  it('writes only on a change', async () => {
    const el = await panel();
    const set = vi.spyOn(el, 'setAttribute');
    const remove = vi.spyOn(el, 'removeAttribute');
    setDisclosureHidden(el, false, false);
    expect(remove).not.toHaveBeenCalled();
    setDisclosureHidden(el, true, false);
    setDisclosureHidden(el, true, false);
    expect(set).toHaveBeenCalledTimes(1);
  });
});

describe('readHash / writeHash', () => {
  const realLocation = Object.getOwnPropertyDescriptor(globalThis, 'location');
  const realHistory = Object.getOwnPropertyDescriptor(globalThis, 'history');
  let href = 'https://example.com/page?q=1';
  const replaceState = vi.fn((_state: unknown, _title: string, url: string) => {
    href = url;
  });

  beforeEach(() => {
    href = 'https://example.com/page?q=1';
    replaceState.mockClear();
    Object.defineProperty(globalThis, 'location', {
      configurable: true,
      get: () => ({
        get href() {
          return href;
        },
        get hash() {
          return new URL(href).hash;
        },
      }),
    });
    Object.defineProperty(globalThis, 'history', {
      configurable: true,
      value: { state: { keep: true }, replaceState },
    });
  });

  afterEach(() => {
    if (realLocation) Object.defineProperty(globalThis, 'location', realLocation);
    else delete (globalThis as Record<string, unknown>).location;
    if (realHistory) Object.defineProperty(globalThis, 'history', realHistory);
    else delete (globalThis as Record<string, unknown>).history;
  });

  it('reads the fragment without its #, decoded, and "" without one', () => {
    expect(readHash()).toBe('');
    href = 'https://example.com/#section%20two';
    expect(readHash()).toBe('section two');
  });

  it('returns the raw fragment when it does not decode', () => {
    href = 'https://example.com/#100%';
    expect(readHash()).toBe('100%');
  });

  it('writes the fragment through replaceState, keeping the history state', () => {
    writeHash('faq item');
    expect(replaceState).toHaveBeenCalledWith(
      { keep: true },
      '',
      'https://example.com/page?q=1#faq%20item',
    );
    expect(readHash()).toBe('faq item');
  });

  it('clears the fragment without leaving a trailing #', () => {
    href = 'https://example.com/page#a';
    writeHash(null);
    expect(href).toBe('https://example.com/page');
  });

  it('does not write when the fragment already matches', () => {
    href = 'https://example.com/#a';
    writeHash('a');
    writeHash('');
    href = 'https://example.com/';
    writeHash(null);
    expect(replaceState).toHaveBeenCalledTimes(1); // only the '' write from '#a'
  });

  it('is a no-op without location or history', () => {
    delete (globalThis as Record<string, unknown>).location;
    expect(readHash()).toBe('');
    expect(() => writeHash('x')).not.toThrow();
    expect(replaceState).not.toHaveBeenCalled();
  });
});
