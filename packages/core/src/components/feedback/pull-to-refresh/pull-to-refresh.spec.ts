import { vi } from 'vitest';
import { newSpecPage, SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaPullToRefresh } from './pull-to-refresh';

const CONTENT = `<ul><li>One</li><li>Two</li></ul>`;

async function mount(attrs = ''): Promise<SpecPage> {
  return newSpecPage({
    components: [EmptyTortillaPullToRefresh],
    html: `<empty-tortilla-pull-to-refresh ${attrs}>${CONTENT}</empty-tortilla-pull-to-refresh>`,
  });
}

const root = (page: SpecPage) =>
  page.root!.querySelector<HTMLElement>('[data-empty-tortilla-component-name="pull-to-refresh"]')!;
const part = (page: SpecPage, name: string) =>
  page.root!.querySelector<HTMLElement>(`[data-part="${name}"]`)!;

/** A pointer drag on the content, as the drag utility sees it (mock-doc has no PointerEvent). */
async function drag(page: SpecPage, fromY: number, toY: number) {
  const content = part(page, 'content');
  const at = (type: string, clientY: number, extra: Record<string, unknown> = {}) =>
    Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
      clientY,
      button: 0,
      pointerId: 1,
      preventDefault() {},
      ...extra,
    });
  content.dispatchEvent(at('pointerdown', fromY));
  content.dispatchEvent(at('pointermove', toY));
  await page.waitForChanges();
  content.dispatchEvent(at('pointerup', toY));
  await page.waitForChanges();
}

