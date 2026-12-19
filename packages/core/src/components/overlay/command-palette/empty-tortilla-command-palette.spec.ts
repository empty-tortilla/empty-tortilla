import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaCommandPalette } from './empty-tortilla-command-palette';
import { EmptyTortillaListbox } from '../../form/listbox/listbox';
import { EmptyTortillaDialog } from '../dialog/dialog';
import { EmptyTortillaFocusTrap } from '../../interactive/focus-trap/focus-trap';
import { EmptyTortillaCommandPaletteItem } from './empty-tortilla-command-palette-item';
import { EmptyTortillaCommandPaletteGroup } from './empty-tortilla-command-palette-group';

const COMPONENTS = [
  EmptyTortillaCommandPalette,
  EmptyTortillaDialog,
  EmptyTortillaFocusTrap,
  EmptyTortillaCommandPaletteItem,
  EmptyTortillaCommandPaletteGroup,
  EmptyTortillaListbox,
];

const BASIC_HTML = `
  <empty-tortilla-command-palette label="Command palette">
    <button slot="trigger">Open</button>
    <empty-tortilla-command-palette-item value="new-file" label="New File" keywords="create,file"></empty-tortilla-command-palette-item>
    <empty-tortilla-command-palette-item value="open-file" label="Open File"></empty-tortilla-command-palette-item>
    <empty-tortilla-command-palette-item value="save" label="Save" disabled></empty-tortilla-command-palette-item>
  </empty-tortilla-command-palette>
`;

/**
 * The entries of the announcer inside the panel, in `lane`, once its first write and the pause
 * typing must make are over.
 */
async function said(
  page: { root?: Element | null; waitForChanges(): Promise<void> },
  lane = 'polite',
): Promise<string[]> {
  await new Promise((r) => setTimeout(r, 700));
  await page.waitForChanges();
  return Array.from(
    page.root!.querySelectorAll(`[data-part="announcer"] [data-lane="${lane}"] > div`),
  ).map((e) => e.textContent ?? '');
}

