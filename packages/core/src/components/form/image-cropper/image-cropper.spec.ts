import { vi } from 'vitest';
import { newSpecPage, SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaImageCropper } from './image-cropper';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaLabel } from '../label/label';

const SRC = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
async function mount(attrs = '', inner = ''): Promise<SpecPage> {
  return newSpecPage({
    components: [EmptyTortillaImageCropper, EmptyTortillaField, EmptyTortillaLabel],
    html: `<empty-tortilla-image-cropper src="${SRC}" alt="Sample" image-width="800" image-height="600" ${attrs}>${inner}</empty-tortilla-image-cropper>`,
  });
}
const crop = (page: SpecPage) => page.root!.querySelector<HTMLElement>('[data-part="crop"]')!;
const outer = (page: SpecPage) =>
  page.root!.querySelector<HTMLElement>('[data-empty-tortilla-component-name="image-cropper"]')!;
const key = (page: SpecPage, k: string, init: KeyboardEventInit = {}) =>
  crop(page).dispatchEvent(
    new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }),
  );
const rect = async (page: SpecPage) => (page.root as any).getCrop();

describe('empty-tortilla-image-cropper', () => {
  it('defaults the crop to 80% of the image, centred, once the size is known', async () => {
    const page = await mount();
    expect(outer(page).getAttribute('data-loaded')).toBe('true');
    expect(await rect(page)).toEqual({ x: 80, y: 60, width: 640, height: 480 });
    const c = crop(page);
    expect(c.getAttribute('role')).toBe('group');
    expect(c.getAttribute('tabindex')).toBe('0');
    // Named by the visible label, then the rect.
    expect(c.getAttribute('aria-labelledby')).toBe(`${c.id}-label ${c.id}-rect`);
    expect(page.root!.querySelector(`[id="${c.id}-rect"]`)!.textContent).toBe(
      'Crop area 640 by 480 pixels at 80, 60',
    );
    expect(c.querySelectorAll('[data-part="handle"]').length).toBe(8);
    expect(page.root!.querySelector('[data-part="image"]')!.getAttribute('alt')).toBe('Sample');
    expect(
      page.root!.querySelector('[data-empty-tortilla-component-name="label"]')!.textContent,
    ).toBe('Crop image');
  });

  it('an aspect ratio shapes the default crop; initialArea sizes it', async () => {
    const page = await mount('aspect-ratio="1" initial-area="0.5"');
    // Largest square in 800×600 is 600×600; half of it is 300×300, centred.
    expect(await rect(page)).toEqual({ x: 250, y: 150, width: 300, height: 300 });
  });

  it('takes value and defaultValue (object or "x,y,w,h"), bounded to the image', async () => {
    const page = await mount('default-value="10,20,100,50"');
    expect(await rect(page)).toEqual({ x: 10, y: 20, width: 100, height: 50 });
    (page.root as any).value = { x: 750, y: 580, width: 100, height: 100 };
    await page.waitForChanges();
    expect(await rect(page)).toEqual({ x: 700, y: 500, width: 100, height: 100 });
  });

  it('arrow keys move, Ctrl+arrows resize, each committing and announcing; Shift steps by ten', async () => {
    const page = await mount('default-value="100,100,200,100" keyboard-step="5"');
    const input = vi.fn();
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaImageCropperInput', input);
    page.root!.addEventListener('emptyTortillaImageCropperChange', change);
    key(page, 'ArrowRight');
    key(page, 'ArrowDown', { shiftKey: true });
    await page.waitForChanges();
    expect(await rect(page)).toEqual({ x: 105, y: 150, width: 200, height: 100 });
    key(page, 'ArrowRight', { ctrlKey: true });
    key(page, 'ArrowUp', { ctrlKey: true, shiftKey: true });
    await page.waitForChanges();
    expect(await rect(page)).toEqual({ x: 105, y: 150, width: 205, height: 50 });
    expect(input).toHaveBeenCalledTimes(4);
    expect(change).toHaveBeenCalledTimes(4);
    expect(change.mock.calls.at(-1)![0].detail).toEqual({ x: 105, y: 150, width: 205, height: 50 });
    expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe(
      'Crop area 205 by 50 pixels at 105, 150',
    );
  });

  it('a locked ratio keeps the shape through a resize and a move stays inside the image', async () => {
    const page = await mount('aspect-ratio="2" default-value="0,0,200,100" keyboard-step="50"');
    key(page, 'ArrowDown', { ctrlKey: true }); // height +50 → width follows to 300
    await page.waitForChanges();
    expect(await rect(page)).toEqual({ x: 0, y: 0, width: 300, height: 150 });
    for (let i = 0; i < 20; i++) key(page, 'ArrowRight');
    await page.waitForChanges();
    expect(await rect(page)).toEqual({ x: 500, y: 0, width: 300, height: 150 });
  });

  it('min sizes floor a resize', async () => {
    const page = await mount(
      'default-value="0,0,40,40" min-width="30" min-height="30" keyboard-step="50"',
    );
    key(page, 'ArrowLeft', { ctrlKey: true });
    key(page, 'ArrowUp', { ctrlKey: true });
    await page.waitForChanges();
    expect(await rect(page)).toEqual({ x: 0, y: 0, width: 30, height: 30 });
  });

  it('setCrop and reset write value and fire nothing; a form reset returns to the loaded rect', async () => {
    const page = await mount('name="crop"');
    const change = vi.fn();
    const input = vi.fn();
    page.root!.addEventListener('emptyTortillaImageCropperChange', change);
    page.root!.addEventListener('emptyTortillaImageCropperInput', input);
    await (page.root as any).setCrop({ x: 1.4, y: 2.6, width: 100, height: 100 });
    expect(await rect(page)).toEqual({ x: 1.4, y: 2.6, width: 100, height: 100 });
    expect((page.root as any).value).toEqual({ x: 1.4, y: 2.6, width: 100, height: 100 });
    // Loaded at the default crop; a form reset goes back to it, firing Change once.
    (page.rootInstance as any).formResetCallback();
    expect(await rect(page)).toEqual({ x: 80, y: 60, width: 640, height: 480 });
    expect(change).toHaveBeenCalledTimes(1);
    (page.rootInstance as any).formResetCallback();
    expect(change).toHaveBeenCalledTimes(1);
    await (page.root as any).setCrop({ x: 0, y: 0, width: 50, height: 50 });
    await (page.root as any).reset();
    expect(await rect(page)).toEqual({ x: 80, y: 60, width: 640, height: 480 });
    expect(change).toHaveBeenCalledTimes(1);
    expect(input).not.toHaveBeenCalled();
  });

  it('a form reset returns to the authored value', async () => {
    const page = await mount('value="10,20,100,50"');
    key(page, 'ArrowRight');
    await page.waitForChanges();
    expect(await rect(page)).toEqual({ x: 18, y: 20, width: 100, height: 50 });
    (page.rootInstance as any).formResetCallback();
    expect(await rect(page)).toEqual({ x: 10, y: 20, width: 100, height: 50 });
  });

  it('a key press writes value; a prevented Change puts the box back', async () => {
    const page = await mount('default-value="100,100,200,100"');
    key(page, 'ArrowRight');
    await page.waitForChanges();
    expect((page.root as any).value).toEqual({ x: 108, y: 100, width: 200, height: 100 });
    page.root!.addEventListener('emptyTortillaImageCropperChange', (e) => e.preventDefault());
    key(page, 'ArrowRight');
    await page.waitForChanges();
    expect(await rect(page)).toEqual({ x: 108, y: 100, width: 200, height: 100 });
    expect((page.root as any).value).toEqual({ x: 108, y: 100, width: 200, height: 100 });
  });

  it('a key press at an edge is still announced', async () => {
    const page = await mount('default-value="0,0,100,100"');
    const status = page.root!.querySelector('[data-part="status"]')!;
    key(page, 'ArrowLeft');
    await page.waitForChanges();
    const first = status.textContent;
    key(page, 'ArrowLeft');
    await page.waitForChanges();
    expect(status.textContent).not.toBe(first);
    expect(status.textContent!.trim()).toBe(first!.trim());
  });

  it('restores a saved rect with no event; fires nothing at load', async () => {
    const page = await mount('');
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaImageCropperChange', change);
    (page.rootInstance as any).formStateRestoreCallback(
      '["{\\"x\\":1,\\"y\\":2,\\"width\\":30,\\"height\\":40}"]',
    );
    await page.waitForChanges();
    expect(await rect(page)).toEqual({ x: 1, y: 2, width: 30, height: 40 });
    expect(change).not.toHaveBeenCalled();
  });

  it('ariaLabel replaces the label in the name; required is in the description', async () => {
    const page = await mount('aria-label="Avatar crop" required required-label="Obligatoire"');
    const c = crop(page);
    expect(page.root!.hasAttribute('aria-label')).toBe(false);
    expect(c.getAttribute('aria-labelledby')).toBe(`${c.id}-name ${c.id}-rect`);
    expect(page.root!.querySelector(`[id="${c.id}-name"]`)!.textContent).toBe('Avatar crop');
    expect(c.getAttribute('aria-describedby')).toBe(`${c.id}-required`);
    expect(page.root!.querySelector(`[id="${c.id}-required"]`)!.textContent).toBe('Obligatoire');
  });

  it('disabled and readonly refuse the keys; disabled leaves the tab order; invalid shows the error', async () => {
    const dis = await mount('disabled default-value="0,0,100,100"');
    key(dis, 'ArrowRight');
    await dis.waitForChanges();
    expect(await rect(dis)).toEqual({ x: 0, y: 0, width: 100, height: 100 });
    expect(crop(dis).getAttribute('tabindex')).toBe('-1');
    expect(outer(dis).getAttribute('data-state')).toBe('disabled');
    const ro = await mount('readonly default-value="0,0,100,100"');
    key(ro, 'ArrowRight');
    await ro.waitForChanges();
    expect(await rect(ro)).toEqual({ x: 0, y: 0, width: 100, height: 100 });
    // Said in the description: aria-readonly is not allowed on a group.
    expect(crop(ro).getAttribute('aria-describedby')).toBe(`${crop(ro).id}-readonly`);
    const bad = await mount('invalid error-text="Too small" helper-text="Drag to crop"');
    expect(bad.root!.querySelector('[data-part="error"]')!.textContent).toBe('Too small');
    expect(crop(bad).getAttribute('aria-describedby')).toBe(
      `${crop(bad).id}-helper ${crop(bad).id}-error`,
    );
    expect(outer(bad).getAttribute('data-state')).toBe('invalid');
  });

  it('formats the announcement for the locale', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaImageCropper],
      html: `<empty-tortilla-image-cropper src="${SRC}" image-width="4000" image-height="3000" locale="de-DE" default-value="1000,0,2000,500"></empty-tortilla-image-cropper>`,
    });
    key(page, 'ArrowRight');
    await page.waitForChanges();
    const text = page.root!.querySelector('[data-part="status"]')!.textContent!.replace(/\s/g, ' ');
    expect(text).toBe('Crop area 2.000 by 500 pixels at 1.008, 0');
  });

  it('applies class props', async () => {
    const page = await mount(
      'helper-text="h" invalid error-text="e" outer-class="o" label-class="l" stage-class="s" image-class="i" crop-class="c" handle-class="hd" helper-class="hc" error-class="ec"',
    );
    const q = (sel: string) => page.root!.querySelector(sel)!;
    expect(outer(page).classList.contains('o')).toBe(true);
    expect(q('[data-empty-tortilla-component-name="label"]').classList.contains('l')).toBe(true);
    expect(q('[data-part="stage"]').classList.contains('s')).toBe(true);
    expect(q('[data-part="image"]').classList.contains('i')).toBe(true);
    expect(crop(page).classList.contains('c')).toBe(true);
    expect(q('[data-part="handle"]').classList.contains('hd')).toBe(true);
    expect(q('[data-part="helper"]').classList.contains('hc')).toBe(true);
    expect(q('[data-part="error"]').classList.contains('ec')).toBe(true);
  });

  it('passes axe', async () => {
    const page = await mount('helper-text="Drag to crop"');
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });
});

