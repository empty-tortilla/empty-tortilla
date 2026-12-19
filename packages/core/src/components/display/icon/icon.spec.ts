import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaIcon } from './icon';
import { FREE_ICON_SETS, PERMITTED_LICENSES } from './free-icon-sets';
import { FREE_ICON_SET_PREFIXES } from './free-icon-set-prefixes';
import { registerIcons, enableRemoteIcons, disableRemoteIcons } from '../../../icons';
import { iconStore } from '../../../icons/store';
import { iconToSvg, parseIconBody } from '../../../icons/svg';

const STAR = '<path fill="currentColor" d="M12 2l3 7h7l-6 4 2 7-6-4-6 4 2-7-6-4h7z"/>';

registerIcons({
  prefix: 'test',
  width: 24,
  height: 24,
  icons: {
    star: { body: STAR },
    wide: { body: '<rect width="32" height="16"/>', width: 32, height: 16 },
  },
  aliases: {
    'star-flipped': { parent: 'star', hFlip: true },
    'star-turned': { parent: 'star-flipped', rotate: 1 },
    loop: { parent: 'loop' },
  },
});

const svgOf = (page: { root?: Element | null }) =>
  page.root!.querySelector('[data-empty-tortilla-component-name="icon"]') as Element;

describe('free-icon-sets allowlist', () => {
  it("every entry's license is actually in the permitted set (guards against widening the allowlist by accident)", () => {
    for (const entry of FREE_ICON_SETS) {
      expect(PERMITTED_LICENSES.has(entry.license)).toBe(true);
    }
  });

  it('has no duplicate prefixes', () => {
    const prefixes = FREE_ICON_SETS.map((s) => s.prefix);
    expect(new Set(prefixes).size).toBe(prefixes.length);
  });

  it('the lean prefix set (free-icon-set-prefixes.ts) matches the rich list exactly', () => {
    const richPrefixes = new Set(FREE_ICON_SETS.map((s) => s.prefix));
    expect(FREE_ICON_SET_PREFIXES.size).toBe(richPrefixes.size);
    for (const prefix of richPrefixes) {
      expect(FREE_ICON_SET_PREFIXES.has(prefix)).toBe(true);
    }
  });
});

describe('registerIcons', () => {
  it('registers a whole set, filling in the set defaults', () => {
    expect(iconStore().icons.get('test:star')).toMatchObject({ width: 24, height: 24, left: 0 });
    expect(iconStore().icons.get('test:wide')).toMatchObject({ width: 32, height: 16 });
  });

  it('resolves aliases, adding up turns and flips through the chain', () => {
    expect(iconStore().icons.get('test:star-flipped')).toMatchObject({ body: STAR, hFlip: true });
    expect(iconStore().icons.get('test:star-turned')).toMatchObject({ hFlip: true, rotate: 1 });
  });

  it('skips an alias that points at itself', () => {
    expect(iconStore().icons.has('test:loop')).toBe(false);
  });

  it('registers single icons keyed by their full name', () => {
    registerIcons({ 'single:dot': { body: '<circle cx="8" cy="8" r="4"/>' } });
    expect(iconStore().icons.get('single:dot')).toMatchObject({ width: 16, height: 16 });
  });

  it('ignores entries that are not icons', () => {
    registerIcons({ nocolon: { body: '<path/>' }, 'x:y': { body: 3 } } as never);
    expect(iconStore().icons.has('nocolon')).toBe(false);
    expect(iconStore().icons.has('x:y')).toBe(false);
  });
});

