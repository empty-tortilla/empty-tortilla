import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaTabs } from './tabs';
import { EmptyTortillaTabPanel } from './tab-panel';

const COMPONENTS = [EmptyTortillaTabs, EmptyTortillaTabPanel];

/** Pretends the browser implements `hidden="until-found"` (mock-doc does not). */
function withUntilFound() {
  Object.defineProperty(HTMLElement.prototype, 'onbeforematch', {
    value: null,
    configurable: true,
    writable: true,
  });
  return () => {
    delete (HTMLElement.prototype as unknown as Record<string, unknown>).onbeforematch;
  };
}

const TABS_HTML = `
  <empty-tortilla-tabs default-value="tab1">
    <button slot="tabs" data-tab-id="tab1">Tab 1</button>
    <button slot="tabs" data-tab-id="tab2">Tab 2</button>
    <button slot="tabs" data-tab-id="tab3">Tab 3</button>
    <empty-tortilla-tab-panel tab-id="tab1">Panel 1 content</empty-tortilla-tab-panel>
    <empty-tortilla-tab-panel tab-id="tab2">Panel 2 content</empty-tortilla-tab-panel>
    <empty-tortilla-tab-panel tab-id="tab3">Panel 3 content</empty-tortilla-tab-panel>
  </empty-tortilla-tabs>
`;

