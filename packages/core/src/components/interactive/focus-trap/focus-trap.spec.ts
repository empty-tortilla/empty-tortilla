import { vi } from 'vitest';
import { newSpecPage, SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaFocusTrap } from './focus-trap';

const CONTENT = `<button id="a" type="button">A</button><input id="b" aria-label="B" /><button id="c" type="button">C</button>`;

async function mount(attrs = ''): Promise<SpecPage> {
  return newSpecPage({
    components: [EmptyTortillaFocusTrap],
    html: `<button id="before" type="button">Before</button><empty-tortilla-focus-trap ${attrs}>${CONTENT}</empty-tortilla-focus-trap>`,
  });
}

const outer = (page: SpecPage) =>
  page.body.querySelector<HTMLElement>('[data-empty-tortilla-component-name="focus-trap"]')!;
const host = (page: SpecPage) => page.body.querySelector('empty-tortilla-focus-trap')!;

describe('empty-tortilla-focus-trap', () => {
  it('renders its children inside an inactive wrapper by default', async () => {
    const page = await mount();
    expect(outer(page).getAttribute('data-state')).toBe('inactive');
    expect(outer(page).hasAttribute('tabindex')).toBe(false);
    expect(outer(page).querySelectorAll('button, input')).toHaveLength(3);
  });

  it('active installs the trap and makes the wrapper focusable', async () => {
    const page = await mount('active');
    expect(outer(page).getAttribute('data-state')).toBe('active');
    expect(outer(page).getAttribute('tabindex')).toBe('-1');
    expect((page.rootInstance as any).trap.active).toBe(true);
  });

  it('activating and deactivating through the prop installs and removes the trap', async () => {
    const page = await mount();
    const el = host(page) as any;
    expect(el.active).toBe(false);
    el.active = true;
    await page.waitForChanges();
    expect((page.rootInstance as any).trap.active).toBe(true);
    el.active = false;
    await page.waitForChanges();
    expect((page.rootInstance as any).trap.active).toBe(false);
    expect(outer(page).getAttribute('data-state')).toBe('inactive');
  });

  it('does not lock body scroll unless asked', async () => {
    const page = await mount('active');
    expect(page.doc.body.style.overflow).toBe('');
    const locked = await newSpecPage({
      components: [EmptyTortillaFocusTrap],
      html: `<empty-tortilla-focus-trap active lock-scroll>${CONTENT}</empty-tortilla-focus-trap>`,
    });
    expect(locked.doc.body.style.overflow).toBe('hidden');
    (locked.body.querySelector('empty-tortilla-focus-trap') as any).active = false;
    await locked.waitForChanges();
    expect(locked.doc.body.style.overflow).toBe('');
  });

  it('returns focus to the previously focused element on deactivation', async () => {
    const page = await mount();
    const before = page.body.querySelector<HTMLElement>('#before')!;
    const focus = vi.fn();
    before.focus = focus;
    Object.defineProperty(page.doc, 'activeElement', { value: before, configurable: true });
    (host(page) as any).active = true;
    await page.waitForChanges();
    (host(page) as any).active = false;
    await page.waitForChanges();
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it('returnFocus=false leaves focus where it is', async () => {
    const page = await mount('return-focus="false"');
    const before = page.body.querySelector<HTMLElement>('#before')!;
    const focus = vi.fn();
    before.focus = focus;
    Object.defineProperty(page.doc, 'activeElement', { value: before, configurable: true });
    (host(page) as any).active = true;
    await page.waitForChanges();
    (host(page) as any).active = false;
    await page.waitForChanges();
    expect(focus).not.toHaveBeenCalled();
  });

  it('closeOnEscape turns the trap off from inside and reports the change', async () => {
    vi.useFakeTimers();
    try {
      const page = await mount('active close-on-escape');
      const spy = vi.fn();
      host(page).addEventListener('emptyTortillaFocusTrapChange', spy);
      page.doc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      vi.runAllTimers();
      await page.waitForChanges();
      expect((host(page) as any).active).toBe(false);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('without closeOnEscape, Escape leaves the trap on', async () => {
    vi.useFakeTimers();
    try {
      const page = await mount('active');
      page.doc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      vi.runAllTimers();
      await page.waitForChanges();
      expect((host(page) as any).active).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('contents: draws no box, traps its parent element, and the parent holds focus', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaFocusTrap],
      html: `<div id="panel" tabindex="-1"><empty-tortilla-focus-trap contents active>${CONTENT}</empty-tortilla-focus-trap></div>`,
    });
    expect((host(page) as HTMLElement).style.display).toBe('contents');
    expect(outer(page).style.display).toBe('contents');
    // Not focusable itself (a display: contents box cannot take focus): the parent holds it.
    expect(outer(page).hasAttribute('tabindex')).toBe(false);
    const instance = page.rootInstance as any;
    expect(instance.trap.active).toBe(true);
    expect(instance.trapRoot()).toBe(page.body.querySelector('#panel'));
    // Off again: the host gets its own box back.
    (host(page) as any).contents = false;
    await page.waitForChanges();
    expect((host(page) as HTMLElement).style.display).toBe('');
    expect(outer(page).style.display).toBe('');
    expect(instance.trapRoot()).toBe(outer(page));
  });

  it('applies the class prop', async () => {
    const page = await mount('outer-class="trap"');
    expect(outer(page).classList.contains('trap')).toBe(true);
  });

  it('passes axe while inactive', async () => {
    const page = await mount();
    expect(await axe(`<main>${page.body.innerHTML}</main>`)).toHaveNoViolations();
  });

  it('passes axe while active', async () => {
    const page = await mount('active');
    expect(await axe(`<main>${page.body.innerHTML}</main>`)).toHaveNoViolations();
  });
});