describe('empty-tortilla-image-cropper — B10 audit fixes', () => {
  /** The accessible name a list of ids gives, the way aria-labelledby composes it. */
  const named = (page: SpecPage, ids: string | null) =>
    (ids ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => page.root!.querySelector(`[id="${id}"]`)?.textContent?.trim() ?? '')
      .join(' ');

  it('readonly is said in the description, not with aria-readonly (not allowed on a group)', async () => {
    const page = await mount('readonly readonly-label="Lecture seule" default-value="0,0,100,100"');
    const c = crop(page);
    expect(c.hasAttribute('aria-readonly')).toBe(false);
    const described = c.getAttribute('aria-describedby') ?? '';
    expect(described).toContain(`${c.id}-readonly`);
    expect(named(page, described)).toContain('Lecture seule');
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    const plain = await mount();
    expect(crop(plain).getAttribute('aria-describedby') ?? '').not.toContain('-readonly');
  });

  it('the visible label names the crop box, followed by the rect', async () => {
    const page = await mount('label="Avatar"');
    const c = crop(page);
    const ids = c.getAttribute('aria-labelledby');
    expect(ids).toContain(`${c.id}-label`);
    expect(c.hasAttribute('aria-label')).toBe(false);
    expect(named(page, ids)).toBe('Avatar Crop area 640 by 480 pixels at 80, 60');
    key(page, 'ArrowRight');
    await page.waitForChanges();
    expect(named(page, ids)).toBe('Avatar Crop area 640 by 480 pixels at 88, 60');
  });

  it('Alt+Arrow is the browser’s; Ctrl/Meta+Arrow still resize', async () => {
    const page = await mount('default-value="100,100,200,100"');
    const ev = new KeyboardEvent('keydown', {
      key: 'ArrowLeft',
      altKey: true,
      bubbles: true,
      cancelable: true,
    });
    crop(page).dispatchEvent(ev);
    await page.waitForChanges();
    expect(ev.defaultPrevented).toBe(false);
    expect(await rect(page)).toEqual({ x: 100, y: 100, width: 200, height: 100 });
    key(page, 'ArrowRight', { metaKey: true });
    await page.waitForChanges();
    expect(await rect(page)).toEqual({ x: 100, y: 100, width: 208, height: 100 });
  });

  it('showControls: buttons move and resize the crop one step per click, each committing', async () => {
    const page = await mount(
      'show-controls default-value="100,100,200,100" keyboard-step="10" move-left-label="Gauche" controls-label="Recadrage"',
    );
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaImageCropperChange', change);
    const group = page.root!.querySelector<HTMLElement>('[data-part="controls"]')!;
    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('aria-label')).toBe('Recadrage');
    const btn = (action: string) =>
      page.root!.querySelector<HTMLButtonElement>(
        `[data-part="control-button"][data-action="${action}"]`,
      )!;
    expect(
      Array.from(group.querySelectorAll('[data-part="control-button"]')).map((b) =>
        b.getAttribute('data-action'),
      ),
    ).toEqual([
      'move-left',
      'move-right',
      'move-up',
      'move-down',
      'wider',
      'narrower',
      'taller',
      'shorter',
    ]);
    expect(btn('move-left').textContent).toBe('Gauche');
    expect(btn('move-left').getAttribute('type')).toBe('button');
    btn('move-left').click();
    btn('move-down').click();
    btn('wider').click();
    btn('shorter').click();
    await page.waitForChanges();
    expect(await rect(page)).toEqual({ x: 90, y: 110, width: 210, height: 90 });
    expect(change).toHaveBeenCalledTimes(4);
    expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe(
      'Crop area 210 by 90 pixels at 90, 110',
    );
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });

  it('showControls is off by default, and its buttons are disabled while locked', async () => {
    const off = await mount();
    expect(off.root!.querySelector('[data-part="controls"]')).toBeNull();
    const ro = await mount('show-controls readonly default-value="0,0,100,100"');
    const buttons = Array.from(
      ro.root!.querySelectorAll<HTMLButtonElement>('[data-part="control-button"]'),
    );
    expect(buttons).toHaveLength(8);
    expect(buttons.every((b) => b.hasAttribute('disabled'))).toBe(true);
  });
});

