import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaCollapsible } from './collapsible';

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

/** Records `true` for every Open and `false` for every Close the element emits. */
const listenOpenState = (el: Element, spy: (open: boolean) => void) => {
  el.addEventListener('emptyTortillaCollapsibleOpen', () => spy(true));
  el.addEventListener('emptyTortillaCollapsibleClose', () => spy(false));
};

describe('empty-tortilla-collapsible', () => {
  describe('rendering', () => {
    it('renders closed by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCollapsible],
        html: `<empty-tortilla-collapsible trigger-text="Details"><p>Body</p></empty-tortilla-collapsible>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="collapsible"]')!
          .getAttribute('data-state'),
      ).toBe('closed');
      expect(page.root!.querySelector('[data-part="trigger"]')!.getAttribute('aria-expanded')).toBe(
        'false',
      );
      expect(page.root!.querySelector('[data-part="content"]')!.hasAttribute('hidden')).toBe(true);
    });

    it('respects defaultOpen', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCollapsible],
        html: `<empty-tortilla-collapsible trigger-text="Details" default-open><p>Body</p></empty-tortilla-collapsible>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="collapsible"]')!
          .getAttribute('data-state'),
      ).toBe('open');
      expect(page.root!.querySelector('[data-part="content"]')!.hasAttribute('hidden')).toBe(false);
    });

    it('links trigger and content via aria-controls / aria-labelledby', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCollapsible],
        html: `<empty-tortilla-collapsible trigger-text="Details"><p>Body</p></empty-tortilla-collapsible>`,
      });
      const trigger = page.root!.querySelector('[data-part="trigger"]')!;
      const content = page.root!.querySelector('[data-part="content"]')!;
      expect(trigger.getAttribute('aria-controls')).toBe(content.getAttribute('id'));
      expect(content.getAttribute('aria-labelledby')).toBe(trigger.getAttribute('id'));
      expect(content.getAttribute('role')).toBe('region');
    });
  });

  describe('interaction', () => {
    it('toggles open on trigger click', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCollapsible],
        html: `<empty-tortilla-collapsible trigger-text="Details"><p>Body</p></empty-tortilla-collapsible>`,
      });
      const trigger = page.root!.querySelector<HTMLButtonElement>('[data-part="trigger"]')!;
      trigger.click();
      await page.waitForChanges();
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="collapsible"]')!
          .getAttribute('data-state'),
      ).toBe('open');
      trigger.click();
      await page.waitForChanges();
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="collapsible"]')!
          .getAttribute('data-state'),
      ).toBe('closed');
    });

    it('does not toggle when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCollapsible],
        html: `<empty-tortilla-collapsible trigger-text="Details" disabled><p>Body</p></empty-tortilla-collapsible>`,
      });
      const trigger = page.root!.querySelector<HTMLButtonElement>('[data-part="trigger"]')!;
      trigger.click();
      await page.waitForChanges();
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="collapsible"]')!
          .getAttribute('data-state'),
      ).toBe('disabled');
    });

    it('emits emptyTortillaCollapsibleOpen when opened', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCollapsible],
        html: `<empty-tortilla-collapsible trigger-text="Details"><p>Body</p></empty-tortilla-collapsible>`,
      });
      const spy = vi.fn();
      listenOpenState(page.root!, spy);
      page.root!.querySelector<HTMLButtonElement>('[data-part="trigger"]')!.click();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0]).toBe(true);
    });
  });

  describe('manual mode', () => {
    it('does not toggle open itself, only emits the requested value', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCollapsible],
        html: `<empty-tortilla-collapsible trigger-text="Details" manual><p>Body</p></empty-tortilla-collapsible>`,
      });
      const spy = vi.fn();
      listenOpenState(page.root!, spy);
      page.root!.querySelector<HTMLButtonElement>('[data-part="trigger"]')!.click();
      await page.waitForChanges();
      // Requested "true" (currently closed → next would be open)...
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0]).toBe(true);
      // ...but `open` itself was never actually flipped internally.
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="collapsible"]')!
          .getAttribute('data-state'),
      ).toBe('closed');
    });

    it('reflects open state when set externally, still without self-toggling', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCollapsible],
        html: `<empty-tortilla-collapsible trigger-text="Details" manual><p>Body</p></empty-tortilla-collapsible>`,
      });
      (page.root as unknown as { open: boolean }).open = true;
      await page.waitForChanges();
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="collapsible"]')!
          .getAttribute('data-state'),
      ).toBe('open');
      const spy = vi.fn();
      listenOpenState(page.root!, spy);
      page.root!.querySelector<HTMLButtonElement>('[data-part="trigger"]')!.click();
      await page.waitForChanges();
      // Requested "false" (currently open → next would be closed)...
      expect(spy.mock.calls[0][0]).toBe(false);
      // ...but stays open until the consumer actually sets it.
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="collapsible"]')!
          .getAttribute('data-state'),
      ).toBe('open');
    });

    it('does not emit when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCollapsible],
        html: `<empty-tortilla-collapsible trigger-text="Details" manual disabled><p>Body</p></empty-tortilla-collapsible>`,
      });
      const spy = vi.fn();
      listenOpenState(page.root!, spy);
      page.root!.querySelector<HTMLButtonElement>('[data-part="trigger"]')!.click();
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('accessibility', () => {
    it('passes axe — closed', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCollapsible],
        html: `<empty-tortilla-collapsible trigger-text="Details"><p>Body</p></empty-tortilla-collapsible>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — open', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCollapsible],
        html: `<empty-tortilla-collapsible trigger-text="Details" default-open><p>Body</p></empty-tortilla-collapsible>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  describe('hiddenUntilFound', () => {
    let restore: () => void;
    beforeEach(() => (restore = withUntilFound()));
    afterEach(() => restore());

    it('hides closed content with hidden="until-found" and opens on beforematch', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCollapsible],
        html: `<empty-tortilla-collapsible trigger-text="Details" hidden-until-found><p>Body</p></empty-tortilla-collapsible>`,
      });
      const content = page.root!.querySelector<HTMLElement>('[data-part="content"]')!;
      expect(content.getAttribute('hidden')).toBe('until-found');
      const spy = vi.fn();
      listenOpenState(page.root!, spy);
      content.removeAttribute('hidden');
      content.dispatchEvent(new Event('beforematch', { bubbles: true }));
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledWith(true);
      expect(content.hasAttribute('hidden')).toBe(false);
      expect(page.root!.querySelector('[data-part="trigger"]')!.getAttribute('aria-expanded')).toBe(
        'true',
      );
    });

    it('in manual mode only requests the change', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCollapsible],
        html: `<empty-tortilla-collapsible manual hidden-until-found trigger-text="Details"><p>Body</p></empty-tortilla-collapsible>`,
      });
      const spy = vi.fn();
      listenOpenState(page.root!, spy);
      const content = page.root!.querySelector<HTMLElement>('[data-part="content"]')!;
      content.dispatchEvent(new Event('beforematch', { bubbles: true }));
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledWith(true);
      expect((page.root as HTMLElement & { open: boolean }).open).toBeFalsy();
    });

    it("ignores a nested collapsible's beforematch", async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCollapsible],
        html: `<empty-tortilla-collapsible id="outer" hidden-until-found default-open trigger-text="Outer">
          <empty-tortilla-collapsible id="inner" hidden-until-found trigger-text="Inner"><p>Deep</p></empty-tortilla-collapsible>
        </empty-tortilla-collapsible>`,
      });
      const outer = page.body.querySelector<HTMLElement & { open: boolean }>('#outer')!;
      outer.open = false;
      await page.waitForChanges();
      const inner = page.body.querySelector<HTMLElement & { open: boolean }>('#inner')!;
      inner
        .querySelector('[data-part="content"]')!
        .dispatchEvent(new Event('beforematch', { bubbles: true }));
      await page.waitForChanges();
      expect(inner.open).toBe(true);
      expect(outer.open).toBe(false);
    });

    it('falls back to plain hidden without browser support', async () => {
      restore();
      const page = await newSpecPage({
        components: [EmptyTortillaCollapsible],
        html: `<empty-tortilla-collapsible hidden-until-found trigger-text="Details"><p>Body</p></empty-tortilla-collapsible>`,
      });
      expect(page.root!.querySelector('[data-part="content"]')!.getAttribute('hidden')).toBe('');
      restore = withUntilFound();
    });
  });

  describe('syncHash', () => {
    it('opens when the fragment is the host id on load', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCollapsible],
        url: 'http://testing.stenciljs.com/#shipping',
        html: `<empty-tortilla-collapsible id="shipping" sync-hash trigger-text="Shipping"><p>Body</p></empty-tortilla-collapsible>`,
      });
      await page.waitForChanges();
      expect((page.root as HTMLElement & { open: boolean }).open).toBe(true);
    });

    it('opens on hashchange and writes the fragment when toggled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCollapsible],
        html: `<empty-tortilla-collapsible id="returns" sync-hash trigger-text="Returns"><p>Body</p></empty-tortilla-collapsible>`,
      });
      const root = page.root as HTMLElement & { open: boolean };
      location.hash = '#returns';
      window.dispatchEvent(new Event('hashchange'));
      await page.waitForChanges();
      expect(root.open).toBe(true);

      location.hash = '';
      const replace = vi.spyOn(history, 'replaceState');
      root.open = false;
      await page.waitForChanges();
      root.open = true;
      await page.waitForChanges();
      expect(replace).toHaveBeenCalledWith(history.state, '', expect.stringContaining('#returns'));
      replace.mockRestore();
    });

    it('does nothing without sync-hash', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCollapsible],
        url: 'http://testing.stenciljs.com/#plain',
        html: `<empty-tortilla-collapsible id="plain" trigger-text="Plain"><p>Body</p></empty-tortilla-collapsible>`,
      });
      expect((page.root as HTMLElement & { open: boolean }).open).toBeFalsy();
    });
  });

  describe('headingLevel', () => {
    it('wraps the trigger in role=heading with that level and headingClass', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCollapsible],
        html: `<empty-tortilla-collapsible heading-level="3" heading-class="hd" trigger-text="More"><p>Body</p></empty-tortilla-collapsible>`,
      });
      const heading = page.root!.querySelector('[data-part="heading"]')!;
      expect(heading.getAttribute('role')).toBe('heading');
      expect(heading.getAttribute('aria-level')).toBe('3');
      expect(heading.getAttribute('class')).toBe('hd');
      expect(heading.firstElementChild!.getAttribute('data-part')).toBe('trigger');
    });

    it('renders no heading role when unset or outside 1-6', async () => {
      for (const attr of ['', 'heading-level="0"', 'heading-level="7"']) {
        const page = await newSpecPage({
          components: [EmptyTortillaCollapsible],
          html: `<empty-tortilla-collapsible ${attr} trigger-text="More"><p>Body</p></empty-tortilla-collapsible>`,
        });
        expect(page.root!.querySelector('[role="heading"]')).toBeNull();
        expect(page.root!.querySelector('[aria-level]')).toBeNull();
        expect(page.root!.querySelector('[data-part="trigger"]')).not.toBeNull();
      }
    });

    it('keeps the same trigger button when headingLevel changes live', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCollapsible],
        html: `<empty-tortilla-collapsible heading-level="2" trigger-text="More"><p>Body</p></empty-tortilla-collapsible>`,
      });
      const root = page.root as HTMLElement & { headingLevel?: number };
      const button = root.querySelector('[data-part="trigger"]');
      root.headingLevel = undefined;
      await page.waitForChanges();
      expect(root.querySelector('[role="heading"]')).toBeNull();
      expect(root.querySelector('[data-part="trigger"]')).toBe(button);
      root.headingLevel = 4;
      await page.waitForChanges();
      expect(root.querySelector('[role="heading"]')!.getAttribute('aria-level')).toBe('4');
      expect(root.querySelector('[data-part="trigger"]')).toBe(button);
    });
  });

  describe('open state (load, moves, methods)', () => {
    it('emits nothing at load, and a move keeps the state the user left it in', async () => {
      const seen: boolean[] = [];
      const page = await newSpecPage({ components: [EmptyTortillaCollapsible], html: '' });
      listenOpenState(page.doc.body, (open) => seen.push(open));
      page.body.innerHTML = `<div id="a"><empty-tortilla-collapsible default-open trigger-text="Details"><p>Body</p></empty-tortilla-collapsible></div><div id="b"></div>`;
      await page.waitForChanges();
      const el = page.body.querySelector('empty-tortilla-collapsible') as HTMLElement & {
        open: boolean;
      };
      expect(el.open).toBe(true);
      expect(seen).toEqual([]);
      el.querySelector<HTMLButtonElement>('[data-part="trigger"]')!.click();
      await page.waitForChanges();
      expect(seen).toEqual([false]);
      page.body.querySelector('#b')!.appendChild(el);
      await page.waitForChanges();
      expect(el.open).toBe(false);
      expect(seen).toEqual([false]);
    });

    it('show() and hide() set the state and emit', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCollapsible],
        html: `<empty-tortilla-collapsible trigger-text="Details"><p>Body</p></empty-tortilla-collapsible>`,
      });
      const spy = vi.fn();
      listenOpenState(page.root!, spy);
      const el = page.root as unknown as EmptyTortillaCollapsible;
      await el.show();
      await page.waitForChanges();
      await el.hide();
      await page.waitForChanges();
      expect(spy.mock.calls.map((c) => c[0])).toEqual([true, false]);
    });
  });
});