describe('empty-tortilla-command-palette', () => {
  describe('rendering', () => {
    it('renders overlay and panel', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      expect(page.root!.querySelector('[data-part="overlay"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="panel"]')).not.toBeNull();
    });

    it('overlay is hidden by default', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      expect(page.root!.querySelector('[data-part="overlay"]')!.hasAttribute('hidden')).toBe(true);
    });

    it('panel has role="dialog"', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('role')).toBe('dialog');
    });

    it('input has role="combobox"', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      expect(page.root!.querySelector('[data-part="input"]')!.getAttribute('role')).toBe(
        'combobox',
      );
    });

    it('list has role="listbox"', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      expect(page.root!.querySelector('[role="listbox"]')).not.toBeNull();
    });

    it('the active option is the one aria-selected="true" (listbox popup pattern)', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      const opts = Array.from(page.root!.querySelectorAll('[role="option"]'));
      expect(opts.length).toBeGreaterThan(1);
      const input = page.root!.querySelector('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      const activeId = input.getAttribute('aria-activedescendant');
      expect(activeId).toBeTruthy();
      for (const o of opts) {
        expect(o.getAttribute('aria-selected')).toBe(o.id === activeId ? 'true' : 'false');
      }
    });

    it('input aria-controls points to the list id', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      const input = page.root!.querySelector('[data-part="input"]')!;
      // list is only rendered when open — check attr on input
      const controls = input.getAttribute('aria-controls');
      expect(controls).toBeTruthy();
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      const listEl = page.root!.querySelector('[role="listbox"]')!;
      expect(listEl.id).toBe(controls);
    });

    it('defaultOpen opens on load', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-command-palette label="Palette" default-open>
          <empty-tortilla-command-palette-item value="a" label="Alpha"></empty-tortilla-command-palette-item>
        </empty-tortilla-command-palette>`,
      });
      const overlay = page.root!.querySelector('[data-part="overlay"]')!;
      expect(overlay.getAttribute('data-state')).toBe('open');
      expect(overlay.hasAttribute('hidden')).toBe(false);
    });

    it('applies *Class props to correct parts', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-command-palette
          label="Palette"
          overlay-class="ov"
          panel-class="pan"
          input-class="inp"
        ></empty-tortilla-command-palette>`,
      });
      expect(page.root!.querySelector('[data-part="overlay"]')!.classList.contains('ov')).toBe(
        true,
      );
      expect(page.root!.querySelector('[data-part="panel"]')!.classList.contains('pan')).toBe(true);
      expect(page.root!.querySelector('[data-part="input"]')!.classList.contains('inp')).toBe(true);
    });

    it('bodyClass reaches the composed dialog body, which holds the search and the results', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-command-palette label="Palette" body-class="bod"></empty-tortilla-command-palette>`,
      });
      const body = page.root!.querySelector<HTMLElement>('[data-part="body"]')!;
      expect(body.classList.contains('bod')).toBe(true);
      expect(body.querySelector('[data-part="input-wrapper"]')).not.toBeNull();
      expect(body.querySelector('[data-part="list"]')).not.toBeNull();
    });
  });

  describe('open / close', () => {
    it('show() opens the palette', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="overlay"]')!.getAttribute('data-state')).toBe(
        'open',
      );
      expect(page.root!.querySelector('[data-part="overlay"]')!.hasAttribute('hidden')).toBe(false);
    });

    it('hide() closes the palette', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-command-palette label="Palette" default-open></empty-tortilla-command-palette>`,
      });
      await (page.rootInstance as EmptyTortillaCommandPalette).hide();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="overlay"]')!.getAttribute('data-state')).toBe(
        'closed',
      );
    });

    it('emits emptyTortillaCommandPaletteOpen when opening', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCommandPaletteOpen', spy);
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('emits emptyTortillaCommandPaletteClose when closing', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-command-palette label="Palette" default-open></empty-tortilla-command-palette>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCommandPaletteClose', spy);
      await (page.rootInstance as EmptyTortillaCommandPalette).hide();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('controlled open prop opens the palette', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      const instance = page.rootInstance as any;
      instance.open = true;
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="overlay"]')!.getAttribute('data-state')).toBe(
        'open',
      );
    });

    it('controlled open prop closes the palette', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-command-palette label="Palette" default-open></empty-tortilla-command-palette>`,
      });
      const instance = page.rootInstance as any;
      instance.open = false;
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="overlay"]')!.getAttribute('data-state')).toBe(
        'closed',
      );
    });

    it('panel has aria-modal="true" when open', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('aria-modal')).toBe(
        'true',
      );
    });
  });

  describe('opening shortcut', () => {
    const press = (target: EventTarget, init: KeyboardEventInit) => {
      const e = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
      target.dispatchEvent(e);
      return e;
    };
    const make = (attrs = '', before = '') =>
      newSpecPage({
        components: COMPONENTS,
        html: `${before}<empty-tortilla-command-palette label="Palette" ${attrs}>
          <empty-tortilla-command-palette-item value="a" label="Alpha"></empty-tortilla-command-palette-item>
        </empty-tortilla-command-palette>`,
      });
    const opens = (page: Awaited<ReturnType<typeof make>>) => {
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCommandPaletteOpen', spy);
      return spy;
    };

    it('Alt+K opens it by default, and the host shows the keys as data-shortcut', async () => {
      const page = await make();
      expect(page.root!.getAttribute('data-shortcut')).toBe('Alt+K');
      const spy = opens(page);
      const e = press(page.doc, { key: 'k', code: 'KeyK', altKey: true });
      await page.waitForChanges();
      expect(e.defaultPrevented).toBe(true);
      expect(page.root!.hasAttribute('open')).toBe(true);
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('a custom shortcut opens it and the default no longer does', async () => {
      const page = await make('shortcut="mod+shift+p"');
      expect(page.root!.getAttribute('data-shortcut')).toBe('Ctrl+Shift+P');
      press(page.doc, { key: 'k', altKey: true });
      await page.waitForChanges();
      expect(page.root!.hasAttribute('open')).toBe(false);
      press(page.doc, { key: 'P', ctrlKey: true, shiftKey: true });
      await page.waitForChanges();
      expect(page.root!.hasAttribute('open')).toBe(true);
    });

    it('a shortcut changed after load takes over at once', async () => {
      const page = await make();
      page.root!.setAttribute('shortcut', 'mod+j');
      await page.waitForChanges();
      expect(page.root!.getAttribute('data-shortcut')).toBe('Ctrl+J');
      press(page.doc, { key: 'j', ctrlKey: true });
      await page.waitForChanges();
      expect(page.root!.hasAttribute('open')).toBe(true);
    });

    it('"" turns it off and drops data-shortcut', async () => {
      const page = await make('shortcut=""');
      expect(page.root!.hasAttribute('data-shortcut')).toBe(false);
      const e = press(page.doc, { key: 'k', altKey: true });
      await page.waitForChanges();
      expect(e.defaultPrevented).toBe(false);
      expect(page.root!.hasAttribute('open')).toBe(false);
    });

    it('a field keeps a key without a modifier; a modified one still opens from it', async () => {
      const page = await make('shortcut="/"', '<input id="f" /><textarea id="t"></textarea>');
      const spy = opens(page);
      for (const id of ['f', 't']) {
        const e = press(page.doc.getElementById(id)!, { key: '/' });
        expect(e.defaultPrevented).toBe(false);
      }
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
      press(page.doc.body, { key: '/' });
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);

      const alt = await make('', '<input id="f" />');
      press(alt.doc.getElementById('f')!, { key: 'k', altKey: true });
      await alt.waitForChanges();
      expect(alt.root!.hasAttribute('open')).toBe(true);
    });

    it('does not open twice, nor for a key press already handled', async () => {
      const page = await make();
      const spy = opens(page);
      const handled = new KeyboardEvent('keydown', {
        key: 'k',
        altKey: true,
        bubbles: true,
        cancelable: true,
      });
      handled.preventDefault();
      page.doc.dispatchEvent(handled);
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
      press(page.doc, { key: 'k', altKey: true });
      await page.waitForChanges();
      press(page.doc, { key: 'k', altKey: true, repeat: true });
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('stops listening once removed from the page', async () => {
      const page = await make();
      const host = page.root!;
      const spy = opens(page);
      host.remove();
      await page.waitForChanges();
      press(page.doc, { key: 'k', altKey: true });
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
      expect(host.hasAttribute('open')).toBe(false);
    });
  });

  describe('filtering', () => {
    async function getOpenPage(filterMode = 'contains') {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette" filter-mode="${filterMode}">
            <empty-tortilla-command-palette-item value="apple" label="Apple"></empty-tortilla-command-palette-item>
            <empty-tortilla-command-palette-item value="pineapple" label="Pineapple"></empty-tortilla-command-palette-item>
            <empty-tortilla-command-palette-item value="orange" label="Orange"></empty-tortilla-command-palette-item>
          </empty-tortilla-command-palette>
        `,
      });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._rebuildItems();
      await page.waitForChanges();
      return { page, instance };
    }

    it('with filterMode=contains, all items visible when query is empty', async () => {
      const { page } = await getOpenPage();
      const items = page.root!.querySelectorAll('[data-part="option"]');
      expect(items.length).toBe(3);
    });

    it('with filterMode=contains, "ap" matches Apple and Pineapple', async () => {
      const { page, instance } = await getOpenPage();
      instance._inputText = 'ap';
      await page.waitForChanges();
      const items = page.root!.querySelectorAll('[data-part="option"]');
      const labels = Array.from(items).map(
        (el) => el.querySelector('[data-part="item-label"]')!.textContent,
      );
      expect(labels).toContain('Apple');
      expect(labels).toContain('Pineapple');
      expect(labels).not.toContain('Orange');
    });

    it('with filterMode=startsWith, "ap" matches Apple but not Pineapple', async () => {
      const { page, instance } = await getOpenPage('startsWith');
      instance._inputText = 'ap';
      await page.waitForChanges();
      const items = page.root!.querySelectorAll('[data-part="option"]');
      const labels = Array.from(items).map(
        (el) => el.querySelector('[data-part="item-label"]')!.textContent,
      );
      expect(labels).toContain('Apple');
      expect(labels).not.toContain('Pineapple');
    });

    it('with filterMode=none, all items shown regardless of input', async () => {
      const { page, instance } = await getOpenPage('none');
      instance._inputText = 'xyz';
      await page.waitForChanges();
      const items = page.root!.querySelectorAll('[data-part="option"]');
      expect(items.length).toBe(3);
    });

    function itemLabels(page: Awaited<ReturnType<typeof newSpecPage>>): string[] {
      return Array.from(page.root!.querySelectorAll('[data-part="option"]')).map(
        (el) => el.querySelector('[data-part="item-label"]')!.textContent ?? '',
      );
    }

    it('wholeWord mode rejects a substring inside a longer word', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette" filter-mode="wholeWord">
            <empty-tortilla-command-palette-item value="cat" label="Cat Food"></empty-tortilla-command-palette-item>
            <empty-tortilla-command-palette-item value="category" label="Category"></empty-tortilla-command-palette-item>
          </empty-tortilla-command-palette>
        `,
      });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._rebuildItems();
      instance._inputText = 'cat';
      await page.waitForChanges();
      expect(itemLabels(page)).toEqual(['Cat Food']);
    });

    it('typo mode tolerates a single-letter mistake but rejects an unrelated query', async () => {
      const { page, instance } = await getOpenPage('typo');
      instance._inputText = 'appel';
      await page.waitForChanges();
      expect(itemLabels(page)).toContain('Apple');

      instance._inputText = 'zzzzzz';
      await page.waitForChanges();
      expect(itemLabels(page)).toEqual([]);
    });

    it('fuzzy mode matches scattered-but-ordered queries', async () => {
      const { page, instance } = await getOpenPage('fuzzy');
      instance._inputText = 'ppl';
      await page.waitForChanges();
      expect(itemLabels(page)).toContain('Apple');
    });

    it('diacriticInsensitive matches across diacritics only when set', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette">
            <empty-tortilla-command-palette-item value="c" label="Café"></empty-tortilla-command-palette-item>
          </empty-tortilla-command-palette>
        `,
      });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._rebuildItems();
      instance._inputText = 'cafe';
      await page.waitForChanges();
      expect(itemLabels(page)).toEqual([]);

      instance.diacriticInsensitive = true;
      await page.waitForChanges();
      expect(itemLabels(page)).toEqual(['Café']);
    });

    it('caseSensitive requires exact case only when set', async () => {
      const { page, instance } = await getOpenPage('exact');
      instance._inputText = 'apple';
      await page.waitForChanges();
      expect(itemLabels(page)).toEqual(['Apple']);

      instance.caseSensitive = true;
      await page.waitForChanges();
      expect(itemLabels(page)).toEqual([]);
    });

    it('minQueryLength shows every item below the threshold', async () => {
      const { page, instance } = await getOpenPage();
      instance.minQueryLength = 3;
      instance._inputText = 'ap';
      await page.waitForChanges();
      expect(itemLabels(page)).toEqual(['Apple', 'Pineapple', 'Orange']);

      instance._inputText = 'app';
      await page.waitForChanges();
      expect(itemLabels(page)).toEqual(['Apple', 'Pineapple']);
    });

    it('maxResults caps the final list, applied after recency sorting', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette" recent-values="pineapple">
            <empty-tortilla-command-palette-item value="apple" label="Apple"></empty-tortilla-command-palette-item>
            <empty-tortilla-command-palette-item value="pineapple" label="Pineapple"></empty-tortilla-command-palette-item>
          </empty-tortilla-command-palette>
        `,
      });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._rebuildItems();
      instance.maxResults = 1;
      instance._inputText = 'p';
      await page.waitForChanges();
      // recentValues floats "Pineapple" to the top; the cap should keep it, not "Apple".
      expect(itemLabels(page)).toEqual(['Pineapple']);
    });

    it('multiTerm requires every space-separated term to match', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette" multi-term>
            <empty-tortilla-command-palette-item value="os" label="Open Settings"></empty-tortilla-command-palette-item>
            <empty-tortilla-command-palette-item value="op" label="Open Panel"></empty-tortilla-command-palette-item>
          </empty-tortilla-command-palette>
        `,
      });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._rebuildItems();
      instance._inputText = 'settings open';
      await page.waitForChanges();
      expect(itemLabels(page)).toEqual(['Open Settings']);
    });

    it('composed-array filterMode matches items satisfying any mode, ranking startsWith above fuzzy-only', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette">
            <empty-tortilla-command-palette-item value="s" label="Settings Panel"></empty-tortilla-command-palette-item>
            <empty-tortilla-command-palette-item value="p" label="Panel Settings"></empty-tortilla-command-palette-item>
          </empty-tortilla-command-palette>
        `,
      });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._rebuildItems();
      instance.filterMode = ['startsWith', 'fuzzy'];
      instance._inputText = 'settings';
      await page.waitForChanges();
      expect(itemLabels(page)).toEqual(['Settings Panel', 'Panel Settings']);
    });

    it('a bare custom-function filterMode entry matches and receives (item, query)', async () => {
      const { page, instance } = await getOpenPage();
      const fn = vi.fn((item: any, query: string) => item.value === 'orange' && query === 'x');
      instance.filterMode = fn;
      instance._inputText = 'x';
      await page.waitForChanges();
      expect(itemLabels(page)).toEqual(['Orange']);
      expect(fn).toHaveBeenCalledWith(expect.objectContaining({ value: 'orange' }), 'x');
    });

    it('a custom-function entry can search description, which built-in modes never search', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette">
            <empty-tortilla-command-palette-item value="a" label="Item A" description="secretword"></empty-tortilla-command-palette-item>
            <empty-tortilla-command-palette-item value="b" label="Item B"></empty-tortilla-command-palette-item>
          </empty-tortilla-command-palette>
        `,
      });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._rebuildItems();
      const matchesDescription = (item: any, query: string) =>
        item.description?.toLowerCase().includes(query.toLowerCase()) ?? false;
      instance.filterMode = ['contains', matchesDescription];
      instance._inputText = 'secretword';
      await page.waitForChanges();
      expect(itemLabels(page)).toEqual(['Item A']);
    });

    it('empty query shows everything even with a custom function present', async () => {
      const { page, instance } = await getOpenPage();
      instance.filterMode = () => false;
      instance._inputText = '';
      await page.waitForChanges();
      expect(itemLabels(page).length).toBe(3);
    });

    it('keywords extend filter scope', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette">
            <empty-tortilla-command-palette-item value="cmd" label="Command" keywords="shortcut,key"></empty-tortilla-command-palette-item>
            <empty-tortilla-command-palette-item value="view" label="View"></empty-tortilla-command-palette-item>
          </empty-tortilla-command-palette>
        `,
      });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._rebuildItems();
      instance._inputText = 'shortcut';
      await page.waitForChanges();
      const items = page.root!.querySelectorAll('[data-part="option"]');
      expect(items.length).toBe(1);
      expect(items[0].querySelector('[data-part="item-label"]')!.textContent).toBe('Command');
    });

    it('no matches shows empty state; it is hidden while there are matches', async () => {
      const { page, instance } = await getOpenPage();
      // Always in the DOM (its slot has to survive re-renders), shown only with no matches.
      expect(page.root!.querySelector('[data-part="empty"]')!.hasAttribute('hidden')).toBe(true);
      instance._inputText = 'xyz-no-match';
      await page.waitForChanges();
      const empty = page.root!.querySelector('[data-part="empty"]')!;
      expect(empty.hasAttribute('hidden')).toBe(false);
      expect(page.root!.querySelectorAll('[data-part="option"]')).toHaveLength(0);
    });

    it('empty slot content overrides the emptyText fallback', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette">
            <empty-tortilla-command-palette-item value="apple" label="Apple"></empty-tortilla-command-palette-item>
            <span slot="empty">Nothing here yet</span>
          </empty-tortilla-command-palette>
        `,
      });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._rebuildItems();
      instance._inputText = 'xyz-no-match';
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="empty"]')!.textContent).toContain(
        'Nothing here yet',
      );
    });

    it('recentValues floats matching items to top', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette" recent-values="orange">
            <empty-tortilla-command-palette-item value="apple" label="Apple"></empty-tortilla-command-palette-item>
            <empty-tortilla-command-palette-item value="orange" label="Orange"></empty-tortilla-command-palette-item>
          </empty-tortilla-command-palette>
        `,
      });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._rebuildItems();
      await page.waitForChanges();
      const items = page.root!.querySelectorAll('[data-part="option"]');
      // Orange is recent → floats to top
      expect(items[0].querySelector('[data-part="item-label"]')!.textContent).toBe('Orange');
    });
  });

  describe('keyboard navigation', () => {
    async function getPageWithItems() {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette">
            <empty-tortilla-command-palette-item value="a" label="Alpha"></empty-tortilla-command-palette-item>
            <empty-tortilla-command-palette-item value="b" label="Beta" disabled></empty-tortilla-command-palette-item>
            <empty-tortilla-command-palette-item value="c" label="Gamma"></empty-tortilla-command-palette-item>
          </empty-tortilla-command-palette>
        `,
      });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._rebuildItems();
      await page.waitForChanges();
      return { page, instance };
    }

    it('ArrowDown sets _activeIndex to 0 (skipping disabled)', async () => {
      const { page, instance } = await getPageWithItems();
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      // index 0 = Alpha (navigable), index 1 = Beta (disabled, skipped)
      expect(instance._activeIndex).toBe(0);
    });

    it('ArrowDown twice reaches the second non-disabled item', async () => {
      const { page, instance } = await getPageWithItems();
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      // Second navigable item is Gamma at global index 2
      expect(instance._activeIndex).toBe(2);
    });

    it('ArrowUp from index 0 wraps to last navigable item', async () => {
      const { page, instance } = await getPageWithItems();
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
      await page.waitForChanges();
      // Wraps to last navigable item = Gamma at index 2
      expect(instance._activeIndex).toBe(2);
    });

    it('Home jumps to first navigable item', async () => {
      const { page, instance } = await getPageWithItems();
      instance._activeIndex = 2;
      await page.waitForChanges();
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
      await page.waitForChanges();
      expect(instance._activeIndex).toBe(0);
    });

    it('End jumps to last navigable item', async () => {
      const { page, instance } = await getPageWithItems();
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
      await page.waitForChanges();
      expect(instance._activeIndex).toBe(2);
    });

    it('aria-activedescendant absent when no item active', async () => {
      const { page } = await getPageWithItems();
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      expect(input.getAttribute('aria-activedescendant')).toBeNull();
    });

    it('aria-activedescendant matches active item id', async () => {
      const { page } = await getPageWithItems();
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      const activeId = input.getAttribute('aria-activedescendant');
      const activeItem = page.root!.querySelector(`[id="${activeId}"]`);
      expect(activeItem).not.toBeNull();
      expect(activeItem!.getAttribute('data-part')).toBe('option');
    });

    it('Enter emits emptyTortillaCommandPaletteSelect with correct detail', async () => {
      const { page } = await getPageWithItems();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCommandPaletteSelect', spy);
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toMatchObject({ value: 'a', label: 'Alpha' });
    });

    it('emptyTortillaCommandPaletteHighlight emitted when arrow key moves highlight', async () => {
      const { page } = await getPageWithItems();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCommandPaletteHighlight', spy);
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toMatchObject({ value: 'a', label: 'Alpha' });
    });
  });

  describe('events', () => {
    it('emptyTortillaCommandPaletteSearch emitted on input', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCommandPaletteSearch', spy);
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.value = 'fil';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toEqual({ value: 'fil' });
    });

    it('emptyTortillaCommandPaletteSelect detail includes group when set', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette">
            <empty-tortilla-command-palette-item value="a" label="Alpha" group="Files"></empty-tortilla-command-palette-item>
          </empty-tortilla-command-palette>
        `,
      });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._rebuildItems();
      await page.waitForChanges();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCommandPaletteSelect', spy);
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await page.waitForChanges();
      expect(spy.mock.calls[0][0].detail).toMatchObject({
        value: 'a',
        label: 'Alpha',
        group: 'Files',
      });
    });

    it('a wrapping group gives its items the heading and its groupClass the heading row', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette">
            <empty-tortilla-command-palette-group label="Files" group-class="files-heading">
              <empty-tortilla-command-palette-item value="a" label="Alpha"></empty-tortilla-command-palette-item>
            </empty-tortilla-command-palette-group>
            <empty-tortilla-command-palette-group label="Go">
              <empty-tortilla-command-palette-item value="b" label="Beta"></empty-tortilla-command-palette-item>
            </empty-tortilla-command-palette-group>
          </empty-tortilla-command-palette>
        `,
      });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._rebuildItems();
      await page.waitForChanges();
      const headings = Array.from(page.root!.querySelectorAll('[data-part="group"]'));
      expect(
        headings.map((h) => h.querySelector('[data-part="group-label"]')!.textContent?.trim()),
      ).toEqual(['Files', 'Go']);
      expect(headings[0].className).toBe('files-heading');
      expect(headings[1].className).toBe('');
      // Each group's options are a `role="group"` named by its heading.
      const groups = Array.from(page.root!.querySelectorAll('[role="group"]'));
      expect(groups.map((g) => g.querySelectorAll('[role="option"]').length)).toEqual([1, 1]);
      const labelId = groups[0].getAttribute('aria-labelledby')!;
      expect(page.root!.querySelector(`[id="${labelId}"]`)!.textContent).toBe('Files');
    });

    it('keepOpen keeps palette open after selection', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette" keep-open>
            <empty-tortilla-command-palette-item value="a" label="Alpha"></empty-tortilla-command-palette-item>
          </empty-tortilla-command-palette>
        `,
      });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._rebuildItems();
      await page.waitForChanges();
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="overlay"]')!.getAttribute('data-state')).toBe(
        'open',
      );
    });
  });

  describe('translatable copy', () => {
    it('selectedAnnouncement is the live announcement after a keep-open selection', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette" keep-open selected-announcement="{label} sélectionné">
            <empty-tortilla-command-palette-item value="a" label="Nouveau fichier"></empty-tortilla-command-palette-item>
          </empty-tortilla-command-palette>
        `,
      });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._rebuildItems();
      await page.waitForChanges();
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await page.waitForChanges();
      expect(await said(page)).toEqual(['Nouveau fichier sélectionné']);
    });

    it('the announcement defaults to "{label} selected"', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette" keep-open>
            <empty-tortilla-command-palette-item value="a" label="New file"></empty-tortilla-command-palette-item>
          </empty-tortilla-command-palette>
        `,
      });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._rebuildItems();
      await page.waitForChanges();
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await page.waitForChanges();
      expect(await said(page)).toEqual(['New file selected']);
    });

    it('loadingText is the loading fallback', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-command-palette label="Palette" loading default-open loading-text="Chargement…"></empty-tortilla-command-palette>`,
      });
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="loading"]')!.textContent).toContain(
        'Chargement…',
      );
      expect(page.root!.querySelector('[data-part="loading"]')!.textContent).not.toContain(
        'Loading',
      );
    });
  });

  describe('item data', () => {
    it('the label fallback is the text content without the shortcut slot', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette">
            <empty-tortilla-command-palette-item value="sc">Save<kbd slot="shortcut">Ctrl+S</kbd></empty-tortilla-command-palette-item>
          </empty-tortilla-command-palette>
        `,
      });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._rebuildItems();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="item-label"]')!.textContent).toBe('Save');
      expect(page.root!.querySelector('[data-part="item-shortcut"]')!.textContent).toBe('Ctrl+S');
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCommandPaletteSelect', spy);
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await page.waitForChanges();
      expect(spy.mock.calls[0][0].detail).toMatchObject({ value: 'sc', label: 'Save' });
    });

    it('a recentValues change re-sorts the list and marks the row recent', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette">
            <empty-tortilla-command-palette-item value="undo" label="Undo"></empty-tortilla-command-palette-item>
            <empty-tortilla-command-palette-item value="redo" label="Redo"></empty-tortilla-command-palette-item>
          </empty-tortilla-command-palette>
        `,
      });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._rebuildItems();
      await page.waitForChanges();
      (page.root as any).recentValues = 'redo';
      await page.waitForChanges();
      const options = Array.from(page.root!.querySelectorAll('[data-part="option"]'));
      expect(options.map((o) => o.querySelector('[data-part="item-label"]')!.textContent)).toEqual([
        'Redo',
        'Undo',
      ]);
      expect(options[0].getAttribute('data-state')).toBe('recent');
    });

    it('item data props reflect, so a property update reaches the attribute observer', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCommandPaletteItem, EmptyTortillaCommandPaletteGroup],
        html: `<empty-tortilla-command-palette-group label="G"><empty-tortilla-command-palette-item value="a" label="A"></empty-tortilla-command-palette-item></empty-tortilla-command-palette-group>`,
      });
      const item = page.body.querySelector('empty-tortilla-command-palette-item') as any;
      const group = page.body.querySelector('empty-tortilla-command-palette-group') as any;
      item.label = 'Open folder';
      item.disabled = true;
      item.description = 'Pick a folder';
      item.keywords = 'dir';
      item.group = 'Files';
      group.label = 'Groupe';
      group.groupClass = 'gh';
      await page.waitForChanges();
      expect(item.getAttribute('label')).toBe('Open folder');
      expect(item.hasAttribute('disabled')).toBe(true);
      expect(item.getAttribute('description')).toBe('Pick a folder');
      expect(item.getAttribute('keywords')).toBe('dir');
      expect(item.getAttribute('group')).toBe('Files');
      expect(group.getAttribute('label')).toBe('Groupe');
      expect(group.getAttribute('group-class')).toBe('gh');
    });
  });

  describe('class props for the rows', () => {
    it('reach the option rows, group headings, item label/description/shortcut and clear button', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette"
            option-class="opt" group-class="grp" item-label-class="lbl"
            item-description-class="desc" item-shortcut-class="kbd" clear-button-class="clr">
            <empty-tortilla-command-palette-item value="a" label="Alpha" group="Files" description="First"><kbd slot="shortcut">A</kbd></empty-tortilla-command-palette-item>
            <empty-tortilla-command-palette-group label="Go" group-class="own">
              <empty-tortilla-command-palette-item value="b" label="Beta"></empty-tortilla-command-palette-item>
            </empty-tortilla-command-palette-group>
          </empty-tortilla-command-palette>
        `,
      });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._rebuildItems();
      instance._inputText = 'a';
      await page.waitForChanges();
      const q = (sel: string) => page.root!.querySelector(sel)!;
      expect(q('[data-part="option"]').classList.contains('opt')).toBe(true);
      const headings = Array.from(page.root!.querySelectorAll('[data-part="group"]'));
      expect(headings.map((h) => h.className)).toEqual(['grp', 'own']);
      expect(q('[data-part="item-label"]').className).toBe('lbl');
      expect(q('[data-part="item-description"]').className).toBe('desc');
      expect(q('[data-part="item-shortcut"]').className).toBe('kbd');
      expect(q('[data-part="clear-button"]').className).toBe('clr');
    });
  });

  describe('loading', () => {
    it('loading=true renders loading part', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-command-palette label="Palette" loading default-open></empty-tortilla-command-palette>`,
      });
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="loading"]')).not.toBeNull();
    });

    it('loading=true sets aria-busy="true" on list', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-command-palette label="Palette" loading default-open></empty-tortilla-command-palette>`,
      });
      await page.waitForChanges();
      expect(page.root!.querySelector('[role="listbox"]')!.getAttribute('aria-busy')).toBe('true');
    });
  });

  describe('clear button', () => {
    it('clear button absent when input is empty', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="clear-button"]')).toBeNull();
    });

    it('clear button present when input has text', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._inputText = 'test';
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="clear-button"]')).not.toBeNull();
    });

    it('clicking clear resets input and emits emptyTortillaCommandPaletteSearch', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._inputText = 'test';
      await page.waitForChanges();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCommandPaletteSearch', spy);
      const clearBtn = page.root!.querySelector<HTMLButtonElement>('[data-part="clear-button"]')!;
      clearBtn.click();
      await page.waitForChanges();
      expect(instance._inputText).toBe('');
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toEqual({ value: '' });
    });
  });

  describe('announcer', () => {
    it('announcer text updates after Enter selection', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette">
            <empty-tortilla-command-palette-item value="a" label="Alpha"></empty-tortilla-command-palette-item>
          </empty-tortilla-command-palette>
        `,
      });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._rebuildItems();
      instance.keepOpen = true;
      await page.waitForChanges();
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await page.waitForChanges();
      expect(await said(page)).toEqual(['Alpha selected']);
      // The same command again is a new entry, so it is said again.
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await page.waitForChanges();
      expect(await said(page)).toEqual(['Alpha selected', 'Alpha selected']);
    });

    it('a search says its number of results once typing pauses, or the empty state', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette" locale="ar-EG" empty-text="لا شيء" results-label='{"one":"نتيجة واحدة","other":"{count} نتائج"}'>
            <empty-tortilla-command-palette-item value="a" label="Alpha"></empty-tortilla-command-palette-item>
            <empty-tortilla-command-palette-item value="b" label="Alpine"></empty-tortilla-command-palette-item>
            <empty-tortilla-command-palette-item value="c" label="Beta"></empty-tortilla-command-palette-item>
          </empty-tortilla-command-palette>
        `,
      });
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      (page.rootInstance as any)._rebuildItems();
      await page.waitForChanges();
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      const type = async (text: string) => {
        input.value = text;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await page.waitForChanges();
      };
      await type('a');
      await type('alp');
      // Nothing while the keys come; one entry, through Intl, once they pause.
      expect(page.root!.querySelectorAll('[data-lane] > div').length).toBe(0);
      expect(await said(page)).toEqual([`${new Intl.NumberFormat('ar-EG').format(2)} نتائج`]);
      // Nothing matches: the empty state's text, which is no live region of its own any more.
      await type('zzz');
      const empty = page.root!.querySelector('[data-part="empty"]')!;
      expect(empty.hasAttribute('aria-live')).toBe(false);
      expect(empty.hasAttribute('role')).toBe(false);
      expect((await said(page)).pop()).toBe('لا شيء');
    });

    it('the count waits for loading to end; emptyLive="assertive" says the empty state urgently', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette" filter-mode="none" empty-live="assertive">
          </empty-tortilla-command-palette>
        `,
      });
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.value = 'q';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      (page.root as HTMLElement & { loading: boolean }).loading = true;
      await page.waitForChanges();
      expect(await said(page)).toEqual([]);
      expect(await said(page, 'assertive')).toEqual([]);
      (page.root as HTMLElement & { loading: boolean }).loading = false;
      await page.waitForChanges();
      expect(await said(page, 'assertive')).toEqual(['No results found']);
    });

    it('a selection that closes the palette is said outside the panel, once focus is back', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-command-palette label="Palette" disable-animations>
            <empty-tortilla-command-palette-item value="a" label="Alpha"></empty-tortilla-command-palette-item>
          </empty-tortilla-command-palette>
        `,
      });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._rebuildItems();
      await page.waitForChanges();
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await page.waitForChanges();
      const outside = page.root!.querySelector('[data-part="close-announcer"]')!;
      expect(outside.closest('[data-part="panel"]')).toBeNull();
      const entries = () =>
        Array.from(outside.querySelectorAll('[data-lane="polite"] > div')).map(
          (e) => e.textContent,
        );
      // Not in the moment of the close: the reader is presenting the trigger focus went back to.
      await new Promise((r) => setTimeout(r, 200));
      expect(entries()).toEqual([]);
      // One whole entry, once that presentation has begun (COMMIT_SETTLE_MS).
      await new Promise((r) => setTimeout(r, 400));
      expect(entries()).toEqual(['Alpha selected']);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — closed', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — open with items', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      const instance = page.rootInstance as any;
      await (page.rootInstance as EmptyTortillaCommandPalette).show();
      await page.waitForChanges();
      instance._rebuildItems();
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — loading state', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-command-palette label="Command palette" loading default-open></empty-tortilla-command-palette>`,
      });
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
