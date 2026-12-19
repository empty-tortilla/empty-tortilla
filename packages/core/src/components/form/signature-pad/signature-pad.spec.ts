import { newSpecPage } from '@stencil/core/testing';
import { vi } from 'vitest';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaSignaturePad } from './signature-pad';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaLabel } from '../label/label';

const make = (attrs = '', inner = '') =>
  newSpecPage({
    components: [EmptyTortillaSignaturePad, EmptyTortillaField, EmptyTortillaLabel],
    html: `<empty-tortilla-signature-pad ${attrs}>${inner}</empty-tortilla-signature-pad>`,
  });

const root = (page: any) =>
  page.root!.querySelector('[data-empty-tortilla-component-name="signature-pad"]')!;
const canvas = (page: any) => page.root!.querySelector('[data-part="canvas"]')!;
const clearBtn = (page: any) => page.root!.querySelector('[data-part="clear-button"]')!;
const status = (page: any) => page.root!.querySelector('[data-part="status"]')!;

// mock-doc's <canvas> has no 2D context and no toDataURL; the drawing itself is exercised in
// the e2e. The specs cover the contract around it: naming, state, clearing, the form value.
describe('empty-tortilla-signature-pad', () => {
  describe('rendering', () => {
    it('renders a labelled canvas image, described by its state, and a disabled clear button', async () => {
      const page = await make('label="Sign here"');
      const c = canvas(page);
      expect(c.getAttribute('role')).toBe('img');
      const labelId = c.getAttribute('aria-labelledby')!;
      expect(page.root!.querySelector(`#${labelId}`)!.textContent).toBe('Sign here');
      const described = c.getAttribute('aria-describedby')!;
      const stateId = described.split(' ').find((id: string) => id.endsWith('-state'))!;
      expect(page.root!.querySelector(`#${stateId}`)!.textContent).toBe('Empty');
      // Nothing to clear: aria-disabled, not disabled, so it never drops focus.
      expect(clearBtn(page).getAttribute('aria-disabled')).toBe('true');
      expect(root(page).getAttribute('data-state')).toBe('empty');
    });

    it('sizes the canvas from width and height, structurally', async () => {
      const page = await make('width="300" height="120"');
      const c = canvas(page) as HTMLCanvasElement;
      // The bitmap is sized by script (× the pixel ratio, 1 here), never by the vdom.
      expect(Number((c as any).width)).toBe(300);
      expect(c.style.width).toBe('300px');
      // Shrinks with its container at the same aspect ratio (WCAG 1.4.10 reflow).
      expect(c.style.maxWidth).toBe('100%');
      expect(c.style.height).toBe('auto');
      expect(c.style.aspectRatio).toBe('300 / 120');
      expect(c.style.touchAction).toBe('none');
    });

    it('takes every string as a prop', async () => {
      const page = await make(
        'label="Signature" clear-label="Effacer" empty-label="Vide" signed-label="Signé" helper-text="Ou tapez votre nom" value="data:image/png;base64,AAAA"',
      );
      expect(clearBtn(page).getAttribute('aria-label')).toBe('Effacer');
      expect(clearBtn(page).textContent).toBe('Effacer');
      const stateId = canvas(page)
        .getAttribute('aria-describedby')!
        .split(' ')
        .find((id: string) => id.endsWith('-state'))!;
      expect(page.root!.querySelector(`#${stateId}`)!.textContent).toBe('Signé');
      expect(page.root!.querySelector('[data-part="helper"]')!.textContent).toBe(
        'Ou tapez votre nom',
      );
      expect(root(page).getAttribute('data-state')).toBe('signed');
      expect(clearBtn(page).hasAttribute('disabled')).toBe(false);
    });

    it('shows the error only when invalid', async () => {
      const page = await make('invalid error-text="Signature required"');
      const err = page.root!.querySelector('[data-part="error"]')!;
      expect(err.getAttribute('role')).toBe('alert');
      expect(canvas(page).getAttribute('aria-invalid')).toBe('true');
      expect(root(page).getAttribute('data-state')).toBe('invalid');
    });
  });

  describe('clearing', () => {
    it('empties the value, announces it, and emits change and clear', async () => {
      const page = await make('value="data:image/png;base64,AAAA" cleared-label="Effacé"');
      const change = vi.fn();
      const clear = vi.fn();
      page.root!.addEventListener('emptyTortillaSignaturePadChange', change);
      page.root!.addEventListener('emptyTortillaSignaturePadClear', clear);
      clearBtn(page).click();
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('');
      expect(change).toHaveBeenCalledTimes(1);
      expect(change.mock.calls[0][0].detail).toBe('');
      expect(clear).toHaveBeenCalledTimes(1);
      expect(status(page).textContent).toBe('Effacé');
      expect(clearBtn(page).hasAttribute('disabled')).toBe(false);
      expect(clearBtn(page).getAttribute('aria-disabled')).toBe('true');
    });

    it('a form reset returns to the loaded value, emitting once only when it changed', async () => {
      const page = await make('value="data:image/png;base64,AAAA"');
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaSignaturePadChange', change);
      page.rootInstance.formResetCallback();
      await page.waitForChanges();
      expect(change).not.toHaveBeenCalled();
      clearBtn(page).click();
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('');
      change.mockClear();
      page.rootInstance.formResetCallback();
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('data:image/png;base64,AAAA');
      expect(change).toHaveBeenCalledTimes(1);
      expect(change.mock.calls[0][0].detail).toBe('data:image/png;base64,AAAA');
    });

    it('a form reset returns to defaultValue, which also seeds an unset value', async () => {
      const page = await make('default-value="data:image/png;base64,BBBB"');
      expect(page.rootInstance.value).toBe('data:image/png;base64,BBBB');
      (page.root as any).value = '';
      await page.waitForChanges();
      page.rootInstance.formResetCallback();
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('data:image/png;base64,BBBB');
    });

    it('a prevented Change takes the clear back; clear() fires nothing', async () => {
      const page = await make('value="data:image/png;base64,AAAA"');
      const clear = vi.fn();
      page.root!.addEventListener('emptyTortillaSignaturePadChange', (e) => e.preventDefault());
      page.root!.addEventListener('emptyTortillaSignaturePadClear', clear);
      clearBtn(page).click();
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('data:image/png;base64,AAAA');
      expect(clear).not.toHaveBeenCalled();
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaSignaturePadChange', change);
      await (page.root as any).clear();
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('');
      expect(change).not.toHaveBeenCalled();
      expect(clear).not.toHaveBeenCalled();
    });

    it('restores a saved state with no event', async () => {
      const page = await make('');
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaSignaturePadChange', change);
      page.rootInstance.formStateRestoreCallback('["data:image/png;base64,CCCC"]');
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('data:image/png;base64,CCCC');
      expect(change).not.toHaveBeenCalled();
    });
  });

  describe('names and requirement', () => {
    it('ariaLabel names the canvas; a host aria-label moves to it', async () => {
      const page = await make('aria-label="Sign the lease"');
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
      expect(canvas(page).getAttribute('aria-label')).toBe('Sign the lease');
      expect(canvas(page).hasAttribute('aria-labelledby')).toBe(false);
    });

    it('required is said in the canvas description', async () => {
      const page = await make('required required-label="Obligatoire"');
      const ids = canvas(page).getAttribute('aria-describedby')!.split(' ');
      const req = ids.find((id: string) => id.endsWith('-required'))!;
      expect(page.root!.querySelector(`#${req}`)!.textContent).toBe('Obligatoire');
    });
  });

  describe('locked states', () => {
    it('disabled marks the canvas and disables clearing', async () => {
      const page = await make('disabled value="data:image/png;base64,AAAA"');
      expect(canvas(page).getAttribute('aria-disabled')).toBe('true');
      expect(clearBtn(page).hasAttribute('disabled')).toBe(true);
      expect(root(page).getAttribute('data-state')).toBe('disabled');
    });

    it('readonly keeps the signature visible and uneditable', async () => {
      const page = await make('readonly value="data:image/png;base64,AAAA"');
      // aria-readonly is not allowed on role img (axe aria-allowed-attr).
      expect(canvas(page).hasAttribute('aria-readonly')).toBe(false);
      expect(clearBtn(page).hasAttribute('disabled')).toBe(true);
      expect(root(page).getAttribute('data-state')).toBe('readonly');
      expect((await axe(page.root as HTMLElement)).violations).toEqual([]);
    });

    it('a pointer down while locked starts no stroke', async () => {
      const page = await make('readonly');
      const e = new Event('pointerdown', { bubbles: true, cancelable: true });
      Object.defineProperty(e, 'button', { value: 0 });
      canvas(page).dispatchEvent(e);
      expect(e.defaultPrevented).toBe(false);
      expect(root(page).hasAttribute('data-drawing')).toBe(false);
    });
  });

  describe('toSVG', () => {
    const pointer = (page: any, type: string, x: number, y: number) => {
      const e = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperties(e, {
        button: { value: 0 },
        pointerId: { value: 1 },
        clientX: { value: x },
        clientY: { value: y },
      });
      canvas(page).dispatchEvent(e);
    };

    it('is empty until something is drawn', async () => {
      const page = await make();
      expect(await (page.root as any).toSVG()).toBe('');
    });

    it('traces each stroke as a path in the pen colour and width, a tap as a dot', async () => {
      const page = await make('width="300" height="120" pen-color="#123456" pen-width="3"');
      // mock-doc's canvas has no toDataURL: give it one so the value is set as in a browser
      // (an empty value would be read as "cleared" and drop the strokes).
      canvas(page).toDataURL = () => 'data:image/png;base64,stub';
      pointer(page, 'pointerdown', 10, 20);
      pointer(page, 'pointermove', 40.256, 25);
      pointer(page, 'pointermove', 70, 20);
      pointer(page, 'pointerup', 70, 20);
      pointer(page, 'pointerdown', 100, 50);
      pointer(page, 'pointerup', 100, 50);
      const svg = await (page.root as any).toSVG();
      expect(svg).toBe(
        '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="120" viewBox="0 0 300 120" ' +
          'fill="none" stroke="#123456" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M10 20L40.26 25L70 20"/><path d="M100 50l0.01 0"/></svg>',
      );
      // Clearing drops the strokes with the value.
      await (page.root as any).clear();
      expect(await (page.root as any).toSVG()).toBe('');
    });

    it('maps the pointer into the drawing space when the canvas is rendered narrower', async () => {
      const page = await make('width="300" height="120"');
      canvas(page).toDataURL = () => 'data:image/png;base64,stub';
      // Rendered at half size (a 150 px column): a pointer at (75, 30) is (150, 60).
      canvas(page).getBoundingClientRect = () =>
        ({ left: 0, top: 0, width: 150, height: 60, right: 150, bottom: 60 }) as DOMRect;
      pointer(page, 'pointerdown', 75, 30);
      pointer(page, 'pointerup', 75, 30);
      expect(await (page.root as any).toSVG()).toContain('<path d="M150 60l0.01 0"/>');
    });

    it('a signature restored through value is a bitmap: nothing to trace', async () => {
      const page = await make('value="data:image/png;base64,iVBORw0KGgo="');
      expect(await (page.root as any).toSVG()).toBe('');
    });
  });

  describe('accessibility', () => {
    it('passes axe', async () => {
      const page = await make('label="Sign here" helper-text="Or type your name below"');
      expect((await axe(page.root as HTMLElement)).violations).toEqual([]);
    });
  });
});

