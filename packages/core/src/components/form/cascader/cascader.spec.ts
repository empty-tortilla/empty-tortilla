import { newSpecPage } from '@stencil/core/testing';
import { vi } from 'vitest';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaCascader } from './cascader';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaCascaderOption } from './cascader-option';
import { EmptyTortillaPopover } from '../../overlay/popover/popover';
import { EmptyTortillaListbox } from '../listbox/listbox';
import { EmptyTortillaListboxOption } from '../listbox/listbox-option';
import { EmptyTortillaLabel } from '../label/label';
import { EmptyTortillaTree } from '../../display/tree/tree';
import { EmptyTortillaTreeItem } from '../../display/tree/tree-item';

const COMPONENTS = [
  EmptyTortillaCascader,
  EmptyTortillaCascaderOption,
  EmptyTortillaPopover,
  EmptyTortillaListbox,
  EmptyTortillaListboxOption,
  EmptyTortillaLabel,
  EmptyTortillaTree,
  EmptyTortillaTreeItem,
  EmptyTortillaField,
];

const LOCATIONS = `
  <empty-tortilla-cascader-option value="ny" label="New York">
    <empty-tortilla-cascader-option value="nyc" label="New York City">
      <empty-tortilla-cascader-option value="manhattan" label="Manhattan"></empty-tortilla-cascader-option>
      <empty-tortilla-cascader-option value="brooklyn" label="Brooklyn"></empty-tortilla-cascader-option>
    </empty-tortilla-cascader-option>
  </empty-tortilla-cascader-option>
  <empty-tortilla-cascader-option value="ca" label="California">
    <empty-tortilla-cascader-option value="la" label="Los Angeles"></empty-tortilla-cascader-option>
  </empty-tortilla-cascader-option>
  <empty-tortilla-cascader-option value="tx" label="Texas" disabled></empty-tortilla-cascader-option>
`;

type CascaderEl = HTMLElement & {
  open: boolean;
  value?: string[];
  defaultValue?: string[];
  changeOnSelect?: boolean;
};

/** Finds the rendered `empty-tortilla-listbox-option` (across all currently-visible columns)
 * matching `value` in a given column index and clicks its inner `<li>` — the element listbox's
 * own click handler expects. Matches transfer.spec.ts's own `clickOption` helper shape. */
function clickColumnOption(root: HTMLElement, column: number, value: string) {
  const columns = root.querySelectorAll('[data-part="column"]');
  const columnEl = columns[column]!;
  const optionEl = Array.from(
    columnEl.querySelectorAll<HTMLElement & { value?: string }>('empty-tortilla-listbox-option'),
  ).find((el) => el.value === value)!;
  const li = optionEl.querySelector('[data-empty-tortilla-component-name="listbox-option"]')!;
  li.dispatchEvent(new MouseEvent('click', { bubbles: true }));
}

async function openPanel(page: Awaited<ReturnType<typeof newSpecPage>>) {
  (page.root as CascaderEl).open = true;
  await page.waitForChanges();
}