describe('empty-tortilla-image-cropper — composes empty-tortilla-field', () => {
  const field = (page: SpecPage) => page.root!.querySelector('empty-tortilla-field')!;
  const label = (page: SpecPage) =>
    page.root!.querySelector<HTMLElement>(
      'empty-tortilla-label [data-empty-tortilla-component-name="label"]',
    )!;

  it('renders its label, helper and error through the field, the label naming the crop box', async () => {
    const page = await mount(
      'label="Avatar" helper-text="Drag to crop" invalid error-text="Too small" label-class="lc" helper-class="hc" error-class="ec"',
    );
    const c = crop(page);
    expect(field(page)).not.toBeNull();
    expect(label(page).tagName).toBe('LABEL');
    expect(c.getAttribute('aria-labelledby')!.split(' ')[0]).toBe(label(page).id);
    expect(label(page).textContent).toBe('Avatar');
    expect(label(page).classList.contains('lc')).toBe(true);
    const helper = page.root!.querySelector('[data-part="helper"]')!;
    const error = page.root!.querySelector('[data-part="error"]')!;
    expect(helper.closest('empty-tortilla-field')).toBe(field(page));
    expect(error.closest('empty-tortilla-field')).toBe(field(page));
    expect(page.root!.querySelectorAll('[data-part="helper"]')).toHaveLength(1);
    expect(helper.classList.contains('hc')).toBe(true);
    expect(error.classList.contains('ec')).toBe(true);
    expect(c.getAttribute('aria-describedby')!.split(' ')).toEqual(
      expect.arrayContaining([helper.id, error.id]),
    );
    expect(c.closest('[data-part="control"]')).not.toBeNull();
  });

  it("shows the field's required indicator when required", async () => {
    const page = await mount('required');
    expect(label(page).querySelector('[data-part="required-indicator"]')).not.toBeNull();
    const plain = await mount();
    expect(label(plain).querySelector('[data-part="required-indicator"]')).toBeNull();
  });

  it('takes the label, helper and error from slots as the other form controls do', async () => {
    const page = await mount(
      'invalid',
      '<span slot="label">Profile photo</span><span slot="helper">Square works best</span><span slot="error">Crop it</span>',
    );
    // The slotted label stands in for the prop's text (its fallback is hidden).
    expect(label(page).querySelector('[slot="label"]')!.textContent).toBe('Profile photo');
    expect(label(page).querySelector('slot-fb')!.hasAttribute('hidden')).toBe(true);
    expect(page.root!.querySelector('[data-part="helper"]')!.textContent).toBe('Square works best');
    expect(page.root!.querySelector('[data-part="error"]')!.textContent).toBe('Crop it');
    const described = crop(page).getAttribute('aria-describedby')!;
    expect(described).toContain('-helper');
    expect(described).toContain('-error');
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });
});
