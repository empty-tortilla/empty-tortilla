import { vi } from 'vitest';
import { newSpecPage, type SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaActionBar } from './action-bar';
import { EmptyTortillaToolbar } from '../../interactive/toolbar/toolbar';

const make = (html: string) => newSpecPage({ components: [EmptyTortillaActionBar], html });
const bar = (page: SpecPage) => page.root!.querySelector<HTMLElement>('[data-part="bar"]')!;
const status = (page: SpecPage) => page.root!.querySelector('[data-part="status"]')!;

describe('empty-tortilla-action-bar', () => {
  describe('visibility', () => {
    it('is hidden with nothing selected', async () => {
      const page = await make(`<empty-tortilla-action-bar></empty-tortilla-action-bar>`);
      expect(bar(page).hasAttribute('hidden')).toBe(true);
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="action-bar"]')!
          .getAttribute('data-state'),
      ).toBe('hidden');
    });

    it('shows as soon as something is selected', async () => {
      const page = await make(`<empty-tortilla-action-bar count="3"></empty-tortilla-action-bar>`);
      expect(bar(page).hasAttribute('hidden')).toBe(false);
    });

    it('can be forced open regardless of the count', async () => {
      const page = await make(`<empty-tortilla-action-bar open></empty-tortilla-action-bar>`);
      expect(bar(page).hasAttribute('hidden')).toBe(false);
    });
  });

  describe('announcement', () => {
    it('keeps the live region mounted while hidden', async () => {
      const page = await make(`<empty-tortilla-action-bar></empty-tortilla-action-bar>`);
      // A region inserted at the same moment its text appears is frequently missed — screen
      // readers watch regions that already exist.
      expect(status(page)).not.toBeNull();
      expect(status(page).textContent).toBe('');
    });

    it('announces the count when a selection appears', async () => {
      const page = await make(`<empty-tortilla-action-bar count="3"></empty-tortilla-action-bar>`);
      expect(status(page).textContent).toBe('3 selected');
      expect(status(page).getAttribute('role')).toBe('status');
    });

    it("announces the count in the locale's digits", async () => {
      const page = await make(
        `<empty-tortilla-action-bar count="3" locale="ar-EG"></empty-tortilla-action-bar>`,
      );
      expect(status(page).textContent).toBe(`${(3).toLocaleString('ar-EG')} selected`);
    });

    it('clears the announcement when the selection goes away', async () => {
      const page = await make(`<empty-tortilla-action-bar count="3"></empty-tortilla-action-bar>`);
      page.rootInstance.count = 0;
      await page.waitForChanges();
      expect(status(page).textContent).toBe('');
    });

    it('uses a singular template when one item is selected', async () => {
      const page = await make(
        `<empty-tortilla-action-bar count="1" count-label='{"one":"{count} item selected","other":"{count} items selected"}'></empty-tortilla-action-bar>`,
      );
      expect(status(page).textContent).toBe('1 item selected');
    });

    it('falls back to the plural template when no singular is given', async () => {
      const page = await make(`<empty-tortilla-action-bar count="1"></empty-tortilla-action-bar>`);
      expect(status(page).textContent).toBe('1 selected');
    });

    it('substitutes rather than concatenating, so word order can change', async () => {
      const page = await make(
        `<empty-tortilla-action-bar count="3" count-label="{count} éléments sélectionnés"></empty-tortilla-action-bar>`,
      );
      expect(status(page).textContent).toBe('3 éléments sélectionnés');
    });
  });

  describe('semantics', () => {
    it('is a labelled group by default, not a toolbar', async () => {
      const page = await make(`<empty-tortilla-action-bar count="2"></empty-tortilla-action-bar>`);
      // A toolbar promises roving focus; claiming the role without it is worse than not
      // claiming it.
      expect(bar(page).getAttribute('role')).toBe('group');
      expect(bar(page).getAttribute('aria-label')).toBe('Selection actions');
    });

    it('becomes a toolbar when asked: one role="toolbar", the composed toolbar, named', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaActionBar, EmptyTortillaToolbar],
        html: `<empty-tortilla-action-bar count="2" toolbar label="Bulk actions"><button slot="actions">Archive</button></empty-tortilla-action-bar>`,
      });
      const toolbars = page.root!.querySelectorAll('[role="toolbar"]');
      expect(toolbars).toHaveLength(1);
      expect(toolbars[0].getAttribute('data-empty-tortilla-component-name')).toBe('toolbar');
      expect(toolbars[0].getAttribute('aria-label')).toBe('Bulk actions');
      expect(bar(page).hasAttribute('role')).toBe(false);
      expect(bar(page).hasAttribute('aria-label')).toBe(false);
      expect(toolbars[0].querySelector('button[slot="actions"]')).not.toBeNull();
      expect(toolbars[0].querySelector('[data-part="dismiss-button"]')).not.toBeNull();
    });

    it('hiding with nothing focused inside and no stored target moves no focus', async () => {
      const page = await make(
        `<empty-tortilla-action-bar count="2"><button slot="actions">Archive</button></empty-tortilla-action-bar>`,
      );
      const outside = page.doc.createElement('button');
      page.body.appendChild(outside);
      const focus = vi.spyOn(outside, 'focus');
      (page.root as any).count = 0;
      await page.waitForChanges();
      expect(focus).not.toHaveBeenCalled();
      expect(bar(page).hasAttribute('hidden')).toBe(true);
    });

    it('lets its name be translated', async () => {
      const page = await make(
        `<empty-tortilla-action-bar count="2" label="Actions de sélection"></empty-tortilla-action-bar>`,
      );
      expect(bar(page).getAttribute('aria-label')).toBe('Actions de sélection');
    });
  });

  describe('dismiss', () => {
    it('renders a named clear-selection button and emits on click', async () => {
      const page = await make(`<empty-tortilla-action-bar count="2"></empty-tortilla-action-bar>`);
      const button = page.root!.querySelector<HTMLButtonElement>('[data-part="dismiss-button"]')!;
      expect(button.getAttribute('aria-label')).toBe('Clear selection');
      const seen: string[] = [];
      page.root!.addEventListener('emptyTortillaActionBarDismiss', () => seen.push('x'));
      button.click();
      await page.waitForChanges();
      expect(seen).toEqual(['x']);
    });

    it('fires on Escape inside the visible bar', async () => {
      const page = await make(`<empty-tortilla-action-bar count="2"></empty-tortilla-action-bar>`);
      const seen: string[] = [];
      page.root!.addEventListener('emptyTortillaActionBarDismiss', () => seen.push('x'));
      const esc = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      bar(page).dispatchEvent(esc);
      await page.waitForChanges();
      expect(seen).toEqual(['x']);
      expect(esc.defaultPrevented).toBe(true);
    });

    it('leaves Escape alone when a control handled it, when hidden, or when turned off', async () => {
      const seen: string[] = [];
      const fire = async (html: string, handled = false) => {
        const page = await make(html);
        page.root!.addEventListener('emptyTortillaActionBarDismiss', () => seen.push('x'));
        const esc = new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
          cancelable: true,
        });
        if (handled) esc.preventDefault();
        bar(page).dispatchEvent(esc);
        await page.waitForChanges();
      };
      await fire(`<empty-tortilla-action-bar count="2"></empty-tortilla-action-bar>`, true);
      await fire(`<empty-tortilla-action-bar count="0"></empty-tortilla-action-bar>`);
      await fire(
        `<empty-tortilla-action-bar count="2" close-on-escape="false"></empty-tortilla-action-bar>`,
      );
      expect(seen).toEqual([]);
    });

    it('can be turned off', async () => {
      const page = await make(
        `<empty-tortilla-action-bar count="2" dismissible="false"></empty-tortilla-action-bar>`,
      );
      expect(page.root!.querySelector('[data-part="dismiss-button"]')).toBeNull();
    });
  });

  it('slots actions', async () => {
    const page = await make(
      `<empty-tortilla-action-bar count="2"><button slot="actions" id="archive">Archive</button></empty-tortilla-action-bar>`,
    );
    expect(page.root!.querySelector('[data-part="actions"] #archive')).not.toBeNull();
  });

  it('passes axe', async () => {
    const page = await make(
      `<empty-tortilla-action-bar count="3"><button slot="actions">Archive</button></empty-tortilla-action-bar>`,
    );
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });
});