describe('empty-tortilla-pull-to-refresh', () => {
  describe('rendering', () => {
    it('renders the indicator, the content and the refresh button, at rest', async () => {
      const page = await mount();
      expect(root(page).getAttribute('data-state')).toBe('idle');
      expect(root(page).style.getPropertyValue('--empty-tortilla-pull-distance')).toBe('0px');
      expect(part(page, 'indicator').textContent).toBe('Pull to refresh');
      expect(part(page, 'indicator').getAttribute('aria-hidden')).toBe('true');
      expect(part(page, 'content').querySelectorAll('li')).toHaveLength(2);
      expect(part(page, 'refresh-button').textContent).toBe('Refresh');
      expect(part(page, 'status').textContent).toBe('');
    });

    it('hides the button on request and takes its labels from props', async () => {
      const page = await mount(
        'refresh-button="false" pull-label="Tirer" release-label="Relâcher" refreshing-label="Actualisation" refresh-label="Actualiser"',
      );
      expect(page.root!.querySelector('[data-part="refresh-button"]')).toBeNull();
      expect(part(page, 'indicator').textContent).toBe('Tirer');
    });
  });

  describe('pulling', () => {
    it('a pull short of the threshold shows the distance and goes back to idle on release', async () => {
      const page = await mount('threshold="64" resistance="0.5"');
      const refresh = vi.fn();
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaPullToRefreshRefresh', refresh);
      page.root!.addEventListener('emptyTortillaPullToRefreshChange', change);
      const content = part(page, 'content');
      const at = (type: string, clientY: number) =>
        Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
          clientY,
          button: 0,
          pointerId: 1,
        });
      content.dispatchEvent(at('pointerdown', 10));
      content.dispatchEvent(at('pointermove', 70)); // 60 × 0.5 = 30px, short of 64
      await page.waitForChanges();
      expect(root(page).getAttribute('data-state')).toBe('pulling');
      expect(root(page).style.getPropertyValue('--empty-tortilla-pull-distance')).toBe('30px');
      expect(change).toHaveBeenLastCalledWith(expect.objectContaining({ detail: 'pulling' }));
      content.dispatchEvent(at('pointerup', 70));
      await page.waitForChanges();
      expect(root(page).getAttribute('data-state')).toBe('idle');
      expect(root(page).style.getPropertyValue('--empty-tortilla-pull-distance')).toBe('0px');
      expect(refresh).not.toHaveBeenCalled();
    });

    it('past the threshold the indicator says release; releasing refreshes and holds until cleared', async () => {
      const page = await mount('threshold="64" max-pull="120" resistance="0.5"');
      const refresh = vi.fn();
      page.root!.addEventListener('emptyTortillaPullToRefreshRefresh', refresh);
      const content = part(page, 'content');
      const at = (type: string, clientY: number) =>
        Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
          clientY,
          button: 0,
          pointerId: 1,
        });
      content.dispatchEvent(at('pointerdown', 0));
      content.dispatchEvent(at('pointermove', 400)); // 200px, capped at 120
      await page.waitForChanges();
      expect(root(page).getAttribute('data-state')).toBe('ready');
      expect(part(page, 'indicator').textContent).toBe('Release to refresh');
      expect(root(page).style.getPropertyValue('--empty-tortilla-pull-distance')).toBe('120px');
      content.dispatchEvent(at('pointerup', 400));
      await page.waitForChanges();
      expect(refresh).toHaveBeenCalledTimes(1);
      expect(root(page).getAttribute('data-state')).toBe('refreshing');
      expect(page.root!.hasAttribute('refreshing')).toBe(true);
      expect(part(page, 'indicator').textContent).toBe('Refreshing');
      expect(part(page, 'status').textContent).toBe('Refreshing');
      // The indicator rests at the threshold while the consumer works.
      expect(root(page).style.getPropertyValue('--empty-tortilla-pull-distance')).toBe('64px');
      // Another pull while refreshing does nothing.
      await drag(page, 0, 400);
      expect(refresh).toHaveBeenCalledTimes(1);
      // The consumer clears it.
      (page.root as any).refreshing = false;
      await page.waitForChanges();
      expect(root(page).getAttribute('data-state')).toBe('idle');
      expect(root(page).style.getPropertyValue('--empty-tortilla-pull-distance')).toBe('0px');
      expect(part(page, 'status').textContent).toBe('');
    });

    const pointer = (type: string, clientY: number, extra: Record<string, unknown> = {}) =>
      Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
        clientY,
        clientX: 0,
        button: 0,
        pointerId: 1,
        isPrimary: true,
        pointerType: 'mouse',
        ...extra,
      });

    it('a press without a downward drag stays a native press: no capture, nothing prevented', async () => {
      const page = await mount();
      const content = part(page, 'content');
      const capture = vi.fn();
      (content as any).setPointerCapture = capture;
      const down = pointer('pointerdown', 10);
      content.dispatchEvent(down);
      content.dispatchEvent(pointer('pointermove', 13)); // within the slop
      await page.waitForChanges();
      expect(down.defaultPrevented).toBe(false);
      expect(capture).not.toHaveBeenCalled();
      expect(root(page).getAttribute('data-state')).toBe('idle');
      content.dispatchEvent(pointer('pointerup', 13));
      await page.waitForChanges();
      expect(root(page).getAttribute('data-state')).toBe('idle');
      // A real pull captures once it has started.
      content.dispatchEvent(pointer('pointerdown', 10));
      content.dispatchEvent(pointer('pointermove', 60));
      await page.waitForChanges();
      expect(capture).toHaveBeenCalledTimes(1);
      expect(root(page).getAttribute('data-state')).toBe('pulling');
    });

    it('pointercancel past the threshold aborts to idle without a refresh', async () => {
      const page = await mount('threshold="64" resistance="0.5"');
      const refresh = vi.fn();
      page.root!.addEventListener('emptyTortillaPullToRefreshRefresh', refresh);
      const content = part(page, 'content');
      content.dispatchEvent(pointer('pointerdown', 0, { pointerType: 'touch' }));
      content.dispatchEvent(pointer('pointermove', 300, { pointerType: 'touch' }));
      await page.waitForChanges();
      expect(root(page).getAttribute('data-state')).toBe('ready');
      content.dispatchEvent(pointer('pointercancel', 300, { pointerType: 'touch' }));
      await page.waitForChanges();
      expect(root(page).getAttribute('data-state')).toBe('idle');
      expect(root(page).style.getPropertyValue('--empty-tortilla-pull-distance')).toBe('0px');
      expect(refresh).not.toHaveBeenCalled();
    });

    // Regression guard: utils/drag.ts already refuses a second pointer for the same owner.
    it('a second finger during a pull does not move it', async () => {
      const page = await mount('threshold="64" resistance="0.5"');
      const content = part(page, 'content');
      content.dispatchEvent(pointer('pointerdown', 100, { pointerType: 'touch' }));
      content.dispatchEvent(pointer('pointermove', 160, { pointerType: 'touch' }));
      await page.waitForChanges();
      expect(root(page).style.getPropertyValue('--empty-tortilla-pull-distance')).toBe('30px');
      const second = { pointerType: 'touch', pointerId: 2, isPrimary: false };
      content.dispatchEvent(pointer('pointerdown', 0, second));
      content.dispatchEvent(pointer('pointermove', 400, second));
      content.dispatchEvent(pointer('pointermove', 170, { pointerType: 'touch' }));
      await page.waitForChanges();
      expect(root(page).style.getPropertyValue('--empty-tortilla-pull-distance')).toBe('35px');
      expect(root(page).getAttribute('data-state')).toBe('pulling');
    });

    it('does not pull while scrolled, or while disabled', async () => {
      const page = await mount();
      const refresh = vi.fn();
      page.root!.addEventListener('emptyTortillaPullToRefreshRefresh', refresh);
      const content = part(page, 'content');
      content.scrollTop = 40;
      await drag(page, 0, 400);
      expect(root(page).getAttribute('data-state')).toBe('idle');
      content.scrollTop = 0;
      (page.root as any).disabled = true;
      await page.waitForChanges();
      expect(root(page).getAttribute('data-state')).toBe('disabled');
      await drag(page, 0, 400);
      expect(refresh).not.toHaveBeenCalled();
      expect(part(page, 'refresh-button').hasAttribute('disabled')).toBe(true);
    });
  });

  describe('button', () => {
    it('the refresh button asks the same way, for the keyboard', async () => {
      const page = await mount();
      const refresh = vi.fn();
      page.root!.addEventListener('emptyTortillaPullToRefreshRefresh', refresh);
      part(page, 'refresh-button').click();
      await page.waitForChanges();
      expect(refresh).toHaveBeenCalledTimes(1);
      expect(root(page).getAttribute('data-state')).toBe('refreshing');
      expect(part(page, 'refresh-button').getAttribute('aria-busy')).toBe('true');
    });

    it('starts refreshing when mounted with the attribute', async () => {
      const page = await mount('refreshing');
      expect(root(page).getAttribute('data-state')).toBe('refreshing');
    });
  });

  describe('touch-action', () => {
    it('restricts panning at the top, and only while a pull can start', async () => {
      const page = await mount();
      expect(part(page, 'content').style.touchAction).not.toBe('');
      page.root!.setAttribute('refreshing', '');
      await page.waitForChanges();
      // A pull cannot start while refreshing, so the list scrolls natively.
      expect(part(page, 'content').style.touchAction).toBe('');
      page.root!.removeAttribute('refreshing');
      page.root!.setAttribute('disabled', '');
      await page.waitForChanges();
      expect(part(page, 'content').style.touchAction).toBe('');
    });

    it('holds back only the pull-down where the engine has pan-down, else every pan', async () => {
      const page = await mount();
      // mock-doc's `CSS` is a getter answering `supports` with true; an own property on the
      // page's window shadows it, for an engine without `pan-down`.
      const supports = vi.fn(() => true);
      Object.defineProperty(page.win, 'CSS', { value: { supports }, configurable: true });
      const rerender = async () => {
        page.root!.setAttribute('refreshing', '');
        await page.waitForChanges();
        page.root!.removeAttribute('refreshing');
        await page.waitForChanges();
      };
      try {
        await rerender();
        expect(part(page, 'content').style.touchAction).toBe('pan-x pan-down pinch-zoom');
        expect(supports).toHaveBeenCalledWith('touch-action', 'pan-x pan-down pinch-zoom');
        supports.mockReturnValue(false);
        await rerender();
        expect(part(page, 'content').style.touchAction).toBe('none');
      } finally {
        delete (page.win as { CSS?: unknown }).CSS;
      }
    });
  });

  describe('accessibility', () => {
    it('passes axe', async () => {
      const page = await mount();
      expect((await axe(page.root as HTMLElement)).violations).toEqual([]);
    });
  });
});