describe('icon body cleaning', () => {
  const clean = (body: string) => JSON.stringify(parseIconBody(body));

  it('drops scripts, styles, foreign objects, links and images with everything inside', () => {
    const out = clean(
      '<script>alert(1)</script><style>*{}</style><foreignObject><div/></foreignObject>' +
        '<a href="https://x.test"><path d="M0"/></a><image href="https://x.test/p.png"/><path d="M1"/>',
    );
    expect(out).not.toMatch(/script|style|foreignObject|"a"|image|M0|alert/);
    expect(out).toContain('M1');
  });

  it('drops event handlers, namespaces, outside links and outside url() values', () => {
    const [node] = parseIconBody(
      '<path onload="alert(1)" ONCLICK="x" xmlns:xlink="http://www.w3.org/1999/xlink" ' +
        'fill="url(https://x.test/a.svg#p)" stroke="url(#ok)" d="M0"/>',
    ) as Array<{ attrs: Record<string, string> }>;
    expect(node.attrs).toEqual({ stroke: 'url(#ok)', d: 'M0' });
    const [use] = parseIconBody('<use href="https://x.test/a.svg#x"/>') as Array<{
      attrs: Record<string, string>;
    }>;
    expect(use.attrs).toEqual({});
    expect(clean('<use xlink:href="#local"/>')).toContain('"href":"#local"');
    expect(clean('<use href="javascript:alert(1)"/>')).not.toContain('javascript');
  });

  it('drops animations that target an event handler or a link', () => {
    expect(clean('<set attributeName="onmouseover" to="alert(1)"/>')).toBe('[]');
    expect(clean('<animate attributeName="href" values="javascript:alert(1)"/>')).toBe('[]');
    expect(clean('<animate attributeName="opacity" values="0;1" dur="1s"/>')).toContain('opacity');
  });

  it('keeps safe style declarations, apart from outside url()', () => {
    const [node] = parseIconBody(
      '<path style="fill: red; background: url(https://x.test/a.png); stroke: url(#g)" d="M0"/>',
    ) as Array<{ style: Record<string, string> }>;
    expect(node.style).toEqual({ fill: 'red', stroke: 'url(#g)' });
  });

  it('decodes entities and keeps text only where SVG draws text', () => {
    expect(clean('<text x="0">a &amp; b &#x3c;</text>')).toContain('a & b <');
    expect(clean('<g>loose</g>')).not.toContain('loose');
  });

  it('refuses markup it cannot read', () => {
    expect(parseIconBody('<path d="M0">')).toBeNull();
    expect(parseIconBody('<g><path/></rect>')).toBeNull();
    expect(parseIconBody('a < b')).toBeNull();
  });

  it('gives every instance its own ids and points the references at them', () => {
    const svg = iconToSvg(
      {
        body:
          '<defs><linearGradient id="g"><stop offset="0"/></linearGradient></defs>' +
          '<path fill="url(#g)" d="M0"/><use href="#g"/><animate begin="g.end" attributeName="x"/>',
        width: 16,
        height: 16,
        left: 0,
        top: 0,
        rotate: 0,
        hFlip: false,
        vFlip: false,
      },
      'u1',
    )!;
    const text = JSON.stringify(svg.children);
    expect(text).toContain('"id":"u1-g"');
    expect(text).toContain('url(#u1-g)');
    expect(text).toContain('"href":"#u1-g"');
    expect(text).toContain('"begin":"u1-g.end"');
  });
});

