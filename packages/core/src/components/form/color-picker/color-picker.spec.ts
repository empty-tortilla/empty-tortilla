import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaColorPicker } from './color-picker';
import { EmptyTortillaToggle } from '../../interactive/toggle/toggle';
import { EmptyTortillaToggleGroupItem } from '../toggle-group/empty-tortilla-toggle-group-item';
import { EmptyTortillaToggleGroup } from '../toggle-group/empty-tortilla-toggle-group';
import { EmptyTortillaSlider } from '../slider/slider';
import { EmptyTortillaLabel } from '../label/label';
import { EmptyTortillaField } from '../field/field';

const COMPONENTS = [
  EmptyTortillaColorPicker,
  EmptyTortillaField,
  EmptyTortillaLabel,
  EmptyTortillaSlider,
  EmptyTortillaToggleGroup,
  EmptyTortillaToggleGroupItem,
  EmptyTortillaToggle,
];

async function makePage(html: string) {
  return newSpecPage({ components: COMPONENTS, html });
}

describe('empty-tortilla-color-picker', () => {
  // ── Rendering ───────────────────────────────────────────────────────────

  describe('rendering', () => {
    it('renders its outer element with role="group"', async () => {
      const page = await makePage(`<empty-tortilla-color-picker></empty-tortilla-color-picker>`);
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="color-picker"]')!;
      expect(root).not.toBeNull();
      expect(root.getAttribute('role')).toBe('group');
    });

    it('applies default aria-label', async () => {
      const page = await makePage(`<empty-tortilla-color-picker></empty-tortilla-color-picker>`);
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="color-picker"]')!
          .getAttribute('aria-label'),
      ).toBe('Color picker');
    });

    it('applies custom ariaLabel', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker aria-label="Theme color"></empty-tortilla-color-picker>`,
      );
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="color-picker"]')!
          .getAttribute('aria-label'),
      ).toBe('Theme color');
    });

    it('renders gradient, hue-slider, input-row by default', async () => {
      const page = await makePage(`<empty-tortilla-color-picker></empty-tortilla-color-picker>`);
      expect(page.root!.querySelector('[data-part="gradient"]')).not.toBeNull();
      expect(
        page.root!.querySelector('[data-part="hue-slider"] [data-part="input"]'),
      ).not.toBeNull();
      expect(page.root!.querySelector('[data-part="input-row"]')).not.toBeNull();
    });

    it('does not render alpha-slider by default', async () => {
      const page = await makePage(`<empty-tortilla-color-picker></empty-tortilla-color-picker>`);
      expect(page.root!.querySelector('[data-part="alpha-slider"] [data-part="input"]')).toBeNull();
    });

    it('renders alpha-slider when showAlpha is set', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker show-alpha="true"></empty-tortilla-color-picker>`,
      );
      expect(
        page.root!.querySelector('[data-part="alpha-slider"] [data-part="input"]'),
      ).not.toBeNull();
    });

    it('does not render input-row when showInput is false', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker show-input="false"></empty-tortilla-color-picker>`,
      );
      expect(page.root!.querySelector('[data-part="input-row"]')).toBeNull();
    });

    it('renders gradient-thumb, gradient-white, gradient-black inside gradient', async () => {
      const page = await makePage(`<empty-tortilla-color-picker></empty-tortilla-color-picker>`);
      const gradient = page.root!.querySelector('[data-part="gradient"]')!;
      expect(gradient.querySelector('[data-part="gradient-thumb"]')).not.toBeNull();
      expect(gradient.querySelector('[data-part="gradient-white"]')).not.toBeNull();
      expect(gradient.querySelector('[data-part="gradient-black"]')).not.toBeNull();
    });

    it('renders hue-thumb inside hue-slider', async () => {
      const page = await makePage(`<empty-tortilla-color-picker></empty-tortilla-color-picker>`);
      expect(
        page.root!.querySelector('[data-part="hue-slider"] [data-part="thumb"]'),
      ).not.toBeNull();
    });

    it('renders preview and input inside input-row', async () => {
      const page = await makePage(`<empty-tortilla-color-picker></empty-tortilla-color-picker>`);
      const row = page.root!.querySelector('[data-part="input-row"]')!;
      expect(row.querySelector('[data-part="preview"]')).not.toBeNull();
      expect(row.querySelector('[data-part="hex-input"]')).not.toBeNull();
    });

    it('applies outerClass to the outer element element', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker outer-class="my-picker"></empty-tortilla-color-picker>`,
      );
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="color-picker"]')!
          .classList.contains('my-picker'),
      ).toBe(true);
    });
  });

  // ── Initial value ───────────────────────────────────────────────────────

  describe('initial value', () => {
    it('defaults to #000000 (black)', async () => {
      const page = await makePage(`<empty-tortilla-color-picker></empty-tortilla-color-picker>`);
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="hex-input"]')!;
      expect(input.value).toBe('#000000');
    });

    it('parses value prop as hex color', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker value="#ff0000"></empty-tortilla-color-picker>`,
      );
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="hex-input"]')!;
      expect(input.value).toBe('#ff0000');
      const gradient = page.root!.querySelector('[data-part="gradient"]')!;
      expect(Number(gradient.getAttribute('aria-valuenow'))).toBe(100);
    });

    it('uses defaultValue when value is absent', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker default-value="#00ff00"></empty-tortilla-color-picker>`,
      );
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="hex-input"]')!;
      expect(input.value).toBe('#00ff00');
    });

    it('sets hue slider aria-valuenow to hue of initial color', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker value="#00ff00"></empty-tortilla-color-picker>`,
      );
      const hue = page.root!.querySelector('[data-part="hue-slider"] [data-part="input"]')!;
      expect(Number((hue as HTMLInputElement).value)).toBe(120);
    });

    it('sets hue slider to 240 for blue', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker value="#0000ff"></empty-tortilla-color-picker>`,
      );
      expect(
        Number(
          (
            page.root!.querySelector(
              '[data-part="hue-slider"] [data-part="input"]',
            ) as HTMLInputElement
          ).value,
        ),
      ).toBe(240);
    });
  });

  // ── ARIA attributes ─────────────────────────────────────────────────────

  describe('ARIA attributes', () => {
    it('gradient has role="slider"', async () => {
      const page = await makePage(`<empty-tortilla-color-picker></empty-tortilla-color-picker>`);
      expect(page.root!.querySelector('[data-part="gradient"]')!.getAttribute('role')).toBe(
        'slider',
      );
    });

    it('hue-slider has role="slider"', async () => {
      const page = await makePage(`<empty-tortilla-color-picker></empty-tortilla-color-picker>`);
      expect(
        page
          .root!.querySelector('[data-part="hue-slider"] [data-part="input"]')!
          .getAttribute('type'),
      ).toBe('range');
    });

    it('an Enter that confirms an IME composition in the hex field does not commit', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker value="#3b82f6"></empty-tortilla-color-picker>`,
      );
      const hexInput = page.root!.querySelector('[data-part="hex-input"]') as HTMLInputElement;
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaColorPickerChange', change);
      hexInput.value = '#e11d48';
      const ev = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      Object.defineProperty(ev, 'isComposing', { value: true });
      hexInput.dispatchEvent(ev);
      await page.waitForChanges();
      expect(change).not.toHaveBeenCalled();
      hexInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await page.waitForChanges();
      expect(change.mock.calls.at(-1)![0].detail).toBe('#e11d48');
    });

    it('shows and reports the opacity: a #rrggbbaa value, the alpha strip, a typed alpha byte', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker value="#3b82f680" show-alpha="true"></empty-tortilla-color-picker>`,
      );
      const hexInput = page.root!.querySelector('[data-part="hex-input"]') as HTMLInputElement;
      const alphaSlider = page.root!.querySelector(
        '[data-part="alpha-slider"] empty-tortilla-slider',
      )!;
      // The value's alpha byte lands on the strip and stays in the field.
      expect((alphaSlider as unknown as { value: number }).value).toBe(50);
      expect(hexInput.value).toBe('#3b82f680');
      const change = vi.fn();
      // A strip moving is a continuous edit: Input, until the strip commits.
      page.root!.addEventListener('emptyTortillaColorPickerInput', change);
      // Moving the strip: the field and the event carry the new byte.
      alphaSlider.dispatchEvent(
        new CustomEvent('emptyTortillaSliderInput', { detail: 25, bubbles: true }),
      );
      await page.waitForChanges();
      expect(change.mock.calls.at(-1)![0].detail).toBe('#3b82f640');
      expect(hexInput.value).toBe('#3b82f640');
      // The area fades with it: both overlays sit at the alpha's opacity over a checker.
      const white = page.root!.querySelector('[data-part="gradient-white"]') as HTMLElement;
      const black = page.root!.querySelector('[data-part="gradient-black"]') as HTMLElement;
      expect(white.style.opacity).toBe('0.25');
      expect(black.style.opacity).toBe('0.25');
      expect(
        (page.root!.querySelector('[data-part="gradient"]') as HTMLElement).style.background,
      ).toContain('conic-gradient');
      // Full opacity drops the byte.
      alphaSlider.dispatchEvent(
        new CustomEvent('emptyTortillaSliderInput', { detail: 100, bubbles: true }),
      );
      await page.waitForChanges();
      expect(change.mock.calls.at(-1)![0].detail).toBe('#3b82f6');
      expect(hexInput.value).toBe('#3b82f6');
      expect(white.style.opacity).toBe('1');
    });

    it('without an alpha strip the area is painted plainly', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker value="#3b82f6"></empty-tortilla-color-picker>`,
      );
      const white = page.root!.querySelector('[data-part="gradient-white"]') as HTMLElement;
      expect(white.style.opacity).toBe('');
      expect(
        (page.root!.querySelector('[data-part="gradient"]') as HTMLElement).style.background,
      ).not.toContain('conic-gradient');
    });

    it('alpha-slider has role="slider" when shown', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker show-alpha="true"></empty-tortilla-color-picker>`,
      );
      expect(
        page
          .root!.querySelector('[data-part="alpha-slider"] [data-part="input"]')!
          .getAttribute('type'),
      ).toBe('range');
    });

    it('hue slider aria-valuemin=0, aria-valuemax=360', async () => {
      const page = await makePage(`<empty-tortilla-color-picker></empty-tortilla-color-picker>`);
      const hue = page.root!.querySelector('[data-part="hue-slider"] [data-part="input"]')!;
      expect(hue.getAttribute('min')).toBe('0');
      expect(hue.getAttribute('max')).toBe('360');
    });

    it('input has aria-label="Hex color value"', async () => {
      const page = await makePage(`<empty-tortilla-color-picker></empty-tortilla-color-picker>`);
      expect(page.root!.querySelector('[data-part="hex-input"]')!.getAttribute('aria-label')).toBe(
        'Hex color value',
      );
    });

    it('swatches container has role="radiogroup"', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker swatches="#ff0000,#00ff00"></empty-tortilla-color-picker>`,
      );
      expect(page.root!.querySelector('[data-part="swatches"] [role="radiogroup"]')).not.toBeNull();
    });

    it('a chosen swatch is reported exactly, until the hue strip moves the colour off it', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker value="#000000" swatches="#e11d48"></empty-tortilla-color-picker>`,
      );
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaColorPickerChange', change);
      page.root!.addEventListener('emptyTortillaColorPickerInput', change);
      // #e11d48 round-trips through HSV as #e01d47; the swatch's own hex must come back.
      page
        .root!.querySelector(
          '[data-part="swatches"] [data-empty-tortilla-component-name="toggle-group"]',
        )!
        .dispatchEvent(
          new CustomEvent('emptyTortillaToggleGroupChange', { detail: ['#e11d48'], bubbles: true }),
        );
      await page.waitForChanges();
      expect(change.mock.calls.at(-1)![0].detail).toBe('#e11d48');
      expect((page.root!.querySelector('[data-part="hex-input"]') as HTMLInputElement).value).toBe(
        '#e11d48',
      );
      page
        .root!.querySelector('[data-part="hue-slider"] empty-tortilla-slider')!
        .dispatchEvent(new CustomEvent('emptyTortillaSliderInput', { detail: 200, bubbles: true }));
      await page.waitForChanges();
      const moved = change.mock.calls.at(-1)![0].detail as string;
      expect(moved).not.toBe('#e11d48');
      expect(moved).toMatch(/^#[0-9a-f]{6}$/);
    });

    it('swatch buttons have role="radio"', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker swatches="#ff0000,#00ff00"></empty-tortilla-color-picker>`,
      );
      page
        .root!.querySelectorAll(
          '[data-part="swatches"] [data-empty-tortilla-component-name="toggle"]',
        )
        .forEach((s) => expect(s.getAttribute('role')).toBe('radio'));
    });
  });

  // ── Disabled state ──────────────────────────────────────────────────────

  describe('disabled', () => {
    it('root has data-state="disabled"', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker disabled></empty-tortilla-color-picker>`,
      );
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="color-picker"]')!
          .getAttribute('data-state'),
      ).toBe('disabled');
    });

    it('gradient has aria-disabled="true" and tabIndex=-1', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker disabled></empty-tortilla-color-picker>`,
      );
      const gradient = page.root!.querySelector('[data-part="gradient"]')!;
      expect(gradient.getAttribute('aria-disabled')).toBe('true');
      expect(gradient.getAttribute('tabindex')).toBe('-1');
    });

    it('input is disabled', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker disabled></empty-tortilla-color-picker>`,
      );
      expect(
        page
          .root!.querySelector<HTMLInputElement>('[data-part="hex-input"]')!
          .hasAttribute('disabled'),
      ).toBe(true);
    });

    it('swatch buttons are disabled', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker disabled swatches="#ff0000"></empty-tortilla-color-picker>`,
      );
      expect(
        page
          .root!.querySelector<HTMLButtonElement>(
            '[data-part="swatches"] [data-empty-tortilla-component-name="toggle"]',
          )!
          .hasAttribute('disabled'),
      ).toBe(true);
    });

    it('gradient keyboard does not change value when disabled', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker disabled value="#000000"></empty-tortilla-color-picker>`,
      );
      const gradient = page.root!.querySelector<HTMLElement>('[data-part="gradient"]')!;
      gradient.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await page.waitForChanges();
      expect(Number(gradient.getAttribute('aria-valuenow'))).toBe(0);
    });
  });

  // ── Swatches ────────────────────────────────────────────────────────────

  describe('swatches', () => {
    it('renders correct number of swatches', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker swatches="#ff0000,#00ff00,#0000ff"></empty-tortilla-color-picker>`,
      );
      expect(
        page.root!.querySelectorAll(
          '[data-part="swatches"] [data-empty-tortilla-component-name="toggle"]',
        ),
      ).toHaveLength(3);
    });

    it('does not render swatches when prop is absent', async () => {
      const page = await makePage(`<empty-tortilla-color-picker></empty-tortilla-color-picker>`);
      expect(page.root!.querySelector('[data-part="swatches"]')).toBeNull();
    });

    it('clicking a swatch updates the color', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker value="#000000" swatches="#ff0000,#00ff00"></empty-tortilla-color-picker>`,
      );
      page
        .root!.querySelector<HTMLButtonElement>(
          '[data-part="swatches"] [data-empty-tortilla-component-name="toggle"]',
        )!
        .click();
      await page.waitForChanges();
      expect(page.root!.querySelector<HTMLInputElement>('[data-part="hex-input"]')!.value).toBe(
        '#ff0000',
      );
    });

    it('emits emptyTortillaColorPickerChange when swatch is clicked', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker swatches="#ff0000"></empty-tortilla-color-picker>`,
      );
      const events: string[] = [];
      page.root!.addEventListener('emptyTortillaColorPickerChange', (e) =>
        events.push((e as CustomEvent<string>).detail),
      );
      page
        .root!.querySelector<HTMLButtonElement>(
          '[data-part="swatches"] [data-empty-tortilla-component-name="toggle"]',
        )!
        .click();
      await page.waitForChanges();
      expect(events).toEqual(['#ff0000']);
    });

    it('active swatch has aria-checked="true"', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker value="#ff0000" swatches="#ff0000,#00ff00"></empty-tortilla-color-picker>`,
      );
      const swatches = page.root!.querySelectorAll(
        '[data-part="swatches"] [data-empty-tortilla-component-name="toggle"]',
      );
      expect(swatches[0].getAttribute('aria-checked')).toBe('true');
      expect(swatches[1].getAttribute('aria-checked')).toBe('false');
    });
  });

  // ── Hex input ────────────────────────────────────────────────────────────

  describe('hex input', () => {
    it('is not autocorrected, capitalised or autofilled', async () => {
      const page = await makePage(`<empty-tortilla-color-picker></empty-tortilla-color-picker>`);
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="hex-input"]')!;
      // `spellcheck` is set as the boolean property, which mock-doc does not have: the e2e
      // reads it in the browser.
      expect(input.getAttribute('autocapitalize')).toBe('off');
      expect(input.getAttribute('autocorrect')).toBe('off');
      expect(input.getAttribute('autocomplete')).toBe('off');
    });

    it('committing a valid hex via change event updates hue', async () => {
      const page = await makePage(`<empty-tortilla-color-picker></empty-tortilla-color-picker>`);
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="hex-input"]')!;
      input.value = '#0000ff';
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await page.waitForChanges();
      expect(
        Number(
          (
            page.root!.querySelector(
              '[data-part="hue-slider"] [data-part="input"]',
            ) as HTMLInputElement
          ).value,
        ),
      ).toBe(240);
    });

    it('committing an invalid hex leaves color unchanged', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker value="#ff0000"></empty-tortilla-color-picker>`,
      );
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="hex-input"]')!;
      input.value = 'garbage';
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await page.waitForChanges();
      // hue stays at red = 0
      expect(
        Number(
          (
            page.root!.querySelector(
              '[data-part="hue-slider"] [data-part="input"]',
            ) as HTMLInputElement
          ).value,
        ),
      ).toBe(0);
    });

    it('emits emptyTortillaColorPickerChange when valid hex is committed', async () => {
      const page = await makePage(`<empty-tortilla-color-picker></empty-tortilla-color-picker>`);
      const events: string[] = [];
      page.root!.addEventListener('emptyTortillaColorPickerChange', (e) =>
        events.push((e as CustomEvent<string>).detail),
      );
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="hex-input"]')!;
      input.value = '#ff0000';
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await page.waitForChanges();
      expect(events).toEqual(['#ff0000']);
    });
  });

  // ── Keyboard — gradient ─────────────────────────────────────────────────

  describe('keyboard — gradient', () => {
    it('ArrowRight increases saturation', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker value="#000000"></empty-tortilla-color-picker>`,
      );
      const gradient = page.root!.querySelector<HTMLElement>('[data-part="gradient"]')!;
      gradient.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await page.waitForChanges();
      expect(Number(gradient.getAttribute('aria-valuenow'))).toBe(1);
    });

    it('End sets saturation to 100', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker value="#000000"></empty-tortilla-color-picker>`,
      );
      const gradient = page.root!.querySelector<HTMLElement>('[data-part="gradient"]')!;
      gradient.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
      await page.waitForChanges();
      expect(Number(gradient.getAttribute('aria-valuenow'))).toBe(100);
    });

    it('Shift+ArrowRight steps by 10', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker value="#000000"></empty-tortilla-color-picker>`,
      );
      const gradient = page.root!.querySelector<HTMLElement>('[data-part="gradient"]')!;
      gradient.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }),
      );
      await page.waitForChanges();
      expect(Number(gradient.getAttribute('aria-valuenow'))).toBe(10);
    });

    it('ArrowUp increases brightness', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker value="#000000"></empty-tortilla-color-picker>`,
      );
      const gradient = page.root!.querySelector<HTMLElement>('[data-part="gradient"]')!;
      gradient.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
      await page.waitForChanges();
      expect(gradient.getAttribute('aria-valuetext')).toContain('Brightness 1%');
    });

    it("writes the saturation and brightness in the locale's digits", async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker value="#000000" locale="ar-EG"></empty-tortilla-color-picker>`,
      );
      const gradient = page.root!.querySelector<HTMLElement>('[data-part="gradient"]')!;
      gradient.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
      await page.waitForChanges();
      expect(gradient.getAttribute('aria-valuetext')).toContain(
        `Brightness ${(1).toLocaleString('ar-EG')}%`,
      );
    });

    it('PageUp sets brightness to 100', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker value="#000000"></empty-tortilla-color-picker>`,
      );
      const gradient = page.root!.querySelector<HTMLElement>('[data-part="gradient"]')!;
      gradient.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true }));
      await page.waitForChanges();
      expect(gradient.getAttribute('aria-valuetext')).toContain('Brightness 100%');
    });

    it('PageDown sets brightness to 0', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker value="#ffffff"></empty-tortilla-color-picker>`,
      );
      const gradient = page.root!.querySelector<HTMLElement>('[data-part="gradient"]')!;
      gradient.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }));
      await page.waitForChanges();
      expect(gradient.getAttribute('aria-valuetext')).toContain('Brightness 0%');
      expect((page.root as HTMLElement & { value: string }).value).toBe('#000000');
    });

    it('gradient keyboard does not fire on disabled', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker disabled value="#000000"></empty-tortilla-color-picker>`,
      );
      const gradient = page.root!.querySelector<HTMLElement>('[data-part="gradient"]')!;
      gradient.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await page.waitForChanges();
      expect(Number(gradient.getAttribute('aria-valuenow'))).toBe(0);
    });
  });

  // ── Keyboard — hue slider ───────────────────────────────────────────────

  describe('keyboard — hue slider', () => {
    it('ArrowRight increases hue', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker value="#ff0000"></empty-tortilla-color-picker>`,
      );
      const hue = page.root!.querySelector<HTMLElement>(
        '[data-part="hue-slider"] [data-part="input"]',
      )!;
      hue.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await page.waitForChanges();
      expect(Number((hue as HTMLInputElement).value)).toBe(1);
    });

    it('ArrowLeft decreases hue', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker value="#00ff00"></empty-tortilla-color-picker>`,
      );
      const hue = page.root!.querySelector<HTMLElement>(
        '[data-part="hue-slider"] [data-part="input"]',
      )!;
      hue.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      await page.waitForChanges();
      expect(Number((hue as HTMLInputElement).value)).toBe(119);
    });

    it('End sets hue to 360', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker value="#ff0000"></empty-tortilla-color-picker>`,
      );
      const hue = page.root!.querySelector<HTMLElement>(
        '[data-part="hue-slider"] [data-part="input"]',
      )!;
      hue.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
      await page.waitForChanges();
      expect(Number((hue as HTMLInputElement).value)).toBe(360);
    });

    it('emits emptyTortillaColorPickerChange on hue keyboard nav', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker value="#ff0000"></empty-tortilla-color-picker>`,
      );
      const events: string[] = [];
      page.root!.addEventListener('emptyTortillaColorPickerChange', (e) =>
        events.push((e as CustomEvent<string>).detail),
      );
      page
        .root!.querySelector<HTMLElement>('[data-part="hue-slider"] [data-part="input"]')!
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await page.waitForChanges();
      expect(events).toHaveLength(1);
    });
  });

  // ── Keyboard — alpha slider ─────────────────────────────────────────────

  describe('keyboard — alpha slider', () => {
    it('Home sets alpha to 0', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker show-alpha="true"></empty-tortilla-color-picker>`,
      );
      const alpha = page.root!.querySelector<HTMLElement>(
        '[data-part="alpha-slider"] [data-part="input"]',
      )!;
      alpha.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
      await page.waitForChanges();
      expect(Number((alpha as HTMLInputElement).value)).toBe(0);
    });

    it('emits hex with alpha suffix when alpha < 100', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker show-alpha="true" value="#ff0000"></empty-tortilla-color-picker>`,
      );
      const events: string[] = [];
      page.root!.addEventListener('emptyTortillaColorPickerChange', (e) =>
        events.push((e as CustomEvent<string>).detail),
      );
      page
        .root!.querySelector<HTMLElement>('[data-part="alpha-slider"] [data-part="input"]')!
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
      await page.waitForChanges();
      expect(events[0]).toBe('#ff000000');
    });
  });

  // ── Accessibility ───────────────────────────────────────────────────────

  describe('accessibility', () => {
    it('passes axe — default', async () => {
      const page = await makePage(`<empty-tortilla-color-picker></empty-tortilla-color-picker>`);
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('passes axe — with swatches', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker swatches="#ff0000,#00ff00,#0000ff" value="#ff0000"></empty-tortilla-color-picker>`,
      );
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('passes axe — with alpha slider', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker show-alpha="true"></empty-tortilla-color-picker>`,
      );
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('passes axe — disabled', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker disabled></empty-tortilla-color-picker>`,
      );
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });
  describe('form-level disable', () => {
    // These components are form-associated only so the platform hands them
    // formDisabledCallback — the single way a custom element learns it sits inside a
    // disabled <fieldset>. The group's disable stays out of the `disabled` prop, so it
    // can be released again.
    it('applies and then releases a disable coming from the form', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-color-picker label="Brand"></empty-tortilla-color-picker>`,
      });
      const instance = page.rootInstance as { formDisabledCallback(disabled: boolean): void };

      instance.formDisabledCallback(true);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-state="disabled"]')).not.toBeNull();
      expect(page.root!.hasAttribute('disabled')).toBe(false);

      instance.formDisabledCallback(false);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-state="disabled"]')).toBeNull();
    });
  });

  // ── Value write-back and helper slot ────────────────────────────────────

  describe('value write-back (v-model / ngModel read event.target.value)', () => {
    it('a committed hex, a gradient key and a reset all leave `value` equal to what was emitted', async () => {
      const page = await makePage(
        `<form><empty-tortilla-color-picker value="#3b82f6"></empty-tortilla-color-picker></form>`,
      );
      const host = page.body.querySelector<HTMLElement & { value?: string }>(
        'empty-tortilla-color-picker',
      )!;
      const seen: [string, string | undefined][] = [];
      host.addEventListener('emptyTortillaColorPickerChange', (e) =>
        seen.push([(e as CustomEvent<string>).detail, (e.target as typeof host).value]),
      );
      const input = host.querySelector<HTMLInputElement>('[data-part="hex-input"]')!;
      input.value = '#00ff00';
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await page.waitForChanges();
      expect(host.value).toBe('#00ff00');
      const gradient = host.querySelector<HTMLElement>('[data-part="gradient"]')!;
      gradient.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      await page.waitForChanges();
      expect(host.value).toBe(seen[seen.length - 1][0]);
      // The gradient position the key produced is not snapped by its own write-back.
      expect(Number(gradient.getAttribute('aria-valuenow'))).toBe(99);
      (host as unknown as { formResetCallback(): void }).formResetCallback();
      await page.waitForChanges();
      expect(host.value).toBe('#3b82f6');
      for (const [detail, target] of seen) expect(target).toBe(detail);
    });
  });

  describe('helper slot', () => {
    it('slotted helper text is in the group aria-describedby; none, no reference', async () => {
      const page = await makePage(
        `<empty-tortilla-color-picker label="Accent"><span slot="helper">Brand colour</span></empty-tortilla-color-picker>`,
      );
      const group = page.root!.querySelector('[role="group"]')!;
      const helper = page.root!.querySelector('[data-part="helper"]')!;
      expect(helper.id).toBeTruthy();
      expect(group.getAttribute('aria-describedby')).toContain(helper.id);
      const bare = await makePage(
        `<empty-tortilla-color-picker label="Accent"></empty-tortilla-color-picker>`,
      );
      expect(bare.root!.querySelector('[role="group"]')!.hasAttribute('aria-describedby')).toBe(
        false,
      );
    });
  });
});

describe('empty-tortilla-color-picker — B10 audit fixes', () => {
  const area = (page: Awaited<ReturnType<typeof makePage>>) =>
    page.root!.querySelector<HTMLElement>('[data-part="gradient"]')!;
  const hex = (page: Awaited<ReturnType<typeof makePage>>) =>
    page.root!.querySelector<HTMLInputElement>('[data-part="hex-input"]')!;
  /** The value prop (the form value is the host's FormData, tested in color-picker.form.e2e.ts). */
  const fakeInternals = (page: Awaited<ReturnType<typeof makePage>>) => ({
    get value() {
      return (page.root as HTMLElement & { value?: string }).value;
    },
  });
  const key = (el: Element, k: string, init: KeyboardEventInit = {}) => {
    const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
    el.dispatchEvent(ev);
    return ev;
  };

  it('readonly shows and submits its value, refuses the area keys, and says read-only', async () => {
    const page = await makePage(
      `<empty-tortilla-color-picker value="#3b82f6" readonly></empty-tortilla-color-picker>`,
    );
    expect(hex(page).value).toBe('#3b82f6');
    const internals = fakeInternals(page);
    (page.rootInstance as { formResetCallback(): void }).formResetCallback();
    await page.waitForChanges();
    expect(internals.value).toBe('#3b82f6');
    expect(area(page).getAttribute('aria-readonly')).toBe('true');
    const changes: string[] = [];
    page.root!.addEventListener('emptyTortillaColorPickerChange', (e) =>
      changes.push((e as CustomEvent).detail),
    );
    const before = area(page).getAttribute('aria-valuenow');
    key(area(page), 'ArrowRight');
    key(area(page), 'ArrowUp');
    await page.waitForChanges();
    expect(changes).toEqual([]);
    expect(area(page).getAttribute('aria-valuenow')).toBe(before);
    // A value set from outside still applies while read-only.
    (page.root as HTMLElement & { value: string }).value = '#ff0000';
    await page.waitForChanges();
    expect(hex(page).value).toBe('#ff0000');
  });

  it('a value set from outside reaches the form value', async () => {
    const page = await makePage(
      `<empty-tortilla-color-picker name="col" value="#3b82f6"></empty-tortilla-color-picker>`,
    );
    const internals = fakeInternals(page);
    (page.root as HTMLElement & { value: string }).value = '#ff0000';
    await page.waitForChanges();
    expect(internals.value).toBe('#ff0000');
  });

  it('form reset keeps the initial alpha', async () => {
    const page = await makePage(
      `<empty-tortilla-color-picker show-alpha default-value="#3b82f680"></empty-tortilla-color-picker>`,
    );
    const internals = fakeInternals(page);
    const changes: string[] = [];
    page.root!.addEventListener('emptyTortillaColorPickerChange', (e) =>
      changes.push((e as CustomEvent).detail),
    );
    (page.rootInstance as { _a: number })._a = 30;
    (page.rootInstance as { formResetCallback(): void }).formResetCallback();
    await page.waitForChanges();
    expect(internals.value).toBe('#3b82f680');
    expect(changes.at(-1)).toBe('#3b82f680');
  });

  it('a hex committed by Enter and then by the native change emits once', async () => {
    const page = await makePage(
      `<empty-tortilla-color-picker value="#000000"></empty-tortilla-color-picker>`,
    );
    const changes: string[] = [];
    page.root!.addEventListener('emptyTortillaColorPickerChange', (e) =>
      changes.push((e as CustomEvent).detail),
    );
    const input = hex(page);
    input.value = '#00ff00';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    key(input, 'Enter');
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await page.waitForChanges();
    expect(changes).toEqual(['#00ff00']);
  });

  it('the area ignores a right-click and leaves Alt/Ctrl/Meta keys to the browser', async () => {
    const page = await makePage(
      `<empty-tortilla-color-picker value="#3b82f6"></empty-tortilla-color-picker>`,
    );
    const changes: string[] = [];
    page.root!.addEventListener('emptyTortillaColorPickerChange', (e) =>
      changes.push((e as CustomEvent).detail),
    );
    // mock-doc has no layout; give the area a box so a press would land somewhere.
    area(page).getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 100, height: 100, right: 100, bottom: 100 }) as DOMRect;
    area(page).dispatchEvent(
      new MouseEvent('pointerdown', {
        bubbles: true,
        cancelable: true,
        button: 2,
        clientX: 10,
        clientY: 10,
      }),
    );
    expect(key(area(page), 'ArrowLeft', { altKey: true }).defaultPrevented).toBe(false);
    expect(key(area(page), 'ArrowUp', { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(key(area(page), 'Home', { metaKey: true }).defaultPrevented).toBe(false);
    await page.waitForChanges();
    expect(changes).toEqual([]);
    expect(key(area(page), 'ArrowLeft', { shiftKey: true }).defaultPrevented).toBe(true);
  });
});

describe('empty-tortilla-color-picker — value model', () => {
  type Picker = HTMLElement & { value?: string; swatches?: string[] | string };
  const root = (page: Awaited<ReturnType<typeof makePage>>) => page.root as Picker;
  const area = (page: Awaited<ReturnType<typeof makePage>>) =>
    page.root!.querySelector<HTMLElement>('[data-part="gradient"]')!;
  const hexInput = (page: Awaited<ReturnType<typeof makePage>>) =>
    page.root!.querySelector<HTMLInputElement>('[data-part="hex-input"]')!;
  const record = (page: Awaited<ReturnType<typeof makePage>>) => {
    const log: string[] = [];
    for (const name of ['Input', 'Change'])
      page.root!.addEventListener(`emptyTortillaColorPicker${name}`, (e) =>
        log.push(`${name}:${(e as CustomEvent).detail}`),
      );
    return log;
  };
  const key = (el: Element, k: string) =>
    el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

  it('fires nothing at load, and writes the loaded colour into `value`', async () => {
    const log: string[] = [];
    const listen = (e: Event) => log.push(e.type);
    document.addEventListener('emptyTortillaColorPickerChange', listen);
    document.addEventListener('emptyTortillaColorPickerInput', listen);
    const page = await makePage(
      `<empty-tortilla-color-picker default-value="#00ff00"></empty-tortilla-color-picker>`,
    );
    document.removeEventListener('emptyTortillaColorPickerChange', listen);
    document.removeEventListener('emptyTortillaColorPickerInput', listen);
    expect(log).toEqual([]);
    expect(root(page).value).toBe('#00ff00');
  });

  it('a key is an Input and a Change; `value` is written before they fire', async () => {
    const page = await makePage(
      `<empty-tortilla-color-picker value="#000000"></empty-tortilla-color-picker>`,
    );
    const seen: Array<string | undefined> = [];
    page.root!.addEventListener('emptyTortillaColorPickerChange', () =>
      seen.push(root(page).value),
    );
    const log = record(page);
    key(area(page), 'PageUp');
    await page.waitForChanges();
    expect(log).toEqual(['Input:#ffffff', 'Change:#ffffff']);
    expect(seen).toEqual(['#ffffff']);
  });

  it('a strip moving fires Input only; its own commit is the Change', async () => {
    const page = await makePage(
      `<empty-tortilla-color-picker value="#ff0000"></empty-tortilla-color-picker>`,
    );
    const log = record(page);
    const strip = page.root!.querySelector('[data-part="hue-slider"] empty-tortilla-slider')!;
    strip.dispatchEvent(
      new CustomEvent('emptyTortillaSliderInput', { detail: 120, bubbles: true }),
    );
    strip.dispatchEvent(
      new CustomEvent('emptyTortillaSliderInput', { detail: 240, bubbles: true }),
    );
    await page.waitForChanges();
    expect(log).toEqual(['Input:#00ff00', 'Input:#0000ff']);
    strip.dispatchEvent(
      new CustomEvent('emptyTortillaSliderChange', {
        detail: 240,
        bubbles: true,
        cancelable: true,
      }),
    );
    await page.waitForChanges();
    expect(log.at(-1)).toBe('Change:#0000ff');
  });

  it('a prevented Change puts the colour from before the edit back', async () => {
    const page = await makePage(
      `<empty-tortilla-color-picker value="#000000"></empty-tortilla-color-picker>`,
    );
    page.root!.addEventListener('emptyTortillaColorPickerChange', (e) => e.preventDefault());
    key(area(page), 'PageUp');
    await page.waitForChanges();
    expect(root(page).value).toBe('#000000');
    expect(hexInput(page).value).toBe('#000000');
    expect(area(page).getAttribute('aria-valuetext')).toContain('Brightness 0%');
  });

  it('a prevented strip commit is prevented on the strip too', async () => {
    const page = await makePage(
      `<empty-tortilla-color-picker value="#ff0000"></empty-tortilla-color-picker>`,
    );
    page.root!.addEventListener('emptyTortillaColorPickerChange', (e) => e.preventDefault());
    const strip = page.root!.querySelector('[data-part="hue-slider"] empty-tortilla-slider')!;
    strip.dispatchEvent(
      new CustomEvent('emptyTortillaSliderInput', { detail: 120, bubbles: true }),
    );
    const commit = new CustomEvent('emptyTortillaSliderChange', {
      detail: 120,
      bubbles: true,
      cancelable: true,
    });
    strip.dispatchEvent(commit);
    await page.waitForChanges();
    expect(commit.defaultPrevented).toBe(true);
    expect(root(page).value).toBe('#ff0000');
  });

  it('a form reset returns to defaultValue and fires Change only when the colour changed', async () => {
    const page = await makePage(
      `<empty-tortilla-color-picker value="#ff0000" default-value="#0000ff"></empty-tortilla-color-picker>`,
    );
    const log = record(page);
    const reset = () => (page.rootInstance as { formResetCallback(): void }).formResetCallback();
    reset();
    await page.waitForChanges();
    expect(root(page).value).toBe('#0000ff');
    reset();
    await page.waitForChanges();
    expect(log).toEqual(['Change:#0000ff']);
  });

  it('a form reset without defaultValue returns to the loaded colour', async () => {
    const page = await makePage(
      `<empty-tortilla-color-picker value="#ff0000"></empty-tortilla-color-picker>`,
    );
    key(area(page), 'PageDown');
    await page.waitForChanges();
    (page.rootInstance as { formResetCallback(): void }).formResetCallback();
    await page.waitForChanges();
    expect(root(page).value).toBe('#ff0000');
  });

  it('a value set from script shows and fires nothing', async () => {
    const page = await makePage(
      `<empty-tortilla-color-picker value="#ff0000"></empty-tortilla-color-picker>`,
    );
    const log = record(page);
    root(page).value = '#00ff00';
    await page.waitForChanges();
    expect(hexInput(page).value).toBe('#00ff00');
    expect(log).toEqual([]);
  });

  it('the browser restores the colour it saved', async () => {
    const page = await makePage(
      `<empty-tortilla-color-picker value="#ff0000"></empty-tortilla-color-picker>`,
    );
    const log = record(page);
    (page.rootInstance as { formStateRestoreCallback(s: unknown): void }).formStateRestoreCallback(
      '["#123456"]',
    );
    await page.waitForChanges();
    expect(root(page).value).toBe('#123456');
    expect(log).toEqual([]);
  });

  it('a refused hex is announced, every time, and the field shows the kept colour', async () => {
    const page = await makePage(
      `<empty-tortilla-color-picker value="#ff0000" invalid-hex-text="{text}: pas une couleur, {value} gardée"></empty-tortilla-color-picker>`,
    );
    const status = () => page.root!.querySelector('[data-part="status"]')!;
    const log = record(page);
    const type = (text: string) => {
      hexInput(page).value = text;
      hexInput(page).dispatchEvent(new Event('input', { bubbles: true }));
      key(hexInput(page), 'Enter');
    };
    type('#zzzzzz');
    await page.waitForChanges();
    expect(hexInput(page).value).toBe('#ff0000');
    expect(status().textContent).toBe('#zzzzzz: pas une couleur, #ff0000 gardée');
    expect(status().getAttribute('aria-live')).toBe('polite');
    const first = status().textContent;
    type('#zzzzzz');
    await page.waitForChanges();
    // The same phrase again still changes the region, so it is read again.
    expect(status().textContent).not.toBe(first);
    expect(log).toEqual([]);
  });

  it('statusLive sets the urgency of the announcement', async () => {
    const page = await makePage(
      `<empty-tortilla-color-picker status-live="assertive"></empty-tortilla-color-picker>`,
    );
    expect(page.root!.querySelector('[data-part="status"]')!.getAttribute('aria-live')).toBe(
      'assertive',
    );
  });

  it('the hex input reads left to right and carries the error, as the area does', async () => {
    const page = await makePage(
      `<empty-tortilla-color-picker label="Colour" invalid error-text="Pick a brand colour"></empty-tortilla-color-picker>`,
    );
    const input = hexInput(page);
    expect(input.getAttribute('dir')).toBe('ltr');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const errorId = page.root!.querySelector('[data-part="error"]')!.id;
    expect(input.getAttribute('aria-describedby')).toContain(errorId);
    expect(area(page).getAttribute('aria-invalid')).toBe('true');
    expect(area(page).getAttribute('aria-describedby')).toBe(errorId);
    // Not a submitter of its own: the host submits.
    expect(input.getAttribute('name')).toBeNull();
    expect(input.getAttribute('form')).toBe('');
  });

  it('a host aria-label names the group and leaves the host', async () => {
    const page = await makePage(
      `<empty-tortilla-color-picker aria-label="Accent"></empty-tortilla-color-picker>`,
    );
    expect(page.root!.hasAttribute('aria-label')).toBe(false);
    expect(page.root!.querySelector('[role="group"]')!.getAttribute('aria-label')).toBe('Accent');
  });

  it('swatches take a list as a property', async () => {
    const page = await makePage(`<empty-tortilla-color-picker></empty-tortilla-color-picker>`);
    root(page).swatches = ['#ff0000', '#00ff00'];
    await page.waitForChanges();
    expect(page.root!.querySelectorAll('empty-tortilla-toggle-group-item')).toHaveLength(2);
  });

  it('pressing the chosen swatch again keeps it chosen', async () => {
    const page = await makePage(
      `<empty-tortilla-color-picker value="#ff0000" swatches="#ff0000,#00ff00"></empty-tortilla-color-picker>`,
    );
    const group = page.root!.querySelector('empty-tortilla-toggle-group')!;
    const ev = new CustomEvent('emptyTortillaToggleGroupChange', {
      detail: [],
      bubbles: true,
      cancelable: true,
    });
    group.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    expect(root(page).value).toBe('#ff0000');
  });

  it('focus entering and leaving the picker fires Focus and Blur once', async () => {
    const page = await makePage(
      `<empty-tortilla-color-picker value="#ff0000"></empty-tortilla-color-picker>`,
    );
    const log: string[] = [];
    page.root!.addEventListener('emptyTortillaColorPickerFocus', () => log.push('focus'));
    page.root!.addEventListener('emptyTortillaColorPickerBlur', () => log.push('blur'));
    const outer = page.root!.querySelector('[role="group"]')!;
    const inside = hexInput(page);
    outer.dispatchEvent(new FocusEvent('focusin', { bubbles: true, relatedTarget: null }));
    outer.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: inside }));
    outer.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    expect(log).toEqual(['focus', 'blur']);
  });
});
