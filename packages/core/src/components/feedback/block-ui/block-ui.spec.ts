import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaBlockUi } from './block-ui';
import { EmptyTortillaSpinner } from '../spinner/spinner';

const COMPONENTS = [EmptyTortillaBlockUi, EmptyTortillaSpinner];

const make = (attrs = '', content = '<button id="inner">Save</button>') =>
  newSpecPage({
    components: COMPONENTS,
    html: `<empty-tortilla-block-ui ${attrs}>${content}</empty-tortilla-block-ui>`,
  });

const root = (page: any) =>
  page.root!.querySelector('[data-empty-tortilla-component-name="block-ui"]')!;
const content = (page: any) => page.root!.querySelector('[data-part="content"]')!;
const overlay = (page: any) => page.root!.querySelector('[data-part="overlay"]')!;
const status = (page: any) => page.root!.querySelector('[data-part="status"]')!;

describe('empty-tortilla-block-ui', () => {
  describe('unblocked', () => {
    it('renders the content untouched with the overlay hidden', async () => {
      const page = await make();
      expect(root(page).getAttribute('data-state')).toBe('default');
      expect(content(page).hasAttribute('inert')).toBe(false);
      expect(content(page).hasAttribute('aria-busy')).toBe(false);
      expect(overlay(page).hasAttribute('hidden')).toBe(true);
      expect(page.root!.querySelector('#inner')).not.toBeNull();
    });

    it('keeps the live region mounted, empty', async () => {
      const page = await make();
      // A region inserted at the same moment its text appears is frequently missed.
      expect(status(page).textContent).toBe('');
    });
  });

  describe('blocked', () => {
    it('makes the content inert and busy, and shows the overlay', async () => {
      const page = await make('blocked');
      expect(root(page).getAttribute('data-state')).toBe('blocked');
      expect(content(page).hasAttribute('inert')).toBe(true);
      expect(content(page).getAttribute('aria-busy')).toBe('true');
      expect(overlay(page).hasAttribute('hidden')).toBe(false);
    });

    it('announces the label, once, through its own region', async () => {
      const page = await make('blocked label="Enregistrement"');
      expect(status(page).textContent).toBe('Enregistrement');
      // The composed spinner is a status region of its own; it is hidden from assistive tech so
      // the block is announced exactly once.
      const spinner = page.root!.querySelector('empty-tortilla-spinner')!;
      expect(spinner.getAttribute('aria-hidden')).toBe('true');
      expect((spinner as HTMLElement & { loadingLabel: string }).loadingLabel).toBe(
        'Enregistrement',
      );
    });

    it('focus elsewhere: the overlay is a plain cover, with no name, role or Tab stop', async () => {
      // Named as well, it was read twice in browse mode ("Loading", "Loading"), and its
      // tabindex made Orca say "clickable".
      const page = await make('blocked');
      expect(status(page).textContent).toBe('Loading');
      expect(overlay(page).hasAttribute('aria-label')).toBe(false);
      expect(overlay(page).hasAttribute('role')).toBe(false);
      expect(overlay(page).hasAttribute('tabindex')).toBe(false);
    });

    it('composes the spinner as the default overlay content', async () => {
      const page = await make('blocked spinner-class="sp"');
      expect(overlay(page).querySelector('empty-tortilla-spinner')).not.toBeNull();
      expect(
        page.root!.querySelector(
          'empty-tortilla-spinner [data-empty-tortilla-component-name="spinner"]',
        )!.className,
      ).toBe('sp');
    });

    it('lets slotted overlay content replace the spinner', async () => {
      const page = await make('blocked', '<p>Body</p><em slot="overlay">Custom</em>');
      expect(overlay(page).querySelector('em')!.textContent).toBe('Custom');
      // Stencil hides a superseded fallback rather than removing it.
      const fb = overlay(page).querySelector('slot-fb');
      expect(fb === null || fb.hasAttribute('hidden')).toBe(true);
    });

    it('covers the viewport when fullscreen', async () => {
      const page = await make('blocked fullscreen');
      expect((overlay(page) as HTMLElement).style.position).toBe('fixed');
    });

    it('covers only the region otherwise', async () => {
      const page = await make('blocked');
      expect((overlay(page) as HTMLElement).style.position).toBe('absolute');
      expect((root(page) as HTMLElement).style.position).toBe('relative');
    });
  });

  describe('transitions', () => {
    it('clears the announcement and the lock when unblocked again', async () => {
      const page = await make('blocked');
      page.rootInstance.blocked = false;
      await page.waitForChanges();
      expect(status(page).textContent).toBe('');
      expect(content(page).hasAttribute('inert')).toBe(false);
      expect(overlay(page).hasAttribute('hidden')).toBe(true);
    });
  });

  describe('accessibility', () => {
    it('passes axe blocked and unblocked', async () => {
      const page = await make('blocked');
      expect((await axe(page.root as HTMLElement)).violations).toEqual([]);
      page.rootInstance.blocked = false;
      await page.waitForChanges();
      expect((await axe(page.root as HTMLElement)).violations).toEqual([]);
    });
  });
});
