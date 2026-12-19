import { newSpecPage } from '@stencil/core/testing';
import { vi } from 'vitest';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaTree } from './tree';
import { EmptyTortillaTreeItem } from './tree-item';

const COMPONENTS = [EmptyTortillaTree, EmptyTortillaTreeItem];

async function makePage(html: string) {
  return newSpecPage({ components: COMPONENTS, html });
}

const BASIC = `
  <empty-tortilla-tree>
    <empty-tortilla-tree-item value="a" label="Alpha"></empty-tortilla-tree-item>
    <empty-tortilla-tree-item value="b" label="Beta"></empty-tortilla-tree-item>
    <empty-tortilla-tree-item value="c" label="Gamma"></empty-tortilla-tree-item>
  </empty-tortilla-tree>
`;

const WITH_BRANCH = `
  <empty-tortilla-tree>
    <empty-tortilla-tree-item value="parent" label="Parent">
      <empty-tortilla-tree-item value="child1" label="Child 1"></empty-tortilla-tree-item>
      <empty-tortilla-tree-item value="child2" label="Child 2"></empty-tortilla-tree-item>
    </empty-tortilla-tree-item>
    <empty-tortilla-tree-item value="leaf" label="Leaf"></empty-tortilla-tree-item>
  </empty-tortilla-tree>
`;

