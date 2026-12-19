import { newSpecPage, type SpecPage } from '@stencil/core/testing';
import { vi } from 'vitest';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaReorder } from './reorder';
import { EmptyTortillaReorderItem } from './reorder-item';

const COMPONENTS = [EmptyTortillaReorder, EmptyTortillaReorderItem];

const THREE = `
  <empty-tortilla-reorder-item value="a" label="Apples"></empty-tortilla-reorder-item>
  <empty-tortilla-reorder-item value="b" label="Bananas"></empty-tortilla-reorder-item>
  <empty-tortilla-reorder-item value="c" label="Cherries"></empty-tortilla-reorder-item>
`;

const make = (attrs = '', items = THREE) =>
  newSpecPage({
    components: COMPONENTS,
    html: `<empty-tortilla-reorder ${attrs}>${items}</empty-tortilla-reorder>`,
  });

const order = (page: SpecPage) =>
  Array.from(page.root!.querySelectorAll('empty-tortilla-reorder-item')).map((el: any) => el.value);
const handle = (page: SpecPage, value: string) =>
  Array.from(
    page.root!.querySelectorAll<HTMLElement & { value: string }>('empty-tortilla-reorder-item'),
  )
    .find((el) => el.value === value)!
    .querySelector('[data-part="handle"]') as HTMLButtonElement;
const status = (page: SpecPage) => page.root!.querySelector('[data-part="status"]')!;
const press = (el: Element, key: string) => {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  el.dispatchEvent(e);
  return e;
};

