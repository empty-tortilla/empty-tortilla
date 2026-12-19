import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaToolbar } from './toolbar';

const make = (
  attrs = 'label="Formatting"',
  children = '<button id="b">Bold</button><button id="i">Italic</button><button id="u" disabled>Underline</button><button id="l">Link</button>',
) =>
  newSpecPage({
    components: [EmptyTortillaToolbar],
    html: `<empty-tortilla-toolbar ${attrs}>${children}</empty-tortilla-toolbar>`,
  });

const root = (page: any) =>
  page.root!.querySelector('[data-empty-tortilla-component-name="toolbar"]')!;
const btn = (page: any, id: string) => page.root!.querySelector(`#${id}`) as HTMLElement;
const press = (el: Element, key: string) => {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  el.dispatchEvent(e);
  return e;
};

describe('empty-tortilla-toolbar', () => {
  describe('rendering', () => {
    it('is a labelled role="toolbar"', async () => {
      const page = await make();
      expect(root(page).getAttribute('role')).toBe('toolbar');
      expect(root(page).getAttribute('aria-label')).toBe('Formatting');
      expect(root(page).hasAttribute('aria-orientation')).toBe(false);
    });

    it('can be named by another element instead', async () => {
      const page = await make('aria-labelledby="h"');
      expect(root(page).getAttribute('aria-labelledby')).toBe('h');
      expect(root(page).hasAttribute('aria-label')).toBe(false);
    });

    it('moves a host aria-label onto the toolbar and off the host', async () => {
      const page = await make('aria-label="Text tools"');
      expect(root(page).getAttribute('aria-label')).toBe('Text tools');
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
    });

    it('prefers ariaLabel over the older label', async () => {
      const page = await make('label="Old" aria-label="New"');
      expect(root(page).getAttribute('aria-label')).toBe('New');
    });

    it('publishes a vertical orientation', async () => {
      const page = await make('label="Tools" orientation="vertical"');
      expect(root(page).getAttribute('aria-orientation')).toBe('vertical');
      expect(root(page).getAttribute('data-orientation')).toBe('vertical');
    });
  });

  describe('one Tab stop', () => {
    it('gives the first control tabindex 0 and the rest -1', async () => {
      const page = await make();
      expect(btn(page, 'b').getAttribute('tabindex')).toBe('0');
      expect(btn(page, 'i').getAttribute('tabindex')).toBe('-1');
      expect(btn(page, 'l').getAttribute('tabindex')).toBe('-1');
    });

    it('moves the Tab stop to the control that was focused last', async () => {
      const page = await make();
      btn(page, 'i').dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await page.waitForChanges();
      expect(btn(page, 'i').getAttribute('tabindex')).toBe('0');
      expect(btn(page, 'b').getAttribute('tabindex')).toBe('-1');
    });
  });

  describe('keyboard', () => {
    it('ArrowRight moves to the next enabled control, skipping a disabled one, and wraps', async () => {
      const page = await make();
      const focused: string[] = [];
      for (const id of ['b', 'i', 'u', 'l']) btn(page, id).focus = () => focused.push(id);
      const e = press(btn(page, 'i'), 'ArrowRight');
      expect(e.defaultPrevented).toBe(true);
      expect(focused).toEqual(['l']);
      press(btn(page, 'l'), 'ArrowRight');
      expect(focused).toEqual(['l', 'b']);
    });

    it('keeps an aria-disabled control reachable with the arrows (APG)', async () => {
      const page = await make(
        'aria-label="Formatting"',
        '<button id="b">Bold</button><button id="p" aria-disabled="true">Publish</button><button id="i">Italic</button>',
      );
      const focused: string[] = [];
      for (const id of ['b', 'p', 'i']) btn(page, id).focus = () => focused.push(id);
      press(btn(page, 'b'), 'ArrowRight');
      press(btn(page, 'p'), 'ArrowRight');
      expect(focused).toEqual(['p', 'i']);
      btn(page, 'p').dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await page.waitForChanges();
      expect(btn(page, 'p').getAttribute('tabindex')).toBe('0');
    });

    it('Home and End go to the edges', async () => {
      const page = await make();
      const focused: string[] = [];
      for (const id of ['b', 'i', 'u', 'l']) btn(page, id).focus = () => focused.push(id);
      press(btn(page, 'i'), 'End');
      press(btn(page, 'i'), 'Home');
      expect(focused).toEqual(['l', 'b']);
    });

    it('uses the block arrows when vertical', async () => {
      const page = await make('label="Tools" orientation="vertical"');
      const focused: string[] = [];
      for (const id of ['b', 'i', 'u', 'l']) btn(page, id).focus = () => focused.push(id);
      press(btn(page, 'b'), 'ArrowRight');
      expect(focused).toEqual([]);
      press(btn(page, 'b'), 'ArrowDown');
      expect(focused).toEqual(['i']);
    });

    it('leaves the arrows to a text control inside it', async () => {
      const page = await make(
        'label="Search"',
        '<input id="q" type="text" /><button id="go">Go</button>',
      );
      const e = press(btn(page, 'q'), 'ArrowRight');
      expect(e.defaultPrevented).toBe(false);
    });
  });

  describe('modified keys', () => {
    it('Alt/Ctrl/Meta + arrows and Home are left to the browser', async () => {
      const page = await make();
      for (const init of [
        { key: 'ArrowRight', altKey: true },
        { key: 'ArrowLeft', ctrlKey: true },
        { key: 'Home', metaKey: true },
      ]) {
        const e = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
        btn(page, 'i').dispatchEvent(e);
        expect(e.defaultPrevented).toBe(false);
      }
      expect(press(btn(page, 'i'), 'ArrowRight').defaultPrevented).toBe(true);
    });
  });

  describe('nested controls, sliders and popups', () => {
    const MEDIA =
      '<div class="row"><button id="p">Play</button></div>' +
      '<div class="row"><input id="r" type="range" aria-label="Seek" /></div>' +
      '<div class="row"><button id="m">Mute</button><input id="c" type="checkbox" aria-label="Loop" /></div>' +
      '<div role="menu"><div role="menuitem" id="mi" tabindex="0">1× speed</div></div>';

    it('finds controls at any depth and never makes a popup item a stop', async () => {
      const page = await make('label="Media"', MEDIA);
      expect(btn(page, 'p').getAttribute('tabindex')).toBe('0');
      expect(btn(page, 'r').getAttribute('tabindex')).toBe('-1');
      expect(btn(page, 'm').getAttribute('tabindex')).toBe('-1');
      expect(btn(page, 'c').getAttribute('tabindex')).toBe('-1');
      // The menu keeps its own roving tabindex.
      expect(btn(page, 'mi').getAttribute('tabindex')).toBe('0');
      const e = press(btn(page, 'mi'), 'ArrowRight');
      expect(e.defaultPrevented).toBe(false);
    });

    it('moves past a slider with the axis arrows and Home/End, and leaves it the other arrows', async () => {
      const page = await make('label="Media"', MEDIA);
      const focused: string[] = [];
      for (const id of ['p', 'r', 'm', 'c']) btn(page, id).focus = () => focused.push(id);
      const right = press(btn(page, 'r'), 'ArrowRight');
      expect(right.defaultPrevented).toBe(true);
      press(btn(page, 'r'), 'ArrowLeft');
      press(btn(page, 'r'), 'End');
      press(btn(page, 'r'), 'Home');
      expect(focused).toEqual(['m', 'p', 'c', 'p']);
      // Up/Down and the Page keys stay with the slider for its value.
      for (const key of ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown']) {
        expect(press(btn(page, 'r'), key).defaultPrevented).toBe(false);
      }
      expect(focused).toEqual(['m', 'p', 'c', 'p']);
    });

    // That the toolbar claims a navigation key before the slider's own handler runs (the
    // capture phase) is a real-browser ordering; `toolbar.e2e.ts` checks the value stays put.

    it('walks through a checkbox with the arrows', async () => {
      const page = await make('label="Media"', MEDIA);
      const focused: string[] = [];
      for (const id of ['p', 'r', 'm', 'c']) btn(page, id).focus = () => focused.push(id);
      expect(press(btn(page, 'c'), 'ArrowRight').defaultPrevented).toBe(true);
      expect(focused).toEqual(['p']);
    });
  });

  describe('accessibility', () => {
    it('passes axe', async () => {
      const page = await make();
      expect((await axe(page.root as HTMLElement)).violations).toEqual([]);
    });
  });
});
