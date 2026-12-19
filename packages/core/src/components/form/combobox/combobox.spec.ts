import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaCombobox } from './combobox';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaComboboxOption } from './combobox-option';
import { EmptyTortillaLabel } from '../label/label';
import { EmptyTortillaListbox } from '../listbox/listbox';
import { EmptyTortillaPopover } from '../../overlay/popover/popover';
import { EmptyTortillaChip } from '../../display/chip/chip';

/**
 * The announcer's entries in `lane`, once its waits are over: its first write, the moment a
 * pick waits for the input to be presented again, and the pause typing must make.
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

const BASIC_HTML = `
<empty-tortilla-combobox label="Fruit" placeholder="Choose a fruit">
  <empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option>
  <empty-tortilla-combobox-option value="banana" label="Banana"></empty-tortilla-combobox-option>
  <empty-tortilla-combobox-option value="cherry" label="Cherry"></empty-tortilla-combobox-option>
</empty-tortilla-combobox>
`;

describe('empty-tortilla-combobox', () => {
  describe('rendering', () => {
    it('renders an input with role="combobox"', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      const input = page.root!.querySelector('[data-part="input"]')!;
      expect(input.getAttribute('role')).toBe('combobox');
    });

    it('keeps the list 8 px from the input by default, and forwards `offset`', async () => {
      const mount = (attrs = '') =>
        newSpecPage({
          components: [
            EmptyTortillaCombobox,
            EmptyTortillaComboboxOption,
            EmptyTortillaLabel,
            EmptyTortillaField,
            EmptyTortillaListbox,
            EmptyTortillaPopover,
          ],
          html: BASIC_HTML.replace('<empty-tortilla-combobox', `<empty-tortilla-combobox ${attrs}`),
        });
      const offsetOf = (page: Awaited<ReturnType<typeof mount>>) =>
        (page.root!.querySelector('empty-tortilla-popover') as HTMLElement & { offset: number })
          .offset;
      // 4 px touched a 2 px focus ring drawn 2 px outside the field.
      expect(offsetOf(await mount())).toBe(8);
      expect(offsetOf(await mount('offset="12"'))).toBe(12);
    });

    it('input has aria-expanded="false" when closed', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      const input = page.root!.querySelector('[data-part="input"]')!;
      expect(input.getAttribute('aria-expanded')).toBe('false');
    });

    it('listbox is hidden by default', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      expect(page.root!.querySelector('[data-part="listbox"]')!.hasAttribute('hidden')).toBe(true);
    });

    it('listbox has role="listbox"', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      expect(page.root!.querySelector('[data-part="listbox"] [role="listbox"]')).not.toBeNull();
    });

    it('input aria-controls points to the listbox id', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      const inputEl = page.root!.querySelector<HTMLElement>('[data-part="input"]')!;
      const listboxEl = page.root!.querySelector<HTMLElement>(
        '[data-part="listbox"] [role="listbox"]',
      )!;
      expect(inputEl.getAttribute('aria-controls')).toBe(listboxEl.id);
    });

    it('renders label linked to input', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      const label = page.root!.querySelector<HTMLLabelElement>('label')!;
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      expect(label.htmlFor).toBe(input.id);
    });

    it('applies class props to parts', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: `<empty-tortilla-combobox label="Test" outer-class="my-root" input-class="my-input" panel-class="my-list">
          <empty-tortilla-combobox-option value="a" label="A"></empty-tortilla-combobox-option>
        </empty-tortilla-combobox>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="combobox"]')!
          .classList.contains('my-root'),
      ).toBe(true);
      expect(page.root!.querySelector('[data-part="input"]')!.classList.contains('my-input')).toBe(
        true,
      );
      // `panelClass` styles the positioned box — the composed popover's panel.
      expect(
        page
          .root!.querySelector('[data-part="listbox"] [data-part="panel"]')!
          .classList.contains('my-list'),
      ).toBe(true);
    });
  });

  describe('open / close', () => {
    it('open() method opens the listbox', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      await (page.rootInstance as EmptyTortillaCombobox).show();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="listbox"]')!.hasAttribute('hidden')).toBe(false);
    });

    it('close() method closes the listbox', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      await (page.rootInstance as EmptyTortillaCombobox).show();
      await page.waitForChanges();
      await (page.rootInstance as EmptyTortillaCombobox).hide();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="listbox"]')!.hasAttribute('hidden')).toBe(true);
    });

    it('emits emptyTortillaComboboxOpen when opening', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaComboboxOpen', spy);
      // `show()` opens as a gesture does, and fires Open too.
      await (page.rootInstance as EmptyTortillaCombobox).show();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
      await (page.rootInstance as EmptyTortillaCombobox).hide();
      await page.waitForChanges();
      page.root!.querySelector<HTMLElement>('[data-part="input"]')!.click();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(2);
      expect((page.root as HTMLElement & { open: boolean }).open).toBe(true);
    });

    it('emits emptyTortillaComboboxClose when closing', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaComboboxClose', spy);
      await (page.rootInstance as EmptyTortillaCombobox).show();
      await page.waitForChanges();
      // `hide()` and Escape both close, and both fire Close.
      await (page.rootInstance as EmptyTortillaCombobox).hide();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
      await (page.rootInstance as EmptyTortillaCombobox).show();
      await page.waitForChanges();
      page
        .root!.querySelector<HTMLElement>('[data-part="input"]')!
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(2);
    });
  });

  describe('keyboard navigation', () => {
    it('ArrowDown opens the list and sets aria-expanded="true"', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      expect(input.getAttribute('aria-expanded')).toBe('true');
    });

    it('ArrowDown moves to the first option', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      const activeId = input.getAttribute('aria-activedescendant');
      expect(activeId).toBeTruthy();
      const activeEl = page.root!.querySelector(`#${activeId}`)!;
      expect(activeEl.getAttribute('data-state')).toContain('active');
    });

    it('Escape closes the list', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      await (page.rootInstance as EmptyTortillaCombobox).show();
      await page.waitForChanges();
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="listbox"]')!.hasAttribute('hidden')).toBe(true);
    });

    it('Enter selects the highlighted option and emits emptyTortillaComboboxChange', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaComboboxChange', spy);

      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      // ArrowDown × 2 → highlight Banana (index 1)
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await page.waitForChanges();

      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toEqual('banana');
    });

    it('announces selection via a polite live region', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await page.waitForChanges();

      const live = page.root!.querySelector('[data-part="announcer"] [data-lane="polite"]')!;
      expect(live.getAttribute('aria-live')).toBe('polite');
      // Not at the moment the list closes, when the reader presents the input again and would
      // drop it: a moment later, as one whole entry.
      expect(live.children.length).toBe(0);
      expect(await said(page)).toEqual(['Apple selected']);
      // The input already shows the pick when that presentation happens.
      expect(input.value).toBe('Apple');
    });
  });

  describe('filtering', () => {
    it('filters options by contains by default', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      const instance = page.rootInstance as any;
      instance._inputText = 'an';
      instance._open = true;
      await page.waitForChanges();
      // "Banana" contains "an", "Orange" does not exist — just Banana should show
      const options = page.root!.querySelectorAll('[data-part="option"]');
      // banana contains "an", cherry does not, apple does not
      const visibleLabels = Array.from(options).map((o) => o.textContent?.trim());
      expect(visibleLabels).toContain('Banana');
      expect(visibleLabels).not.toContain('Apple');
      expect(visibleLabels).not.toContain('Cherry');
    });

    it('shows all options when filter is empty', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      const instance = page.rootInstance as any;
      instance._inputText = '';
      instance._open = true;
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('[data-part="option"]').length).toBe(3);
    });

    function labelsFor(page: Awaited<ReturnType<typeof newSpecPage>>): string[] {
      return Array.from(page.root!.querySelectorAll('[data-part="option"]')).map(
        (o) => o.textContent?.trim() ?? '',
      );
    }

    it('wholeWord mode rejects a substring inside a longer word', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: `<empty-tortilla-combobox label="Test" filter-mode="wholeWord">
          <empty-tortilla-combobox-option value="cat" label="Cat Food"></empty-tortilla-combobox-option>
          <empty-tortilla-combobox-option value="category" label="Category"></empty-tortilla-combobox-option>
        </empty-tortilla-combobox>`,
      });
      const instance = page.rootInstance as any;
      instance._inputText = 'cat';
      instance._open = true;
      await page.waitForChanges();
      expect(labelsFor(page)).toEqual(['Cat Food']);
    });

    it('typo mode tolerates a single-letter mistake but rejects an unrelated query', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: `<empty-tortilla-combobox label="Test" filter-mode="typo">
          <empty-tortilla-combobox-option value="s" label="Settings"></empty-tortilla-combobox-option>
        </empty-tortilla-combobox>`,
      });
      const instance = page.rootInstance as any;
      instance._inputText = 'seetings';
      instance._open = true;
      await page.waitForChanges();
      expect(labelsFor(page)).toEqual(['Settings']);

      instance._inputText = 'xyzxyz';
      await page.waitForChanges();
      expect(labelsFor(page)).toEqual([]);
    });

    it('fuzzy mode matches scattered-but-ordered queries', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: `<empty-tortilla-combobox label="Test" filter-mode="fuzzy">
          <empty-tortilla-combobox-option value="os" label="Open Settings"></empty-tortilla-combobox-option>
        </empty-tortilla-combobox>`,
      });
      const instance = page.rootInstance as any;
      instance._inputText = 'opst';
      instance._open = true;
      await page.waitForChanges();
      expect(labelsFor(page)).toEqual(['Open Settings']);
    });

    it('diacriticInsensitive matches across diacritics only when set', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: `<empty-tortilla-combobox label="Test">
          <empty-tortilla-combobox-option value="c" label="Café"></empty-tortilla-combobox-option>
        </empty-tortilla-combobox>`,
      });
      const instance = page.rootInstance as any;
      instance._inputText = 'cafe';
      instance._open = true;
      await page.waitForChanges();
      expect(labelsFor(page)).toEqual([]);

      instance.diacriticInsensitive = true;
      await page.waitForChanges();
      expect(labelsFor(page)).toEqual(['Café']);
    });

    it('caseSensitive requires exact case only when set', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: `<empty-tortilla-combobox label="Test" filter-mode="exact">
          <empty-tortilla-combobox-option value="o" label="Open"></empty-tortilla-combobox-option>
        </empty-tortilla-combobox>`,
      });
      const instance = page.rootInstance as any;
      instance._inputText = 'open';
      instance._open = true;
      await page.waitForChanges();
      expect(labelsFor(page)).toEqual(['Open']);

      instance.caseSensitive = true;
      await page.waitForChanges();
      expect(labelsFor(page)).toEqual([]);
    });

    it('minQueryLength shows every option below the threshold', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      const instance = page.rootInstance as any;
      instance.minQueryLength = 3;
      instance._inputText = 'an';
      instance._open = true;
      await page.waitForChanges();
      expect(labelsFor(page)).toEqual(['Apple', 'Banana', 'Cherry']);

      instance._inputText = 'ana';
      await page.waitForChanges();
      expect(labelsFor(page)).toEqual(['Banana']);
    });

    it('maxResults caps the final list', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      const instance = page.rootInstance as any;
      instance.maxResults = 1;
      instance._inputText = 'a';
      instance._open = true;
      await page.waitForChanges();
      expect(labelsFor(page).length).toBe(1);
    });

    it('multiTerm requires every space-separated term to match', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: `<empty-tortilla-combobox label="Test" multi-term>
          <empty-tortilla-combobox-option value="os" label="Open Settings"></empty-tortilla-combobox-option>
          <empty-tortilla-combobox-option value="op" label="Open Panel"></empty-tortilla-combobox-option>
        </empty-tortilla-combobox>`,
      });
      const instance = page.rootInstance as any;
      instance._inputText = 'settings open';
      instance._open = true;
      await page.waitForChanges();
      expect(labelsFor(page)).toEqual(['Open Settings']);
    });

    it('composed-array filterMode matches items satisfying any mode, ranking startsWith above fuzzy-only', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: `<empty-tortilla-combobox label="Test">
          <empty-tortilla-combobox-option value="s" label="Settings Panel"></empty-tortilla-combobox-option>
          <empty-tortilla-combobox-option value="p" label="Panel Settings"></empty-tortilla-combobox-option>
        </empty-tortilla-combobox>`,
      });
      const instance = page.rootInstance as any;
      instance.filterMode = ['startsWith', 'fuzzy'];
      instance._inputText = 'settings';
      instance._open = true;
      await page.waitForChanges();
      // "Settings Panel" matches via startsWith (top score); "Panel Settings" only via fuzzy.
      expect(labelsFor(page)).toEqual(['Settings Panel', 'Panel Settings']);
    });

    it('a bare custom-function filterMode entry matches and receives (option, query)', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      const instance = page.rootInstance as any;
      const fn = vi.fn((option: any, query: string) => option.value === 'banana' && query === 'x');
      instance.filterMode = fn;
      instance._inputText = 'x';
      instance._open = true;
      await page.waitForChanges();
      expect(labelsFor(page)).toEqual(['Banana']);
      expect(fn).toHaveBeenCalledWith(expect.objectContaining({ value: 'banana' }), 'x');
    });

    it('a custom-function entry mixed into an array ranks above built-in modes when matched', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: `<empty-tortilla-combobox label="Test">
          <empty-tortilla-combobox-option value="a" label="Anana"></empty-tortilla-combobox-option>
          <empty-tortilla-combobox-option value="b" label="Banana"></empty-tortilla-combobox-option>
        </empty-tortilla-combobox>`,
      });
      const instance = page.rootInstance as any;
      // Both options satisfy 'contains'; only "Banana" also satisfies the custom fn.
      instance.filterMode = ['contains', (option: any) => option.value === 'b'];
      instance._inputText = 'ana';
      instance._open = true;
      await page.waitForChanges();
      expect(labelsFor(page)).toEqual(['Banana', 'Anana']);
    });

    it('empty query shows everything even with a custom function present', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      const instance = page.rootInstance as any;
      instance.filterMode = () => false;
      instance._inputText = '';
      instance._open = true;
      await page.waitForChanges();
      expect(labelsFor(page).length).toBe(3);
    });
  });

  describe('aria-activedescendant', () => {
    it('aria-activedescendant is undefined when no option is highlighted', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      const input = page.root!.querySelector('[data-part="input"]')!;
      expect(input.getAttribute('aria-activedescendant')).toBeNull();
    });

    it('aria-activedescendant tracks the highlighted option', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      const activeId = input.getAttribute('aria-activedescendant');
      expect(activeId).toBeTruthy();
      expect(page.root!.querySelector(`#${activeId}`)).not.toBeNull();
    });

    it('the option aria-activedescendant names carries aria-selected="true"; data-state stays active', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML.replace('label="Fruit"', 'label="Fruit" value="banana"'),
      });
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      // "a" lists Apple and Banana (the committed value); ArrowDown lands on Apple.
      input.value = 'a';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      const activeId = input.getAttribute('aria-activedescendant')!;
      const options = Array.from(page.root!.querySelectorAll<HTMLElement>('[role="option"]'));
      const active = options.find((o) => o.id === activeId)!;
      expect(active.textContent).toBe('Apple');
      // APG combobox listbox: the active option is the selected one for assistive tech…
      expect(active.getAttribute('aria-selected')).toBe('true');
      expect(active.getAttribute('data-state')).toBe('active');
      // …and the only one: the committed value keeps its styling state, not aria-selected.
      const banana = options.find((o) => o.textContent === 'Banana')!;
      expect(banana.getAttribute('aria-selected')).toBe('false');
      expect(banana.getAttribute('data-state')).toBe('selected');
      expect(options.filter((o) => o.getAttribute('aria-selected') === 'true')).toHaveLength(1);
    });

    it('a multiple combobox keeps aria-selected on its selection', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaChip,
        ],
        html: BASIC_HTML.replace('label="Fruit"', 'label="Fruit" multiple'),
      });
      (page.root as HTMLElement & { value: string[] }).value = ['cherry'];
      await page.waitForChanges();
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      const selected = Array.from(page.root!.querySelectorAll<HTMLElement>('[role="option"]'))
        .filter((o) => o.getAttribute('aria-selected') === 'true')
        .map((o) => o.textContent);
      expect(selected).toEqual(['Cherry']);
    });
  });

  describe('clear button', () => {
    it('clear button is visible when clearable and a value is selected', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: `<empty-tortilla-combobox label="Fruit" clearable value="apple">
          <empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option>
        </empty-tortilla-combobox>`,
      });
      // Need to trigger rebuild since value is set in componentWillLoad
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="clear-button"]')).not.toBeNull();
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — closed', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — open', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      await (page.rootInstance as EmptyTortillaCombobox).show();
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — disabled', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: `<empty-tortilla-combobox label="Fruit" disabled>
          <empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option>
        </empty-tortilla-combobox>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — invalid with error text', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: `<empty-tortilla-combobox label="Fruit" invalid error-text="Please select a fruit.">
          <empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option>
        </empty-tortilla-combobox>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
  describe('form-level disable', () => {
    // These components are form-associated only so the platform hands them
    // formDisabledCallback — the single way a custom element learns it sits inside a
    // disabled <fieldset>. The group's disable stays out of the `disabled` prop, so it
    // can be released again.
    it('applies and then releases a disable coming from the form', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: BASIC_HTML,
      });
      const instance = page.rootInstance as { formDisabledCallback(disabled: boolean): void };

      instance.formDisabledCallback(true);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-state="disabled"]')).not.toBeNull();
      expect(page.root!.hasAttribute('disabled')).toBe(false);

      instance.formDisabledCallback(false);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-state="disabled"]')).toBeNull();
    });
  });

  describe('options prop and allowCustomValue', () => {
    it('renders options given as data, merged after slotted children', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: `<empty-tortilla-combobox label="Fruit"><empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option></empty-tortilla-combobox>`,
      });
      const instance = page.rootInstance as EmptyTortillaCombobox;
      // Strings and objects mixed in one list (the prop's type allows only one kind per list).
      instance.options = [
        'Banana',
        { value: 'c', label: 'Cherry', disabled: true },
      ] as unknown as EmptyTortillaCombobox['options'];
      await page.waitForChanges();
      await instance.show();
      await page.waitForChanges();
      const options = Array.from(page.root!.querySelectorAll('[data-part="option"]'));
      expect(options.map((o) => o.textContent)).toEqual(['Apple', 'Banana', 'Cherry']);
      expect(options[2].getAttribute('aria-disabled')).toBe('true');
    });

    it('allowCustomValue commits typed text on blur and Enter, and never reverts it', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: `<empty-tortilla-combobox label="City" allow-custom-value></empty-tortilla-combobox>`,
      });
      const instance = page.rootInstance as EmptyTortillaCombobox;
      instance.options = ['Paris', 'Prague'];
      await page.waitForChanges();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaComboboxChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.value = 'Perth';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      input.dispatchEvent(new FocusEvent('blur'));
      await page.waitForChanges();
      expect(instance.value).toBe('Perth');
      expect(spy).toHaveBeenCalledWith('Perth');
      expect(input.value).toBe('Perth');

      // Enter with a highlighted suggestion still picks the suggestion.
      input.value = 'Pra';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await page.waitForChanges();
      expect(instance.value).toBe('Prague');
    });

    it('hideTriggerButton removes the toggle; the host submits, so no inner input carries the name', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCombobox,
          EmptyTortillaComboboxOption,
          EmptyTortillaLabel,
          EmptyTortillaField,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
        ],
        html: `<empty-tortilla-combobox label="Fruit" name="fruit" value="apple" hide-trigger-button>
          <empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option>
        </empty-tortilla-combobox>`,
      });
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="trigger-button"]')).toBeNull();
      expect(page.root!.querySelector('input[type="hidden"]')).toBeNull();
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      expect(input.hasAttribute('name')).toBe(false);
      // `form=""`: the inner input has no form owner.
      expect(input.getAttribute('form')).toBe('');
    });
  });

  describe('multiple, groups, loading and match highlight', () => {
    const COMPONENTS = [
      EmptyTortillaCombobox,
      EmptyTortillaComboboxOption,
      EmptyTortillaLabel,
      EmptyTortillaField,
      EmptyTortillaListbox,
      EmptyTortillaPopover,
      EmptyTortillaChip,
    ];
    const key = async (page: Awaited<ReturnType<typeof newSpecPage>>, k: string) => {
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
      await page.waitForChanges();
    };
    const type = async (page: Awaited<ReturnType<typeof newSpecPage>>, text: string) => {
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
    };
    const GROUPED = `
<empty-tortilla-combobox label="Food">
  <empty-tortilla-combobox-option value="apple" label="Apple" group="Fruit"></empty-tortilla-combobox-option>
  <empty-tortilla-combobox-option value="carrot" label="Carrot" group="Vegetables"></empty-tortilla-combobox-option>
  <empty-tortilla-combobox-option value="banana" label="Banana" group="Fruit"></empty-tortilla-combobox-option>
  <empty-tortilla-combobox-option value="water" label="Water"></empty-tortilla-combobox-option>
</empty-tortilla-combobox>`;

    describe('groups', () => {
      it('lists ungrouped options first, then each group in a role="group" named by its heading', async () => {
        const page = await newSpecPage({ components: COMPONENTS, html: GROUPED });
        await (page.rootInstance as EmptyTortillaCombobox).show();
        await page.waitForChanges();
        const labels = Array.from(page.root!.querySelectorAll('[role="option"]')).map(
          (o) => o.textContent,
        );
        expect(labels).toEqual(['Water', 'Apple', 'Banana', 'Carrot']);
        const groups = page.root!.querySelectorAll('[role="group"]');
        expect(groups.length).toBe(2);
        const name = (g: Element) =>
          page.root!.querySelector(`#${g.getAttribute('aria-labelledby')}`)!.textContent;
        expect(Array.from(groups).map(name)).toEqual(['Fruit', 'Vegetables']);
        expect(groups[0].querySelectorAll('[role="option"]').length).toBe(2);
      });

      it('keeps the grouping while filtering', async () => {
        const page = await newSpecPage({ components: COMPONENTS, html: GROUPED });
        await type(page, 'a');
        const groups = Array.from(page.root!.querySelectorAll('[role="group"]'));
        expect(groups.map((g) => g.querySelectorAll('[role="option"]').length)).toEqual([2, 1]);
      });

      it('takes groups from the options prop', async () => {
        const page = await newSpecPage({
          components: COMPONENTS,
          html: `<empty-tortilla-combobox label="Food"></empty-tortilla-combobox>`,
        });
        (page.root as HTMLElement & { options: unknown }).options = [
          { value: 'tea', label: 'Tea', group: 'Drinks' },
          { value: 'pie', label: 'Pie', group: 'Desserts' },
        ];
        await page.waitForChanges();
        await (page.rootInstance as EmptyTortillaCombobox).show();
        await page.waitForChanges();
        expect(page.root!.querySelectorAll('[role="group"]').length).toBe(2);
      });

      it('passes axe with groups open', async () => {
        const page = await newSpecPage({ components: COMPONENTS, html: GROUPED });
        await (page.rootInstance as EmptyTortillaCombobox).show();
        await page.waitForChanges();
        expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
      });
    });

    describe('multiple', () => {
      const MULTI = BASIC_HTML.replace(
        '<empty-tortilla-combobox label="Fruit"',
        '<empty-tortilla-combobox label="Fruit" multiple name="fruit"',
      );

      it('is aria-multiselectable and toggles with Enter, staying open with the query cleared', async () => {
        const page = await newSpecPage({ components: COMPONENTS, html: MULTI });
        const spy = vi.fn();
        page.root!.addEventListener('emptyTortillaComboboxChange', (e) =>
          spy((e as CustomEvent).detail),
        );
        await type(page, 'ban');
        await key(page, 'ArrowDown');
        await key(page, 'Enter');
        expect(
          page.root!.querySelector('[role="listbox"]')!.getAttribute('aria-multiselectable'),
        ).toBe('true');
        expect(spy).toHaveBeenLastCalledWith(['banana']);
        const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
        expect(input.value).toBe('');
        expect(input.getAttribute('aria-expanded')).toBe('true');
        // Enter again on the same option removes it.
        await key(page, 'Enter');
        expect(spy).toHaveBeenLastCalledWith([]);
      });

      it('shows each value as a removable chip and submits each as its own entry', async () => {
        const page = await newSpecPage({
          components: COMPONENTS,
          html: MULTI.replace('multiple', 'multiple required'),
        });
        (page.root as HTMLElement & { value: string[] }).value = ['apple', 'cherry'];
        await page.waitForChanges();
        const chips = page.root!.querySelectorAll('[data-part="chip"]');
        expect(Array.from(chips).map((c) => c.textContent!.replace('✕', ''))).toEqual([
          'Apple',
          'Cherry',
        ]);
        expect(chips[0].querySelector('button')!.getAttribute('aria-label')).toBe('Remove Apple');
        // The host submits each value (FormData is covered in e2e): no hidden inputs, and the
        // query input is never itself required.
        expect(page.root!.querySelectorAll('input[type="hidden"]')).toHaveLength(0);
        expect(page.root!.querySelector('[data-part="input"]')!.hasAttribute('required')).toBe(
          false,
        );
        chips[0].querySelector('button')!.click();
        await page.waitForChanges();
        expect((page.root as HTMLElement & { value: string[] }).value).toEqual(['cherry']);
      });

      it('Backspace in an empty query removes the last value', async () => {
        const page = await newSpecPage({
          components: COMPONENTS,
          html: MULTI.replace('multiple', 'multiple'),
        });
        (page.root as HTMLElement & { value: string[] }).value = ['apple', 'cherry'];
        await page.waitForChanges();
        await key(page, 'Backspace');
        expect((page.root as HTMLElement & { value: string[] }).value).toEqual(['apple']);
        expect(await said(page)).toContain('Cherry removed');
      });

      it('says a Backspace removal at once, and a remove button’s once focus is back in the input', async () => {
        const page = await newSpecPage({ components: COMPONENTS, html: MULTI });
        (page.root as HTMLElement & { value: string[] }).value = ['apple', 'banana', 'cherry'];
        await page.waitForChanges();
        // Past the announcer's own first wait, so a message said at once is written at once.
        await new Promise((r) => setTimeout(r, 200));
        const entries = () =>
          Array.from(
            page.root!.querySelectorAll('[data-part="announcer"] [data-lane="polite"] > div'),
          ).map((e) => e.textContent);
        // Backspace is pressed in the input: focus stays, nothing is presented again.
        await key(page, 'Backspace');
        expect(entries()).toEqual(['Cherry removed']);
        // The button is pressed from outside the input (a pointer, a reader's cursor): focus
        // comes back to the input, the reader presents it, and the confirmation waits for that.
        page.root!.querySelector<HTMLButtonElement>('[data-part="chip"] button')!.click();
        await page.waitForChanges();
        expect((page.root as HTMLElement & { value: string[] }).value).toEqual(['banana']);
        expect(entries()).toEqual(['Cherry removed']);
        expect(await said(page)).toEqual(['Cherry removed', 'Apple removed']);
      });

      it('passes axe with chips', async () => {
        const page = await newSpecPage({ components: COMPONENTS, html: MULTI });
        (page.root as HTMLElement & { value: string[] }).value = ['apple'];
        await page.waitForChanges();
        expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
      });

      it('the input is the same element as the last value and the clear button go in one render', async () => {
        const page = await newSpecPage({
          components: COMPONENTS,
          html: MULTI.replace('multiple', 'multiple clearable'),
        });
        const host = page.root as HTMLElement & { value: string[] };
        const wrapper = page.root!.querySelector('[data-part="input-wrapper"]')!;
        const parts = () => Array.from(wrapper.children).map((el) => el.getAttribute('data-part'));
        const input = page.root!.querySelector('[data-part="input"]')!;
        // The chips' own element comes first and stays, chips or not; the input right after it.
        expect(parts()).toEqual(['chips', 'input', 'trigger-button']);
        host.value = ['apple', 'cherry'];
        await page.waitForChanges();
        expect(parts()).toEqual(['chips', 'input', 'clear-button', 'trigger-button']);
        expect(wrapper.querySelectorAll('[data-part="chips"] > [data-part="chip"]')).toHaveLength(
          2,
        );
        expect(page.root!.querySelector('[data-part="input"]')).toBe(input);
        // Backspace twice: the second takes the last chip and the clear button with it.
        await key(page, 'Backspace');
        await key(page, 'Backspace');
        expect(host.value).toEqual([]);
        expect(parts()).toEqual(['chips', 'input', 'trigger-button']);
        expect(page.root!.querySelector('[data-part="input"]')).toBe(input);
        expect((page.root!.querySelector('[data-part="chips"]') as HTMLElement).style.display).toBe(
          'contents',
        );
      });

      it('the chips are a grid while there are values: a row per value, a text cell and a remove cell', async () => {
        const page = await newSpecPage({ components: COMPONENTS, html: MULTI });
        const host = page.root as HTMLElement & { value: string[] };
        const chips = page.root!.querySelector('[data-part="chips"]')!;
        const input = page.root!.querySelector('[data-part="input"]')!;
        // No values, no grid (a grid with no rows is invalid), and nothing to point the user at.
        expect(chips.hasAttribute('role')).toBe(false);
        expect(chips.hasAttribute('aria-label')).toBe(false);
        expect(input.hasAttribute('aria-describedby')).toBe(false);
        expect(page.root!.querySelector('[data-part="selection-hint"]')).toBeNull();
        expect(page.root!.querySelector('[data-part="chip-hint"]')).toBeNull();

        host.value = ['apple', 'cherry'];
        await page.waitForChanges();
        expect(chips.getAttribute('role')).toBe('grid');
        expect(chips.getAttribute('aria-label')).toBe('Fruit selected values');
        expect(chips.hasAttribute('aria-readonly')).toBe(false);
        const rows = Array.from(chips.querySelectorAll('[data-part="chip"]'));
        expect(rows.map((row) => row.getAttribute('role'))).toEqual(['row', 'row']);
        expect(
          Array.from(chips.querySelectorAll('[role="gridcell"]')).map((cell) =>
            cell.getAttribute('data-part'),
          ),
        ).toEqual(['chip-text', 'chip-remove-cell', 'chip-text', 'chip-remove-cell']);
        // The text cell is where the arrow keys put focus: focusable, never a Tab stop, and
        // described by the keys that remove it. The button stays a button, out of the Tab order.
        const hint = page.root!.querySelector('[data-part="chip-hint"]')!;
        expect(hint.textContent).toBe('Delete or Backspace removes the value');
        expect(hint.hasAttribute('hidden')).toBe(true);
        for (const [i, text] of ['Apple', 'Cherry'].entries()) {
          const cell = rows[i].querySelector('[data-part="chip-text"]')!;
          expect(cell.textContent).toBe(text);
          expect(cell.getAttribute('tabindex')).toBe('-1');
          expect(cell.getAttribute('aria-describedby')).toBe(hint.id);
          const button = rows[i].querySelector('[data-part="chip-remove-cell"] > button')!;
          expect(button.getAttribute('aria-label')).toBe(`Remove ${text}`);
          expect(button.getAttribute('tabindex')).toBe('-1');
          expect(button.getAttribute('data-part')).toBe('close-button');
        }
        // The input says how to reach them.
        const reach = page.root!.querySelector('[data-part="selection-hint"]')!;
        expect(reach.textContent).toBe(
          'Arrow back from the start of the field to reach the selected values',
        );
        expect(reach.hasAttribute('hidden')).toBe(true);
        expect(input.getAttribute('aria-describedby')).toBe(reach.id);
        expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();

        // The last value gone: no grid again.
        host.value = [];
        await page.waitForChanges();
        expect(chips.hasAttribute('role')).toBe(false);
        expect(input.hasAttribute('aria-describedby')).toBe(false);
      });

      it('the grid’s name and the hints are props; an empty hint says nothing', async () => {
        const page = await newSpecPage({
          components: COMPONENTS,
          html: MULTI.replace(
            'multiple',
            `multiple helper-text="Pick a few" chips-label="{label} : sélection" chip-hint="Suppr retire la valeur" selection-hint=""`,
          ),
        });
        (page.root as HTMLElement & { value: string[] }).value = ['apple'];
        await page.waitForChanges();
        const input = page.root!.querySelector('[data-part="input"]')!;
        expect(page.root!.querySelector('[data-part="chips"]')!.getAttribute('aria-label')).toBe(
          'Fruit : sélection',
        );
        expect(page.root!.querySelector('[data-part="chip-hint"]')!.textContent).toBe(
          'Suppr retire la valeur',
        );
        // No hint for the input: it keeps its other descriptions only.
        expect(page.root!.querySelector('[data-part="selection-hint"]')).toBeNull();
        expect(input.getAttribute('aria-describedby')).toBe(`${input.id}-helper`);
        (page.root as HTMLElement & { chipHint: string; selectionHint: string }).chipHint = '';
        (page.root as HTMLElement & { selectionHint: string }).selectionHint = 'Flèche gauche';
        await page.waitForChanges();
        expect(page.root!.querySelector('[data-part="chip-hint"]')).toBeNull();
        expect(
          page.root!.querySelector('[data-part="chip-text"]')!.hasAttribute('aria-describedby'),
        ).toBe(false);
        expect(input.getAttribute('aria-describedby')).toBe(
          `${input.id}-helper ${input.id}-selection-hint`,
        );
      });

      it('read-only chips are reached and name no remove key; disabled ones are not focusable', async () => {
        const readonly = await newSpecPage({
          components: COMPONENTS,
          html: MULTI.replace('multiple', `multiple readonly value='["apple","cherry"]'`),
        });
        const grid = readonly.root!.querySelector('[data-part="chips"]')!;
        expect(grid.getAttribute('aria-readonly')).toBe('true');
        expect(grid.querySelectorAll('[role="gridcell"]')).toHaveLength(2);
        expect(grid.querySelector('button')).toBeNull();
        const cell = grid.querySelector('[data-part="chip-text"]')!;
        expect(cell.getAttribute('tabindex')).toBe('-1');
        expect(cell.hasAttribute('aria-describedby')).toBe(false);
        expect(readonly.root!.querySelector('[data-part="chip-hint"]')).toBeNull();
        // The way to them is still said: the arrows reach a read-only field's values.
        expect(readonly.root!.querySelector('[data-part="selection-hint"]')).not.toBeNull();
        expect(await axe(`<main>${readonly.root!.outerHTML}</main>`)).toHaveNoViolations();

        const disabled = await newSpecPage({
          components: COMPONENTS,
          html: MULTI.replace('multiple', `multiple disabled value='["apple","cherry"]'`),
        });
        const off = disabled.root!.querySelector('[data-part="chips"]')!;
        expect(off.getAttribute('aria-disabled')).toBe('true');
        expect(off.querySelector('[data-part="chip-text"]')!.hasAttribute('tabindex')).toBe(false);
        expect(disabled.root!.querySelector('[data-part="selection-hint"]')).toBeNull();
        expect(disabled.root!.querySelector('[data-part="chip-hint"]')).toBeNull();
        expect(
          disabled.root!.querySelector('[data-part="input"]')!.hasAttribute('aria-describedby'),
        ).toBe(false);
      });

      it('without a visible label the grid is named from the aria-label', async () => {
        const page = await newSpecPage({
          components: COMPONENTS,
          html: MULTI.replace('label="Fruit"', 'aria-label="Toppings"').replace(
            'multiple',
            `multiple value='["apple"]'`,
          ),
        });
        expect(page.root!.querySelector('[data-part="chips"]')!.getAttribute('aria-label')).toBe(
          'Toppings selected values',
        );
      });

      it('single mode has no element for chips', async () => {
        const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
        expect(page.root!.querySelector('[data-part="chips"]')).toBeNull();
      });
    });

    describe('creatable (multiple with allowCustomValue)', () => {
      const CREATABLE = BASIC_HTML.replace(
        '<empty-tortilla-combobox label="Fruit"',
        '<empty-tortilla-combobox label="Fruit" multiple allow-custom-value',
      );
      const options = (page: Awaited<ReturnType<typeof newSpecPage>>) =>
        Array.from(page.root!.querySelectorAll('[role="option"]'));
      /** The last thing the announcer said, once its waits are over ('' for nothing). */
      const announced = async (page: Awaited<ReturnType<typeof newSpecPage>>) =>
        (await said(page)).pop() ?? '';

      it('ends the list with a create row while the text is none of the options', async () => {
        const page = await newSpecPage({ components: COMPONENTS, html: CREATABLE });
        await type(page, 'an');
        const rows = options(page);
        expect(rows.map((o) => o.textContent)).toEqual(['Banana', '+ Create “an”']);
        const create = rows[1].querySelector('[data-part="create-label"]')!;
        expect(create).not.toBeNull();
        expect(create.querySelector('[data-part="create-icon"]')!.getAttribute('aria-hidden')).toBe(
          'true',
        );
        // Text with no suggestion at all still opens the list, on the create row alone.
        await type(page, 'Kiwi');
        const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
        expect(input.getAttribute('aria-expanded')).toBe('true');
        expect(options(page).map((o) => o.textContent)).toEqual(['+ Create “Kiwi”']);
      });

      it('picking the create row adds the text, announces it and marks its chip', async () => {
        const page = await newSpecPage({ components: COMPONENTS, html: CREATABLE });
        const spy = vi.fn();
        page.root!.addEventListener('emptyTortillaComboboxChange', (e) =>
          spy((e as CustomEvent).detail),
        );
        (page.root as HTMLElement & { value: string[] }).value = ['apple'];
        await page.waitForChanges();
        await type(page, 'Kiwi');
        await key(page, 'ArrowDown');
        const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
        expect(input.getAttribute('aria-activedescendant')).toBe(options(page)[0].id);
        await key(page, 'Enter');
        expect(spy).toHaveBeenLastCalledWith(['apple', 'Kiwi']);
        expect(await announced(page)).toBe('Kiwi created');
        expect(input.value).toBe('');
        const chips = Array.from(page.root!.querySelectorAll('[data-part="chip"]'));
        expect(chips.map((c) => c.getAttribute('data-custom'))).toEqual([null, 'true']);
        // The value is chosen now: the same text offers nothing to create.
        await type(page, 'kiwi');
        expect(options(page).some((o) => o.querySelector('[data-part="create-label"]'))).toBe(
          false,
        );
      });

      it('a click on the create row adds the text', async () => {
        const page = await newSpecPage({ components: COMPONENTS, html: CREATABLE });
        await type(page, 'Kiwi');
        (options(page)[0] as HTMLElement).click();
        await page.waitForChanges();
        expect((page.root as HTMLElement & { value: string[] }).value).toEqual(['Kiwi']);
        expect(await announced(page)).toBe('Kiwi created');
      });

      it('Enter with nothing highlighted adds the option the text names, in any case', async () => {
        const page = await newSpecPage({ components: COMPONENTS, html: CREATABLE });
        await type(page, 'BANANA');
        // The text names an option: there is nothing to create.
        expect(options(page).map((o) => o.textContent)).toEqual(['Banana']);
        await key(page, 'Enter');
        expect((page.root as HTMLElement & { value: string[] }).value).toEqual(['banana']);
        expect(await announced(page)).toBe('Banana selected');
        // New text with nothing highlighted is created, as the row would.
        await type(page, 'Kiwi');
        await key(page, 'Enter');
        expect((page.root as HTMLElement & { value: string[] }).value).toEqual(['banana', 'Kiwi']);
        expect(await announced(page)).toBe('Kiwi created');
      });

      it('a prevented Change adds nothing and announces nothing', async () => {
        const page = await newSpecPage({ components: COMPONENTS, html: CREATABLE });
        page.root!.addEventListener('emptyTortillaComboboxChange', (e) => e.preventDefault());
        await type(page, 'Kiwi');
        await key(page, 'ArrowDown');
        await key(page, 'Enter');
        expect((page.root as HTMLElement & { value: string[] }).value ?? []).toEqual([]);
        expect(await announced(page)).toBe('');
      });

      it('takes its text from createLabel and createdAnnouncement; an empty createLabel leaves the row out', async () => {
        const page = await newSpecPage({
          components: COMPONENTS,
          html: CREATABLE.replace(
            'allow-custom-value',
            'allow-custom-value create-label="Add {label}" created-announcement="Added {label}"',
          ),
        });
        await type(page, 'Kiwi');
        expect(options(page).map((o) => o.textContent)).toEqual(['+ Add Kiwi']);
        await key(page, 'Enter');
        expect(await announced(page)).toBe('Added Kiwi');
        page.root!.setAttribute('create-label', '');
        await page.waitForChanges();
        await type(page, 'Fig');
        expect(options(page)).toHaveLength(0);
        // Enter still adds the text.
        await key(page, 'Enter');
        expect((page.root as HTMLElement & { value: string[] }).value).toEqual(['Kiwi', 'Fig']);
      });

      it('has no create row in a single free-text combobox', async () => {
        const page = await newSpecPage({
          components: COMPONENTS,
          html: BASIC_HTML.replace('label="Fruit"', 'label="Fruit" allow-custom-value'),
        });
        await type(page, 'an');
        expect(options(page).map((o) => o.textContent)).toEqual(['Banana']);
      });

      it('keeps the create row out of the last group', async () => {
        const page = await newSpecPage({
          components: COMPONENTS,
          html: GROUPED.replace('label="Food"', 'label="Food" multiple allow-custom-value'),
        });
        await type(page, 'an');
        const groups = Array.from(page.root!.querySelectorAll('[role="group"]'));
        expect(groups.map((g) => g.querySelectorAll('[role="option"]').length)).toEqual([1]);
        const create = page.root!.querySelector('[data-part="create-label"]')!.closest('li')!;
        expect(create.closest('[role="group"]')).toBeNull();
        expect(create.parentElement!.getAttribute('role')).toBe('listbox');
      });

      it('passes axe with the create row open', async () => {
        const page = await newSpecPage({ components: COMPONENTS, html: CREATABLE });
        await type(page, 'an');
        expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
      });
    });

    describe('openOnFocus', () => {
      it('opens on focus only when set', async () => {
        const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
        const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
        input.dispatchEvent(new FocusEvent('focus'));
        await page.waitForChanges();
        expect(input.getAttribute('aria-expanded')).toBe('false');
        input.dispatchEvent(new FocusEvent('blur'));
        page.root!.setAttribute('open-on-focus', '');
        await page.waitForChanges();
        input.dispatchEvent(new FocusEvent('focus'));
        await page.waitForChanges();
        expect(input.getAttribute('aria-expanded')).toBe('true');
      });
    });

    describe('loading and prompt', () => {
      it('marks the list busy and shows the loading text instead of the empty state', async () => {
        const page = await newSpecPage({
          components: COMPONENTS,
          html: `<empty-tortilla-combobox label="City" filter-mode="none" loading loading-text="Searching…"></empty-tortilla-combobox>`,
        });
        await (page.rootInstance as EmptyTortillaCombobox).show();
        await page.waitForChanges();
        expect(page.root!.querySelector('[role="listbox"]')!.getAttribute('aria-busy')).toBe(
          'true',
        );
        const loading = page.root!.querySelector('[data-part="loading"]')!;
        expect(loading.hasAttribute('hidden')).toBe(false);
        expect(loading.textContent).toBe('Searching…');
        expect(page.root!.querySelector('[data-part="empty"]')!.hasAttribute('hidden')).toBe(true);
      });

      it('announces the loading text when loading starts while open', async () => {
        const page = await newSpecPage({
          components: COMPONENTS,
          html: `<empty-tortilla-combobox label="City" filter-mode="none"></empty-tortilla-combobox>`,
        });
        await (page.rootInstance as EmptyTortillaCombobox).show();
        await page.waitForChanges();
        page.root!.setAttribute('loading', '');
        await page.waitForChanges();
        expect(page.root!.textContent).toContain('Loading…');
      });

      it('shows promptText before anything is typed, the empty text after', async () => {
        const page = await newSpecPage({
          components: COMPONENTS,
          html: `<empty-tortilla-combobox label="City" filter-mode="none" prompt-text="Type to search"></empty-tortilla-combobox>`,
        });
        await (page.rootInstance as EmptyTortillaCombobox).show();
        await page.waitForChanges();
        const prompt = page.root!.querySelector('[data-part="prompt"]')!;
        expect(prompt.hasAttribute('hidden')).toBe(false);
        expect(page.root!.querySelector('[data-part="empty"]')!.hasAttribute('hidden')).toBe(true);
        await type(page, 'zz');
        expect(prompt.hasAttribute('hidden')).toBe(true);
        expect(page.root!.querySelector('[data-part="empty"]')!.hasAttribute('hidden')).toBe(false);
      });
    });

    describe('highlightMatches', () => {
      it('wraps the matched text in a mark', async () => {
        const page = await newSpecPage({
          components: COMPONENTS,
          html: BASIC_HTML.replace(
            '<empty-tortilla-combobox label="Fruit"',
            '<empty-tortilla-combobox label="Fruit" highlight-matches',
          ),
        });
        await type(page, 'an');
        const option = page.root!.querySelector('[role="option"]')!;
        expect(option.textContent).toBe('Banana');
        expect(option.querySelector('mark[data-part="match"]')!.textContent).toBe('an');
      });

      it('leaves labels plain without the prop', async () => {
        const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
        await type(page, 'an');
        expect(page.root!.querySelector('mark')).toBeNull();
      });
    });

    describe('keyboard', () => {
      it('Tab takes the highlighted option', async () => {
        const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
        const spy = vi.fn();
        page.root!.addEventListener('emptyTortillaComboboxChange', (e) =>
          spy((e as CustomEvent).detail),
        );
        await key(page, 'ArrowDown');
        await key(page, 'ArrowDown');
        await key(page, 'Tab');
        expect(spy).toHaveBeenCalledWith('banana');
        const input = page.root!.querySelector('[data-part="input"]')!;
        expect(input.getAttribute('aria-expanded')).toBe('false');
      });

      it('Tab with nothing highlighted only closes', async () => {
        const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
        const spy = vi.fn();
        page.root!.addEventListener('emptyTortillaComboboxChange', spy);
        await (page.rootInstance as EmptyTortillaCombobox).show();
        await page.waitForChanges();
        await key(page, 'Tab');
        expect(spy).not.toHaveBeenCalled();
      });

      it('PageDown/PageUp jump to the last/first option', async () => {
        const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
        await key(page, 'ArrowDown');
        const input = page.root!.querySelector('[data-part="input"]')!;
        const active = () =>
          page.root!.querySelector(`#${input.getAttribute('aria-activedescendant')}`)!.textContent;
        await key(page, 'PageDown');
        expect(active()).toBe('Cherry');
        await key(page, 'PageUp');
        expect(active()).toBe('Apple');
      });
    });
  });
});

