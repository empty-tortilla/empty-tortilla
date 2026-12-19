import { vi } from 'vitest';
import { newSpecPage, SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaFloatingPanel } from './floating-panel';
import { EmptyTortillaDialog } from '../dialog/dialog';

async function mount(attrs = '', inner = '<p>Body</p>'): Promise<SpecPage> {
  return newSpecPage({
    components: [EmptyTortillaFloatingPanel, EmptyTortillaDialog],
    html: `<empty-tortilla-floating-panel heading="Inspector" ${attrs}><button slot="trigger">Open</button>${inner}</empty-tortilla-floating-panel>`,
  });
}
const panel = (page: SpecPage) => page.root!.querySelector<HTMLElement>('[data-part="panel"]')!;
/** The panel is shown or hidden by the composed dialog's overlay around it. */
const shown = (page: SpecPage) =>
  !page.root!.querySelector<HTMLElement>('[data-part="overlay"]')!.hasAttribute('hidden');
const part = (page: SpecPage, name: string) =>
  page.root!.querySelector<HTMLElement>(`[data-part="${name}"]`)!;
const key = (el: Element, key: string, init: KeyboardEventInit = {}) =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));

describe('empty-tortilla-floating-panel', () => {
  it('renders a hidden non-modal dialog positioned from x/y/width/height, named by its title', async () => {
    const page = await mount('x="40" y="50" width="300" height="200"');
    const p = panel(page);
    expect(p.getAttribute('role')).toBe('dialog');
    expect(p.hasAttribute('aria-modal')).toBe(false);
    expect(shown(page)).toBe(false);
    expect(p.getAttribute('data-state')).toBe('closed');
    expect(p.style.position).toBe('fixed');
    expect(p.style.left).toBe('40px');
    expect(p.style.top).toBe('50px');
    expect(p.style.width).toBe('300px');
    expect(p.style.height).toBe('200px');
    expect(p.getAttribute('aria-labelledby')).toBe(part(page, 'title').id);
    expect(part(page, 'title').textContent).toBe('Inspector');
    expect(page.root!.querySelectorAll('[data-part="resize-handle"]').length).toBe(8);
    expect(part(page, 'move-handle').getAttribute('aria-label')).toBe('Move panel');
  });

  it('opens from the trigger and by method, closes from the close button and Escape, emitting', async () => {
    const page = await mount();
    const open = vi.fn();
    const close = vi.fn();
    page.root!.addEventListener('emptyTortillaFloatingPanelOpen', open);
    page.root!.addEventListener('emptyTortillaFloatingPanelClose', close);
    page.root!.querySelector<HTMLElement>('[slot="trigger"]')!.click();
    await page.waitForChanges();
    expect(shown(page)).toBe(true);
    expect(panel(page).getAttribute('data-state')).toBe('open');
    expect((page.root as any).open).toBe(true);
    expect(open).toHaveBeenCalledTimes(1);
    part(page, 'close-button').click();
    await page.waitForChanges();
    expect(shown(page)).toBe(false);
    expect(close).toHaveBeenCalledTimes(1);
    await (page.root as any).show();
    await page.waitForChanges();
    key(panel(page), 'Escape');
    // Escape is decided once the key's dispatch has finished (an inner layer takes it first).
    await new Promise((r) => setTimeout(r, 0));
    await page.waitForChanges();
    expect(shown(page)).toBe(false);
    expect(close).toHaveBeenCalledTimes(2);
  });

  it('closeOnEscape=false keeps Escape; an Escape already handled inside is left alone', async () => {
    const page = await mount('default-open close-on-escape="false"');
    key(panel(page), 'Escape');
    await page.waitForChanges();
    expect(shown(page)).toBe(true);
    const open = await mount('default-open');
    const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    e.preventDefault();
    panel(open).dispatchEvent(e);
    await open.waitForChanges();
    expect(shown(open)).toBe(true);
  });

  it('arrow keys on the move handle move the panel, commit and announce; Shift steps by ten', async () => {
    const page = await mount('default-open x="100" y="100" boundary="none" locale="de-DE"');
    const move = vi.fn();
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaFloatingPanelMove', move);
    page.root!.addEventListener('emptyTortillaFloatingPanelChange', change);
    const handle = part(page, 'move-handle');
    key(handle, 'ArrowRight');
    key(handle, 'ArrowDown', { shiftKey: true });
    await page.waitForChanges();
    expect(panel(page).style.left).toBe('110px');
    expect(panel(page).style.top).toBe('200px');
    expect(move).toHaveBeenCalledTimes(2);
    expect(change).toHaveBeenCalledTimes(2);
    expect(change.mock.calls.at(-1)![0].detail).toEqual({
      x: 110,
      y: 200,
      width: 320,
      height: 240,
    });
    expect(part(page, 'status').textContent).toBe('Panel at 110, 200');
  });

  it('arrow keys on the resize handle resize within min and max sizes', async () => {
    const page = await mount(
      'default-open width="200" height="150" min-width="190" max-width="230" boundary="none"',
    );
    const resize = vi.fn();
    page.root!.addEventListener('emptyTortillaFloatingPanelResize', resize);
    const handle = page.root!.querySelector<HTMLElement>(
      '[data-part="resize-handle"][data-edge="se"]',
    )!;
    expect(handle.tagName).toBe('BUTTON');
    key(handle, 'ArrowRight', { shiftKey: true }); // +100 → capped at 230
    key(handle, 'ArrowLeft'); // 220
    key(handle, 'ArrowLeft', { shiftKey: true }); // −100 → floored at 190
    key(handle, 'ArrowUp'); // 140
    await page.waitForChanges();
    expect(panel(page).style.width).toBe('190px');
    expect(panel(page).style.height).toBe('140px');
    expect(resize).toHaveBeenCalledTimes(4);
    expect(part(page, 'status').textContent).toBe('Panel 190 by 140');
  });

  it('moveTo and resizeTo apply the same bounds and emit one change each', async () => {
    const page = await mount('default-open boundary="none" min-height="100"');
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaFloatingPanelChange', change);
    await (page.root as any).moveTo(-20, 30);
    await (page.root as any).resizeTo(400, 50);
    await page.waitForChanges();
    // boundary="none": a negative x is allowed; the height still floors at minHeight.
    expect(panel(page).style.left).toBe('-20px');
    expect(panel(page).style.height).toBe('100px');
    expect(change).toHaveBeenCalledTimes(2);
  });

  it('movable=false and resizable=false drop the handles; hideCloseButton with label names the panel', async () => {
    const page = await mount('movable="false" resizable="false"');
    expect(page.root!.querySelector('[data-part="move-handle"]')).toBeNull();
    expect(page.root!.querySelectorAll('[data-part="resize-handle"]').length).toBe(0);
    const plain = await newSpecPage({
      components: [EmptyTortillaFloatingPanel, EmptyTortillaDialog],
      html: `<empty-tortilla-floating-panel label="Mini player" hide-close-button movable="false"><p>Now playing</p></empty-tortilla-floating-panel>`,
    });
    expect(panel(plain).getAttribute('aria-label')).toBe('Mini player');
    expect(plain.root!.querySelector('[data-part="header"]')).toBeNull();
  });

  it('applies class props, zIndex and strategy', async () => {
    const page = await mount(
      'default-open strategy="absolute" z-index="30" panel-class="p" header-class="h" title-class="t" move-handle-class="m" close-button-class="c" body-class="b" footer-class="f" resize-handle-class="r"',
    );
    expect(panel(page).style.position).toBe('absolute');
    expect(panel(page).style.zIndex).toBe('30');
    expect(panel(page).classList.contains('p')).toBe(true);
    expect(part(page, 'header').classList.contains('h')).toBe(true);
    expect(part(page, 'title').classList.contains('t')).toBe(true);
    expect(part(page, 'move-handle').classList.contains('m')).toBe(true);
    expect(part(page, 'close-button').classList.contains('c')).toBe(true);
    expect(part(page, 'body').classList.contains('b')).toBe(true);
    expect(part(page, 'footer').classList.contains('f')).toBe(true);
    expect(part(page, 'resize-handle').classList.contains('r')).toBe(true);
  });

  it('composes the non-modal dialog: the move handle sits in its header before the title', async () => {
    const page = await mount('default-open');
    const dialog = page.root!.querySelector<HTMLElement & { modal: boolean }>(
      'empty-tortilla-dialog',
    )!;
    expect(dialog.modal).toBe(false);
    expect(page.root!.getAttribute('data-empty-tortilla-component-name')).toBe('floating-panel');
    const header = part(page, 'header');
    const order = Array.from(
      header.querySelectorAll(
        '[data-part="move-handle"], [data-part="title"], [data-part="close-button"]',
      ),
    ).map((el) => el.getAttribute('data-part'));
    expect(order).toEqual(['move-handle', 'title', 'close-button']);
    expect(header.getAttribute('data-movable')).toBe('true');
    expect(header.style.touchAction).toBe('none');
    // The parts lay out in the panel: header, body, the handles, the status, the footer — inside
    // the dialog's composed focus trap and its default-slot wrapper, neither of which draws a box
    // (`contents`).
    expect(panel(page).children).toHaveLength(1);
    const trap = panel(page).children[0];
    expect(trap.tagName.toLowerCase()).toBe('empty-tortilla-focus-trap');
    const partsOf = (el: Element) =>
      Array.from(el.children).map((kid) => kid.getAttribute('data-part'));
    const kids = partsOf(trap);
    expect(kids).toEqual(['header', null, 'footer']);
    // The dialog's wrapper is no part (no bodyClass reaches it), so the panel's own body is the
    // only `[data-part="body"]` and the handles, step controls and status inherit from the panel.
    const wrapper = trap.children[1] as HTMLElement;
    expect(wrapper.style.display).toBe('contents');
    expect(wrapper.getAttribute('class')).toBeNull();
    const inner = partsOf(wrapper);
    expect(inner[0]).toBe('body');
    expect(inner).toContain('resize-handle');
    expect(inner).toContain('status');
    expect(page.root!.querySelectorAll('[data-part="body"]')).toHaveLength(1);
  });

  it('stepControls renders the named group of step buttons, each a translatable prop', async () => {
    const off = await mount('default-open');
    expect(off.root!.querySelector('[data-part="step-controls"]')).toBeNull();
    const page = await mount(
      'default-open step-controls step-controls-label="Bewegen" move-left-label="Links" taller-label="Höher" step-controls-class="g" step-control-class="b"',
    );
    const group = part(page, 'step-controls');
    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('aria-label')).toBe('Bewegen');
    expect(group.classList.contains('g')).toBe(true);
    const buttons = Array.from(group.querySelectorAll<HTMLElement>('[data-part="step-control"]'));
    expect(buttons.map((b) => b.getAttribute('data-action'))).toEqual([
      'move-left',
      'move-up',
      'move-down',
      'move-right',
      'narrower',
      'wider',
      'shorter',
      'taller',
    ]);
    expect(buttons[0].textContent).toBe('Links');
    expect(buttons[7].textContent).toBe('Höher');
    expect(buttons.every((b) => b.tagName === 'BUTTON' && b.classList.contains('b'))).toBe(true);
    const onlyResize = await mount('default-open step-controls movable="false"');
    expect(onlyResize.root!.querySelectorAll('[data-part="step-control"]').length).toBe(4);
    const none = await mount('default-open step-controls movable="false" resizable="false"');
    expect(none.root!.querySelector('[data-part="step-controls"]')).toBeNull();
  });

  it('a step control moves or resizes by keyboardStep (Shift: ten), commits and announces', async () => {
    const page = await mount(
      'default-open step-controls x="100" y="100" width="300" height="200" keyboard-step="5" boundary="none"',
    );
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaFloatingPanelChange', change);
    const btn = (action: string) =>
      page.root!.querySelector<HTMLElement>(`[data-action="${action}"]`)!;
    btn('move-right').click();
    btn('move-down').dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
    await page.waitForChanges();
    expect(panel(page).style.left).toBe('105px');
    expect(panel(page).style.top).toBe('150px');
    expect(part(page, 'status').textContent).toBe('Panel at 105, 150');
    btn('wider').click();
    btn('shorter').click();
    await page.waitForChanges();
    expect(panel(page).style.width).toBe('305px');
    expect(panel(page).style.height).toBe('195px');
    expect(part(page, 'status').textContent).toBe('Panel 305 by 195');
    expect(change).toHaveBeenCalledTimes(4);
  });

  it('passes axe', async () => {
    const page = await mount('default-open');
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });
});