describe('empty-tortilla-tabs', () => {
  describe('rendering', () => {
    it('renders the outer container', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TABS_HTML });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="tabs"]'),
      ).not.toBeNull();
    });

    it('renders a tablist', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TABS_HTML });
      expect(page.root!.querySelector('[role="tablist"]')).not.toBeNull();
    });

    it('renders the indicator span', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TABS_HTML });
      expect(page.root!.querySelector('[data-part="indicator"]')).not.toBeNull();
    });

    it('renders tab panels', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TABS_HTML });
      const panels = page.root!.querySelectorAll('empty-tortilla-tab-panel');
      expect(panels).toHaveLength(3);
    });

    it('applies outerClass', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-tabs default-value="tab1" outer-class="my-tabs">
            <button slot="tabs" data-tab-id="tab1">Tab 1</button>
            <empty-tortilla-tab-panel tab-id="tab1">Panel 1</empty-tortilla-tab-panel>
          </empty-tortilla-tabs>
        `,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="tabs"]')!
          .classList.contains('my-tabs'),
      ).toBe(true);
    });

    it('applies listClass', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-tabs default-value="tab1" list-class="my-list">
            <button slot="tabs" data-tab-id="tab1">Tab 1</button>
            <empty-tortilla-tab-panel tab-id="tab1">Panel 1</empty-tortilla-tab-panel>
          </empty-tortilla-tabs>
        `,
      });
      expect(page.root!.querySelector('[data-part="list"]')!.classList.contains('my-list')).toBe(
        true,
      );
    });
  });

  describe('ARIA', () => {
    it('sets role="tab" on slotted buttons', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TABS_HTML });
      await page.waitForChanges();
      const tabs = page.root!.querySelectorAll('[slot="tabs"]');
      tabs.forEach((tab) => {
        expect(tab.getAttribute('role')).toBe('tab');
      });
    });

    it('sets aria-selected="true" on the selected tab', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TABS_HTML });
      await page.waitForChanges();
      const tab1 = page.root!.querySelector('[data-tab-id="tab1"]')!;
      expect(tab1.getAttribute('aria-selected')).toBe('true');
    });

    it('sets aria-selected="false" on unselected tabs', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TABS_HTML });
      await page.waitForChanges();
      const tab2 = page.root!.querySelector('[data-tab-id="tab2"]')!;
      expect(tab2.getAttribute('aria-selected')).toBe('false');
    });

    it('sets aria-controls linking tab to panel', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TABS_HTML });
      await page.waitForChanges();
      const tab1 = page.root!.querySelector('[data-tab-id="tab1"]')!;
      const controlsId = tab1.getAttribute('aria-controls')!;
      const panel = page.root!.querySelector(`#${controlsId}`);
      expect(panel).not.toBeNull();
    });

    it('sets aria-labelledby on panels linking back to tab', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TABS_HTML });
      await page.waitForChanges();
      const tab1 = page.root!.querySelector('[data-tab-id="tab1"]')!;
      const panel1 = page.root!.querySelector('empty-tortilla-tab-panel[tab-id="tab1"]')!;
      expect(panel1.getAttribute('aria-labelledby')).toBe(tab1.getAttribute('id'));
    });

    it('sets aria-orientation on the tablist', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TABS_HTML });
      const tablist = page.root!.querySelector('[role="tablist"]')!;
      expect(tablist.getAttribute('aria-orientation')).toBe('horizontal');
    });

    it('sets vertical orientation', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-tabs default-value="tab1" orientation="vertical">
            <button slot="tabs" data-tab-id="tab1">Tab 1</button>
            <empty-tortilla-tab-panel tab-id="tab1">Panel 1</empty-tortilla-tab-panel>
          </empty-tortilla-tabs>
        `,
      });
      const tablist = page.root!.querySelector('[role="tablist"]')!;
      expect(tablist.getAttribute('aria-orientation')).toBe('vertical');
    });
  });

  describe('tabs nested in a slotted wrapper (overflow)', () => {
    const NESTED = `
      <empty-tortilla-tabs default-value="b">
        <div slot="tabs">
          <button data-tab-id="a">A</button>
          <button data-tab-id="b" hidden>B</button>
          <button data-tab-id="c">C</button>
        </div>
        <empty-tortilla-tab-panel tab-id="a">Panel A</empty-tortilla-tab-panel>
        <empty-tortilla-tab-panel tab-id="b">Panel B</empty-tortilla-tab-panel>
        <empty-tortilla-tab-panel tab-id="c">Panel C</empty-tortilla-tab-panel>
      </empty-tortilla-tabs>`;

    it('wires triggers nested inside the slotted wrapper', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: NESTED });
      await page.waitForChanges();
      const a = page.root!.querySelector('[data-tab-id="a"]')!;
      expect(a.getAttribute('role')).toBe('tab');
      expect(page.root!.querySelector('[data-tab-id="b"]')!.getAttribute('aria-selected')).toBe(
        'true',
      );
    });

    it('moves role="tablist" onto the wrapper around the tabs, so nothing else is inside it', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: NESTED });
      await page.waitForChanges();
      const wrapper = page.root!.querySelector('[slot="tabs"]')!;
      expect(wrapper.getAttribute('role')).toBe('tablist');
      expect(wrapper.getAttribute('aria-orientation')).toBe('horizontal');
      expect(page.root!.querySelector('[data-part="list"]')!.getAttribute('role')).toBe('none');
    });

    it('never puts the Tab stop on a hidden (folded) tab, and the arrows skip it', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: NESTED });
      await page.waitForChanges();
      const [a, b, c] = Array.from(page.root!.querySelectorAll<HTMLElement>('[data-tab-id]'));
      expect(b.getAttribute('tabindex')).toBe('-1');
      expect(a.getAttribute('tabindex')).toBe('0');
      a.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await page.waitForChanges();
      expect(c.getAttribute('aria-selected')).toBe('true');
    });
  });

  describe('a selected tab folded into the overflow-list menu', () => {
    // The overflow-list's own markup, as it renders it with B and C folded: entry values are the
    // items' indexes.
    const FOLDED = `
      <empty-tortilla-tabs default-value="c">
        <empty-tortilla-overflow-list slot="tabs">
          <div data-part="list">
            <div data-part="items">
              <button data-tab-id="a">A</button>
              <button data-tab-id="b" hidden>B</button>
              <button data-tab-id="c" hidden>C</button>
            </div>
            <div data-part="more">
              <button data-part="trigger-button">More</button>
              <empty-tortilla-menu-item value="1">B</empty-tortilla-menu-item>
              <empty-tortilla-menu-item value="2">C</empty-tortilla-menu-item>
            </div>
          </div>
        </empty-tortilla-overflow-list>
        <empty-tortilla-tab-panel tab-id="a">Panel A</empty-tortilla-tab-panel>
        <empty-tortilla-tab-panel tab-id="b">Panel B</empty-tortilla-tab-panel>
        <empty-tortilla-tab-panel tab-id="c">Panel C</empty-tortilla-tab-panel>
      </empty-tortilla-tabs>`;

    type Entry = HTMLElement & { type?: string; checked?: boolean };
    const read = (root: HTMLElement) => {
      const [b, c] = Array.from(root.querySelectorAll<Entry>('empty-tortilla-menu-item'));
      return {
        trigger: root.querySelector('[data-part="trigger-button"]')!.getAttribute('data-selected'),
        types: [b.type, c.type],
        checked: [!!b.checked, !!c.checked],
      };
    };

    it('marks the trigger and checks the selected entry; the other folded tabs are radios too', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: FOLDED });
      await page.waitForChanges();
      expect(read(page.root!)).toEqual({
        trigger: 'true',
        types: ['menuitemradio', 'menuitemradio'],
        checked: [false, true],
      });
    });

    it('follows the selection: a tab in the row clears both, another folded tab moves the check', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: FOLDED });
      const tabs = page.root as HTMLElement & { value?: string };
      tabs.value = 'a';
      await page.waitForChanges();
      expect(read(page.root!)).toMatchObject({ trigger: null, checked: [false, false] });
      tabs.value = 'b';
      await page.waitForChanges();
      expect(read(page.root!)).toMatchObject({ trigger: 'true', checked: [true, false] });
    });

    it('leaves the trigger alone for tabs slotted directly (no overflow-list)', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TABS_HTML });
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-selected]')).toBeNull();
    });
  });

  describe('modified keys', () => {
    it('Alt/Ctrl/Meta + arrows are the browser’s: not prevented, focus and selection stay', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TABS_HTML });
      await page.waitForChanges();
      const tabs = Array.from(page.root!.querySelectorAll<HTMLElement>('[data-tab-id]'));
      const selected = () => tabs.map((t) => t.getAttribute('aria-selected'));
      const before = selected();
      for (const init of [
        { key: 'ArrowLeft', altKey: true },
        { key: 'ArrowRight', ctrlKey: true },
        { key: 'ArrowRight', metaKey: true },
        { key: 'End', altKey: true },
      ]) {
        const ev = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
        tabs[0].dispatchEvent(ev);
        expect(ev.defaultPrevented).toBe(false);
      }
      await page.waitForChanges();
      expect(selected()).toEqual(before);
    });
  });

  describe('panel Tab stop (APG)', () => {
    it('gives the open text-only panel tabindex="0" and the hidden ones none', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TABS_HTML });
      await page.waitForChanges();
      const panels = page.root!.querySelectorAll('empty-tortilla-tab-panel');
      expect(panels[0].getAttribute('tabindex')).toBe('0');
      expect(panels[1].hasAttribute('tabindex')).toBe(false);
      expect(panels[2].hasAttribute('tabindex')).toBe(false);
    });

    it('moves the stop with the selection', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TABS_HTML });
      await page.waitForChanges();
      (page.root!.querySelector('[data-tab-id="tab2"]') as HTMLElement).click();
      await page.waitForChanges();
      const panels = page.root!.querySelectorAll('empty-tortilla-tab-panel');
      expect(panels[0].hasAttribute('tabindex')).toBe(false);
      expect(panels[1].getAttribute('tabindex')).toBe('0');
    });

    it('gives no stop to a panel that opens on a focusable element', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-tabs default-value="tab1">
            <button slot="tabs" data-tab-id="tab1">Tab 1</button>
            <empty-tortilla-tab-panel tab-id="tab1"><button>Edit</button> details</empty-tortilla-tab-panel>
          </empty-tortilla-tabs>
        `,
      });
      await page.waitForChanges();
      const panel = page.root!.querySelector('empty-tortilla-tab-panel')!;
      expect(panel.hasAttribute('tabindex')).toBe(false);
    });
  });

  describe('selection', () => {
    it('shows the selected panel and hides others', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TABS_HTML });
      await page.waitForChanges();
      const panel1 = page.root!.querySelector('empty-tortilla-tab-panel[tab-id="tab1"]')!;
      const panel2 = page.root!.querySelector('empty-tortilla-tab-panel[tab-id="tab2"]')!;
      expect(panel1.hasAttribute('hidden')).toBe(false);
      expect(panel2.hasAttribute('hidden')).toBe(true);
    });

    it('updates selection on tab click', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TABS_HTML });
      await page.waitForChanges();
      const tab2 = page.root!.querySelector('[data-tab-id="tab2"]') as HTMLElement;
      tab2.click();
      await page.waitForChanges();
      expect(tab2.getAttribute('aria-selected')).toBe('true');
      const panel2 = page.root!.querySelector('empty-tortilla-tab-panel[tab-id="tab2"]')!;
      expect(panel2.hasAttribute('hidden')).toBe(false);
    });
  });

  describe('data-state', () => {
    it('selected tab has data-state="selected"', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TABS_HTML });
      await page.waitForChanges();
      const tab1 = page.root!.querySelector('[data-tab-id="tab1"]')!;
      expect(tab1.getAttribute('data-state')).toBe('selected');
    });

    it('unselected tab has data-state="default"', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TABS_HTML });
      await page.waitForChanges();
      const tab2 = page.root!.querySelector('[data-tab-id="tab2"]')!;
      expect(tab2.getAttribute('data-state')).toBe('default');
    });

    it('selected panel has data-state="open"', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TABS_HTML });
      await page.waitForChanges();
      const panel1 = page.root!.querySelector('empty-tortilla-tab-panel[tab-id="tab1"]')!;
      expect(panel1.getAttribute('data-state')).toBe('open');
    });

    it('unselected panel has data-state="closed"', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TABS_HTML });
      await page.waitForChanges();
      const panel2 = page.root!.querySelector('empty-tortilla-tab-panel[tab-id="tab2"]')!;
      expect(panel2.getAttribute('data-state')).toBe('closed');
    });
  });

  describe('disabled tab', () => {
    it('does not select a disabled tab on click', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-tabs default-value="tab1">
            <button slot="tabs" data-tab-id="tab1">Tab 1</button>
            <button slot="tabs" data-tab-id="tab2" disabled>Tab 2</button>
            <empty-tortilla-tab-panel tab-id="tab1">Panel 1</empty-tortilla-tab-panel>
            <empty-tortilla-tab-panel tab-id="tab2">Panel 2</empty-tortilla-tab-panel>
          </empty-tortilla-tabs>
        `,
      });
      await page.waitForChanges();
      const tab2 = page.root!.querySelector('[data-tab-id="tab2"]') as HTMLElement;
      tab2.click();
      await page.waitForChanges();
      const tab1 = page.root!.querySelector('[data-tab-id="tab1"]')!;
      expect(tab1.getAttribute('aria-selected')).toBe('true');
    });

    it('disabled tab has data-state="disabled"', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-tabs default-value="tab1">
            <button slot="tabs" data-tab-id="tab1">Tab 1</button>
            <button slot="tabs" data-tab-id="tab2" disabled>Tab 2</button>
            <empty-tortilla-tab-panel tab-id="tab1">Panel 1</empty-tortilla-tab-panel>
            <empty-tortilla-tab-panel tab-id="tab2">Panel 2</empty-tortilla-tab-panel>
          </empty-tortilla-tabs>
        `,
      });
      await page.waitForChanges();
      const tab2 = page.root!.querySelector('[data-tab-id="tab2"]')!;
      expect(tab2.getAttribute('data-state')).toBe('disabled');
    });
  });

  describe('accessibility', () => {
    it('passes axe — default state', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TABS_HTML });
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — with disabled tab', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-tabs default-value="tab1">
            <button slot="tabs" data-tab-id="tab1">Tab 1</button>
            <button slot="tabs" data-tab-id="tab2" disabled>Tab 2</button>
            <empty-tortilla-tab-panel tab-id="tab1">Panel 1</empty-tortilla-tab-panel>
            <empty-tortilla-tab-panel tab-id="tab2">Panel 2</empty-tortilla-tab-panel>
          </empty-tortilla-tabs>
        `,
      });
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  describe('programmatic API', () => {
    it('setActiveTab() switches the selected tab and fires nothing', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-tabs default-value="tab1">
            <button slot="tabs" data-tab-id="tab1">Tab 1</button>
            <button slot="tabs" data-tab-id="tab2">Tab 2</button>
            <empty-tortilla-tab-panel tab-id="tab1">Panel 1</empty-tortilla-tab-panel>
            <empty-tortilla-tab-panel tab-id="tab2">Panel 2</empty-tortilla-tab-panel>
          </empty-tortilla-tabs>
        `,
      });
      await page.waitForChanges();
      const events: unknown[] = [];
      page.root!.addEventListener('emptyTortillaTabsChange', (e: Event) =>
        events.push((e as CustomEvent).detail),
      );
      await (page.root as any).setActiveTab('tab2');
      await page.waitForChanges();
      const tab2 = page.root!.querySelector('[data-tab-id="tab2"]')!;
      expect(tab2.getAttribute('aria-selected')).toBe('true');
      expect(events).toHaveLength(0);
      expect((page.root as any).value).toBe('tab2');
    });
  });

  describe('value model', () => {
    const html = `
      <empty-tortilla-tabs default-value="tab1">
        <button slot="tabs" data-tab-id="tab1">Tab 1</button>
        <button slot="tabs" data-tab-id="tab2">Tab 2</button>
        <empty-tortilla-tab-panel tab-id="tab1">Panel 1</empty-tortilla-tab-panel>
        <empty-tortilla-tab-panel tab-id="tab2">Panel 2</empty-tortilla-tab-panel>
      </empty-tortilla-tabs>`;

    it('a click writes value and fires the bare id', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTabsChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      (page.root!.querySelector('[data-tab-id="tab2"]') as HTMLElement).click();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledWith('tab2');
      expect((page.root as any).value).toBe('tab2');
    });

    it('a value set in markup changes on a click (not locked)', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: html.replace('default-value="tab1"', 'value="tab1"'),
      });
      (page.root!.querySelector('[data-tab-id="tab2"]') as HTMLElement).click();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-tab-id="tab2"]')!.getAttribute('aria-selected')).toBe(
        'true',
      );
    });

    it('a prevented Change keeps the previous tab', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html });
      page.root!.addEventListener('emptyTortillaTabsChange', (e) => e.preventDefault());
      (page.root!.querySelector('[data-tab-id="tab2"]') as HTMLElement).click();
      await page.waitForChanges();
      expect((page.root as any).value).toBe('tab1');
      expect(page.root!.querySelector('[data-tab-id="tab1"]')!.getAttribute('aria-selected')).toBe(
        'true',
      );
    });

    it('a value written from script fires nothing', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTabsChange', spy);
      (page.root as any).value = 'tab2';
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-tab-id="tab2"]')!.getAttribute('aria-selected')).toBe(
        'true',
      );
      expect(spy).not.toHaveBeenCalled();
    });

    it('builds one-token ids from a tab id with whitespace', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-tabs default-value="general settings">
          <button slot="tabs" data-tab-id="general settings">General</button>
          <empty-tortilla-tab-panel tab-id="general settings">Panel</empty-tortilla-tab-panel>
        </empty-tortilla-tabs>`,
      });
      const tab = page.root!.querySelector('[data-tab-id]')!;
      const panel = page.root!.querySelector('empty-tortilla-tab-panel')!;
      expect(tab.getAttribute('aria-controls')).not.toMatch(/\s/);
      expect(tab.getAttribute('aria-controls')).toBe(panel.id);
      expect(panel.getAttribute('aria-labelledby')).toBe(tab.id);
    });

    it('moves a host aria-label onto the tablist', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: html.replace('<empty-tortilla-tabs ', '<empty-tortilla-tabs aria-label="Settings" '),
      });
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
      expect(page.root!.querySelector('[role="tablist"]')!.getAttribute('aria-label')).toBe(
        'Settings',
      );
    });
  });

  describe('hiddenUntilFound', () => {
    let restore: () => void;
    beforeEach(() => (restore = withUntilFound()));
    afterEach(() => restore());

    it('hides inactive panels until found and selects the tab of a matched panel', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: TABS_HTML.replace(
          '<empty-tortilla-tabs default-value="tab1">',
          '<empty-tortilla-tabs default-value="tab1" hidden-until-found>',
        ),
      });
      await page.waitForChanges();
      const panels = page.root!.querySelectorAll<HTMLElement>('empty-tortilla-tab-panel');
      expect(panels[0].hasAttribute('hidden')).toBe(false);
      expect(panels[1].getAttribute('hidden')).toBe('until-found');
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTabsChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      panels[2].removeAttribute('hidden');
      panels[2].dispatchEvent(new Event('beforematch', { bubbles: true }));
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledWith('tab3');
      expect(panels[2].hasAttribute('hidden')).toBe(false);
      expect(panels[0].getAttribute('hidden')).toBe('until-found');
      const tabs = page.root!.querySelectorAll('[data-tab-id]');
      expect(tabs[2].getAttribute('aria-selected')).toBe('true');
    });

    it('uses plain hidden when the prop is off', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TABS_HTML });
      const panels = page.root!.querySelectorAll<HTMLElement>('empty-tortilla-tab-panel');
      expect(panels[1].getAttribute('hidden')).toBe('');
    });
  });

  describe('syncHash', () => {
    it('selects the tab named by the fragment on load', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        url: 'http://testing.stenciljs.com/#tab2',
        html: TABS_HTML.replace(
          '<empty-tortilla-tabs default-value="tab1">',
          '<empty-tortilla-tabs default-value="tab1" sync-hash>',
        ),
      });
      await page.waitForChanges();
      const tabs = page.root!.querySelectorAll('[data-tab-id]');
      expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    });

    it('writes the selected tab to the fragment and follows hashchange', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: TABS_HTML.replace(
          '<empty-tortilla-tabs default-value="tab1">',
          '<empty-tortilla-tabs default-value="tab1" sync-hash>',
        ),
      });
      const tabs = page.root!.querySelectorAll<HTMLElement>('[data-tab-id]');
      const replace = vi.spyOn(history, 'replaceState');
      tabs[2].click();
      await page.waitForChanges();
      expect(replace).toHaveBeenCalledWith(history.state, '', expect.stringContaining('#tab3'));
      replace.mockRestore();

      location.hash = '#tab2';
      window.dispatchEvent(new Event('hashchange'));
      await page.waitForChanges();
      expect(tabs[1].getAttribute('aria-selected')).toBe('true');
      location.hash = '';
    });
  });

  describe('nested tabs', () => {
    const NESTED = `
      <empty-tortilla-tabs id="outer" default-value="a">
        <button slot="tabs" data-tab-id="a">A</button>
        <button slot="tabs" data-tab-id="b">B</button>
        <empty-tortilla-tab-panel tab-id="a">
          <empty-tortilla-tabs id="inner" default-value="x">
            <button slot="tabs" data-tab-id="x">X</button>
            <button slot="tabs" data-tab-id="y">Y</button>
            <empty-tortilla-tab-panel tab-id="x">PX</empty-tortilla-tab-panel>
            <empty-tortilla-tab-panel tab-id="y">PY</empty-tortilla-tab-panel>
          </empty-tortilla-tabs>
        </empty-tortilla-tab-panel>
        <empty-tortilla-tab-panel tab-id="b">PB</empty-tortilla-tab-panel>
      </empty-tortilla-tabs>`;
    const q = (page: any, sel: string) => page.body.querySelector(sel) as HTMLElement;

    it('each instance manages only its own tabs and panels', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: NESTED });
      await page.waitForChanges();
      const inner = q(page, '#inner');
      const innerX = inner.querySelector('[data-tab-id="x"]')!;
      const innerPanelY = inner.querySelector('empty-tortilla-tab-panel[tab-id="y"]')!;
      const innerPanelX = inner.querySelector('empty-tortilla-tab-panel[tab-id="x"]')!;
      // The inner ids carry the inner instance's prefix, not the outer's.
      const innerPrefix = innerX.id.replace(/-tab-x$/, '');
      expect(innerPanelX.id).toBe(`${innerPrefix}-panel-x`);
      expect(innerX.getAttribute('aria-selected')).toBe('true');
      expect(innerPanelX.hasAttribute('hidden')).toBe(false);
      expect(innerPanelY.hasAttribute('hidden')).toBe(true);
      const outerA = q(
        page,
        '#outer > [data-empty-tortilla-component-name="tabs"] [data-tab-id="a"]',
      );
      expect(innerX.id.startsWith(outerA.id.replace(/-tab-a$/, '') + '-')).toBe(false);
    });

    it('clicking an inner tab leaves the outer selection alone', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: NESTED });
      await page.waitForChanges();
      const outer = q(page, '#outer');
      const outerChange = vi.fn();
      outer.addEventListener('emptyTortillaTabsChange', (e) => {
        if (e.target === outer) outerChange((e as CustomEvent).detail);
      });
      (q(page, '#inner').querySelector('[data-tab-id="y"]') as HTMLElement).click();
      await page.waitForChanges();
      expect(outerChange).not.toHaveBeenCalled();
      const outerPanelA = Array.from(outer.querySelectorAll('empty-tortilla-tab-panel')).find(
        (p) => p.getAttribute('tab-id') === 'a',
      )!;
      expect(outerPanelA.hasAttribute('hidden')).toBe(false);
      expect(
        q(page, '#inner')
          .querySelector('empty-tortilla-tab-panel[tab-id="y"]')!
          .hasAttribute('hidden'),
      ).toBe(false);
    });
  });

  describe('tablist name', () => {
    it('label names the tablist and ariaLabelledby points it at a visible label', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: TABS_HTML.replace(
          '<empty-tortilla-tabs ',
          '<empty-tortilla-tabs aria-label="Settings" ',
        ),
      });
      const list = page.root!.querySelector('[role="tablist"]')!;
      expect(list.getAttribute('aria-label')).toBe('Settings');
      page.root!.setAttribute('aria-labelledby', 'heading');
      (page.root as any).ariaLabelledby = 'heading';
      (page.root as any).label = undefined;
      await page.waitForChanges();
      expect(list.getAttribute('aria-labelledby')).toBe('heading');
      expect(list.hasAttribute('aria-label')).toBe(false);
    });

    it('names the wrapper that takes role=tablist when the tabs are nested in one', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-tabs default-value="t1" aria-label="Settings">
            <div slot="tabs" data-part="items">
              <button data-tab-id="t1">One</button>
              <button data-tab-id="t2">Two</button>
            </div>
            <empty-tortilla-tab-panel tab-id="t1">P1</empty-tortilla-tab-panel>
            <empty-tortilla-tab-panel tab-id="t2">P2</empty-tortilla-tab-panel>
          </empty-tortilla-tabs>`,
      });
      await page.waitForChanges();
      const wrapper = page.root!.querySelector('[data-part="items"]')!;
      const own = page.root!.querySelector('[data-part="list"]')!;
      expect(wrapper.getAttribute('role')).toBe('tablist');
      expect(wrapper.getAttribute('aria-label')).toBe('Settings');
      expect(own.getAttribute('role')).toBe('none');
      expect(own.hasAttribute('aria-label')).toBe(false);
    });
  });

  describe('tabClass', () => {
    it("replaces the classes it added when tabClass changes, and keeps the consumer's own", async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: TABS_HTML.replace(
          '<button slot="tabs" data-tab-id="tab1">',
          '<button slot="tabs" data-tab-id="tab1" class="mine px-2">',
        ).replace('<empty-tortilla-tabs ', '<empty-tortilla-tabs tab-class="px-2 py-1" '),
      });
      const tab1 = page.root!.querySelector('[data-tab-id="tab1"]')!;
      const tab2 = page.root!.querySelector('[data-tab-id="tab2"]')!;
      expect(tab2.className).toBe('px-2 py-1');
      (page.root as any).tabClass = 'p-4';
      await page.waitForChanges();
      expect(tab2.classList.contains('px-2')).toBe(false);
      expect(tab2.classList.contains('py-1')).toBe(false);
      expect(tab2.classList.contains('p-4')).toBe(true);
      // `mine` and `px-2` were the consumer's own before tabClass ever ran.
      expect(tab1.classList.contains('mine')).toBe(true);
      expect(tab1.classList.contains('px-2')).toBe(true);
      expect(tab1.classList.contains('py-1')).toBe(false);
    });
  });
});