describe('empty-tortilla-combobox — locked state, Escape, announcements', () => {
  const COMPONENTS = [
    EmptyTortillaCombobox,
    EmptyTortillaComboboxOption,
    EmptyTortillaLabel,
    EmptyTortillaField,
    EmptyTortillaListbox,
    EmptyTortillaPopover,
    EmptyTortillaChip,
  ];
  const OPTIONS = `
    <empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option>
    <empty-tortilla-combobox-option value="banana" label="Banana"></empty-tortilla-combobox-option>
    <empty-tortilla-combobox-option value="cherry" label="Cherry"></empty-tortilla-combobox-option>`;
  type Page = Awaited<ReturnType<typeof newSpecPage>>;
  const input = (page: Page) => page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
  /** Dispatches a cancelable keydown on the input; returns whether it was prevented. */
  const key = async (page: Page, k: string) => {
    const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    input(page).dispatchEvent(ev);
    await page.waitForChanges();
    return ev.defaultPrevented;
  };
  const type = async (page: Page, text: string) => {
    input(page).value = text;
    input(page).dispatchEvent(new Event('input', { bubbles: true }));
    await page.waitForChanges();
  };
  const changes = (page: Page) => {
    const spy = vi.fn();
    page.root!.addEventListener('emptyTortillaComboboxChange', (e) =>
      spy((e as CustomEvent).detail),
    );
    return spy;
  };

  describe('read-only and disabled never clear', () => {
    it('Escape on a closed read-only combobox keeps the value and emits nothing', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="Fruit" readonly value="banana">${OPTIONS}</empty-tortilla-combobox>`,
      });
      const spy = changes(page);
      await key(page, 'Escape');
      expect(page.root!.value).toBe('banana');
      expect(input(page).value).toBe('Banana');
      expect(spy).not.toHaveBeenCalled();
    });

    it('Escape on a closed read-only multiple combobox keeps every value', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="Fruit" readonly multiple>${OPTIONS}</empty-tortilla-combobox>`,
      });
      page.root!.value = ['apple', 'cherry'];
      await page.waitForChanges();
      const spy = changes(page);
      await key(page, 'Escape');
      expect(page.root!.value).toEqual(['apple', 'cherry']);
      expect(spy).not.toHaveBeenCalled();
    });

    it('a read-only clearable combobox renders no clear button', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="Fruit" readonly clearable value="banana">${OPTIONS}</empty-tortilla-combobox>`,
      });
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="clear-button"]')).toBeNull();
    });

    it('a disabled clearable combobox renders a disabled clear button that clears nothing', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="Fruit" disabled clearable value="banana">${OPTIONS}</empty-tortilla-combobox>`,
      });
      await page.waitForChanges();
      const btn = page.root!.querySelector<HTMLButtonElement>('[data-part="clear-button"]')!;
      expect(btn.hasAttribute('disabled')).toBe(true);
      const spy = changes(page);
      // mock-doc dispatches a click on a disabled button; the handler must still refuse.
      btn.click();
      await page.waitForChanges();
      expect(page.root!.value).toBe('banana');
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('Escape on a closed list', () => {
    it('with nothing selected is left alone: not prevented, no change, no announcement', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="Fruit">${OPTIONS}</empty-tortilla-combobox>`,
      });
      const spy = changes(page);
      expect(await key(page, 'Escape')).toBe(false);
      expect(spy).not.toHaveBeenCalled();
      expect(await said(page)).toEqual([]);
    });

    it('with a selection clears it (prevented), and the next Escape is left alone', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="Fruit" value="banana">${OPTIONS}</empty-tortilla-combobox>`,
      });
      await page.waitForChanges();
      const spy = changes(page);
      expect(await key(page, 'Escape')).toBe(true);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(await key(page, 'Escape')).toBe(false);
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('in multiple mode with nothing selected is left alone', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="Fruit" multiple>${OPTIONS}</empty-tortilla-combobox>`,
      });
      const spy = changes(page);
      expect(await key(page, 'Escape')).toBe(false);
      expect(spy).not.toHaveBeenCalled();
    });

    it('on a read-only combobox with a value is left alone', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="Fruit" readonly value="banana">${OPTIONS}</empty-tortilla-combobox>`,
      });
      await page.waitForChanges();
      expect(await key(page, 'Escape')).toBe(false);
    });
  });

  describe('clearedAnnouncement', () => {
    it('announces the translated text when the selection is cleared', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="Fruit" value="banana" cleared-announcement="Sélection effacée">${OPTIONS}</empty-tortilla-combobox>`,
      });
      await page.waitForChanges();
      await key(page, 'Escape');
      expect(await said(page)).toEqual(['Sélection effacée']);
    });

    it('defaults to "Selection cleared"', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="Fruit" clearable value="banana">${OPTIONS}</empty-tortilla-combobox>`,
      });
      await page.waitForChanges();
      page.root!.querySelector<HTMLButtonElement>('[data-part="clear-button"]')!.click();
      await page.waitForChanges();
      expect(await said(page)).toEqual(['Selection cleared']);
    });
  });

  describe('empty and prompt states are announced', () => {
    it('a query that matches nothing announces emptyText once typing pauses', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="Fruit" empty-text="Rien trouvé">${OPTIONS}</empty-tortilla-combobox>`,
      });
      await type(page, 'zzz');
      expect(input(page).getAttribute('aria-expanded')).toBe('true');
      expect(await said(page)).toEqual(['Rien trouvé']);
      // Results again: their count, as a new entry.
      await type(page, 'a');
      expect((await said(page)).pop()).toMatch(/^\d+ results?$/);
    });

    it('an open list showing the prompt announces promptText', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="City" filter-mode="none" prompt-text="Type to search"></empty-tortilla-combobox>`,
      });
      await (page.rootInstance as EmptyTortillaCombobox).show();
      await page.waitForChanges();
      expect(await said(page)).toEqual(['Type to search']);
    });

    it('the start of loading is announced, once each time it starts', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="City" filter-mode="none" loading-text="Searching…">${OPTIONS}</empty-tortilla-combobox>`,
      });
      await (page.rootInstance as EmptyTortillaCombobox).show();
      await page.waitForChanges();
      page.root!.loading = true;
      await page.waitForChanges();
      expect(await said(page)).toEqual(['Searching…']);
      page.root!.loading = false;
      await page.waitForChanges();
      expect(await said(page)).toEqual(['Searching…']);
      page.root!.loading = true;
      await page.waitForChanges();
      expect(await said(page)).toEqual(['Searching…', 'Searching…']);
    });
  });

  describe('the number of results is announced while typing', () => {
    it('once typing pauses, as one entry, not on every keystroke', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="Fruit">${OPTIONS}</empty-tortilla-combobox>`,
      });
      await type(page, 'a');
      await type(page, 'an');
      // Nothing while the keys come.
      expect(page.root!.querySelectorAll('[data-lane] > div').length).toBe(0);
      const shown = page.root!.querySelectorAll('[role="option"]').length;
      expect(await said(page)).toEqual([`${shown} result${shown === 1 ? '' : 's'}`]);
    });

    it('takes resultsLabel by plural form and formats the count for locale', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="Fruit" locale="ar-EG" results-label='{"one":"نتيجة واحدة","other":"{count} نتائج"}'>${OPTIONS}</empty-tortilla-combobox>`,
      });
      await type(page, 'a');
      const shown = page.root!.querySelectorAll('[role="option"]').length;
      expect(shown).toBeGreaterThan(1);
      expect(await said(page)).toEqual([`${new Intl.NumberFormat('ar-EG').format(shown)} نتائج`]);
    });

    it('waits for loading to end, then counts what arrived', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="City" filter-mode="none"></empty-tortilla-combobox>`,
      });
      await type(page, 'par');
      page.root!.loading = true;
      await page.waitForChanges();
      // The pause passed while fetching: only the loading text so far.
      expect(await said(page)).toEqual(['Loading…']);
      (page.root as HTMLElement & { options: string[] }).options = ['Paris', 'Parma'];
      page.root!.loading = false;
      await page.waitForChanges();
      expect(await said(page)).toEqual(['Loading…', '2 results']);
    });

    it('loading ends with nothing to show: the empty state is said once', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="Airport" filter-mode="none" empty-text="No airport matches" loading-text="Searching airports…"></empty-tortilla-combobox>`,
      });
      await type(page, 'ap');
      page.root!.loading = true;
      await page.waitForChanges();
      expect(await said(page)).toEqual(['Searching airports…']);
      (page.root as HTMLElement & { options: string[] }).options = [];
      page.root!.loading = false;
      await page.waitForChanges();
      // Once: by the count that was waiting for the results, not again as the status appears.
      expect(await said(page)).toEqual(['Searching airports…', 'No airport matches']);
      await new Promise((r) => setTimeout(r, 500));
      expect(await said(page)).toEqual(['Searching airports…', 'No airport matches']);
    });

    it('a pick drops a count still waiting; typing drops a pick not yet said', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="Fruit">${OPTIONS}</empty-tortilla-combobox>`,
      });
      await type(page, 'an');
      await key(page, 'ArrowDown');
      await key(page, 'Enter');
      const picked = (page.root as HTMLElement & { value: string }).value;
      expect(picked).toBeTruthy();
      expect((await said(page)).length).toBe(1);
      expect((await said(page))[0]).toMatch(/ selected$/);
      // A new query before the confirmation is written: it is stale, never said.
      await key(page, 'ArrowDown');
      await key(page, 'Enter');
      await type(page, 'b');
      const after = await said(page);
      expect(after.filter((t) => / selected$/.test(t)).length).toBe(1);
    });

    it('an empty resultsLabel and live="off" say no count', async () => {
      const quiet = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="Fruit" results-label="">${OPTIONS}</empty-tortilla-combobox>`,
      });
      await type(quiet, 'a');
      expect(await said(quiet)).toEqual([]);
      const off = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="Fruit" live="off">${OPTIONS}</empty-tortilla-combobox>`,
      });
      await type(off, 'a');
      expect(await said(off)).toEqual([]);
    });
  });

  describe('combobox-option props set as properties', () => {
    it('a label and disabled set as properties reach the open list', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="Fruit">${OPTIONS}</empty-tortilla-combobox>`,
      });
      const option = page.root!.querySelector<HTMLElement & { label?: string; disabled?: boolean }>(
        'empty-tortilla-combobox-option',
      )!;
      option.label = 'Apfel';
      option.disabled = true;
      await page.waitForChanges();
      await (page.rootInstance as EmptyTortillaCombobox).show();
      await page.waitForChanges();
      const first = page.root!.querySelector('[role="option"]')!;
      expect(first.textContent).toBe('Apfel');
      expect(first.getAttribute('aria-disabled')).toBe('true');
    });
  });

  describe('ArrowDown on a closed list', () => {
    it('lands on the first enabled option', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="Fruit">
          <empty-tortilla-combobox-option value="x" label="Xylo" disabled></empty-tortilla-combobox-option>
          ${OPTIONS}
        </empty-tortilla-combobox>`,
      });
      await key(page, 'ArrowDown');
      const id = input(page).getAttribute('aria-activedescendant')!;
      expect(page.root!.querySelector(`[id="${id}"]`)!.textContent).toBe('Apple');
    });

    it('on a read-only combobox sets no active descendant', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="Fruit" readonly>${OPTIONS}</empty-tortilla-combobox>`,
      });
      await key(page, 'ArrowDown');
      expect(input(page).getAttribute('aria-expanded')).toBe('false');
      expect(input(page).hasAttribute('aria-activedescendant')).toBe(false);
    });
  });

  describe('trigger chevron', () => {
    it('draws the shared chevron, with chevronClass, flipping while open', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-combobox label="Fruit" chevron-class="size-4">${OPTIONS}</empty-tortilla-combobox>`,
      });
      const chevron = page.root!.querySelector(
        '[data-part="trigger-button"] [data-part="chevron"]',
      )!;
      expect(chevron).not.toBeNull();
      expect(chevron.getAttribute('aria-hidden')).toBe('true');
      expect(chevron.getAttribute('class')).toBe('size-4');
      expect(chevron.hasAttribute('data-open')).toBe(false);
      expect(page.root!.querySelector('[data-part="trigger-button"]')!.textContent!.trim()).toBe(
        '',
      );
      await (page.rootInstance as EmptyTortillaCombobox).show();
      await page.waitForChanges();
      expect(
        page
          .root!.querySelector('[data-part="trigger-button"] [data-part="chevron"]')!
          .getAttribute('data-open'),
      ).toBe('true');
    });
  });
});

