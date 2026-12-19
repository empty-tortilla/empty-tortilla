import { vi } from 'vitest';
import { newSpecPage, type SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaToggle } from './toggle';

const root = (page: SpecPage) =>
  page.root!.querySelector<HTMLButtonElement>('[data-empty-tortilla-component-name="toggle"]')!;

describe('empty-tortilla-toggle', () => {
  it('renders a pressed button, off by default', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaToggle],
      html: `<empty-tortilla-toggle label="Bold"></empty-tortilla-toggle>`,
    });
    const btn = root(page);
    expect(btn.tagName).toBe('BUTTON');
    expect(btn.getAttribute('type')).toBe('button');
    expect(btn.getAttribute('aria-pressed')).toBe('false');
    expect(btn.hasAttribute('role')).toBe(false);
    expect(btn.getAttribute('data-state')).toBe('off');
    expect(btn.textContent).toBe('Bold');
  });

  it('clicking flips pressed and emits emptyTortillaToggleChange', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaToggle],
      html: `<empty-tortilla-toggle label="Bold"></empty-tortilla-toggle>`,
    });
    const spy = vi.fn();
    page.root!.addEventListener('emptyTortillaToggleChange', (e: Event) =>
      spy((e as CustomEvent).detail),
    );
    root(page).click();
    await page.waitForChanges();
    expect(root(page).getAttribute('aria-pressed')).toBe('true');
    expect(root(page).getAttribute('data-state')).toBe('on');
    expect(page.root!.hasAttribute('pressed')).toBe(true);
    expect(spy).toHaveBeenCalledWith(true);
  });

  it('defaultPressed seeds the state', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaToggle],
      html: `<empty-tortilla-toggle label="Bold" default-pressed></empty-tortilla-toggle>`,
    });
    expect(root(page).getAttribute('aria-pressed')).toBe('true');
  });

  it('a prevented Change puts the toggle back', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaToggle],
      html: `<empty-tortilla-toggle label="Bold"></empty-tortilla-toggle>`,
    });
    page.root!.addEventListener('emptyTortillaToggleChange', (e: Event) => e.preventDefault());
    root(page).click();
    await page.waitForChanges();
    expect((page.root as any).pressed).toBe(false);
    expect(root(page).getAttribute('aria-pressed')).toBe('false');
  });

  it('fires nothing at load or for a write from script', async () => {
    const spy = vi.fn();
    const page = await newSpecPage({ components: [EmptyTortillaToggle], html: '' });
    page.doc.addEventListener('emptyTortillaToggleChange', spy);
    page.body.innerHTML =
      '<empty-tortilla-toggle label="Bold" default-pressed></empty-tortilla-toggle>';
    await page.waitForChanges();
    const host = page.body.querySelector('empty-tortilla-toggle') as any;
    expect(host.pressed).toBe(true);
    host.pressed = false;
    await page.waitForChanges();
    expect(host.querySelector('button').getAttribute('aria-pressed')).toBe('false');
    expect(spy).not.toHaveBeenCalled();
  });

  it('an explicit pressed wins over defaultPressed', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaToggle],
      html: `<empty-tortilla-toggle label="Bold" default-pressed pressed="false"></empty-tortilla-toggle>`,
    });
    expect(root(page).getAttribute('aria-pressed')).toBe('false');
  });

  it('moves a host aria-label and aria-labelledby onto the button', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaToggle],
      html: `<empty-tortilla-toggle aria-label="Bold" aria-labelledby="x"></empty-tortilla-toggle>`,
    });
    expect(page.root!.hasAttribute('aria-label')).toBe(false);
    expect(page.root!.hasAttribute('aria-labelledby')).toBe(false);
    expect(root(page).getAttribute('aria-label')).toBe('Bold');
    expect(root(page).getAttribute('aria-labelledby')).toBe('x');
  });

  it('manual: activating only requests; pressed stays until set from outside', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaToggle],
      html: `<empty-tortilla-toggle label="Bold" manual></empty-tortilla-toggle>`,
    });
    const spy = vi.fn();
    page.root!.addEventListener('emptyTortillaToggleChange', (e: Event) =>
      spy((e as CustomEvent).detail),
    );
    root(page).click();
    await page.waitForChanges();
    expect(spy).toHaveBeenCalledWith(true);
    expect(root(page).getAttribute('aria-pressed')).toBe('false');
    (page.rootInstance as EmptyTortillaToggle).pressed = true;
    await page.waitForChanges();
    expect(root(page).getAttribute('aria-pressed')).toBe('true');
    // The parent's confirmation is not re-announced.
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('pressedRole="radio" renders role="radio" + aria-checked', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaToggle],
      html: `<empty-tortilla-toggle label="Left" pressed-role="radio" pressed value="left"></empty-tortilla-toggle>`,
    });
    const btn = root(page);
    expect(btn.getAttribute('role')).toBe('radio');
    expect(btn.getAttribute('aria-checked')).toBe('true');
    expect(btn.hasAttribute('aria-pressed')).toBe(false);
    expect(btn.getAttribute('data-value')).toBe('left');
  });

  it('disabled: no flip, data-state="disabled"', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaToggle],
      html: `<empty-tortilla-toggle label="Bold" disabled></empty-tortilla-toggle>`,
    });
    const spy = vi.fn();
    page.root!.addEventListener('emptyTortillaToggleChange', spy);
    expect(root(page).getAttribute('data-state')).toBe('disabled');
    root(page).click();
    expect(spy).not.toHaveBeenCalled();
  });

  it('passes axe audit', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaToggle],
      html: `<empty-tortilla-toggle label="Bold"></empty-tortilla-toggle>`,
    });
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });

  describe('pressedRole="switch"', () => {
    it('is a switch: role, aria-checked, no aria-pressed', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaToggle],
        html: `<empty-tortilla-toggle label="Dark mode" pressed-role="switch" pressed toggle-id="dm"></empty-tortilla-toggle>`,
      });
      const btn = root(page);
      expect(btn.getAttribute('role')).toBe('switch');
      expect(btn.getAttribute('aria-checked')).toBe('true');
      expect(btn.hasAttribute('aria-pressed')).toBe(false);
      expect(btn.id).toBe('dm');
    });
  });

  describe('readonly', () => {
    it('announces read-only, reports the token, and refuses to flip', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaToggle],
        html: `<empty-tortilla-toggle label="Bold" readonly></empty-tortilla-toggle>`,
      });
      const btn = root(page);
      // aria-readonly is not allowed on a button: the lock is aria-disabled, focus kept.
      expect(btn.hasAttribute('aria-readonly')).toBe(false);
      expect(btn.getAttribute('aria-disabled')).toBe('true');
      expect(btn.hasAttribute('disabled')).toBe(false);
      expect(btn.getAttribute('data-state')).toBe('readonly');
      btn.click();
      await page.waitForChanges();
      expect(btn.getAttribute('aria-pressed')).toBe('false');
    });

    it('pressedRole="switch" keeps aria-readonly; "radio" leaves the lock to its radiogroup', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaToggle],
        html: `<div>
          <empty-tortilla-toggle id="s" label="Wi-Fi" readonly pressed-role="switch"></empty-tortilla-toggle>
          <empty-tortilla-toggle id="r" label="Left" readonly pressed-role="radio"></empty-tortilla-toggle>
        </div>`,
      });
      const s = page.body.querySelector<HTMLButtonElement>('#s button')!;
      const r = page.body.querySelector<HTMLButtonElement>('#r button')!;
      expect(s.getAttribute('aria-readonly')).toBe('true');
      expect(s.hasAttribute('aria-disabled')).toBe(false);
      expect(r.hasAttribute('aria-readonly')).toBe(false);
      expect(r.hasAttribute('aria-disabled')).toBe(false);
    });
  });

  describe('host styling', () => {
    it('writes no inline display on the host, so hidden and display classes win', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaToggle],
        html: `<empty-tortilla-toggle label="Bold" hidden></empty-tortilla-toggle>`,
      });
      expect(page.root!.getAttribute('style')).toBeNull();
    });
  });
});
