import { newSpecPage } from '@stencil/core/testing';
import { vi } from 'vitest';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaInfiniteScroll } from './infinite-scroll';
import { EmptyTortillaSpinner } from '../spinner/spinner';

const COMPONENTS = [EmptyTortillaInfiniteScroll, EmptyTortillaSpinner];

const make = (attrs = '', content = '<ul><li>One</li></ul>') =>
  newSpecPage({
    components: COMPONENTS,
    html: `<empty-tortilla-infinite-scroll ${attrs}>${content}</empty-tortilla-infinite-scroll>`,
  });

const root = (page: any) =>
  page.root!.querySelector('[data-empty-tortilla-component-name="infinite-scroll"]')!;
const button = (page: any) =>
  page.root!.querySelector('[data-part="load-more"]') as HTMLButtonElement;
const status = (page: any) => page.root!.querySelector('[data-part="status"]')!;
const part = (page: any, name: string) => page.root!.querySelector(`[data-part="${name}"]`)!;

// mock-doc has no IntersectionObserver, so the specs cover the button path and the state
// machine; the observer itself is exercised in the e2e.
describe('empty-tortilla-infinite-scroll', () => {
  describe('rendering', () => {
    it('renders the content, a sentinel and a load-more button', async () => {
      const page = await make();
      expect(part(page, 'content').querySelector('li')!.textContent).toBe('One');
      expect(part(page, 'sentinel')).not.toBeNull();
      expect(button(page).textContent).toBe('Load more');
      expect(button(page).hasAttribute('disabled')).toBe(false);
      expect(button(page).hasAttribute('aria-disabled')).toBe(false);
      expect(root(page).getAttribute('data-state')).toBe('idle');
    });

    it('takes every label as a prop', async () => {
      const page = await make('load-more-label="Charger plus" end-label="Fin" done');
      expect(button(page).textContent).toBe('Charger plus');
      expect(part(page, 'end').textContent).toBe('Fin');
    });

    it('keeps the live region mounted, empty, from the start', async () => {
      const page = await make();
      expect(status(page).textContent).toBe('');
    });
  });

  describe('the button', () => {
    it('asks for more', async () => {
      const page = await make();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaInfiniteScrollLoadMore', spy);
      button(page).click();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('is aria-disabled (not disabled, so it keeps focus) while loading and does not fire', async () => {
      const page = await make('loading');
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaInfiniteScrollLoadMore', spy);
      expect(button(page).getAttribute('aria-disabled')).toBe('true');
      expect(button(page).hasAttribute('disabled')).toBe(false);
      button(page).click();
      expect(spy).not.toHaveBeenCalled();
    });

    it('is gone when done, and the end content shows', async () => {
      const page = await make('done');
      expect(button(page).hasAttribute('hidden')).toBe(true);
      expect(part(page, 'end').hasAttribute('hidden')).toBe(false);
      expect(root(page).getAttribute('data-state')).toBe('done');
    });
  });

  describe('loading', () => {
    it('shows the composed spinner, hidden from assistive tech', async () => {
      const page = await make('loading loading-label="Chargement"');
      expect(part(page, 'loading').hasAttribute('hidden')).toBe(false);
      const spinner = part(page, 'loading').querySelector('empty-tortilla-spinner')!;
      expect(spinner.getAttribute('aria-hidden')).toBe('true');
      expect((spinner as HTMLElement & { loadingLabel: string }).loadingLabel).toBe('Chargement');
      expect(root(page).getAttribute('data-state')).toBe('loading');
    });

    it('lets slotted loading content replace the spinner', async () => {
      const page = await make('loading', '<ul></ul><em slot="loading">Wait</em>');
      expect(part(page, 'loading').querySelector('em')!.textContent).toBe('Wait');
    });
  });

  describe('announcements', () => {
    it('announces the start and the end of a load', async () => {
      const page = await make('loading-label="Chargement" loaded-label="Chargé"');
      page.rootInstance.loading = true;
      await page.waitForChanges();
      expect(status(page).textContent).toBe('Chargement');
      page.rootInstance.loading = false;
      await new Promise((r) => setTimeout(r, 0));
      await page.waitForChanges();
      expect(status(page).textContent).toBe('Chargé');
    });

    it('announces the range of the new items, numbers through Intl', async () => {
      const page = await make('locale="ar-EG"', '<ul><li>1</li><li>2</li></ul>');
      page.rootInstance.loading = true;
      await page.waitForChanges();
      const list = part(page, 'content').querySelector('ul')!;
      for (const n of [3, 4, 5]) {
        const li = page.doc.createElement('li');
        li.textContent = String(n);
        list.appendChild(li);
      }
      page.rootInstance.loading = false;
      await new Promise((r) => setTimeout(r, 0));
      await page.waitForChanges();
      const nf = (n: number) => n.toLocaleString('ar-EG');
      expect(status(page).textContent).toBe(`Items ${nf(3)} to ${nf(5)} loaded`);
    });

    it('counts items by itemSelector when given', async () => {
      const page = await make(
        'item-selector=".card" loaded-range-label="{count} new"',
        '<div><h2>Title</h2><article class="card">a</article></div>',
      );
      page.rootInstance.loading = true;
      await page.waitForChanges();
      const card = page.doc.createElement('article');
      card.className = 'card';
      part(page, 'content').querySelector('div')!.appendChild(card);
      page.rootInstance.loading = false;
      await new Promise((r) => setTimeout(r, 0));
      await page.waitForChanges();
      expect(status(page).textContent).toBe('1 new');
    });

    it('announces the end of the list', async () => {
      const page = await make('end-label="Fin de liste"');
      page.rootInstance.done = true;
      await page.waitForChanges();
      expect(status(page).textContent).toBe('Fin de liste');
    });
  });

  describe('accessibility', () => {
    it('passes axe idle, loading and done', async () => {
      const page = await make();
      expect((await axe(page.root as HTMLElement)).violations).toEqual([]);
      page.rootInstance.loading = true;
      await page.waitForChanges();
      expect((await axe(page.root as HTMLElement)).violations).toEqual([]);
      page.rootInstance.loading = false;
      page.rootInstance.done = true;
      await page.waitForChanges();
      expect((await axe(page.root as HTMLElement)).violations).toEqual([]);
    });
  });
});