describe('empty-tortilla-icon', () => {
  describe('size', () => {
    it('treats a numeric attribute string as px', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaIcon],
        html: `<empty-tortilla-icon icon="test:star" size="22"></empty-tortilla-icon>`,
      });
      expect((svgOf(page) as HTMLElement).style.getPropertyValue('font-size')).toBe('22px');
    });

    it('passes a CSS length through unchanged', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaIcon],
        html: `<empty-tortilla-icon icon="test:star" size="1.5rem"></empty-tortilla-icon>`,
      });
      expect((svgOf(page) as HTMLElement).style.getPropertyValue('font-size')).toBe('1.5rem');
    });
  });

  it('draws a registered icon as an inline svg, 1em high', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaIcon],
      html: `<empty-tortilla-icon icon="test:star"></empty-tortilla-icon>`,
    });
    const svg = svgOf(page);
    expect(svg.tagName.toLowerCase()).toBe('svg');
    expect(svg.getAttribute('data-state')).toBe('ready');
    expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(svg.getAttribute('width')).toBe('1em');
    expect(svg.getAttribute('height')).toBe('1em');
    expect(svg.querySelector('path')!.getAttribute('d')).toContain('M12 2');
  });

  it('keeps the aspect ratio of a non-square icon', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaIcon],
      html: `<empty-tortilla-icon icon="test:wide"></empty-tortilla-icon>`,
    });
    expect(svgOf(page).getAttribute('width')).toBe('2em');
    expect(svgOf(page).getAttribute('viewBox')).toBe('0 0 32 16');
  });

  it('turns and flips an alias with a transform group', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaIcon],
      html: `<empty-tortilla-icon icon="test:star-turned"></empty-tortilla-icon>`,
    });
    expect(svgOf(page).querySelector('g')!.getAttribute('transform')).toBe(
      'rotate(90 12 12) translate(24 0) scale(-1 1)',
    );
  });

  it('draws an empty 1em box and warns once for an icon that is not registered', async () => {
    vi.useFakeTimers();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const page = await newSpecPage({
      components: [EmptyTortillaIcon],
      html: `<empty-tortilla-icon icon="nope:missing"></empty-tortilla-icon>
             <empty-tortilla-icon icon="nope:missing"></empty-tortilla-icon>`,
    });
    const svg = page.body.querySelector('[data-empty-tortilla-component-name="icon"]')!;
    expect(svg.getAttribute('data-state')).toBe('missing');
    expect(svg.getAttribute('width')).toBe('1em');
    expect(svg.children.length).toBe(0);
    vi.runAllTimers();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('registerIcons');
    warn.mockRestore();
    vi.useRealTimers();
  });

  it('draws the icon once its set is registered later', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const page = await newSpecPage({
      components: [EmptyTortillaIcon],
      html: `<empty-tortilla-icon icon="late:dot"></empty-tortilla-icon>`,
    });
    expect(svgOf(page).getAttribute('data-state')).toBe('missing');
    registerIcons({ prefix: 'late', icons: { dot: { body: '<circle r="4"/>' } } });
    await new Promise((r) => setTimeout(r));
    await page.waitForChanges();
    expect(svgOf(page).getAttribute('data-state')).toBe('ready');
    expect(svgOf(page).querySelector('circle')).not.toBeNull();
    vi.restoreAllMocks();
  });

  it('stops listening to the registry while disconnected', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaIcon],
      html: `<empty-tortilla-icon icon="test:star"></empty-tortilla-icon>`,
    });
    const before = iconStore().listeners.size;
    const el = page.root!;
    el.remove();
    expect(iconStore().listeners.size).toBe(before - 1);
    page.body.appendChild(el);
    expect(iconStore().listeners.size).toBe(before);
  });

  it('sets aria-hidden on the svg in every case', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaIcon],
      html: `<empty-tortilla-icon icon="test:star" aria-label="Favourite"></empty-tortilla-icon>`,
    });
    expect(svgOf(page).getAttribute('aria-hidden')).toBe('true');
  });

  it('sets role=img on host and exposes aria-label when ariaLabel is provided', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaIcon],
      html: `<empty-tortilla-icon icon="test:star" aria-label="Favorite"></empty-tortilla-icon>`,
    });
    expect(page.root!.getAttribute('role')).toBe('img');
    expect(page.root!.getAttribute('aria-label')).toBe('Favorite');
    expect(page.root!.getAttribute('aria-hidden')).toBeNull();
  });

  it('sets aria-hidden on host when no ariaLabel is provided', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaIcon],
      html: `<empty-tortilla-icon icon="test:star"></empty-tortilla-icon>`,
    });
    expect(page.root!.getAttribute('aria-hidden')).toBe('true');
    expect(page.root!.getAttribute('role')).toBe('presentation');
  });

  it('applies outerClass and color to the outer element', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaIcon],
      html: `<empty-tortilla-icon icon="test:star" outer-class="text-blue-500" color="red"></empty-tortilla-icon>`,
    });
    expect(svgOf(page).classList.contains('text-blue-500')).toBe(true);
    expect((svgOf(page) as HTMLElement).style.getPropertyValue('color')).toBe('red');
  });

  it('passes accessibility audit', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaIcon],
      html: `<empty-tortilla-icon icon="test:star" aria-label="Star icon"></empty-tortilla-icon>`,
    });
    const results = await axe(`<main>${page.root!.outerHTML}</main>`);
    expect(results).toHaveNoViolations();
  });
});