describe('empty-tortilla-cascader', () => {
  describe('rendering', () => {
    it('renders the outer element, label, and trigger', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader label="Location">${LOCATIONS}</empty-tortilla-cascader>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="cascader"]'),
      ).not.toBeNull();
      expect(page.root!.querySelector('empty-tortilla-label')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="trigger-button"]')).not.toBeNull();
    });

    it('shows the placeholder in the trigger when nothing is selected', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader placeholder="Pick one">${LOCATIONS}</empty-tortilla-cascader>`,
      });
      expect(page.root!.querySelector('[data-part="trigger-label"]')!.textContent).toBe('Pick one');
    });

    it('shows the joined label path in the trigger when value is set', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`,
      });
      (page.root as CascaderEl).value = ['ny', 'nyc', 'manhattan'];
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="trigger-label"]')!.textContent).toBe(
        'New York / New York City / Manhattan',
      );
    });

    it('respects a custom separator', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader separator=" > ">${LOCATIONS}</empty-tortilla-cascader>`,
      });
      (page.root as CascaderEl).value = ['ca', 'la'];
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="trigger-label"]')!.textContent).toBe(
        'California > Los Angeles',
      );
    });

    it('removes the original empty-tortilla-cascader-option elements from the light DOM', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`,
      });
      expect(page.root!.querySelector('empty-tortilla-cascader-option')).toBeNull();
    });

    it('renders no columns while closed', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`,
      });
      expect(page.root!.querySelectorAll('[data-part="column"]')).toHaveLength(0);
    });

    it('reveals the root column with one empty-tortilla-listbox when opened', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`,
      });
      await openPanel(page);
      const columns = page.root!.querySelectorAll('[data-part="column"]');
      expect(columns).toHaveLength(1);
      const options = columns[0]!.querySelectorAll('empty-tortilla-listbox-option');
      expect(options).toHaveLength(3); // ny, ca, tx
    });

    it('marks a branch option with a branch-indicator and a leaf option without one', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`,
      });
      await openPanel(page);
      const options = Array.from(
        page.root!.querySelectorAll<HTMLElement & { value?: string }>(
          'empty-tortilla-listbox-option',
        ),
      );
      const ny = options.find((o) => o.value === 'ny')!;
      const tx = options.find((o) => o.value === 'tx')!;
      expect(ny.querySelector('[data-part="branch-indicator"]')).not.toBeNull();
      expect(tx.querySelector('[data-part="branch-indicator"]')).toBeNull();
    });
  });

  describe('navigating and selecting', () => {
    it('selecting a branch option reveals the next column without committing a value', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCascaderChange', spy);
      await openPanel(page);

      clickColumnOption(page.root!, 0, 'ca');
      await page.waitForChanges();

      const columns = page.root!.querySelectorAll('[data-part="column"]');
      expect(columns).toHaveLength(2);
      expect(columns[1]!.querySelectorAll('empty-tortilla-listbox-option')).toHaveLength(1);
      expect((page.root as CascaderEl).value).toBeUndefined();
      // The column listbox's own emptyTortillaListboxChange ("ca" became its selected value)
      // is stopped at the listbox; a branch commits nothing, so cascader emits nothing.
      expect(spy).not.toHaveBeenCalled();
    });

    it('selecting a leaf commits the full value, emits change, and closes the panel', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCascaderChange', spy);
      await openPanel(page);

      clickColumnOption(page.root!, 0, 'ca');
      await page.waitForChanges();
      clickColumnOption(page.root!, 1, 'la');
      await page.waitForChanges();

      expect((page.root as CascaderEl).value).toEqual(['ca', 'la']);
      expect((page.root as CascaderEl).open).toBe(false);
      // Two clicks each also leak their own column-listbox emptyTortillaCascaderChange to this spy
      // under mock-doc (see the "reveals the next column" test's comment) — three calls
      // total, not one. Rather than rely on position (unreliable here: two separate clicks
      // each contribute their own leak at a different point in the sequence, unlike the
      // single-click changeOnSelect test below), find cascader's own commit by shape: its
      // `detail` is always an array (the path), a column-listbox's own leaked single-select
      // event's `detail` is always a plain string.
      const commitCall = spy.mock.calls
        .map((args) => args[0] as CustomEvent)
        .find((e) => Array.isArray(e.detail));
      expect(commitCall?.detail).toEqual(['ca', 'la']);
    });

    it('re-selecting an earlier column collapses any deeper columns', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`,
      });
      await openPanel(page);
      clickColumnOption(page.root!, 0, 'ny');
      await page.waitForChanges();
      clickColumnOption(page.root!, 1, 'nyc');
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('[data-part="column"]')).toHaveLength(3);

      clickColumnOption(page.root!, 0, 'ca');
      await page.waitForChanges();

      const columns = page.root!.querySelectorAll('[data-part="column"]');
      expect(columns).toHaveLength(2);
      expect(columns[1]!.querySelectorAll('empty-tortilla-listbox-option')).toHaveLength(1); // la
    });

    it('clicking a disabled option does nothing', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCascaderChange', spy);
      await openPanel(page);

      clickColumnOption(page.root!, 0, 'tx');
      await page.waitForChanges();

      expect(page.root!.querySelectorAll('[data-part="column"]')).toHaveLength(1);
      expect(spy).not.toHaveBeenCalled();
    });

    it('reopening re-derives the browsed columns from the committed value', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`,
      });
      (page.root as CascaderEl).value = ['ny', 'nyc'];
      await page.waitForChanges();
      await openPanel(page);

      // 3 columns: roots (ny/ca/tx), then ny's children (just nyc), then nyc's children
      // (manhattan/brooklyn) — one column per selected level whose node has children, plus
      // the root column.
      const columns = page.root!.querySelectorAll('[data-part="column"]');
      expect(columns).toHaveLength(3);
      expect(columns[1]!.querySelectorAll('empty-tortilla-listbox-option')).toHaveLength(1); // nyc
      expect(columns[2]!.querySelectorAll('empty-tortilla-listbox-option')).toHaveLength(2); // manhattan, brooklyn
    });

    it('respects defaultValue for the initial committed value', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: '' });
      const el = page.doc.createElement('empty-tortilla-cascader') as CascaderEl;
      el.defaultValue = ['ca', 'la'];
      el.innerHTML = LOCATIONS;
      page.body.appendChild(el);
      await page.waitForChanges();

      expect(el.querySelector('[data-part="trigger-label"]')!.textContent).toBe(
        'California / Los Angeles',
      );
    });
  });

  describe('keyboard navigation', () => {
    /** Dispatches a key on the column's own `<ul role="listbox">`, where a keyboard user's
     * focus actually sits (cascader's `focusColumn()` puts it there). */
    function pressInColumn(root: HTMLElement, column: number, key: string) {
      const columnEl = root.querySelectorAll('[data-part="column"]')[column]!;
      const ul = columnEl.querySelector('[data-empty-tortilla-component-name="listbox"]')!;
      ul.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    }

    it('moving the cursor down a column does NOT reveal a column or commit anything', async () => {
      // Regression: cascader columns run with selectionFollowsFocus={false}. With the
      // listbox default, the first ArrowDown committed the option it landed on, revealed its
      // children and moved focus into them — leaving every option below it unreachable by
      // keyboard, so a column could never be browsed at all.
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCascaderChange', spy);
      await openPanel(page);

      pressInColumn(page.root!, 0, 'ArrowDown');
      await page.waitForChanges();
      pressInColumn(page.root!, 0, 'ArrowDown');
      await page.waitForChanges();

      // Still one column, nothing committed — the cursor simply moved.
      expect(page.root!.querySelectorAll('[data-part="column"]')).toHaveLength(1);
      expect((page.root as CascaderEl).value).toBeUndefined();
      expect(spy).not.toHaveBeenCalled();
    });

    it('ArrowRight steps into the focused branch without committing', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCascaderChange', spy);
      await openPanel(page);

      pressInColumn(page.root!, 0, 'ArrowDown'); // cursor onto "New York"
      await page.waitForChanges();
      pressInColumn(page.root!, 0, 'ArrowRight');
      await page.waitForChanges();

      const columns = page.root!.querySelectorAll('[data-part="column"]');
      expect(columns).toHaveLength(2);
      expect(columns[1]!.querySelectorAll('empty-tortilla-listbox-option')).toHaveLength(1); // nyc
      expect((page.root as CascaderEl).value).toBeUndefined();
      expect(spy).not.toHaveBeenCalled();
    });

    it('ArrowRight on a leaf does nothing (no column to step into)', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`,
      });
      await openPanel(page);

      // Cursor down to "tx" — disabled, so the cursor stops on "ca"; step in, then onto "la",
      // a leaf, and confirm ArrowRight from there is inert.
      pressInColumn(page.root!, 0, 'ArrowDown');
      pressInColumn(page.root!, 0, 'ArrowDown'); // "California"
      await page.waitForChanges();
      pressInColumn(page.root!, 0, 'ArrowRight');
      await page.waitForChanges();
      pressInColumn(page.root!, 1, 'ArrowDown'); // "Los Angeles" (leaf)
      await page.waitForChanges();
      pressInColumn(page.root!, 1, 'ArrowRight');
      await page.waitForChanges();

      expect(page.root!.querySelectorAll('[data-part="column"]')).toHaveLength(2);
    });

    it('ArrowLeft collapses the current column and steps back to its parent', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`,
      });
      await openPanel(page);

      pressInColumn(page.root!, 0, 'ArrowDown'); // "New York"
      await page.waitForChanges();
      pressInColumn(page.root!, 0, 'ArrowRight');
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('[data-part="column"]')).toHaveLength(2);

      pressInColumn(page.root!, 1, 'ArrowLeft');
      await page.waitForChanges();

      // The column is gone, not merely unfocused — "back" has to be visible, since every
      // revealed column keeps its own cursor and a focus-only move changes nothing on screen.
      expect(page.root!.querySelectorAll('[data-part="column"]')).toHaveLength(1);
    });

    it('ArrowLeft in the first column is a no-op (Escape is what closes)', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`,
      });
      await openPanel(page);

      pressInColumn(page.root!, 0, 'ArrowLeft');
      await page.waitForChanges();

      expect(page.root!.querySelectorAll('[data-part="column"]')).toHaveLength(1);
      expect((page.root as CascaderEl).open).toBe(true);
    });
  });

  describe('changeOnSelect', () => {
    it('commits a branch selection immediately while still revealing its children', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader change-on-select>${LOCATIONS}</empty-tortilla-cascader>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCascaderChange', spy);
      await openPanel(page);

      clickColumnOption(page.root!, 0, 'ca');
      await page.waitForChanges();

      expect((page.root as CascaderEl).value).toEqual(['ca']);
      expect((page.root as CascaderEl).open).toBe(true);
      expect(page.root!.querySelectorAll('[data-part="column"]')).toHaveLength(2);
      // Find by shape, not position — see the "selecting a leaf..." test's comment on why.
      const commitCall = spy.mock.calls
        .map((args) => args[0] as CustomEvent)
        .find((e) => Array.isArray(e.detail));
      expect(commitCall?.detail).toEqual(['ca']);
    });
  });

  describe('disabled', () => {
    it('disables the trigger button', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader disabled>${LOCATIONS}</empty-tortilla-cascader>`,
      });
      expect(
        page
          .root!.querySelector<HTMLButtonElement>('[data-part="trigger-button"]')!
          .hasAttribute('disabled'),
      ).toBe(true);
    });

    it('ignores a selection dispatched directly against a column listbox while disabled', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader disabled>${LOCATIONS}</empty-tortilla-cascader>`,
      });
      (page.root as CascaderEl).open = true;
      await page.waitForChanges();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCascaderChange', spy);
      // The trigger's own disabled attribute already blocks a real click from opening the
      // panel; this exercises the component's own internal guard directly, the same way a
      // stray event reaching handleColumnChange would be handled regardless of cause.
      const columns = page.root!.querySelectorAll('[data-part="column"]');
      if (columns.length) clickColumnOption(page.root!, 0, 'ca');
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('readonly', () => {
    it('clicking the trigger does not open the panel', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader readonly>${LOCATIONS}</empty-tortilla-cascader>`,
      });
      page.root!.querySelector<HTMLButtonElement>('[data-part="trigger-button"]')!.click();
      await page.waitForChanges();
      expect((page.root as CascaderEl).open).toBe(false);
    });

    it('sets data-state="readonly" and aria-readonly on the trigger', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader readonly>${LOCATIONS}</empty-tortilla-cascader>`,
      });
      const trigger = page.root!.querySelector('[data-part="trigger-button"]')!;
      expect(trigger.getAttribute('data-state')).toBe('readonly');
      expect(trigger.getAttribute('aria-readonly')).toBe('true');
    });
  });

  describe('styling', () => {
    it('forwards listboxClass and optionClass to each column', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader listbox-class="my-listbox" option-class="my-item">${LOCATIONS}</empty-tortilla-cascader>`,
      });
      await openPanel(page);
      const listboxRoot = page.root!.querySelector(
        '[data-part="column"] empty-tortilla-listbox [data-empty-tortilla-component-name="listbox"]',
      )!;
      expect(listboxRoot.getAttribute('class')).toBe('my-listbox');
      const optionLi = page.root!.querySelector(
        '[data-empty-tortilla-component-name="listbox-option"]',
      )!;
      expect(optionLi.getAttribute('class')).toBe('my-item');
    });
  });

  describe('accessibility', () => {
    it('trigger carries aria-haspopup and aria-expanded', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`,
      });
      const trigger = page.root!.querySelector('[data-part="trigger-button"]')!;
      expect(trigger.getAttribute('aria-haspopup')).toBe('listbox');
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      await openPanel(page);
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
    });

    it('passes an axe audit closed', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader label="Location">${LOCATIONS}</empty-tortilla-cascader>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes an axe audit open', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader label="Location">${LOCATIONS}</empty-tortilla-cascader>`,
      });
      await openPanel(page);
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
  // ── Vertical orientation ────────────────────────────────────────────────

  describe('orientation="vertical"', () => {
    /** Mirrors cascader's own key format — see its PATH_SEP note. */
    const key = (...path: string[]) => path.join('\u0001');

    async function makeVertical(attrs = '') {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader label="Location" orientation="vertical" ${attrs}>${LOCATIONS}</empty-tortilla-cascader>`,
      });
      return page;
    }

    function itemEl(root: HTMLElement, ...path: string[]) {
      return Array.from(root.querySelectorAll<HTMLElement>('empty-tortilla-tree-item')).find(
        (el) => el.getAttribute('value') === key(...path),
      )!;
    }

    function rowOf(root: HTMLElement, ...path: string[]) {
      return itemEl(root, ...path).querySelector('[data-part="item"]')!;
    }

    function clickRow(root: HTMLElement, ...path: string[]) {
      rowOf(root, ...path).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }

    /**
     * Cascader's change events. The composed tree's own `emptyTortillaTreeChange` (a bare
     * path-key string) is stopped at the tree, so every call is cascader's path (an array);
     * the shape check makes a leak fail loudly rather than hide in a count.
     */
    const cascaderChanges = (spy: ReturnType<typeof vi.fn>) => {
      for (const c of spy.mock.calls) expect(Array.isArray(c[0].detail)).toBe(true);
      return spy.mock.calls;
    };

    it('renders a tree instead of listbox columns', async () => {
      const page = await makeVertical();
      await openPanel(page);
      expect(page.root!.querySelector('empty-tortilla-tree')).not.toBeNull();
      expect(page.root!.querySelectorAll('[data-part="column"]')).toHaveLength(0);
      expect(page.root!.querySelectorAll('empty-tortilla-listbox')).toHaveLength(0);
    });

    it('horizontal stays the default — no tree is rendered', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader label="Location">${LOCATIONS}</empty-tortilla-cascader>`,
      });
      await openPanel(page);
      expect(page.root!.querySelector('empty-tortilla-tree')).toBeNull();
      expect(page.root!.querySelectorAll('[data-part="column"]').length).toBeGreaterThan(0);
    });

    it('nests each level directly underneath its parent, not as a sibling', async () => {
      const page = await makeVertical();
      await openPanel(page);
      const parent = itemEl(page.root as HTMLElement, 'ny');
      const child = itemEl(page.root as HTMLElement, 'ny', 'nyc');
      // The child is inside the parent's own role="group", which is what puts it directly
      // beneath the parent row rather than in a separate column.
      const group = parent.querySelector('[data-part="children"]')!;
      expect(group.getAttribute('role')).toBe('group');
      expect(group.contains(child)).toBe(true);
    });

    it('reports depth via aria-level on each row', async () => {
      const page = await makeVertical();
      await openPanel(page);
      const root = page.root as HTMLElement;
      expect(rowOf(root, 'ny').getAttribute('aria-level')).toBe('1');
      expect(rowOf(root, 'ny', 'nyc').getAttribute('aria-level')).toBe('2');
      expect(rowOf(root, 'ny', 'nyc', 'manhattan').getAttribute('aria-level')).toBe('3');
    });

    it('starts collapsed, and selecting a branch expands it without committing', async () => {
      const page = await makeVertical();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCascaderChange', spy);
      await openPanel(page);
      const root = page.root as HTMLElement;
      expect(rowOf(root, 'ny').getAttribute('aria-expanded')).toBe('false');

      clickRow(root, 'ny');
      await page.waitForChanges();

      expect(rowOf(root, 'ny').getAttribute('aria-expanded')).toBe('true');
      expect((page.root as CascaderEl).value).toBeUndefined();
      expect(cascaderChanges(spy)).toHaveLength(0);
      expect((page.root as CascaderEl).open).toBe(true);
    });

    it('commits the full path and closes when a leaf is selected', async () => {
      const page = await makeVertical();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCascaderChange', spy);
      await openPanel(page);
      const root = page.root as HTMLElement;

      clickRow(root, 'ny');
      await page.waitForChanges();
      clickRow(root, 'ny', 'nyc');
      await page.waitForChanges();
      clickRow(root, 'ny', 'nyc', 'brooklyn');
      await page.waitForChanges();

      expect((page.root as CascaderEl).value).toEqual(['ny', 'nyc', 'brooklyn']);
      const changes = cascaderChanges(spy);
      expect(changes).toHaveLength(1);
      expect(changes[0][0].detail).toEqual(['ny', 'nyc', 'brooklyn']);
      expect((page.root as CascaderEl).open).toBe(false);
    });

    it("commits a branch's partial path with changeOnSelect, and stays open", async () => {
      const page = await makeVertical('change-on-select');
      await openPanel(page);
      const root = page.root as HTMLElement;

      clickRow(root, 'ny');
      await page.waitForChanges();

      expect((page.root as CascaderEl).value).toEqual(['ny']);
      expect((page.root as CascaderEl).open).toBe(true);
      expect(rowOf(root, 'ny').getAttribute('aria-expanded')).toBe('true');
    });

    it('ignores a disabled option', async () => {
      const page = await makeVertical();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCascaderChange', spy);
      await openPanel(page);

      clickRow(page.root as HTMLElement, 'tx');
      await page.waitForChanges();

      expect((page.root as CascaderEl).value).toBeUndefined();
      expect(spy).not.toHaveBeenCalled();
    });

    it("reopens with the committed value's branch ancestors already expanded", async () => {
      const page = await makeVertical();
      const el = page.root as CascaderEl;
      el.value = ['ny', 'nyc', 'manhattan'];
      await page.waitForChanges();
      await openPanel(page);
      const root = page.root as HTMLElement;

      expect(rowOf(root, 'ny').getAttribute('aria-expanded')).toBe('true');
      expect(rowOf(root, 'ny', 'nyc').getAttribute('aria-expanded')).toBe('true');
      // The leaf itself is not a branch, so it gets no aria-expanded at all.
      expect(rowOf(root, 'ny', 'nyc', 'manhattan').hasAttribute('aria-expanded')).toBe(false);
      expect(rowOf(root, 'ny', 'nyc', 'manhattan').getAttribute('aria-selected')).toBe('true');
    });

    it('builds each row already selected or open, and leaves the open tree to itself', async () => {
      const page = await makeVertical('change-on-select');
      const el = page.root as CascaderEl;
      el.value = ['ny', 'nyc', 'manhattan'];
      await page.waitForChanges();
      await openPanel(page);
      const root = page.root as HTMLElement;
      // Created with the state, not handed it after a first closed render (the open twitch).
      const ny = itemEl(root, 'ny') as HTMLElement & { expanded: boolean };
      const leaf = itemEl(root, 'ny', 'nyc', 'manhattan') as HTMLElement & { selected: boolean };
      expect(ny.expanded).toBe(true);
      expect(leaf.selected).toBe(true);

      // Picking California commits it (changeOnSelect) and opens it; the branches the person
      // left open stay open rather than following the new value.
      clickRow(root, 'ca');
      await page.waitForChanges();
      expect(el.value).toEqual(['ca']);
      expect(rowOf(root, 'ca').getAttribute('aria-selected')).toBe('true');
      expect(rowOf(root, 'ca').getAttribute('aria-expanded')).toBe('true');
      expect(rowOf(root, 'ny').getAttribute('aria-expanded')).toBe('true');
      expect(rowOf(root, 'ny', 'nyc').getAttribute('aria-expanded')).toBe('true');
      expect(rowOf(root, 'ny', 'nyc', 'manhattan').getAttribute('aria-selected')).toBe('false');
    });

    it('keeps identical option values under different parents distinct', async () => {
      // Path keys, not bare option values, are what make this work: a value-keyed tree would
      // treat both "main" rows as the same node and select/expand them together.
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-cascader label="Branch" orientation="vertical">
          <empty-tortilla-cascader-option value="a" label="A">
            <empty-tortilla-cascader-option value="main" label="Main A"></empty-tortilla-cascader-option>
          </empty-tortilla-cascader-option>
          <empty-tortilla-cascader-option value="b" label="B">
            <empty-tortilla-cascader-option value="main" label="Main B"></empty-tortilla-cascader-option>
          </empty-tortilla-cascader-option>
        </empty-tortilla-cascader>`,
      });
      await openPanel(page);
      const root = page.root as HTMLElement;

      clickRow(root, 'b');
      await page.waitForChanges();
      clickRow(root, 'b', 'main');
      await page.waitForChanges();

      expect((page.root as CascaderEl).value).toEqual(['b', 'main']);

      // Committing a leaf closes the panel, which unmounts the tree — reopen to inspect the
      // rows, which also proves the reopened tree marks the right one of the two "main"s.
      await openPanel(page);
      expect(rowOf(root, 'b', 'main').getAttribute('aria-selected')).toBe('true');
      expect(rowOf(root, 'a', 'main').getAttribute('aria-selected')).toBe('false');
    });

    it('renders the branch indicator only on branches', async () => {
      const page = await makeVertical();
      await openPanel(page);
      const root = page.root as HTMLElement;
      expect(itemEl(root, 'ny').querySelector('[data-part="branch-indicator"]')).not.toBeNull();
      expect(itemEl(root, 'tx').querySelector('[data-part="branch-indicator"]')).toBeNull();
    });

    it('renders each label exactly once (no hidden slot-fallback duplicate)', async () => {
      const page = await makeVertical();
      await openPanel(page);
      const matches = Array.from(
        (page.root as HTMLElement).querySelectorAll('empty-tortilla-tree-item'),
      ).filter((el) => el.getAttribute('value') === key('ny'));
      expect(matches).toHaveLength(1);
      const text = matches[0]!.querySelector('[data-part="label"]')!.textContent ?? '';
      expect(text.match(/New York/g) ?? []).toHaveLength(1);
    });

    it('passes an axe audit open', async () => {
      const page = await makeVertical();
      await openPanel(page);
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});

describe('empty-tortilla-cascader — trigger and popup naming (2026-11-15)', () => {
  it('aria-haspopup names the popup role: listbox by default, tree when vertical', async () => {
    const horizontal = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-cascader label="Location">${LOCATIONS}</empty-tortilla-cascader>`,
    });
    expect(
      horizontal.root!.querySelector('[data-part="trigger-button"]')!.getAttribute('aria-haspopup'),
    ).toBe('listbox');
    const vertical = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-cascader label="Location" orientation="vertical">${LOCATIONS}</empty-tortilla-cascader>`,
    });
    expect(
      vertical.root!.querySelector('[data-part="trigger-button"]')!.getAttribute('aria-haspopup'),
    ).toBe('tree');
  });

  it('formDisabledCallback(true) publishes data-state="disabled" on the root and trigger', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-cascader label="Location">${LOCATIONS}</empty-tortilla-cascader>`,
    });
    const instance = page.rootInstance as { formDisabledCallback(d: boolean): void };
    instance.formDisabledCallback(true);
    await page.waitForChanges();
    expect(
      page
        .root!.querySelector('[data-empty-tortilla-component-name="cascader"]')!
        .getAttribute('data-state'),
    ).toBe('disabled');
    const trigger = page.root!.querySelector<HTMLButtonElement>('[data-part="trigger-button"]')!;
    expect(trigger.getAttribute('data-state')).toBe('disabled');
    expect(page.root!.hasAttribute('disabled')).toBe(false);
    instance.formDisabledCallback(false);
    await page.waitForChanges();
    expect(trigger.getAttribute('data-state')).toBe('closed');
  });

  it('the labelled popup is named by the label; without one, by popupLabel', async () => {
    const labelled = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-cascader label="Location">${LOCATIONS}</empty-tortilla-cascader>`,
    });
    (labelled.root as CascaderEl).open = true;
    await labelled.waitForChanges();
    const list = labelled.root!.querySelector('[role="listbox"]')!;
    expect(list.getAttribute('aria-labelledby')).toBe(labelled.root!.querySelector('label')!.id);

    const bare = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-cascader popup-label="Lieux">${LOCATIONS}</empty-tortilla-cascader>`,
    });
    (bare.root as CascaderEl).open = true;
    await bare.waitForChanges();
    expect(bare.root!.querySelector('[role="listbox"]')!.getAttribute('aria-label')).toBe('Lieux');
  });

  it('the chevron carries data-open while open and no inline rotation', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-cascader label="Location">${LOCATIONS}</empty-tortilla-cascader>`,
    });
    (page.root as CascaderEl).open = true;
    await page.waitForChanges();
    const chevron = page.root!.querySelector('[data-part="chevron"]')!;
    expect(chevron.getAttribute('data-open')).toBe('true');
    expect(chevron.getAttribute('style') ?? '').not.toContain('rotate');
  });
});

describe('empty-tortilla-cascader option props after load', () => {
  type OptionEl = HTMLElement & { value?: string; label?: string; disabled?: boolean };

  it('an option reports a changed prop with a bubbling event', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaCascaderOption],
      html: `<div><empty-tortilla-cascader-option value="ny" label="New York"></empty-tortilla-cascader-option></div>`,
    });
    const heard = vi.fn();
    page.body.addEventListener('emptyTortillaCascaderOptionChange', heard);
    const option = page.body.querySelector('empty-tortilla-cascader-option') as OptionEl;
    option.label = 'New York State';
    await page.waitForChanges();
    expect(heard).toHaveBeenCalled();
  });

  it('the cascader re-reads an option it has already captured', async () => {
    const page = await newSpecPage({ components: COMPONENTS, html: `<div></div>` });
    const cascader = page.doc.createElement('empty-tortilla-cascader') as CascaderEl;
    cascader.innerHTML = LOCATIONS;
    // References kept before load: the cascader takes the option tree out of the page.
    const ny = cascader.querySelector('empty-tortilla-cascader-option[value="ny"]') as OptionEl;
    const nyc = cascader.querySelector('empty-tortilla-cascader-option[value="nyc"]') as OptionEl;
    page.body.appendChild(cascader);
    await page.waitForChanges();
    cascader.value = ['ny', 'nyc'];
    await page.waitForChanges();
    expect(cascader.querySelector('empty-tortilla-cascader-option')).toBeNull();

    ny.label = 'New York State';
    nyc.label = 'NYC';
    // Sent by hand too, in case the detached option's watcher has not run: the cascader's side
    // is what this test is about. A second report changes nothing.
    ny.dispatchEvent(new CustomEvent('emptyTortillaCascaderOptionChange', { bubbles: true }));
    nyc.dispatchEvent(new CustomEvent('emptyTortillaCascaderOptionChange', { bubbles: true }));
    await page.waitForChanges();
    expect(cascader.querySelector('[data-part="trigger-label"]')!.textContent).toBe(
      'New York State / NYC',
    );
  });
});

describe('empty-tortilla-cascader — value model, names and the browsed path (2026-11-21)', () => {
  const optionLi = (root: HTMLElement, column: number, value: string) =>
    Array.from(
      root
        .querySelectorAll('[data-part="column"]')
        [
          column
        ].querySelectorAll<HTMLElement & { value?: string }>('empty-tortilla-listbox-option'),
    )
      .find((el) => el.value === value)!
      .querySelector('[data-empty-tortilla-component-name="listbox-option"]')!;

  it('the browsed branch is aria-current, not selected; a branch says it has sub-options', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-cascader label="Location">${LOCATIONS}</empty-tortilla-cascader>`,
    });
    await openPanel(page);
    clickColumnOption(page.root!, 0, 'ny');
    await page.waitForChanges();
    await page.waitForChanges();
    const ny = optionLi(page.root!, 0, 'ny');
    expect(ny.getAttribute('aria-current')).toBe('true');
    expect(ny.getAttribute('aria-selected')).toBe('false');
    expect(ny.querySelector('[data-part="branch-text"]')!.textContent).toBe(', has sub-options');
    expect(optionLi(page.root!, 0, 'tx').querySelector('[data-part="branch-text"]')).toBeNull();
    expect((page.root as CascaderEl).value).toBeUndefined();
  });

  it('names each option by its label (and branch text) only, never the chevron', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-cascader label="Location">${LOCATIONS}</empty-tortilla-cascader>`,
    });
    await openPanel(page);
    await page.waitForChanges();
    const nameOf = (li: Element) =>
      li
        .getAttribute('aria-labelledby')!
        .split(' ')
        .map((id) => page.root!.querySelector(`[id="${id}"]`)!.textContent)
        .join(' ');
    const ny = optionLi(page.root!, 0, 'ny');
    expect(nameOf(ny)).toBe('New York , has sub-options');
    expect(nameOf(optionLi(page.root!, 0, 'tx'))).toBe('Texas');
    // Every referenced id is unique in the page.
    const ids = Array.from(page.root!.querySelectorAll('[id]')).map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('only the committed path is selected when the panel reopens', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-cascader label="Location">${LOCATIONS}</empty-tortilla-cascader>`,
    });
    (page.root as CascaderEl).value = ['ca', 'la'];
    await openPanel(page);
    await page.waitForChanges();
    expect(optionLi(page.root!, 0, 'ca').getAttribute('aria-selected')).toBe('true');
    expect(optionLi(page.root!, 0, 'ca').getAttribute('aria-current')).toBe('true');
    expect(optionLi(page.root!, 1, 'la').getAttribute('aria-selected')).toBe('true');
  });

  it('a prevented commit keeps the previous path', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-cascader label="Location">${LOCATIONS}</empty-tortilla-cascader>`,
    });
    (page.root as CascaderEl).value = ['ny', 'nyc', 'manhattan'];
    page.root!.addEventListener('emptyTortillaCascaderChange', (e) => e.preventDefault());
    await openPanel(page);
    clickColumnOption(page.root!, 0, 'ca');
    await page.waitForChanges();
    clickColumnOption(page.root!, 1, 'la');
    await page.waitForChanges();
    expect((page.root as CascaderEl).value).toEqual(['ny', 'nyc', 'manhattan']);
    expect(page.root!.querySelector('[data-part="trigger-label"]')!.textContent).toBe(
      'New York / New York City / Manhattan',
    );
  });

  it('fires no Change at load (a comma list in HTML is the path)', async () => {
    const page = await newSpecPage({ components: COMPONENTS, html: '' });
    const spy = vi.fn();
    page.doc.addEventListener('emptyTortillaCascaderChange', spy);
    page.body.innerHTML = `<empty-tortilla-cascader label="Location" value="ca,la">${LOCATIONS}</empty-tortilla-cascader>`;
    await page.waitForChanges();
    const el = page.body.querySelector('empty-tortilla-cascader') as CascaderEl;
    expect(el.querySelector('[data-part="trigger-label"]')!.textContent).toBe(
      'California / Los Angeles',
    );
    el.value = ['ny'];
    await page.waitForChanges();
    expect(spy).not.toHaveBeenCalled();
  });

  it('a form reset returns to the loaded path, firing Change only when it changed', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-cascader label="Location">${LOCATIONS}</empty-tortilla-cascader>`,
    });
    const spy = vi.fn();
    page.root!.addEventListener('emptyTortillaCascaderChange', (e) =>
      spy((e as CustomEvent).detail),
    );
    const reset = () => (page.rootInstance as { formResetCallback(): void }).formResetCallback();
    reset();
    expect(spy).not.toHaveBeenCalled();
    (page.root as CascaderEl).value = ['ca', 'la'];
    reset();
    expect((page.root as CascaderEl).value).toBeUndefined();
    expect(spy).toHaveBeenCalledWith(null);
  });

  it('ariaLabel names a label-less trigger and the popup; a host aria-label moves there', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-cascader aria-label="Location">${LOCATIONS}</empty-tortilla-cascader>`,
    });
    expect(page.root!.hasAttribute('aria-label')).toBe(false);
    expect(
      page.root!.querySelector('[data-part="trigger-button"]')!.getAttribute('aria-label'),
    ).toBe('Location');
    await openPanel(page);
    expect(page.root!.querySelector('[role="listbox"]')!.getAttribute('aria-label')).toBe(
      'Location',
    );
  });

  it('show() and hide() fire Open and Close; placement, strategy and zIndex reach the popover', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-cascader label="Location" strategy="fixed" placement="top-start" z-index="30">${LOCATIONS}</empty-tortilla-cascader>`,
    });
    const events: string[] = [];
    page.root!.addEventListener('emptyTortillaCascaderOpen', () => events.push('open'));
    page.root!.addEventListener('emptyTortillaCascaderClose', () => events.push('close'));
    const el = page.root as CascaderEl & { show(): Promise<void>; hide(): Promise<void> };
    await el.show();
    await page.waitForChanges();
    expect(el.open).toBe(true);
    await el.hide();
    await page.waitForChanges();
    expect(el.open).toBe(false);
    expect(events).toEqual(['open', 'close']);
    const popover = page.root!.querySelector('empty-tortilla-popover') as HTMLElement & {
      strategy: string;
      placement: string;
      zIndex: number;
    };
    expect([popover.strategy, popover.placement, popover.zIndex]).toEqual([
      'fixed',
      'top-start',
      30,
    ]);
  });
});
