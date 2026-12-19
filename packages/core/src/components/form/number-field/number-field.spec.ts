import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaNumberField } from './number-field';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaLabel } from '../label/label';
import { EmptyTortillaTextField } from '../text-field/text-field';

describe('empty-tortilla-number-field', () => {
  describe('rendering', () => {
    it('renders label, input and both buttons', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaNumberField,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-number-field label="Quantity"></empty-tortilla-number-field>`,
      });
      expect(page.root!.querySelector('label')).not.toBeNull();
      expect(page.root!.querySelector('input[role="spinbutton"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="increment-button"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="decrement-button"]')).not.toBeNull();
    });

    it('links label to input via htmlFor/id', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaNumberField,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-number-field label="Quantity"></empty-tortilla-number-field>`,
      });
      const label = page.root!.querySelector('label')!;
      const input = page.root!.querySelector('input')!;
      expect(label.getAttribute('for')).toBe(input.getAttribute('id'));
    });

    it('renders all data-part attributes', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaNumberField,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-number-field label="Qty" helper-text="Hint"></empty-tortilla-number-field>`,
      });
      const parts = ['input-wrapper', 'decrement-button', 'input', 'increment-button', 'helper'];
      for (const part of parts) {
        expect(page.root!.querySelector(`[data-part="${part}"]`)).not.toBeNull();
      }
      expect(page.root!.querySelector('empty-tortilla-label')).not.toBeNull();
    });
  });

  describe('increment / decrement', () => {
    it('increments value on increment button click', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaNumberField,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-number-field label="Qty" value="5" step="1"></empty-tortilla-number-field>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaNumberFieldChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      page.root!.querySelector<HTMLButtonElement>('[data-part="increment-button"]')!.click();
      expect(spy).toHaveBeenCalledWith(6);
    });

    it('decrements value on decrement button click', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaNumberField,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-number-field label="Qty" value="5" step="1"></empty-tortilla-number-field>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaNumberFieldChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      page.root!.querySelector<HTMLButtonElement>('[data-part="decrement-button"]')!.click();
      expect(spy).toHaveBeenCalledWith(4);
    });

    it('steps fractional values without float drift', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaNumberField,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-number-field label="Rate" value="0.2" step="0.1"></empty-tortilla-number-field>`,
      });
      const inc = page.root!.querySelector<HTMLButtonElement>('[data-part="increment-button"]')!;
      inc.click();
      inc.click();
      await page.waitForChanges();
      // 0.2 + 0.1 + 0.1 is 0.4000000000000001 in binary floats.
      expect((page.root as HTMLElement & { value: number }).value).toBe(0.4);
    });

    it('does not exceed max on increment', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaNumberField,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-number-field label="Qty" value="9" max="10" step="5"></empty-tortilla-number-field>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaNumberFieldChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      page.root!.querySelector<HTMLButtonElement>('[data-part="increment-button"]')!.click();
      expect(spy).toHaveBeenCalledWith(10);
    });

    it('marks the increment button aria-disabled (still focusable) when at max', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaNumberField,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-number-field label="Qty" value="10" max="10"></empty-tortilla-number-field>`,
      });
      const btn = page.root!.querySelector<HTMLButtonElement>('[data-part="increment-button"]')!;
      expect(btn.getAttribute('aria-disabled')).toBe('true');
      expect(btn.hasAttribute('disabled')).toBe(false);
      expect(btn.getAttribute('data-state')).toBe('disabled');
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaNumberFieldChange', spy);
      btn.click();
      expect(spy).not.toHaveBeenCalled();
    });

    it('marks the decrement button aria-disabled (still focusable) when at min', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaNumberField,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-number-field label="Qty" value="0" min="0"></empty-tortilla-number-field>`,
      });
      const btn = page.root!.querySelector<HTMLButtonElement>('[data-part="decrement-button"]')!;
      expect(btn.getAttribute('aria-disabled')).toBe('true');
      expect(btn.hasAttribute('disabled')).toBe(false);
    });
  });

  describe('locale, spinbutton and keyboard', () => {
    const COMPONENTS = [
      EmptyTortillaNumberField,
      EmptyTortillaTextField,
      EmptyTortillaLabel,
      EmptyTortillaField,
    ];
    const input = (page: any) =>
      page.root!.querySelector('[data-part="input"]') as HTMLInputElement;
    const key = async (page: any, k: string, shiftKey = false) => {
      input(page).dispatchEvent(
        new KeyboardEvent('keydown', { key: k, shiftKey, bubbles: true, cancelable: true }),
      );
      await page.waitForChanges();
    };

    it('is a text input with spinbutton semantics', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-number-field label="Qty" value="4" min="0" max="10"></empty-tortilla-number-field>`,
      });
      await page.waitForChanges();
      const el = input(page);
      expect(el.getAttribute('type')).toBe('text');
      expect(el.getAttribute('inputmode')).toBe('decimal');
      expect(el.getAttribute('role')).toBe('spinbutton');
      expect(el.getAttribute('aria-valuenow')).toBe('4');
      expect(el.getAttribute('aria-valuemin')).toBe('0');
      expect(el.getAttribute('aria-valuemax')).toBe('10');
      expect(el.hasAttribute('name')).toBe(false);
    });

    it('shows the value through Intl in the given locale, non-Latin digits included', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-number-field label="Qty" locale="ar-EG"></empty-tortilla-number-field>`,
      });
      page.root!.value = 1234.5;
      await page.waitForChanges();
      expect(input(page).value).toBe(
        (1234.5).toLocaleString('ar-EG', { maximumFractionDigits: 20 }),
      );
      expect(input(page).getAttribute('aria-valuetext')).toBe(input(page).value);
    });

    it('applies numberFormat (currency) and decimals', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-number-field label="Price" locale="de-DE" decimals="2"></empty-tortilla-number-field>`,
      });
      page.root!.numberFormat = { style: 'currency', currency: 'EUR' };
      page.root!.value = 1234.5;
      await page.waitForChanges();
      const expected = new Intl.NumberFormat('de-DE', {
        style: 'currency',
        currency: 'EUR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(1234.5);
      expect(input(page).value).toBe(expected);
    });

    it('parses typed text in the locale (group and decimal separators, native digits)', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-number-field label="Qty" locale="de-DE"></empty-tortilla-number-field>`,
      });
      const spy = vi.fn();
      // Typing reports through Input; Change waits for the commit.
      page.root!.addEventListener('emptyTortillaNumberFieldInput', (e: any) => spy(e.detail));
      const tf = page.root!.querySelector('empty-tortilla-text-field')!;
      tf.dispatchEvent(new CustomEvent('emptyTortillaTextFieldInput', { detail: '1.234,5' }));
      await page.waitForChanges();
      expect(page.root!.value).toBe(1234.5);
      tf.dispatchEvent(new CustomEvent('emptyTortillaTextFieldInput', { detail: '-7,25' }));
      await page.waitForChanges();
      expect(page.root!.value).toBe(-7.25);
      expect(spy).toHaveBeenLastCalledWith(-7.25);
    });

    describe('a plain "." or "," the locale gives no meaning to is the decimal separator', () => {
      const read = async (locale: string, text: string) => {
        const page = await newSpecPage({
          components: COMPONENTS,
          html: `<empty-tortilla-number-field label="Qty" locale="${locale}"></empty-tortilla-number-field>`,
        });
        const tf = page.root!.querySelector('empty-tortilla-text-field')!;
        tf.dispatchEvent(new CustomEvent('emptyTortillaTextFieldInput', { detail: text }));
        await page.waitForChanges();
        return {
          value: (page.root as any).value as number | null,
          bad: page.root!.querySelector('input')!.getAttribute('aria-invalid') === 'true',
        };
      };

      it.each([
        // Arabic and Persian: the locale's own marks are U+066B and U+066C.
        ['ar-EG', '1.5', 1.5],
        ['ar-EG', '1,5', 1.5],
        ['ar-EG', '1٫5', 1.5],
        ['ar-EG', '١٫٥', 1.5],
        ['ar-EG', '١.٥', 1.5],
        ['ar-EG', '1٬234٫5', 1234.5],
        ['ar-EG', '1٬234.5', 1234.5],
        ['ar-EG', '.5', 0.5],
        ['fa-IR', '1.5', 1.5],
        ['fa-IR', '1,5', 1.5],
        ['fa-IR', '۱٫۵', 1.5],
        // French groups with a space and marks decimals with a comma: the point is free.
        ['fr-FR', '1.5', 1.5],
        ['fr-FR', '1,5', 1.5],
        ['fr-FR', '1 234.5', 1234.5],
        // Swiss German groups with an apostrophe and marks decimals with a point: the comma is free.
        ['de-CH', '3,5', 3.5],
        ['de-CH', '3.5', 3.5],
      ])('%s reads "%s" as %d', async (locale, text, expected) => {
        expect(await read(locale, text)).toEqual({ value: expected, bad: false });
      });

      it.each([
        // Both are the locale's own: each keeps its meaning.
        ['de-DE', '3.000,5', 3000.5],
        ['de-DE', '1.500', 1500],
        ['de-DE', '1.234.567', 1234567],
        ['en-US', '1,234.5', 1234.5],
        ['en-US', '1,234,567', 1234567],
        ['en-US', '12,345', 12345],
        // Spanish does not group four digits itself; typed grouped, they read.
        ['es-ES', '1.234', 1234],
      ])('%s reads "%s" as %d', async (locale, text, expected) => {
        expect(await read(locale, text)).toEqual({ value: expected, bad: false });
      });

      it.each([
        ['ar-EG', '1.2.3'],
        ['ar-EG', '1,2.3'],
        ['ar-EG', '1٫2.3'],
        ['fr-FR', '1.2,3'],
      ])('%s refuses "%s": one decimal separator at most', async (locale, text) => {
        expect(await read(locale, text)).toEqual({ value: null, bad: true });
      });

      it('a free mark on its own is a number on its way, not an error', async () => {
        expect(await read('ar-EG', '.')).toEqual({ value: null, bad: false });
        expect(await read('fr-FR', '.')).toEqual({ value: null, bad: false });
      });
    });

    describe('a group separator is one only where it groups', () => {
      const field = async (locale: string) => {
        const page = await newSpecPage({
          components: COMPONENTS,
          html: `<empty-tortilla-number-field label="Qty" locale="${locale}" value="7"></empty-tortilla-number-field>`,
        });
        const tf = page.root!.querySelector('empty-tortilla-text-field')!;
        const state = () => ({
          value: (page.root as any).value as number | null,
          bad: page.root!.querySelector('input')!.getAttribute('aria-invalid') === 'true',
        });
        const type = async (text: string) => {
          tf.dispatchEvent(new CustomEvent('emptyTortillaTextFieldInput', { detail: text }));
          await page.waitForChanges();
          return state();
        };
        const commit = async () => {
          tf.dispatchEvent(new CustomEvent('emptyTortillaTextFieldChange', { detail: '' }));
          await page.waitForChanges();
          return state();
        };
        return { page, type, commit };
      };

      it.each([
        // The other convention's decimal mark, after more digits than a group has: never a
        // group separator, whatever follows.
        ['de-DE', '3000.5'],
        ['de-DE', '3000.500'],
        ['de-DE', '1234.567'],
        ['en-US', '1000,5'],
        ['en-US', '1234,567'],
        // A group that is too long, or one too short before another.
        ['en-US', '1,2345'],
        ['en-US', '1,23,456'],
        ['de-DE', '1.5,5'],
        ['de-DE', '1.50,5'],
      ])('%s refuses "%s" as it is typed', async (locale, text) => {
        const { type } = await field(locale);
        expect(await type(text)).toEqual({ value: null, bad: true });
      });

      it.each([
        ['de-DE', '1.5'],
        ['de-DE', '1.50'],
        ['de-DE', '12.34'],
        ['en-US', '1,5'],
        ['en-US', '1,'],
        ['en-US', '1,234,5'],
      ])(
        '%s: "%s" is a number on its way while typed, refused once committed',
        async (locale, text) => {
          const { page, type, commit } = await field(locale);
          const changes: unknown[] = [];
          page.root!.addEventListener('emptyTortillaNumberFieldChange', (e) =>
            changes.push((e as CustomEvent).detail),
          );
          expect(await type(text)).toEqual({ value: null, bad: false });
          expect(await commit()).toEqual({ value: null, bad: true });
          // The text stays for the user to fix; the committed 7 is gone, said once.
          expect(page.root!.querySelector('input')!.value).toBe(text);
          expect(changes).toEqual([null]);
          expect(await commit()).toEqual({ value: null, bad: true });
          expect(changes).toEqual([null]);
        },
      );

      it('a grouped number typed key by key ends on its value with no error on the way', async () => {
        const { type, commit } = await field('en-US');
        const seen = [];
        for (const text of ['1', '1,', '1,0', '1,00', '1,000', '1,000.', '1,000.5']) {
          seen.push(await type(text));
        }
        expect(seen.map((s) => s.value)).toEqual([1, null, null, null, 1000, 1000, 1000.5]);
        expect(seen.some((s) => s.bad)).toBe(false);
        expect(await commit()).toEqual({ value: 1000.5, bad: false });
      });

      it('the fix of a refused text clears the error', async () => {
        const { type, commit } = await field('de-DE');
        await type('1.5');
        expect(await commit()).toEqual({ value: null, bad: true });
        expect(await type('1,5')).toEqual({ value: 1.5, bad: false });
        expect(await commit()).toEqual({ value: 1.5, bad: false });
      });

      it('takes the group sizes from the locale: Indian grouping, and the plain one typed there', async () => {
        const { type } = await field('en-IN');
        expect(await type('12,34,567')).toEqual({ value: 1234567, bad: false });
        expect(await type('1,23,456.5')).toEqual({ value: 123456.5, bad: false });
        expect(await type('1,234,567')).toEqual({ value: 1234567, bad: false });
        expect(await type('123,456')).toEqual({ value: 123456, bad: false });
        // The last group is three digits there too.
        expect(await type('12,34')).toEqual({ value: null, bad: false });
        expect(await type('1234,56')).toEqual({ value: null, bad: true });
      });

      it('holds for every non-space group separator: the apostrophe, the Arabic mark', async () => {
        const mark = (locale: string) =>
          new Intl.NumberFormat(locale).formatToParts(1234567).find((p) => p.type === 'group')!
            .value;
        const swiss = await field('de-CH');
        const q = mark('de-CH');
        expect(await swiss.type(`1${q}234${q}567.5`)).toEqual({ value: 1234567.5, bad: false });
        expect(await swiss.type(`1234${q}5`)).toEqual({ value: null, bad: true });
        const arabic = await field('ar-EG');
        expect(await arabic.type('1٬234٫5')).toEqual({ value: 1234.5, bad: false });
        expect(await arabic.type('1234٬5')).toEqual({ value: null, bad: true });
      });

      it('a space that groups still carries nothing', async () => {
        const { type } = await field('fr-FR');
        expect(await type('1 234,5')).toEqual({ value: 1234.5, bad: false });
        expect(await type('12 34,5')).toEqual({ value: 1234.5, bad: false });
      });

      it('a step from a number on its way starts from no value, as from refused text', async () => {
        const { page, type } = await field('en-US');
        await type('1,5');
        page
          .root!.querySelector('input')!
          .dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
        await page.waitForChanges();
        expect((page.root as any).value).toBe(1);
        expect(page.root!.querySelector('input')!.getAttribute('aria-invalid')).toBe(null);
      });
    });

    it('parses Arabic-Indic digits', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-number-field label="Qty" locale="ar-EG"></empty-tortilla-number-field>`,
      });
      const tf = page.root!.querySelector('empty-tortilla-text-field')!;
      tf.dispatchEvent(
        new CustomEvent('emptyTortillaTextFieldInput', { detail: (42).toLocaleString('ar-EG') }),
      );
      await page.waitForChanges();
      expect(page.root!.value).toBe(42);
    });

    it('divides a typed percent by 100', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-number-field label="Rate" locale="en-US"></empty-tortilla-number-field>`,
      });
      page.root!.numberFormat = { style: 'percent' };
      await page.waitForChanges();
      const tf = page.root!.querySelector('empty-tortilla-text-field')!;
      tf.dispatchEvent(new CustomEvent('emptyTortillaTextFieldInput', { detail: '25%' }));
      await page.waitForChanges();
      expect(page.root!.value).toBe(0.25);
    });

    it('steps with the arrows, large-steps with Shift and PageUp/PageDown, jumps with Home/End', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-number-field label="Qty" value="50" min="0" max="100" step="2"></empty-tortilla-number-field>`,
      });
      await page.waitForChanges();
      await key(page, 'ArrowUp');
      expect(page.root!.value).toBe(52);
      await key(page, 'ArrowDown');
      expect(page.root!.value).toBe(50);
      await key(page, 'ArrowUp', true);
      expect(page.root!.value).toBe(70);
      await key(page, 'PageDown');
      expect(page.root!.value).toBe(50);
      page.root!.largeStep = 5;
      await key(page, 'PageUp');
      // The step grid (min 0, step 2) holds for a large step too: 55 is off it.
      expect(page.root!.value).toBe(54);
      await key(page, 'End');
      expect(page.root!.value).toBe(100);
      await key(page, 'Home');
      expect(page.root!.value).toBe(0);
    });

    it('leaves modified keys and a composing IME to the text input', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-number-field label="Qty" value="50" min="0" max="100"></empty-tortilla-number-field>`,
      });
      await page.waitForChanges();
      const press = async (init: Record<string, unknown>, composing = false) => {
        const ev = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
        if (composing) Object.defineProperty(ev, 'isComposing', { value: true });
        input(page).dispatchEvent(ev);
        await page.waitForChanges();
        return ev.defaultPrevented;
      };
      // Shift+Home / Shift+End select to the start / end of the text.
      expect(await press({ key: 'Home', shiftKey: true })).toBe(false);
      expect(await press({ key: 'End', shiftKey: true })).toBe(false);
      // Cmd+ArrowUp is caret-to-start on macOS; Alt and Ctrl combinations are not the field's.
      expect(await press({ key: 'ArrowUp', ctrlKey: true })).toBe(false);
      expect(await press({ key: 'ArrowDown', altKey: true })).toBe(false);
      expect(await press({ key: 'ArrowUp', metaKey: true })).toBe(false);
      expect(await press({ key: 'PageUp', ctrlKey: true })).toBe(false);
      expect(await press({ key: 'ArrowDown' }, true)).toBe(false);
      expect(page.root!.value).toBe(50);
      // The documented Shift+Arrow large step stays.
      expect(await press({ key: 'ArrowUp', shiftKey: true })).toBe(true);
      expect(page.root!.value).toBe(60);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — default', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaNumberField,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-number-field label="Quantity"></empty-tortilla-number-field>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — disabled', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaNumberField,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-number-field label="Quantity" disabled></empty-tortilla-number-field>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — invalid', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaNumberField,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-number-field label="Quantity" invalid error-text="Must be positive"></empty-tortilla-number-field>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
  describe('form-level disable', () => {
    // Regression: formDisabledCallback used to write the reflected `disabled` prop,
    // which left a `disabled` attribute on the host — indistinguishable from one the
    // consumer set — so the platform never reported the change back and re-enabling
    // the surrounding <fieldset>/form left the control disabled forever.
    it('applies and then releases a disable coming from the form', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaNumberField,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-number-field label="Quantity"></empty-tortilla-number-field>`,
      });
      const instance = page.rootInstance as { formDisabledCallback(disabled: boolean): void };

      instance.formDisabledCallback(true);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-state="disabled"]')).not.toBeNull();
      // The prop stays the consumer's alone — no attribute left on the host.
      expect(page.root!.hasAttribute('disabled')).toBe(false);

      instance.formDisabledCallback(false);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-state="disabled"]')).toBeNull();
    });

    it('stays disabled while the disabled prop is set, whatever the form says', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaNumberField,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-number-field disabled label="Quantity"></empty-tortilla-number-field>`,
      });
      const instance = page.rootInstance as { formDisabledCallback(disabled: boolean): void };
      instance.formDisabledCallback(true);
      await page.waitForChanges();
      instance.formDisabledCallback(false);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-state="disabled"]')).not.toBeNull();
    });
  });

  describe('pointer steps on click, announcements, keyboard override, digits', () => {
    const COMPONENTS = [
      EmptyTortillaNumberField,
      EmptyTortillaTextField,
      EmptyTortillaLabel,
      EmptyTortillaField,
    ];
    const make = async (attrs: string) => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-number-field label="Qty" ${attrs}></empty-tortilla-number-field>`,
      });
      await page.waitForChanges();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaNumberFieldChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      return { page, spy };
    };
    const btn = (page: any, part: string) =>
      page.root!.querySelector(`[data-part="${part}"]`) as HTMLButtonElement;
    const pointer = (el: Element, type: string) =>
      el.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { button: 0 }));
    const click = (el: Element, detail: number) =>
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail }));

    afterEach(() => vi.useRealTimers());

    it('a pointerdown alone does not step; the click does', async () => {
      const { page, spy } = await make('value="5"');
      pointer(btn(page, 'increment-button'), 'pointerdown');
      expect(spy).not.toHaveBeenCalled();
      pointer(btn(page, 'increment-button'), 'pointercancel');
      click(btn(page, 'increment-button'), 0);
      expect(spy.mock.calls).toEqual([[6]]);
    });

    it('a hold repeats after 400 ms; only the click that ends that hold is swallowed', async () => {
      vi.useFakeTimers();
      const { page, spy } = await make('value="5"');
      const inc = btn(page, 'increment-button');
      pointer(inc, 'pointerdown');
      vi.advanceTimersByTime(399);
      expect(spy).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      expect(spy.mock.calls).toEqual([[6]]);
      pointer(inc, 'pointerup');
      click(inc, 1);
      expect(spy.mock.calls).toEqual([[6]]);
      // A keyboard or AT activation is a click with detail 0: never swallowed.
      click(inc, 0);
      expect(spy.mock.calls).toEqual([[6], [7]]);
    });

    it('a hold that ends off the button leaves no flag behind to swallow the next activation', async () => {
      vi.useFakeTimers();
      const { page, spy } = await make('value="5"');
      const inc = btn(page, 'increment-button');
      pointer(inc, 'pointerdown');
      vi.advanceTimersByTime(400);
      pointer(inc, 'pointerleave');
      click(inc, 1);
      expect(spy.mock.calls).toEqual([[6], [7]]);
    });

    it('a finger that lifts also leaves the button: the click that follows still adds no step', async () => {
      vi.useFakeTimers();
      const { page, spy } = await make('value="5"');
      const inc = btn(page, 'increment-button');
      const status = () => page.root!.querySelector('[data-part="step-status"]')!;
      pointer(inc, 'pointerdown');
      vi.advanceTimersByTime(400 + 60);
      expect(spy.mock.calls).toEqual([[6], [7]]);
      // A touch release: pointerup, then the pointer is gone (pointerleave), then the click.
      pointer(inc, 'pointerup');
      pointer(inc, 'pointerleave');
      click(inc, 1);
      expect(spy.mock.calls).toEqual([[6], [7]]);
      vi.useRealTimers();
      await page.waitForChanges();
      // Said once, as the hold ended.
      expect(status().textContent!.trim()).toBe('7');
    });

    it('a hold is announced at its release, click or no click, and leaves nothing behind', async () => {
      vi.useFakeTimers();
      const { page, spy } = await make('value="5"');
      const inc = btn(page, 'increment-button');
      const status = () => page.root!.querySelector('[data-part="step-status"]')!;
      pointer(inc, 'pointerdown');
      vi.advanceTimersByTime(400);
      pointer(inc, 'pointerup');
      // No click follows (a phone after a long press). A pointer click much later, with no
      // press of its own before it, is a step.
      vi.advanceTimersByTime(1500);
      click(inc, 1);
      expect(spy.mock.calls).toEqual([[6], [7]]);
      vi.useRealTimers();
      await page.waitForChanges();
      expect(status().textContent!.trim()).toBe('7');
    });

    it('a press that leaves the button and comes back up on it is one click, one step', async () => {
      vi.useFakeTimers();
      const { page, spy } = await make('value="5"');
      const inc = btn(page, 'increment-button');
      pointer(inc, 'pointerdown');
      vi.advanceTimersByTime(400);
      pointer(inc, 'pointerleave');
      // Back over the button, still down: nothing repeats, and the release brings a click.
      vi.advanceTimersByTime(1000);
      expect(spy.mock.calls).toEqual([[6]]);
      pointer(inc, 'pointerup');
      click(inc, 1);
      expect(spy.mock.calls).toEqual([[6], [7]]);
    });

    it('a step from a button is announced in the locale; the arrows on the input are not', async () => {
      const { page } = await make('value="1234" locale="de-DE"');
      const status = () => page.root!.querySelector('[data-part="step-status"]')!;
      expect(status().getAttribute('role')).toBe('status');
      btn(page, 'increment-button').click();
      await page.waitForChanges();
      expect(status().textContent).toBe('1.235');
      page
        .root!.querySelector('[data-part="input"]')!
        .dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }),
        );
      await page.waitForChanges();
      expect(status().textContent).toBe('1.235');
      expect((page.root as any).value).toBe(1236);
    });

    it('fieldInputMode overrides the inputmode; the default is unchanged', async () => {
      const { page } = await make('value="1"');
      const input = () => page.root!.querySelector('[data-part="input"]')!;
      expect(input().getAttribute('inputmode')).toBe('decimal');
      (page.root as any).fieldInputMode = 'text';
      await page.waitForChanges();
      expect(input().getAttribute('inputmode')).toBe('text');
    });

    it('autocomplete goes through the text-field prop', async () => {
      const { page } = await make('value="1"');
      expect((page.root!.querySelector('empty-tortilla-text-field') as any).autocomplete).toBe(
        'off',
      );
      expect(page.root!.querySelector('[data-part="input"]')!.getAttribute('autocomplete')).toBe(
        'off',
      );
    });

    it('Persian digits typed on an English field are a number', async () => {
      const { page } = await make('');
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaNumberFieldInput', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      const field = page.root!.querySelector('empty-tortilla-text-field')!;
      field.dispatchEvent(
        new CustomEvent('emptyTortillaTextFieldInput', { detail: '۱۲', bubbles: true }),
      );
      await page.waitForChanges();
      expect(spy).toHaveBeenLastCalledWith(12);
    });
  });

  describe('the value model', () => {
    const COMPONENTS = [
      EmptyTortillaNumberField,
      EmptyTortillaTextField,
      EmptyTortillaLabel,
      EmptyTortillaField,
    ];
    const setup = async (attrs: string) => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-number-field label="Qty" ${attrs}></empty-tortilla-number-field>`,
      });
      await page.waitForChanges();
      const log: string[] = [];
      for (const name of ['Input', 'Change'])
        page.root!.addEventListener(`emptyTortillaNumberField${name}`, (e: Event) =>
          log.push(`${name.toLowerCase()}:${(e as CustomEvent).detail}`),
        );
      const tf = page.root!.querySelector('empty-tortilla-text-field')!;
      const type = async (text: string) => {
        tf.dispatchEvent(new CustomEvent('emptyTortillaTextFieldInput', { detail: text }));
        await page.waitForChanges();
      };
      const commit = async () => {
        tf.dispatchEvent(new CustomEvent('emptyTortillaTextFieldChange', { detail: '' }));
        await page.waitForChanges();
      };
      return { page, log, type, commit, input: () => page.root!.querySelector('input')! };
    };

    it('does not clamp while typing; the commit brings the value into range', async () => {
      const { page, log, type, commit, input } = await setup('min="10" max="100"');
      await type('2');
      expect(page.root!.value).toBe(2);
      expect(log).toEqual(['input:2']);
      await type('25');
      expect(page.root!.value).toBe(25);
      await commit();
      expect(log).toEqual(['input:2', 'input:25', 'change:25']);
      await type('250');
      await commit();
      expect(page.root!.value).toBe(100);
      expect(input().value).toBe('100');
      expect(log.slice(-2)).toEqual(['input:100', 'change:100']);
    });

    it('rounds to the digits shown, a percent two more', async () => {
      const { page, type, commit, input } = await setup('locale="en-US" decimals="1"');
      page.root!.numberFormat = { style: 'percent' };
      await page.waitForChanges();
      await type('7.5');
      await commit();
      expect(page.root!.value).toBe(0.075);
      expect(input().value).toBe('7.5%');
      page.root!.numberFormat = '{"style":"currency","currency":"USD"}';
      page.root!.decimals = undefined;
      await page.waitForChanges();
      await type('1.239');
      await commit();
      expect(page.root!.value).toBe(1.24);
      expect(input().value).toBe('$1.24');
    });

    it('steps on the grid that starts at min', async () => {
      const { page, input } = await setup('min="1" step="5" value="3"');
      input().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
      await page.waitForChanges();
      expect(page.root!.value).toBe(6);
      input().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      expect(page.root!.value).toBe(1);
    });

    it('text that is not a number is no value and bad input, never a wrong number', async () => {
      const { page, type } = await setup('locale="en-US"');
      for (const text of ['1e3', '1.2K', '2026-01', '1.2E3']) {
        await type(text);
        expect([text, page.root!.value]).toEqual([text, null]);
        expect(page.root!.querySelector('input')!.getAttribute('aria-invalid')).toBe('true');
      }
      page.root!.numberFormat = { style: 'currency', currency: 'USD' };
      await page.waitForChanges();
      await type('($5.00)');
      expect(page.root!.value).toBe(-5);
      await type('-$1,234.50');
      expect(page.root!.value).toBe(-1234.5);
      await type('-');
      expect(page.root!.value).toBe(null);
      expect(page.root!.querySelector('input')!.getAttribute('aria-invalid')).toBe(null);
    });

    it('value="" is no value, not NaN', async () => {
      const { page, input } = await setup('value=""');
      expect(page.root!.value).toBe(null);
      expect(input().getAttribute('aria-valuenow')).toBe(null);
      expect(input().value).toBe('');
      page.root!.value = NaN;
      await page.waitForChanges();
      expect(page.root!.value).toBe(null);
    });

    it('starts from defaultValue; a prevented Change restores the committed value', async () => {
      const { page, type, commit, input } = await setup('default-value="4"');
      expect(page.root!.value).toBe(4);
      page.root!.addEventListener('emptyTortillaNumberFieldChange', (e) => e.preventDefault());
      await type('9');
      await commit();
      expect(page.root!.value).toBe(4);
      expect(input().value).toBe('4');
    });

    it('no event at load or for a programmatic write; reset emits only when changed', async () => {
      const { page, log, type, commit } = await setup('value="3"');
      page.root!.value = 8;
      await page.waitForChanges();
      expect(log).toEqual([]);
      page.root!.value = 3;
      await page.waitForChanges();
      (page.root as any).formResetCallback();
      expect(log).toEqual([]);
      await type('5');
      await commit();
      log.length = 0;
      (page.root as any).formResetCallback();
      await page.waitForChanges();
      expect(page.root!.value).toBe(3);
      expect(log).toEqual(['change:3']);
    });

    it('a restored state puts the number back, with no event', async () => {
      const { page, log, input } = await setup('');
      (page.root as any).formStateRestoreCallback('["12.5"]');
      await page.waitForChanges();
      expect(page.root!.value).toBe(12.5);
      expect(input().value).toBe('12.5');
      expect(log).toEqual([]);
    });

    it('moves a host aria-label to the input and passes no name down', async () => {
      const { page, input } = await setup('aria-label="Count" name="n"');
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
      expect(input().getAttribute('aria-label')).toBe('Count');
      expect(input().hasAttribute('name')).toBe(false);
      expect(page.root!.querySelector('empty-tortilla-text-field')!.getAttribute('form')).toBe('');
    });
  });
});