describe('empty-tortilla-signature-pad — B10 audit fixes', () => {
  it('Clear stays focusable when there is nothing to clear: aria-disabled, a no-op click', async () => {
    const page = await make('value="data:image/png;base64,AAAA"');
    await (page.root as any).clear();
    await page.waitForChanges();
    const btn = clearBtn(page) as HTMLButtonElement;
    expect(btn.hasAttribute('disabled')).toBe(false);
    expect(btn.getAttribute('aria-disabled')).toBe('true');
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaSignaturePadChange', change);
    btn.click();
    await page.waitForChanges();
    expect(change).not.toHaveBeenCalled();
    expect((await axe(page.root as HTMLElement)).violations).toEqual([]);
  });

  it('invalid without error text leaves no dangling id in aria-describedby', async () => {
    const page = await make('invalid');
    const ids = (canvas(page).getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
    for (const id of ids) expect(page.root!.querySelector(`[id="${id}"]`)).not.toBeNull();
    const shown = await make('invalid error-text="Please sign"');
    expect(canvas(shown).getAttribute('aria-describedby')).toContain('-error');
  });

  it('a currentColor pen paints in the canvas colour, and a pen change re-inks the strokes', async () => {
    const page = await make('pen-color="currentColor"');
    const styles: string[] = [];
    const ctx = {
      set strokeStyle(v: string) {
        styles.push(v);
      },
      lineWidth: 0,
      setTransform() {},
      clearRect() {},
      beginPath() {},
      moveTo() {},
      lineTo() {},
      stroke() {},
    };
    const c = canvas(page) as HTMLCanvasElement;
    (c as any).getContext = () => ctx;
    c.toDataURL = () => 'data:image/png;base64,stub';
    // mock-doc computes no style: stand in for the cascade's colour on the canvas.
    const real = globalThis.getComputedStyle;
    globalThis.getComputedStyle = (() => ({ color: 'rgb(1, 2, 3)' })) as never;
    const e = (type: string) => {
      const ev = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperties(ev, { button: { value: 0 }, pointerId: { value: 1 } });
      c.dispatchEvent(ev);
    };
    e('pointerdown');
    e('pointerup');
    expect(styles.at(-1)).toBe('rgb(1, 2, 3)');
    (page.root as any).penColor = '#ff0000';
    await page.waitForChanges();
    // The stroke already drawn is redrawn in the new ink.
    expect(styles.at(-1)).toBe('#ff0000');
    globalThis.getComputedStyle = real;
  });

  it('a restored signature drawn over survives a pen change (and a resize)', async () => {
    const page = await make();
    const log: string[] = [];
    const ctx = {
      strokeStyle: '',
      lineWidth: 0,
      lineCap: '',
      lineJoin: '',
      setTransform() {},
      clearRect: () => log.push('clear'),
      drawImage: (img: { src: string }) => log.push(`image ${img.src}`),
      beginPath() {},
      moveTo() {},
      lineTo() {},
      stroke: () => log.push('stroke'),
    };
    const c = canvas(page) as HTMLCanvasElement;
    (c as any).getContext = () => ctx;
    c.toDataURL = () => 'data:image/png;base64,stub';
    // mock-doc has no Image: one that loads as soon as its src is set.
    const RealImage = (globalThis as any).Image;
    (globalThis as any).Image = class {
      onload: (() => void) | null = null;
      private _src = '';
      get src() {
        return this._src;
      }
      set src(v: string) {
        this._src = v;
        this.onload?.();
      }
    };
    try {
      (page.root as any).value = 'data:image/png;base64,restored';
      await page.waitForChanges();
      expect(log).toContain('image data:image/png;base64,restored');
      const e = (type: string) => {
        const ev = new Event(type, { bubbles: true, cancelable: true });
        Object.defineProperties(ev, { button: { value: 0 }, pointerId: { value: 1 } });
        c.dispatchEvent(ev);
      };
      e('pointerdown');
      e('pointerup');
      log.length = 0;
      (page.root as any).penColor = '#ff0000';
      await page.waitForChanges();
      // Repainted as it was: the restored bitmap, then the strokes over it.
      expect(log).toEqual(['clear', 'image data:image/png;base64,restored', 'stroke']);
      log.length = 0;
      (page.root as any).width = 500;
      await page.waitForChanges();
      expect(log).toEqual(['clear', 'image data:image/png;base64,restored', 'stroke']);
      // Clearing drops the restored bitmap with the strokes.
      await (page.root as any).clear();
      log.length = 0;
      (page.root as any).penWidth = 4;
      await page.waitForChanges();
      expect(log.filter((l) => l.startsWith('image'))).toEqual([]);
    } finally {
      (globalThis as any).Image = RealImage;
    }
  });
});

describe('empty-tortilla-signature-pad — composes empty-tortilla-field', () => {
  const field = (page: any) => page.root!.querySelector('empty-tortilla-field')!;
  const label = (page: any) =>
    page.root!.querySelector('empty-tortilla-label [data-empty-tortilla-component-name="label"]')!;

  it('renders its label, helper and error through the field, the label naming the canvas', async () => {
    const page = await make(
      'label="Sign here" helper-text="Or type your name" invalid error-text="Please sign" label-class="lc" helper-class="hc" error-class="ec"',
    );
    const c = canvas(page);
    expect(field(page)).not.toBeNull();
    expect(label(page).tagName).toBe('LABEL');
    expect(label(page).id).toBe(c.getAttribute('aria-labelledby'));
    expect(label(page).textContent).toBe('Sign here');
    expect(label(page).classList.contains('lc')).toBe(true);
    const helper = page.root!.querySelector('[data-part="helper"]')!;
    const error = page.root!.querySelector('[data-part="error"]')!;
    // The field's own parts, not hand-rolled ones.
    expect(helper.closest('empty-tortilla-field')).toBe(field(page));
    expect(error.closest('empty-tortilla-field')).toBe(field(page));
    expect(page.root!.querySelectorAll('[data-part="helper"]')).toHaveLength(1);
    expect(helper.classList.contains('hc')).toBe(true);
    expect(error.classList.contains('ec')).toBe(true);
    expect(error.textContent).toBe('Please sign');
    expect(c.getAttribute('aria-describedby')!.split(' ')).toEqual(
      expect.arrayContaining([helper.id, error.id]),
    );
    // The canvas stays in the field's control box; the field carries the pad's state.
    expect(c.closest('[data-part="control"]')).not.toBeNull();
    expect(
      field(page)
        .querySelector('[data-empty-tortilla-component-name="field"]')!
        .getAttribute('data-state'),
    ).toBe('invalid');
  });

  it("shows the field's required indicator when required", async () => {
    const page = await make('required');
    expect(label(page).querySelector('[data-part="required-indicator"]')).not.toBeNull();
    const plain = await make();
    expect(label(plain).querySelector('[data-part="required-indicator"]')).toBeNull();
  });

  it('takes the label, helper and error from slots as the other form controls do', async () => {
    const page = await make(
      'invalid',
      '<span slot="label">Your signature</span><span slot="helper">Use a finger</span><span slot="error">Sign first</span>',
    );
    // The slotted label stands in for the prop's text (its fallback is hidden).
    expect(label(page).querySelector('[slot="label"]')!.textContent).toBe('Your signature');
    expect(label(page).querySelector('slot-fb')!.hasAttribute('hidden')).toBe(true);
    expect(page.root!.querySelector('[data-part="helper"]')!.textContent).toBe('Use a finger');
    expect(page.root!.querySelector('[data-part="error"]')!.textContent).toBe('Sign first');
    const described = canvas(page).getAttribute('aria-describedby')!;
    expect(described).toContain('-helper');
    expect(described).toContain('-error');
    expect((await axe(page.root as HTMLElement)).violations).toEqual([]);
  });
});