describe('remote mode (opt-in)', () => {
  afterEach(() => {
    disableRemoteIcons();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('fetches nothing unless enabled', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const page = await newSpecPage({
      components: [EmptyTortillaIcon],
      html: `<empty-tortilla-icon icon="lucide:unregistered-a"></empty-tortilla-icon>`,
    });
    await page.waitForChanges();
    expect(fetch).not.toHaveBeenCalled();
    expect(svgOf(page).getAttribute('data-state')).toBe('missing');
  });

  it('batches one request per set to the one endpoint, without cookies or referrer', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const fetch = vi.fn(async () => ({
      ok: true,
      json: async () => (
        await gate,
        {
          prefix: 'lucide',
          icons: {
            'remote-a': { body: '<path onload="alert(1)" d="M1"/><script>alert(2)</script>' },
            'remote-b': { body: '<path d="M2"/>' },
          },
        }
      ),
    }));
    vi.stubGlobal('fetch', fetch);
    enableRemoteIcons({ endpoint: 'https://icons.example.test/' });
    const page = await newSpecPage({
      components: [EmptyTortillaIcon],
      html: `<empty-tortilla-icon icon="lucide:remote-a"></empty-tortilla-icon>
             <empty-tortilla-icon icon="lucide:remote-b"></empty-tortilla-icon>`,
    });
    expect(svgOf(page).getAttribute('data-state')).toBe('loading');
    release();
    await new Promise((r) => setTimeout(r));
    await page.waitForChanges();
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    // Icons from earlier tests on this page that were waiting may join the same request.
    expect(url).toMatch(/^https:\/\/icons\.example\.test\/lucide\.json\?icons=remote-a,remote-b\b/);
    expect(init).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' });
    const svg = svgOf(page);
    expect(svg.getAttribute('data-state')).toBe('ready');
    expect(svg.querySelector('path')!.getAttribute('onload')).toBeNull();
    expect(svg.querySelector('script')).toBeNull();
  });

  it('marks an icon the host does not have as missing', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ prefix: 'lucide', icons: {}, not_found: ['remote-gone'] }),
      })),
    );
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    enableRemoteIcons();
    const page = await newSpecPage({
      components: [EmptyTortillaIcon],
      html: `<empty-tortilla-icon icon="lucide:remote-gone"></empty-tortilla-icon>`,
    });
    await new Promise((r) => setTimeout(r));
    await page.waitForChanges();
    expect(svgOf(page).getAttribute('data-state')).toBe('missing');
  });

  it('refuses a set whose licence is not on the allowlist, without fetching', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    enableRemoteIcons();
    const page = await newSpecPage({
      components: [EmptyTortillaIcon],
      // twemoji is CC-BY-4.0 (attribution required): not on the allowlist.
      html: `<empty-tortilla-icon icon="twemoji:grinning-face"></empty-tortilla-icon>`,
    });
    vi.runAllTimers();
    expect(svgOf(page).getAttribute('data-state')).toBe('unsupported');
    expect(fetch).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledWith(expect.stringContaining('twemoji'));
    vi.useRealTimers();
  });
});