describe('empty-tortilla-combobox — value model, names and stale options (2026-11-21)', () => {
  const COMPONENTS = [
    EmptyTortillaCombobox,
    EmptyTortillaComboboxOption,
    EmptyTortillaLabel,
    EmptyTortillaField,
    EmptyTortillaListbox,
    EmptyTortillaPopover,
    EmptyTortillaChip,
  ];
  type Page = Awaited<ReturnType<typeof newSpecPage>>;
  type ComboEl = HTMLElement & {
    value?: string | string[] | null;
    options?: unknown;
    inputValue?: string;
  };
  const input = (page: Page) => page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
  const key = async (page: Page, k: string) => {
    input(page).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
    await page.waitForChanges();
  };
  const type = async (page: Page, text: string) => {
    input(page).value = text;
    input(page).dispatchEvent(new Event('input', { bubbles: true }));
    await page.waitForChanges();
  };

  it('fires no Change at load; defaultValue seeds the value and the text', async () => {
    const page = await newSpecPage({ components: COMPONENTS, html: '' });
    const spy = vi.fn();
    page.doc.addEventListener('emptyTortillaComboboxChange', spy);
    page.body.innerHTML = `<empty-tortilla-combobox label="Fruit" default-value="banana">${'<empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option><empty-tortilla-combobox-option value="banana" label="Banana"></empty-tortilla-combobox-option>'}</empty-tortilla-combobox>`;
    await page.waitForChanges();
    const el = page.body.querySelector('empty-tortilla-combobox') as ComboEl;
    expect(el.value).toBe('banana');
    expect(el.querySelector<HTMLInputElement>('[data-part="input"]')!.value).toBe('Banana');
    expect(spy).not.toHaveBeenCalled();
  });

  it('options replaced while open keep the cursor on its option by value, or drop it', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-combobox label="Fruit"></empty-tortilla-combobox>`,
    });
    const el = page.root as ComboEl;
    el.options = ['Apple', 'Apricot', 'Avocado'];
    await page.waitForChanges();
    await key(page, 'ArrowDown');
    await key(page, 'ArrowDown');
    await key(page, 'ArrowDown');
    const active = () => input(page).getAttribute('aria-activedescendant');
    expect(active()).toMatch(/-option-2$/);
    // The active option is gone: no cursor, no dangling id.
    el.options = ['Banana'];
    await page.waitForChanges();
    expect(active()).toBeNull();
    // A new list where index 2 is something else: Enter must not commit it.
    await key(page, 'ArrowDown');
    el.options = ['Cherry', 'Date', 'Banana'];
    await page.waitForChanges();
    expect(active()).toMatch(/-option-2$/);
    const spy = vi.fn();
    el.addEventListener('emptyTortillaComboboxChange', (e) => spy((e as CustomEvent).detail));
    await key(page, 'Enter');
    expect(spy).toHaveBeenCalledWith('Banana');
  });

  it('a slotted label names the popup list by reference', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-combobox><span slot="label">City</span><empty-tortilla-combobox-option value="a" label="A"></empty-tortilla-combobox-option></empty-tortilla-combobox>`,
    });
    const list = page.root!.querySelector('[role="listbox"]')!;
    const id = list.getAttribute('aria-labelledby')!;
    expect(id).toBeTruthy();
    expect(page.root!.querySelector(`[id="${id}"]`)!.textContent).toContain('City');
  });

  it('ariaLabel names a label-less input and its list; a host aria-label moves there', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-combobox aria-label="Search fruit"><empty-tortilla-combobox-option value="a" label="A"></empty-tortilla-combobox-option></empty-tortilla-combobox>`,
    });
    expect(page.root!.hasAttribute('aria-label')).toBe(false);
    expect(input(page).getAttribute('aria-label')).toBe('Search fruit');
    expect(page.root!.querySelector('[role="listbox"]')!.getAttribute('aria-label')).toBe(
      'Search fruit',
    );
  });

  it('a prevented pick keeps the old value and text, and the list on the old option', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-combobox label="Fruit" value="apple"><empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option><empty-tortilla-combobox-option value="banana" label="Banana"></empty-tortilla-combobox-option></empty-tortilla-combobox>`,
    });
    page.root!.addEventListener('emptyTortillaComboboxChange', (e) => e.preventDefault());
    await type(page, 'Ban');
    await key(page, 'ArrowDown');
    await key(page, 'Enter');
    expect((page.root as ComboEl).value).toBe('apple');
    expect(input(page).value).toBe('Apple');
  });

  it('a value written back from a listener re-syncs the input text', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-combobox label="Fruit" input-value="abc"></empty-tortilla-combobox>`,
    });
    const el = page.root as ComboEl;
    el.addEventListener('emptyTortillaComboboxInputChange', () => {
      el.inputValue = 'abc';
    });
    await type(page, 'abcd');
    expect(input(page).value).toBe('abc');
  });

  it('Escape on a closed list clears to null; a form reset returns to the loaded value and fires once', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-combobox label="Fruit" value="apple"><empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option></empty-tortilla-combobox>`,
    });
    const spy = vi.fn();
    page.root!.addEventListener('emptyTortillaComboboxChange', (e) =>
      spy((e as CustomEvent).detail),
    );
    await key(page, 'Escape');
    expect(spy).toHaveBeenLastCalledWith(null);
    expect((page.root as ComboEl).value).toBeNull();
    (page.rootInstance as { formResetCallback(): void }).formResetCallback();
    await page.waitForChanges();
    expect((page.root as ComboEl).value).toBe('apple');
    expect(input(page).value).toBe('Apple');
    expect(spy).toHaveBeenLastCalledWith('apple');
    (page.rootInstance as { formResetCallback(): void }).formResetCallback();
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("a consumer's popover inside the list is left alone: its events reach the page", async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-combobox label="Fruit"><div slot="empty"><span id="nested">x</span></div></empty-tortilla-combobox>`,
    });
    await key(page, 'ArrowDown');
    const heard = vi.fn();
    page.doc.addEventListener('emptyTortillaPopoverClose', heard);
    page
      .root!.querySelector('#nested')!
      .dispatchEvent(new CustomEvent('emptyTortillaPopoverClose', { bubbles: true }));
    await page.waitForChanges();
    expect(heard).toHaveBeenCalledOnce();
    expect(input(page).getAttribute('aria-expanded')).toBe('true');
  });

  it('open and defaultOpen: open at load fires nothing; writing open fires Open / Close', async () => {
    const page = await newSpecPage({ components: COMPONENTS, html: '' });
    const events: string[] = [];
    page.doc.addEventListener('emptyTortillaComboboxOpen', () => events.push('open'));
    page.doc.addEventListener('emptyTortillaComboboxClose', () => events.push('close'));
    page.body.innerHTML = `<empty-tortilla-combobox label="Fruit" default-open><empty-tortilla-combobox-option value="a" label="A"></empty-tortilla-combobox-option></empty-tortilla-combobox>`;
    await page.waitForChanges();
    const el = page.body.querySelector('empty-tortilla-combobox') as HTMLElement & {
      open: boolean;
    };
    expect(el.open).toBe(true);
    expect(el.querySelector('[data-part="input"]')!.getAttribute('aria-expanded')).toBe('true');
    expect(events).toEqual([]);
    el.open = false;
    await page.waitForChanges();
    el.open = true;
    await page.waitForChanges();
    expect(events).toEqual(['close', 'open']);
  });

  it('renders no option rows while the list is closed', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-combobox label="Fruit"><empty-tortilla-combobox-option value="a" label="A"></empty-tortilla-combobox-option><empty-tortilla-combobox-option value="b" label="B"></empty-tortilla-combobox-option></empty-tortilla-combobox>`,
    });
    expect(page.root!.querySelectorAll('[role="option"]')).toHaveLength(0);
    await key(page, 'ArrowDown');
    expect(page.root!.querySelectorAll('[role="option"]')).toHaveLength(2);
  });
});