describe('empty-tortilla-reorder', () => {
  describe('rendering', () => {
    it('renders a labelled list of listitems, each with a handle', async () => {
      const page = await make('aria-label="Fruit"');
      const list = page.root!.querySelector('[data-part="list"]')!;
      expect(list.getAttribute('role')).toBe('list');
      expect(list.getAttribute('aria-label')).toBe('Fruit');
      expect(page.root!.querySelectorAll('[role="listitem"]').length).toBe(3);
      expect(page.root!.querySelectorAll('[data-part="handle"]').length).toBe(3);
    });

    it('names each handle after its item, through the template', async () => {
      const page = await make('handle-label="Déplacer {item}"');
      expect(handle(page, 'b').getAttribute('aria-label')).toBe('Déplacer Bananas');
    });

    it('describes each handle by the arrow keys of its axis, in a hidden description', async () => {
      const page = await make();
      const describedby = handle(page, 'b').getAttribute('aria-describedby')!;
      const hint = page.root!.querySelector(`[id="${describedby}"]`)!;
      expect(hint.getAttribute('data-part')).toBe('handle-hint');
      expect(hint.hasAttribute('hidden')).toBe(true);
      expect(hint.textContent).toBe('Use the up and down arrow keys to move it');
      // Each item its own description, so an item moved to another list keeps a valid one.
      expect(handle(page, 'a').getAttribute('aria-describedby')).not.toBe(describedby);

      const across = await make('orientation="horizontal"');
      const id = handle(across, 'a').getAttribute('aria-describedby')!;
      expect(across.root!.querySelector(`[id="${id}"]`)!.textContent).toBe(
        'Use the left and right arrow keys to move it',
      );
    });

    it('takes handleHint as the description; an empty one turns it off', async () => {
      const page = await make('handle-hint="Flèches haut et bas pour déplacer"');
      const id = handle(page, 'a').getAttribute('aria-describedby')!;
      expect(page.root!.querySelector(`[id="${id}"]`)!.textContent).toBe(
        'Flèches haut et bas pour déplacer',
      );
      (page.root as HTMLElement & { handleHint: string }).handleHint = '';
      await page.waitForChanges();
      expect(handle(page, 'a').hasAttribute('aria-describedby')).toBe(false);
      expect(page.root!.querySelector('[data-part="handle-hint"]')).toBeNull();
    });

    it('renders the label as the item content', async () => {
      const page = await make();
      expect(page.root!.querySelector('[data-part="content"]')!.textContent).toBe('Apples');
    });

    it('publishes the orientation for styling', async () => {
      const page = await make('orientation="horizontal"');
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="reorder"]')!
          .getAttribute('data-orientation'),
      ).toBe('horizontal');
    });

    it('keeps the live region mounted, empty, from the start', async () => {
      const page = await make();
      expect(status(page).textContent).toBe('');
      expect(status(page).getAttribute('role')).toBe('status');
    });
  });

  describe('keyboard', () => {
    it('ArrowDown moves the item one place later and announces it', async () => {
      const page = await make();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaReorderChange', spy);
      const e = press(handle(page, 'a'), 'ArrowDown');
      await page.waitForChanges();
      expect(e.defaultPrevented).toBe(true);
      expect(order(page)).toEqual(['b', 'a', 'c']);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toEqual({
        order: ['b', 'a', 'c'],
        value: 'a',
        from: 0,
        to: 1,
      });
      expect(status(page).textContent).toBe('Apples moved to position 2 of 3');
    });

    it('ArrowUp moves the item one place earlier', async () => {
      const page = await make();
      press(handle(page, 'c'), 'ArrowUp');
      await page.waitForChanges();
      expect(order(page)).toEqual(['a', 'c', 'b']);
    });

    it('Home and End move the item to either end', async () => {
      const page = await make();
      press(handle(page, 'c'), 'Home');
      await page.waitForChanges();
      expect(order(page)).toEqual(['c', 'a', 'b']);
      press(handle(page, 'c'), 'End');
      await page.waitForChanges();
      expect(order(page)).toEqual(['a', 'b', 'c']);
    });

    it('is a no-op at the edge: nothing fires, nothing is announced', async () => {
      const page = await make();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaReorderChange', spy);
      press(handle(page, 'a'), 'ArrowUp');
      await page.waitForChanges();
      expect(order(page)).toEqual(['a', 'b', 'c']);
      expect(spy).not.toHaveBeenCalled();
      expect(status(page).textContent).toBe('');
    });

    it('uses the inline arrows when horizontal, and ignores the block ones', async () => {
      const page = await make('orientation="horizontal"');
      press(handle(page, 'a'), 'ArrowDown');
      await page.waitForChanges();
      expect(order(page)).toEqual(['a', 'b', 'c']);
      press(handle(page, 'a'), 'ArrowRight');
      await page.waitForChanges();
      expect(order(page)).toEqual(['b', 'a', 'c']);
    });

    it('substitutes the announcement template rather than concatenating', async () => {
      const page = await make('moved-label="{item} : position {position}/{total}"');
      press(handle(page, 'a'), 'ArrowDown');
      await page.waitForChanges();
      expect(status(page).textContent).toBe('Apples : position 2/3');
    });
  });

  describe('modified keys', () => {
    it('Alt/Meta + arrows (and Ctrl outside a group) neither move the item nor prevent the default', async () => {
      const page = await make();
      for (const init of [
        { key: 'ArrowUp', altKey: true },
        { key: 'ArrowDown', metaKey: true },
        { key: 'ArrowDown', ctrlKey: true },
        { key: 'End', altKey: true },
      ]) {
        const e = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
        handle(page, 'b').dispatchEvent(e);
        expect(e.defaultPrevented).toBe(false);
      }
      await page.waitForChanges();
      expect(order(page)).toEqual(['a', 'b', 'c']);
    });
  });

  describe('manual', () => {
    it('reports the move without touching the DOM', async () => {
      const page = await make('manual');
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaReorderChange', spy);
      press(handle(page, 'a'), 'ArrowDown');
      await page.waitForChanges();
      expect(order(page)).toEqual(['a', 'b', 'c']);
      expect(spy.mock.calls[0][0].detail.order).toEqual(['b', 'a', 'c']);
    });
  });

  describe('move()', () => {
    it('moves an item to an index, clamped, and resolves with the order', async () => {
      const page = await make();
      const result = await page.rootInstance.move('a', 99);
      await page.waitForChanges();
      expect(result).toEqual(['b', 'c', 'a']);
      expect(order(page)).toEqual(['b', 'c', 'a']);
    });
  });

  describe('disabled', () => {
    it('disables every handle when the list is disabled', async () => {
      const page = await make('disabled');
      expect(handle(page, 'a').hasAttribute('disabled')).toBe(true);
      expect(handle(page, 'c').hasAttribute('disabled')).toBe(true);
      press(handle(page, 'a'), 'ArrowDown');
      await page.waitForChanges();
      expect(order(page)).toEqual(['a', 'b', 'c']);
    });

    it('a disabled item keeps its place and its handle is disabled', async () => {
      const page = await make(
        '',
        `<empty-tortilla-reorder-item value="a" label="A"></empty-tortilla-reorder-item>
         <empty-tortilla-reorder-item value="b" label="B" disabled></empty-tortilla-reorder-item>`,
      );
      expect(handle(page, 'b').hasAttribute('disabled')).toBe(true);
      expect(
        page
          .root!.querySelectorAll('[data-empty-tortilla-component-name="reorder-item"]')[1]
          .getAttribute('data-state'),
      ).toBe('disabled');
      press(handle(page, 'b'), 'ArrowUp');
      await page.waitForChanges();
      expect(order(page)).toEqual(['a', 'b']);
    });
  });

  describe('accessibility', () => {
    it('passes axe', async () => {
      const page = await make('aria-label="Fruit"');
      const results = await axe(page.root as HTMLElement);
      expect(results.violations).toEqual([]);
    });
  });

  describe('locale', () => {
    it('formats the announced position and total for the locale', async () => {
      const page = await make('locale="ar-EG"');
      press(handle(page, 'a'), 'ArrowDown');
      await page.waitForChanges();
      expect(status(page).textContent).toBe('Apples moved to position ٢ of ٣');
    });
  });

  describe('between lists (group)', () => {
    const TWO = (attrs = '', secondAttrs = '') => `
      <div>
        <empty-tortilla-reorder group="g" aria-label="Todo" ${attrs}>
          <empty-tortilla-reorder-item value="a" label="Apples"></empty-tortilla-reorder-item>
          <empty-tortilla-reorder-item value="b" label="Bananas"></empty-tortilla-reorder-item>
        </empty-tortilla-reorder>
        <empty-tortilla-reorder group="g" aria-label="Done" ${secondAttrs}>
          <empty-tortilla-reorder-item value="c" label="Cherries"></empty-tortilla-reorder-item>
        </empty-tortilla-reorder>
      </div>`;
    const makeTwo = (attrs = '', secondAttrs = '') =>
      newSpecPage({ components: COMPONENTS, html: TWO(attrs, secondAttrs) });
    const lists = (page: any) =>
      Array.from(page.body.querySelectorAll('empty-tortilla-reorder')) as any[];
    const orderOf = (list: any) =>
      Array.from(list.querySelectorAll('empty-tortilla-reorder-item')).map((el: any) => el.value);
    const handleIn = (list: any, value: string) =>
      list.querySelector(
        `empty-tortilla-reorder-item[value="${value}"] [data-part="handle"]`,
      ) as HTMLElement;
    // `adopt` is a @Method on the peer: its proxy resolves a tick after the keydown.
    const settle = async (page: any) => {
      await new Promise((r) => setTimeout(r, 0));
      await page.waitForChanges();
    };
    const ctrl = (el: Element, key: string) => {
      const e = new KeyboardEvent('keydown', {
        key,
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      });
      el.dispatchEvent(e);
      return e;
    };

    it('Ctrl + the across-axis arrow sends the item to the next list at the same index; both lists emit', async () => {
      const page = await makeTwo();
      const [todo, done] = lists(page);
      const fromTodo = vi.fn();
      const intoDone = vi.fn();
      todo.addEventListener('emptyTortillaReorderChange', fromTodo);
      done.addEventListener('emptyTortillaReorderChange', intoDone);
      const e = ctrl(handleIn(todo, 'b'), 'ArrowRight');
      await page.waitForChanges();
      expect(e.defaultPrevented).toBe(true);
      expect(orderOf(todo)).toEqual(['a']);
      expect(orderOf(done)).toEqual(['c', 'b']);
      expect(fromTodo.mock.calls.at(-1)![0].detail).toEqual({
        order: ['a'],
        value: 'b',
        from: 1,
        to: 1,
        fromList: 'Todo',
        toList: 'Done',
      });
      expect(intoDone.mock.calls.at(-1)![0].detail).toMatchObject({
        order: ['c', 'b'],
        value: 'b',
        to: 1,
        fromList: 'Todo',
        toList: 'Done',
      });
      await settle(page);
      expect(done.querySelector('[data-part="status"]')!.textContent).toBe(
        'Bananas moved to Done, position 2 of 2',
      );
      // And back, at the same index (clamped).
      ctrl(handleIn(done, 'b'), 'ArrowLeft');
      await page.waitForChanges();
      expect(orderOf(todo)).toEqual(['a', 'b']);
      expect(orderOf(done)).toEqual(['c']);
    });

    it('a horizontal list crosses with Ctrl + Up/Down; no group, no crossing; manual leaves the DOM', async () => {
      const page = await makeTwo('orientation="horizontal"', 'orientation="horizontal"');
      const [todo, done] = lists(page);
      ctrl(handleIn(todo, 'a'), 'ArrowDown');
      await page.waitForChanges();
      expect(orderOf(done)).toEqual(['a', 'c']);
      const solo = await make('aria-label="Solo"');
      ctrl(handle(solo, 'a'), 'ArrowRight');
      await solo.waitForChanges();
      expect(order(solo)).toEqual(['a', 'b', 'c']);
      const manual = await makeTwo('', 'manual');
      const [t2, d2] = lists(manual);
      const intoDone = vi.fn();
      d2.addEventListener('emptyTortillaReorderChange', intoDone);
      ctrl(handleIn(t2, 'a'), 'ArrowRight');
      await manual.waitForChanges();
      expect(orderOf(d2)).toEqual(['c']);
      expect(intoDone).toHaveBeenCalledTimes(1);
      expect(intoDone.mock.calls[0][0].detail.value).toBe('a');
    });

    it('a pointer drag targets the list under the pointer, even after wandering inside its own list', async () => {
      const page = await makeTwo();
      const [todo, done] = lists(page);
      // Two 160 px columns side by side, 40 px apart, items 40 px tall from y = 8.
      const rect = (x: number, y: number, w: number, h: number) =>
        ({ left: x, top: y, right: x + w, bottom: y + h, width: w, height: h }) as DOMRect;
      const column = (list: any, x: number) => {
        (list.querySelector('[data-part="list"]') as any).getBoundingClientRect = () =>
          rect(x, 0, 160, 200);
        list.querySelectorAll('empty-tortilla-reorder-item').forEach((it: any, i: number) => {
          it.getBoundingClientRect = () => rect(x + 8, 8 + i * 40, 144, 40);
        });
      };
      column(todo, 0);
      column(done, 200);
      const grip = handleIn(todo, 'a');
      const pointer = (type: string, x: number, y: number) => {
        const e = new Event(type, { bubbles: true, cancelable: true });
        Object.defineProperties(e, {
          button: { value: 0 },
          pointerId: { value: 1 },
          clientX: { value: x },
          clientY: { value: y },
        });
        grip.dispatchEvent(e);
      };
      const intoDone = vi.fn();
      done.addEventListener('emptyTortillaReorderChange', intoDone);
      pointer('pointerdown', 20, 20);
      // Wandering inside Todo: Bananas becomes the drop target there.
      pointer('pointermove', 20, 60);
      await page.waitForChanges();
      const stateOf = (list: any, value: string) =>
        list
          .querySelector(`empty-tortilla-reorder-item[value="${value}"] [data-state]`)
          .getAttribute('data-state');
      expect(stateOf(todo, 'b')).toBe('drag-over');
      expect(done.hasAttribute('data-drag-over')).toBe(false);
      // Into Done, at the same height as Bananas: Done is the target now, Todo's indicator is gone.
      pointer('pointermove', 260, 60);
      await page.waitForChanges();
      expect(done.getAttribute('data-drag-over')).toBe('true');
      expect(stateOf(todo, 'b')).toBe('default');
      // Below Cherries, on Done's empty space: appended on release.
      pointer('pointermove', 260, 150);
      pointer('pointerup', 260, 150);
      await settle(page);
      expect(orderOf(todo)).toEqual(['b']);
      expect(orderOf(done)).toEqual(['c', 'a']);
      expect(done.hasAttribute('data-drag-over')).toBe(false);
      expect(intoDone.mock.calls.at(-1)![0].detail).toMatchObject({
        value: 'a',
        to: 1,
        fromList: 'Todo',
        toList: 'Done',
      });
    });

    it('formats the announced position for the locale', async () => {
      const page = await makeTwo('', 'locale="ar-EG"');
      const [todo, done] = lists(page);
      ctrl(handleIn(todo, 'a'), 'ArrowRight');
      await settle(page);
      expect(done.querySelector('[data-part="status"]')!.textContent).toBe(
        'Apples moved to Done, position ١ of ٢',
      );
    });
  });

  describe('moveButtons', () => {
    const moveBtn = (page: SpecPage, value: string, action: string) =>
      Array.from(
        page.root!.querySelectorAll<HTMLElement & { value: string }>('empty-tortilla-reorder-item'),
      )
        .find((el) => el.value === value)!
        .querySelector(`[data-part="move-button"][data-action="${action}"]`) as HTMLButtonElement;

    it('renders no move buttons by default', async () => {
      const page = await make();
      expect(page.root!.querySelectorAll('[data-part="move-button"]').length).toBe(0);
    });

    it('renders four named buttons per item, disabled where the item cannot go', async () => {
      const page = await make('move-buttons');
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('[data-part="move-button"]').length).toBe(12);
      expect(moveBtn(page, 'b', 'previous').getAttribute('aria-label')).toBe('Move Bananas up');
      expect(moveBtn(page, 'b', 'next').getAttribute('aria-label')).toBe('Move Bananas down');
      expect(moveBtn(page, 'b', 'first').getAttribute('aria-label')).toBe('Move Bananas to top');
      expect(moveBtn(page, 'b', 'last').getAttribute('aria-label')).toBe('Move Bananas to bottom');
      expect(moveBtn(page, 'a', 'previous').hasAttribute('disabled')).toBe(true);
      expect(moveBtn(page, 'a', 'first').hasAttribute('disabled')).toBe(true);
      expect(moveBtn(page, 'a', 'next').hasAttribute('disabled')).toBe(false);
      expect(moveBtn(page, 'c', 'last').hasAttribute('disabled')).toBe(true);
    });

    it('clicking moves the item, announces it and emits, then updates which buttons are disabled', async () => {
      const page = await make('move-buttons');
      await page.waitForChanges();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaReorderChange', (e: any) => spy(e.detail));
      moveBtn(page, 'a', 'last').click();
      await page.waitForChanges();
      expect(order(page)).toEqual(['b', 'c', 'a']);
      expect(spy).toHaveBeenCalledWith(expect.objectContaining({ value: 'a', from: 0, to: 2 }));
      expect(status(page).textContent).toBe('Apples moved to position 3 of 3');
      expect(moveBtn(page, 'a', 'next').hasAttribute('disabled')).toBe(true);
      expect(moveBtn(page, 'a', 'previous').hasAttribute('disabled')).toBe(false);
      expect(moveBtn(page, 'b', 'previous').hasAttribute('disabled')).toBe(true);
      moveBtn(page, 'a', 'previous').click();
      await page.waitForChanges();
      expect(order(page)).toEqual(['b', 'a', 'c']);
    });

    it('uses direction-neutral default labels on a horizontal list, and templates override them', async () => {
      const page = await make(
        'move-buttons orientation="horizontal" move-next-label="Shift {item} right"',
      );
      await page.waitForChanges();
      expect(moveBtn(page, 'b', 'previous').getAttribute('aria-label')).toBe('Move Bananas back');
      expect(moveBtn(page, 'b', 'next').getAttribute('aria-label')).toBe('Shift Bananas right');
      expect(moveBtn(page, 'b', 'first').getAttribute('aria-label')).toBe('Move Bananas to start');
      expect(moveBtn(page, 'b', 'last').getAttribute('aria-label')).toBe('Move Bananas to end');
    });

    it('a disabled list or item disables its move buttons and ignores clicks', async () => {
      const page = await make('move-buttons disabled');
      await page.waitForChanges();
      expect(moveBtn(page, 'b', 'next').hasAttribute('disabled')).toBe(true);
      moveBtn(page, 'b', 'next').dispatchEvent(new Event('click', { bubbles: true }));
      await page.waitForChanges();
      expect(order(page)).toEqual(['a', 'b', 'c']);
    });

    it('in manual mode a click reports the move without moving the element', async () => {
      const page = await make('move-buttons manual');
      await page.waitForChanges();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaReorderChange', (e: any) => spy(e.detail));
      moveBtn(page, 'a', 'next').click();
      await page.waitForChanges();
      expect(order(page)).toEqual(['a', 'b', 'c']);
      expect(spy).toHaveBeenCalledWith(expect.objectContaining({ order: ['b', 'a', 'c'] }));
    });

    it('passes axe with move buttons', async () => {
      const page = await make('move-buttons aria-label="Fruit"');
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