describe('empty-tortilla-tree', () => {
  // ── Rendering ───────────────────────────────────────────────────────────

  describe('rendering', () => {
    it('renders its outer element with role="tree"', async () => {
      const page = await makePage(BASIC);
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="tree"]')!
          .getAttribute('role'),
      ).toBe('tree');
    });

    it('moves a host aria-label onto the tree, off the host', async () => {
      const page = await makePage(
        `<empty-tortilla-tree aria-label="Files"><empty-tortilla-tree-item value="a" label="A"></empty-tortilla-tree-item></empty-tortilla-tree>`,
      );
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
      expect(page.root!.querySelector('[role="tree"]')!.getAttribute('aria-label')).toBe('Files');
    });

    it('reports a cleared single selection as null', async () => {
      const page = await makePage(BASIC);
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTreeChange', spy);
      const row = page.root!.querySelector<HTMLElement>(
        'empty-tortilla-tree-item[value="a"] [data-part="item"]',
      )!;
      row.click();
      await page.waitForChanges();
      row.click();
      await page.waitForChanges();
      expect(spy.mock.calls.map((c) => c[0].detail)).toEqual(['a', null]);
      expect(
        page.root!.querySelector('empty-tortilla-tree-item[value="a"]')!.hasAttribute('selected'),
      ).toBe(false);
    });

    it('applies default aria-label', async () => {
      const page = await makePage(BASIC);
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="tree"]')!
          .getAttribute('aria-label'),
      ).toBe('Tree');
    });

    it('applies custom aria-label', async () => {
      const page = await makePage(
        `<empty-tortilla-tree aria-label="File explorer"><empty-tortilla-tree-item value="a" label="A"></empty-tortilla-tree-item></empty-tortilla-tree>`,
      );
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="tree"]')!
          .getAttribute('aria-label'),
      ).toBe('File explorer');
    });

    it('sets aria-multiselectable when multiple', async () => {
      const page = await makePage(
        `<empty-tortilla-tree multiple><empty-tortilla-tree-item value="a" label="A"></empty-tortilla-tree-item></empty-tortilla-tree>`,
      );
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="tree"]')!
          .getAttribute('aria-multiselectable'),
      ).toBe('true');
    });

    it('does not set aria-multiselectable when not multiple', async () => {
      const page = await makePage(BASIC);
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="tree"]')!
          .getAttribute('aria-multiselectable'),
      ).toBeNull();
    });

    it('applies outerClass to the outer element element', async () => {
      const page = await makePage(
        `<empty-tortilla-tree outer-class="my-tree"><empty-tortilla-tree-item value="a" label="A"></empty-tortilla-tree-item></empty-tortilla-tree>`,
      );
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="tree"]')!
          .classList.contains('my-tree'),
      ).toBe(true);
    });
  });

  // ── Tree items ──────────────────────────────────────────────────────────

  describe('tree items', () => {
    it('items render with role="treeitem"', async () => {
      const page = await makePage(BASIC);
      const items = page.root!.querySelectorAll('[data-part="item"]');
      items.forEach((item) => expect(item.getAttribute('role')).toBe('treeitem'));
    });

    it('leaf item has aria-selected="false" initially', async () => {
      const page = await makePage(BASIC);
      const first = page.root!.querySelector('[data-part="item"]')!;
      expect(first.getAttribute('aria-selected')).toBe('false');
    });

    it('leaf item does not have aria-expanded', async () => {
      const page = await makePage(BASIC);
      expect(page.root!.querySelector('[data-part="item"]')!.hasAttribute('aria-expanded')).toBe(
        false,
      );
    });

    it('branch item has aria-expanded', async () => {
      const page = await makePage(WITH_BRANCH);
      const parentItem = page
        .root!.querySelector('empty-tortilla-tree-item[value="parent"]')!
        .querySelector('[data-part="item"]')!;
      expect(parentItem.hasAttribute('aria-expanded')).toBe(true);
    });

    it('branch item has aria-expanded="false" when collapsed', async () => {
      const page = await makePage(WITH_BRANCH);
      const parentItem = page
        .root!.querySelector('empty-tortilla-tree-item[value="parent"]')!
        .querySelector('[data-part="item"]')!;
      expect(parentItem.getAttribute('aria-expanded')).toBe('false');
    });

    it('branch children are hidden when collapsed', async () => {
      const page = await makePage(WITH_BRANCH);
      const children = page
        .root!.querySelector('empty-tortilla-tree-item[value="parent"]')!
        .querySelector('[data-part="children"]')!;
      expect(children.hasAttribute('hidden')).toBe(true);
    });

    it('branch children have role="group"', async () => {
      const page = await makePage(WITH_BRANCH);
      const children = page
        .root!.querySelector('empty-tortilla-tree-item[value="parent"]')!
        .querySelector('[data-part="children"]')!;
      expect(children.getAttribute('role')).toBe('group');
    });

    it('branch item renders indicator', async () => {
      const page = await makePage(WITH_BRANCH);
      expect(
        page
          .root!.querySelector('empty-tortilla-tree-item[value="parent"]')!
          .querySelector('[data-part="indicator"]'),
      ).not.toBeNull();
    });

    it('leaf item has no indicator', async () => {
      const page = await makePage(WITH_BRANCH);
      expect(
        page
          .root!.querySelector('empty-tortilla-tree-item[value="leaf"]')!
          .querySelector('[data-part="indicator"]'),
      ).toBeNull();
    });

    it('nested item has aria-level=2', async () => {
      const page = await makePage(WITH_BRANCH);
      // child1 is nested inside parent, so level=2
      const child = page
        .root!.querySelector('empty-tortilla-tree-item[value="child1"]')!
        .querySelector('[data-part="item"]')!;
      expect(child.getAttribute('aria-level')).toBe('2');
    });

    it('top-level item has aria-level=1', async () => {
      const page = await makePage(WITH_BRANCH);
      const parent = page
        .root!.querySelector('empty-tortilla-tree-item[value="parent"]')!
        .querySelector('[data-part="item"]')!;
      expect(parent.getAttribute('aria-level')).toBe('1');
    });
  });

  // ── Default expanded ────────────────────────────────────────────────────

  describe('defaultExpanded', () => {
    it('expands specified items on load', async () => {
      const page = await makePage(`
        <empty-tortilla-tree default-expanded="parent">
          <empty-tortilla-tree-item value="parent" label="Parent">
            <empty-tortilla-tree-item value="child" label="Child"></empty-tortilla-tree-item>
          </empty-tortilla-tree-item>
        </empty-tortilla-tree>
      `);
      const parentItem = page
        .root!.querySelector('empty-tortilla-tree-item[value="parent"]')!
        .querySelector('[data-part="item"]')!;
      expect(parentItem.getAttribute('aria-expanded')).toBe('true');
    });

    it('children are visible when parent is expanded', async () => {
      const page = await makePage(`
        <empty-tortilla-tree default-expanded="parent">
          <empty-tortilla-tree-item value="parent" label="Parent">
            <empty-tortilla-tree-item value="child" label="Child"></empty-tortilla-tree-item>
          </empty-tortilla-tree-item>
        </empty-tortilla-tree>
      `);
      const children = page
        .root!.querySelector('empty-tortilla-tree-item[value="parent"]')!
        .querySelector('[data-part="children"]')!;
      expect(children.hasAttribute('hidden')).toBe(false);
    });
  });

  // ── Default selected ────────────────────────────────────────────────────

  describe('defaultSelected', () => {
    it('marks the specified item as selected', async () => {
      const page = await makePage(
        `<empty-tortilla-tree default-selected="b">
          <empty-tortilla-tree-item value="a" label="A"></empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="b" label="B"></empty-tortilla-tree-item>
        </empty-tortilla-tree>`,
      );
      const items = page.root!.querySelectorAll('[data-part="item"]');
      expect(items[0].getAttribute('aria-selected')).toBe('false');
      expect(items[1].getAttribute('aria-selected')).toBe('true');
    });

    const THREE = `
          <empty-tortilla-tree-item value="a" label="A"></empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="b" label="B"></empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="c" label="C"></empty-tortilla-tree-item>`;
    const selectedStates = (root: Element) =>
      Array.from(root.querySelectorAll('[data-part="item"]')).map((el) =>
        el.getAttribute('aria-selected'),
      );

    it('with multiple, a comma-separated string selects every listed value', async () => {
      const page = await makePage(
        `<empty-tortilla-tree multiple default-selected="a, c">${THREE}</empty-tortilla-tree>`,
      );
      expect(selectedStates(page.root!)).toEqual(['true', 'false', 'true']);
    });

    it('with multiple, an array selects every value, verbatim', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: '<div></div>' });
      const tree = page.doc.createElement('empty-tortilla-tree') as HTMLElement & {
        multiple: boolean;
        defaultSelected: string[];
      };
      tree.multiple = true;
      tree.defaultSelected = ['a', 'b'];
      tree.innerHTML = THREE;
      page.body.appendChild(tree);
      await page.waitForChanges();
      expect(selectedStates(tree)).toEqual(['true', 'true', 'false']);
    });

    it('without multiple, a string is one value even when it contains a comma', async () => {
      const page = await makePage(
        `<empty-tortilla-tree default-selected="a,b">
          <empty-tortilla-tree-item value="a,b" label="AB"></empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="a" label="A"></empty-tortilla-tree-item>
        </empty-tortilla-tree>`,
      );
      expect(selectedStates(page.root!)).toEqual(['true', 'false']);
    });

    it('without multiple, an array keeps only its first value', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: '<div></div>' });
      const tree = page.doc.createElement('empty-tortilla-tree') as HTMLElement & {
        defaultSelected: string[];
      };
      tree.defaultSelected = ['b', 'c'];
      tree.innerHTML = THREE;
      page.body.appendChild(tree);
      await page.waitForChanges();
      expect(selectedStates(tree)).toEqual(['false', 'true', 'false']);
    });
  });

  // ── Selection ────────────────────────────────────────────────────────────

  describe('selection', () => {
    it('clicking an item selects it', async () => {
      const page = await makePage(BASIC);
      const first = page.root!.querySelector<HTMLElement>('[data-part="item"]')!;
      first.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      expect(first.getAttribute('aria-selected')).toBe('true');
    });

    it('clicking a selected item deselects it (single mode)', async () => {
      const page = await makePage(BASIC);
      const first = page.root!.querySelector<HTMLElement>('[data-part="item"]')!;
      first.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      first.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      expect(first.getAttribute('aria-selected')).toBe('false');
    });

    it('selecting one item deselects others in single mode', async () => {
      const page = await makePage(BASIC);
      const items = page.root!.querySelectorAll<HTMLElement>('[data-part="item"]');
      items[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      items[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      expect(items[0].getAttribute('aria-selected')).toBe('false');
      expect(items[1].getAttribute('aria-selected')).toBe('true');
    });

    it('emits emptyTortillaTreeChange on selection', async () => {
      const page = await makePage(BASIC);
      const events: string[] = [];
      page.root!.addEventListener('emptyTortillaTreeChange', (e) =>
        events.push((e as CustomEvent).detail),
      );
      page
        .root!.querySelector<HTMLElement>('[data-part="item"]')!
        .dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      expect(events).toEqual(['a']);
    });

    it('multiple mode allows selecting multiple items', async () => {
      const page = await makePage(
        `<empty-tortilla-tree multiple>
          <empty-tortilla-tree-item value="a" label="A"></empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="b" label="B"></empty-tortilla-tree-item>
        </empty-tortilla-tree>`,
      );
      const items = page.root!.querySelectorAll<HTMLElement>('[data-part="item"]');
      items[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      items[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      expect(items[0].getAttribute('aria-selected')).toBe('true');
      expect(items[1].getAttribute('aria-selected')).toBe('true');
    });

    it('emits string[] in multiple mode', async () => {
      const page = await makePage(
        `<empty-tortilla-tree multiple>
          <empty-tortilla-tree-item value="a" label="A"></empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="b" label="B"></empty-tortilla-tree-item>
        </empty-tortilla-tree>`,
      );
      const events: unknown[] = [];
      page.root!.addEventListener('emptyTortillaTreeChange', (e) =>
        events.push((e as CustomEvent).detail),
      );
      const items = page.root!.querySelectorAll<HTMLElement>('[data-part="item"]');
      items[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      items[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      expect(Array.isArray(events[1])).toBe(true);
      expect(events[1]).toEqual(expect.arrayContaining(['a', 'b']));
    });

    it('does not fire selection when disabled', async () => {
      const page = await makePage(
        `<empty-tortilla-tree disabled><empty-tortilla-tree-item value="a" label="A"></empty-tortilla-tree-item></empty-tortilla-tree>`,
      );
      const events: unknown[] = [];
      page.root!.addEventListener('emptyTortillaTreeChange', (e) => events.push(e));
      page
        .root!.querySelector<HTMLElement>('[data-part="item"]')!
        .dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      expect(events).toHaveLength(0);
    });
  });

  // ── Expand / collapse ────────────────────────────────────────────────────

  describe('expand / collapse', () => {
    it('clicking indicator toggles aria-expanded', async () => {
      const page = await makePage(WITH_BRANCH);
      const indicator = page
        .root!.querySelector('empty-tortilla-tree-item[value="parent"]')!
        .querySelector<HTMLElement>('[data-part="indicator"]')!;
      indicator.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      expect(
        page
          .root!.querySelector('empty-tortilla-tree-item[value="parent"]')!
          .querySelector('[data-part="item"]')!
          .getAttribute('aria-expanded'),
      ).toBe('true');
    });

    it('children become visible after expand', async () => {
      const page = await makePage(WITH_BRANCH);
      const indicator = page
        .root!.querySelector('empty-tortilla-tree-item[value="parent"]')!
        .querySelector<HTMLElement>('[data-part="indicator"]')!;
      indicator.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      const children = page
        .root!.querySelector('empty-tortilla-tree-item[value="parent"]')!
        .querySelector('[data-part="children"]')!;
      expect(children.hasAttribute('hidden')).toBe(false);
    });

    it('second indicator click collapses', async () => {
      const page = await makePage(WITH_BRANCH);
      const indicator = page
        .root!.querySelector('empty-tortilla-tree-item[value="parent"]')!
        .querySelector<HTMLElement>('[data-part="indicator"]')!;
      indicator.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      indicator.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      expect(
        page
          .root!.querySelector('empty-tortilla-tree-item[value="parent"]')!
          .querySelector('[data-part="item"]')!
          .getAttribute('aria-expanded'),
      ).toBe('false');
    });
  });

  // ── Disabled state ──────────────────────────────────────────────────────

  // ── Roving tabindex ────────────────────────────────────────────────────
  describe('roving tabindex', () => {
    const rows = (page: Awaited<ReturnType<typeof makePage>>) =>
      Array.from(page.root!.querySelectorAll('[data-part="item"]')).map((r) =>
        r.getAttribute('tabindex'),
      );

    it('exactly one row is in the Tab order', async () => {
      const page = await makePage(BASIC);
      expect(rows(page)).toEqual(['0', '-1', '-1']);
    });

    it('the selected row takes the Tab stop', async () => {
      const page = await makePage(`
        <empty-tortilla-tree default-selected="b">
          <empty-tortilla-tree-item value="a" label="Alpha"></empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="b" label="Beta"></empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="c" label="Gamma"></empty-tortilla-tree-item>
        </empty-tortilla-tree>
      `);
      expect(rows(page)).toEqual(['-1', '0', '-1']);
    });

    it('rows inside a collapsed branch are never the Tab stop', async () => {
      const page = await makePage(WITH_BRANCH);
      // parent, child1, child2 (hidden), leaf
      expect(rows(page)).toEqual(['0', '-1', '-1', '-1']);
    });

    it('a disabled row is skipped when seeding the Tab stop', async () => {
      const page = await makePage(`
        <empty-tortilla-tree>
          <empty-tortilla-tree-item value="a" label="Alpha" disabled></empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="b" label="Beta"></empty-tortilla-tree-item>
        </empty-tortilla-tree>
      `);
      expect(rows(page)).toEqual(['-1', '0']);
    });
  });

  describe('disabled', () => {
    it('the tree takes focus for its row (tabindex="-1"), and none while disabled', async () => {
      const page = await makePage(BASIC);
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="tree"]')!;
      expect(root.getAttribute('tabindex')).toBe('-1');
      // Focus on the tree itself goes to the rows' Tab stop.
      const rows = page.root!.querySelectorAll<HTMLElement>('[data-part="item"]');
      const stop = vi.spyOn(rows[0], 'focus');
      root.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      expect(stop).toHaveBeenCalledTimes(1);
      (page.root as any).disabled = true;
      await page.waitForChanges();
      expect(root.hasAttribute('tabindex')).toBe(false);
      root.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      expect(stop).toHaveBeenCalledTimes(1);
    });

    it('tree root has data-state="disabled"', async () => {
      const page = await makePage(
        `<empty-tortilla-tree disabled><empty-tortilla-tree-item value="a" label="A"></empty-tortilla-tree-item></empty-tortilla-tree>`,
      );
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="tree"]')!
          .getAttribute('data-state'),
      ).toBe('disabled');
    });

    it('disabled item has tabindex=-1', async () => {
      const page = await makePage(
        `<empty-tortilla-tree><empty-tortilla-tree-item value="a" label="A" disabled></empty-tortilla-tree-item></empty-tortilla-tree>`,
      );
      expect(page.root!.querySelector('[data-part="item"]')!.getAttribute('tabindex')).toBe('-1');
    });

    it('disabled item has aria-disabled="true"', async () => {
      const page = await makePage(
        `<empty-tortilla-tree><empty-tortilla-tree-item value="a" label="A" disabled></empty-tortilla-tree-item></empty-tortilla-tree>`,
      );
      expect(page.root!.querySelector('[data-part="item"]')!.getAttribute('aria-disabled')).toBe(
        'true',
      );
    });
  });

  // ── Keyboard ─────────────────────────────────────────────────────────────

  describe('keyboard', () => {
    it('Enter emits selection event', async () => {
      const page = await makePage(BASIC);
      const events: string[] = [];
      page.root!.addEventListener('emptyTortillaTreeChange', (e) =>
        events.push((e as CustomEvent).detail),
      );
      page
        .root!.querySelector<HTMLElement>('[data-part="item"]')!
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await page.waitForChanges();
      expect(events).toEqual(['a']);
    });

    it('Space emits selection event', async () => {
      const page = await makePage(BASIC);
      const events: string[] = [];
      page.root!.addEventListener('emptyTortillaTreeChange', (e) =>
        events.push((e as CustomEvent).detail),
      );
      page
        .root!.querySelector<HTMLElement>('[data-part="item"]')!
        .dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
      await page.waitForChanges();
      expect(events).toEqual(['a']);
    });

    it('Enter on a branch opens and closes it without selecting; Space selects it', async () => {
      const page = await makePage(WITH_BRANCH);
      const events: string[] = [];
      page.root!.addEventListener('emptyTortillaTreeChange', (e) =>
        events.push((e as CustomEvent).detail),
      );
      const row = page.root!.querySelector<HTMLElement>('[data-part="item"]')!;
      const press = (key: string) =>
        row.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      press('Enter');
      await page.waitForChanges();
      expect(row.getAttribute('aria-expanded')).toBe('true');
      expect(events).toEqual([]);
      press('Enter');
      await page.waitForChanges();
      expect(row.getAttribute('aria-expanded')).toBe('false');
      press(' ');
      await page.waitForChanges();
      expect(events).toEqual(['parent']);
      expect(row.getAttribute('aria-selected')).toBe('true');
    });

    it('with expandOnSelect, Enter on a branch selects and toggles, as a click does', async () => {
      const page = await makePage(
        WITH_BRANCH.replace('<empty-tortilla-tree>', '<empty-tortilla-tree expand-on-select>'),
      );
      const events: string[] = [];
      page.root!.addEventListener('emptyTortillaTreeChange', (e) =>
        events.push((e as CustomEvent).detail),
      );
      const row = page.root!.querySelector<HTMLElement>('[data-part="item"]')!;
      row.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await page.waitForChanges();
      expect(row.getAttribute('aria-expanded')).toBe('true');
      expect(events).toEqual(['parent']);
    });

    it('does not emit on Enter when item is disabled', async () => {
      const page = await makePage(
        `<empty-tortilla-tree><empty-tortilla-tree-item value="a" label="A" disabled></empty-tortilla-tree-item></empty-tortilla-tree>`,
      );
      const events: unknown[] = [];
      page.root!.addEventListener('emptyTortillaTreeChange', (e) => events.push(e));
      page
        .root!.querySelector<HTMLElement>('[data-part="item"]')!
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await page.waitForChanges();
      expect(events).toHaveLength(0);
    });
  });

  describe('keys from a control inside a row', () => {
    it('Space and Enter typed into slotted content stay with it', async () => {
      const page = await makePage(
        `<empty-tortilla-tree>
          <empty-tortilla-tree-item value="a"><input slot="label" value="ab" /></empty-tortilla-tree-item>
        </empty-tortilla-tree>`,
      );
      const changes: unknown[] = [];
      page.root!.addEventListener('emptyTortillaTreeChange', (e) => changes.push(e));
      const input = page.root!.querySelector('input')!;
      for (const key of [' ', 'Enter']) {
        const ev = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
        input.dispatchEvent(ev);
        await page.waitForChanges();
        expect(ev.defaultPrevented).toBe(false);
      }
      expect(changes).toHaveLength(0);
    });
  });

  // ── Accessibility ───────────────────────────────────────────────────────

  describe('item click event', () => {
    const clicks = (page: Awaited<ReturnType<typeof makePage>>) => {
      const seen: unknown[] = [];
      page.root!.addEventListener('emptyTortillaTreeItemClick', (e) =>
        seen.push((e as CustomEvent).detail),
      );
      return seen;
    };

    it('fires on a row click, with value, label and branch-ness, before selection', async () => {
      const page = await makePage(WITH_BRANCH);
      const seen = clicks(page);
      const order: string[] = [];
      page.root!.addEventListener('emptyTortillaTreeItemClick', () => order.push('click'));
      page.root!.addEventListener('emptyTortillaTreeChange', () => order.push('change'));
      const rows = page.root!.querySelectorAll<HTMLElement>('[data-part="item"]');
      rows[0].click();
      await page.waitForChanges();
      expect(seen).toEqual([{ value: 'parent', label: 'Parent', branch: true }]);
      expect(order).toEqual(['click', 'change']);
      rows[rows.length - 1].click();
      expect(seen[1]).toEqual({ value: 'leaf', label: 'Leaf', branch: false });
    });

    it('fires on Enter, the keyboard equivalent, but not on Space or the indicator', async () => {
      const page = await makePage(WITH_BRANCH);
      const seen = clicks(page);
      const row = page.root!.querySelector<HTMLElement>('[data-part="item"]')!;
      row.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      expect(seen).toHaveLength(1);
      row.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
      expect(seen).toHaveLength(1);
      page.root!.querySelector<HTMLElement>('[data-part="indicator"]')!.click();
      expect(seen).toHaveLength(1);
    });

    it('is silent on a disabled item', async () => {
      const page = await makePage(
        `<empty-tortilla-tree><empty-tortilla-tree-item value="a" label="A" disabled></empty-tortilla-tree-item></empty-tortilla-tree>`,
      );
      const seen = clicks(page);
      page.root!.querySelector<HTMLElement>('[data-part="item"]')!.click();
      expect(seen).toEqual([]);
    });
  });

  describe('orientation', () => {
    it('is vertical by default, and exposes horizontal as aria-orientation', async () => {
      const page = await makePage(BASIC);
      const tree = () => page.root!.querySelector('[role="tree"]')!;
      expect(tree().getAttribute('aria-orientation')).toBeNull();
      (page.root as any).orientation = 'horizontal';
      await page.waitForChanges();
      expect(tree().getAttribute('aria-orientation')).toBe('horizontal');
      expect(page.root!.getAttribute('orientation')).toBe('horizontal');
    });
  });

  describe('accessibility', () => {
    it('passes axe — basic', async () => {
      const page = await makePage(BASIC);
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('passes axe — with branch', async () => {
      const page = await makePage(WITH_BRANCH);
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('passes axe — disabled', async () => {
      const page = await makePage(
        `<empty-tortilla-tree disabled><empty-tortilla-tree-item value="a" label="Alpha"></empty-tortilla-tree-item></empty-tortilla-tree>`,
      );
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('passes axe — multiple', async () => {
      const page = await makePage(
        `<empty-tortilla-tree multiple>
          <empty-tortilla-tree-item value="a" label="Alpha"></empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="b" label="Beta"></empty-tortilla-tree-item>
        </empty-tortilla-tree>`,
      );
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });
  // ── expandOnSelect / defaultExpanded ────────────────────────────────────

  describe('expandOnSelect', () => {
    /** Clicks a tree item's own row (`[data-part="item"]`), the element that emits select. */
    function clickRow(page: Awaited<ReturnType<typeof makePage>>, value: string) {
      const itemEl = Array.from(
        page.root!.querySelectorAll<HTMLElement>('empty-tortilla-tree-item'),
      ).find((el) => el.getAttribute('value') === value)!;
      itemEl
        .querySelector('[data-part="item"]')!
        .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }

    function rowOf(page: Awaited<ReturnType<typeof makePage>>, value: string) {
      const itemEl = Array.from(
        page.root!.querySelectorAll<HTMLElement>('empty-tortilla-tree-item'),
      ).find((el) => el.getAttribute('value') === value)!;
      return itemEl.querySelector('[data-part="item"]')!;
    }

    it('is off by default: selecting a branch selects without expanding it', async () => {
      const page = await makePage(WITH_BRANCH);
      clickRow(page, 'parent');
      await page.waitForChanges();
      expect(rowOf(page, 'parent').getAttribute('aria-selected')).toBe('true');
      expect(rowOf(page, 'parent').getAttribute('aria-expanded')).toBe('false');
    });

    it('expands a branch on select when enabled', async () => {
      const page = await makePage(
        WITH_BRANCH.replace('<empty-tortilla-tree>', '<empty-tortilla-tree expand-on-select>'),
      );
      clickRow(page, 'parent');
      await page.waitForChanges();
      expect(rowOf(page, 'parent').getAttribute('aria-expanded')).toBe('true');
      expect(rowOf(page, 'parent').getAttribute('aria-selected')).toBe('true');
    });

    it('toggles a branch closed again on a second select', async () => {
      const page = await makePage(
        WITH_BRANCH.replace('<empty-tortilla-tree>', '<empty-tortilla-tree expand-on-select>'),
      );
      clickRow(page, 'parent');
      await page.waitForChanges();
      clickRow(page, 'parent');
      await page.waitForChanges();
      expect(rowOf(page, 'parent').getAttribute('aria-expanded')).toBe('false');
    });

    it('leaves a leaf alone — nothing to expand, and no aria-expanded is added', async () => {
      const page = await makePage(
        WITH_BRANCH.replace('<empty-tortilla-tree>', '<empty-tortilla-tree expand-on-select>'),
      );
      clickRow(page, 'leaf');
      await page.waitForChanges();
      expect(rowOf(page, 'leaf').getAttribute('aria-selected')).toBe('true');
      expect(rowOf(page, 'leaf').hasAttribute('aria-expanded')).toBe(false);
    });

    it('still emits emptyTortillaTreeChange with the selected value', async () => {
      const page = await makePage(
        WITH_BRANCH.replace('<empty-tortilla-tree>', '<empty-tortilla-tree expand-on-select>'),
      );
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTreeChange', spy);
      clickRow(page, 'parent');
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toBe('parent');
    });
  });

  describe('defaultExpanded', () => {
    it('accepts the comma-separated string form', async () => {
      const page = await makePage(
        WITH_BRANCH.replace(
          '<empty-tortilla-tree>',
          '<empty-tortilla-tree default-expanded="parent">',
        ),
      );
      const row = Array.from(page.root!.querySelectorAll<HTMLElement>('empty-tortilla-tree-item'))
        .find((el) => el.getAttribute('value') === 'parent')!
        .querySelector('[data-part="item"]')!;
      expect(row.getAttribute('aria-expanded')).toBe('true');
    });

    it('accepts an array, for values that may themselves contain a comma', async () => {
      // Built element-first rather than from an HTML string: an array can only be handed over
      // as a JS property, and it has to be set BEFORE connection because the tree reads it in
      // componentWillLoad. The comma-split string form would have turned this one value into
      // "New York" + "NY" and expanded neither.
      const page = await newSpecPage({ components: COMPONENTS, html: '<div></div>' });
      const tree = page.doc.createElement('empty-tortilla-tree') as HTMLElement & {
        defaultExpanded?: string | string[];
      };
      tree.defaultExpanded = ['New York, NY'];
      tree.innerHTML = `
        <empty-tortilla-tree-item value="New York, NY" label="New York">
          <empty-tortilla-tree-item value="nyc" label="NYC"></empty-tortilla-tree-item>
        </empty-tortilla-tree-item>
      `;
      page.root!.appendChild(tree);
      await page.waitForChanges();

      const row = Array.from(tree.querySelectorAll<HTMLElement>('empty-tortilla-tree-item'))
        .find((el) => el.getAttribute('value') === 'New York, NY')!
        .querySelector('[data-part="item"]')!;
      expect(row.getAttribute('aria-expanded')).toBe('true');
    });
  });

  describe('checkable (tri-state)', () => {
    const CHECKABLE = `
      <empty-tortilla-tree checkable>
        <empty-tortilla-tree-item value="parent" label="Parent">
          <empty-tortilla-tree-item value="child1" label="Child 1"></empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="child2" label="Child 2"></empty-tortilla-tree-item>
        </empty-tortilla-tree-item>
        <empty-tortilla-tree-item value="leaf" label="Leaf"></empty-tortilla-tree-item>
      </empty-tortilla-tree>
    `;
    const row = (page: any, value: string) =>
      page.root!.querySelector(
        `empty-tortilla-tree-item[value="${value}"] [data-part="item"]`,
      ) as HTMLElement;
    const box = (page: any, value: string) =>
      page.root!.querySelector(
        `empty-tortilla-tree-item[value="${value}"] [data-part="checkbox"]`,
      ) as HTMLElement;
    const space = (el: Element) =>
      el.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));

    it('rows carry aria-checked and a checkbox part only with the prop', async () => {
      const plain = await makePage(WITH_BRANCH);
      expect(row(plain, 'parent').hasAttribute('aria-checked')).toBe(false);
      expect(plain.root!.querySelector('[data-part="checkbox"]')).toBeNull();
      const page = await makePage(CHECKABLE);
      expect(row(page, 'parent').getAttribute('aria-checked')).toBe('false');
      expect(box(page, 'parent').getAttribute('data-state')).toBe('unchecked');
      expect(box(page, 'parent').getAttribute('aria-hidden')).toBe('true');
    });

    it('Space checks a leaf, the parent reads mixed, then a parent check fills and clears the subtree', async () => {
      const page = await makePage(CHECKABLE);
      const check = vi.fn();
      page.root!.addEventListener('emptyTortillaTreeCheck', check);
      space(row(page, 'child1'));
      await page.waitForChanges();
      expect(row(page, 'child1').getAttribute('aria-checked')).toBe('true');
      expect(row(page, 'parent').getAttribute('aria-checked')).toBe('mixed');
      expect(box(page, 'parent').getAttribute('data-state')).toBe('indeterminate');
      expect(check.mock.calls.at(-1)![0].detail).toEqual(['child1']);
      // Selection is untouched by a check.
      expect(row(page, 'child1').getAttribute('aria-selected')).toBe('false');
      space(row(page, 'parent'));
      await page.waitForChanges();
      expect(row(page, 'parent').getAttribute('aria-checked')).toBe('true');
      expect(row(page, 'child2').getAttribute('aria-checked')).toBe('true');
      expect([...check.mock.calls.at(-1)![0].detail].sort()).toEqual(['child1', 'child2']);
      space(row(page, 'parent'));
      await page.waitForChanges();
      expect(row(page, 'parent').getAttribute('aria-checked')).toBe('false');
      expect(row(page, 'child1').getAttribute('aria-checked')).toBe('false');
      expect(check.mock.calls.at(-1)![0].detail).toEqual([]);
    });

    it('the checkbox click toggles too, and defaultChecked seeds the leaves', async () => {
      const page = await makePage(CHECKABLE);
      box(page, 'leaf').click();
      await page.waitForChanges();
      expect(row(page, 'leaf').getAttribute('aria-checked')).toBe('true');
      const seeded = await makePage(
        CHECKABLE.replace('checkable', 'checkable default-checked="child1,child2"'),
      );
      expect(row(seeded, 'parent').getAttribute('aria-checked')).toBe('true');
      expect(row(seeded, 'leaf').getAttribute('aria-checked')).toBe('false');
    });

    it('a disabled tree ignores checks, and passes axe', async () => {
      const page = await makePage(CHECKABLE.replace('checkable', 'checkable disabled'));
      space(row(page, 'leaf'));
      await page.waitForChanges();
      expect(row(page, 'leaf').getAttribute('aria-checked')).toBe('false');
      const live = await makePage(
        CHECKABLE.replace('checkable', 'checkable default-checked="child1"'),
      );
      expect(await axe(`<main>${live.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });

  // Typeahead and collapseAll's refocus need real focus (mock-doc has no activeElement): e2e.
  describe('part class props', () => {
    it('itemClass, indicatorClass, labelClass and childrenClass land on their parts', async () => {
      const page = await makePage(`
        <empty-tortilla-tree>
          <empty-tortilla-tree-item value="p" label="P" item-class="ic" indicator-class="dc" label-class="lc" children-class="cc">
            <empty-tortilla-tree-item value="leaf" label="Leaf" item-class="ic2" label-class="lc2"></empty-tortilla-tree-item>
          </empty-tortilla-tree-item>
        </empty-tortilla-tree>`);
      const branch = page.root!.querySelector('empty-tortilla-tree-item[value="p"]')!;
      const own = (host: Element, part: string) =>
        host.querySelector(`[data-part="${part}"]`)!.getAttribute('class');
      expect(own(branch, 'item')).toBe('ic');
      expect(own(branch, 'indicator')).toBe('dc');
      expect(own(branch, 'label')).toBe('lc');
      expect(own(branch, 'children')).toBe('cc');
      const leaf = page.root!.querySelector('empty-tortilla-tree-item[value="leaf"]')!;
      expect(own(leaf, 'item')).toBe('ic2');
      expect(own(leaf, 'label')).toBe('lc2');
      expect(leaf.querySelector('[data-part="indicator"]')).toBeNull();
    });
  });

  describe('expandAll / collapseAll', () => {
    const TREE = `
      <empty-tortilla-tree default-expanded="src">
        <empty-tortilla-tree-item value="src" label="src">
          <empty-tortilla-tree-item value="lib" label="lib">
            <empty-tortilla-tree-item value="util" label="util.ts"></empty-tortilla-tree-item>
          </empty-tortilla-tree-item>
        </empty-tortilla-tree-item>
        <empty-tortilla-tree-item value="readme" label="README.md"></empty-tortilla-tree-item>
      </empty-tortilla-tree>
    `;
    const row = (page: any, value: string) =>
      page.root!.querySelector(
        `empty-tortilla-tree-item[value="${value}"] [data-part="item"]`,
      ) as HTMLElement;

    it('expandAll opens every branch at every depth; collapseAll closes them all', async () => {
      const page = await makePage(TREE);
      const tree = page.root as HTMLElement & {
        expandAll: () => Promise<void>;
        collapseAll: () => Promise<void>;
      };
      expect(row(page, 'lib').getAttribute('aria-expanded')).toBe('false');
      await tree.expandAll();
      await page.waitForChanges();
      expect(row(page, 'src').getAttribute('aria-expanded')).toBe('true');
      expect(row(page, 'lib').getAttribute('aria-expanded')).toBe('true');
      expect(row(page, 'readme').hasAttribute('aria-expanded')).toBe(false);
      await tree.collapseAll();
      await page.waitForChanges();
      expect(row(page, 'src').getAttribute('aria-expanded')).toBe('false');
      expect(row(page, 'lib').getAttribute('aria-expanded')).toBe('false');
    });
  });
});
