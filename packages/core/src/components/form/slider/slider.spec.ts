import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaSlider } from './slider';
import { EmptyTortillaLabel } from '../label/label';

describe('empty-tortilla-slider', () => {
  describe('rendering', () => {
    it('renders input type="range"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Volume"></empty-tortilla-slider>`,
      });
      const input = page.root!.querySelector('input[type="range"]');
      expect(input).not.toBeNull();
    });

    it('aria-valuemin present via native input min attribute', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Volume" min="10"></empty-tortilla-slider>`,
      });
      const input = page.root!.querySelector('input[type="range"]')!;
      expect(input.getAttribute('min')).toBe('10');
    });

    it('aria-valuemax present via native input max attribute', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Volume" max="200"></empty-tortilla-slider>`,
      });
      const input = page.root!.querySelector('input[type="range"]')!;
      expect(input.getAttribute('max')).toBe('200');
    });

    it('default value is min (0)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Volume"></empty-tortilla-slider>`,
      });
      expect(page.rootInstance.currentValue).toBe(0);
    });

    it('defaultValue sets initial currentValue', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Volume" default-value="40"></empty-tortilla-slider>`,
      });
      expect(page.rootInstance.currentValue).toBe(40);
    });

    it('controlled value prop sets currentValue', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Volume" value="75"></empty-tortilla-slider>`,
      });
      expect(page.rootInstance.currentValue).toBe(75);
    });

    it('step prop set on input', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Volume" step="5"></empty-tortilla-slider>`,
      });
      const input = page.root!.querySelector('input[type="range"]')!;
      expect(input.getAttribute('step')).toBe('5');
    });

    it('disabled sets disabled on input', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Volume" disabled></empty-tortilla-slider>`,
      });
      const input = page.root!.querySelector('input[type="range"]')!;
      expect(input.hasAttribute('disabled')).toBe(true);
    });

    it('data-state="disabled" when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Volume" disabled></empty-tortilla-slider>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="slider"]')!
          .getAttribute('data-state'),
      ).toBe('disabled');
    });

    it('data-state="default" when not disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Volume"></empty-tortilla-slider>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="slider"]')!
          .getAttribute('data-state'),
      ).toBe('default');
    });

    it('showOutput renders output element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Volume" show-output></empty-tortilla-slider>`,
      });
      expect(page.root!.querySelector('[data-part="output"]')).not.toBeNull();
    });

    it('output element not rendered when showOutput is false', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Volume"></empty-tortilla-slider>`,
      });
      expect(page.root!.querySelector('[data-part="output"]')).toBeNull();
    });

    it('label renders with htmlFor matching input id', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Volume"></empty-tortilla-slider>`,
      });
      const label = page.root!.querySelector('label')! as HTMLLabelElement;
      const input = page.root!.querySelector('input[type="range"]')!;
      expect(label.getAttribute('for')).toBe(input.getAttribute('id'));
    });
  });

  describe('class props', () => {
    it('applies class props to their elements', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Volume" outer-class="my-root" control-class="my-control" track-class="my-track" input-class="my-input" label-class="my-label"></empty-tortilla-slider>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="slider"]')!
          .classList.contains('my-root'),
      ).toBe(true);
      expect(
        page.root!.querySelector('[data-part="control"]')!.classList.contains('my-control'),
      ).toBe(true);
      expect(page.root!.querySelector('[data-part="track"]')!.classList.contains('my-track')).toBe(
        true,
      );
      expect(page.root!.querySelector('input[type="range"]')!.classList.contains('my-input')).toBe(
        true,
      );
      expect(page.root!.querySelector('label')!.classList.contains('my-label')).toBe(true);
    });
  });

  describe('accessibility', () => {
    it('passes axe — with label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Volume"></empty-tortilla-slider>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — disabled, with label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Volume" disabled></empty-tortilla-slider>`,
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
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Volume"></empty-tortilla-slider>`,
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
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider disabled label="Volume"></empty-tortilla-slider>`,
      });
      const instance = page.rootInstance as { formDisabledCallback(disabled: boolean): void };
      instance.formDisabledCallback(true);
      await page.waitForChanges();
      instance.formDisabledCallback(false);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-state="disabled"]')).not.toBeNull();
    });
  });
  describe('readonly', () => {
    // Read-only locks the value without switching the control off — it stays
    // focusable and is announced read-only rather than disabled.
    it('refuses the change and is marked read-only, not disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Volume" value="30" readonly></empty-tortilla-slider>`,
      });
      const input = page.root!.querySelector('input')! as HTMLInputElement;
      input.value = '80';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect((page.root as HTMLEmptyTortillaSliderElement).value).toBe(30);
      expect(input.getAttribute('aria-readonly')).toBe('true');
      expect(page.root!.querySelectorAll('[disabled]')).toHaveLength(0);
    });
  });

  describe('range mode', () => {
    const mount = async (attrs: string) => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Price" range ${attrs}></empty-tortilla-slider>`,
      });
      return page;
    };
    const inputs = (page: any) =>
      Array.from(page.root!.querySelectorAll('[data-part="input"]')) as HTMLInputElement[];

    it('renders two inputs, one per end, each with its own accessible name', async () => {
      const page = await mount('value="20,80"');
      const [start, end] = inputs(page);
      expect(inputs(page)).toHaveLength(2);
      expect(start.getAttribute('data-thumb')).toBe('start');
      expect(end.getAttribute('data-thumb')).toBe('end');
      expect(start.getAttribute('aria-label')).toBe('Price minimum');
      expect(end.getAttribute('aria-label')).toBe('Price maximum');
      expect(start.getAttribute('aria-valuenow')).toBe('20');
      expect(end.getAttribute('aria-valuenow')).toBe('80');
      expect(page.root!.querySelector('label')!.getAttribute('for')).toBe(start.id);
      expect(end.id).toBe(`${start.id}-end`);
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="slider"]')!
          .getAttribute('data-range'),
      ).toBe('true');
    });

    it('accepts the pair as a property and as a comma-separated attribute, sorted and clamped', async () => {
      const page = await mount('value="90,10" min="0" max="50"');
      let [start, end] = inputs(page);
      expect([start.value, end.value]).toEqual(['10', '50']);
      (page.root as any).value = [5, 30];
      await page.waitForChanges();
      [start, end] = inputs(page);
      expect([start.value, end.value]).toEqual(['5', '30']);
    });

    it('spans the range fill between the thumbs and places two thumbs', async () => {
      const page = await mount('value="20,80"');
      const fill = page.root!.querySelector<HTMLElement>('[data-part="range"]')!;
      expect(fill.style.insetInlineStart).toBe('20%');
      // Logical, like the inset: a track turned by its writing mode sizes the fill too.
      expect(fill.style.inlineSize).toBe('60%');
      expect(fill.style.width).toBe('');
      const thumbs = page.root!.querySelectorAll<HTMLElement>('[data-part="thumb"]');
      expect(thumbs).toHaveLength(2);
      expect(thumbs[0].getAttribute('data-thumb')).toBe('start');
      expect(thumbs[0].style.insetInlineStart).toBe('20%');
      expect(thumbs[1].getAttribute('data-thumb')).toBe('end');
      expect(thumbs[1].style.insetInlineStart).toBe('80%');
    });

    it('reads the pair in the output through rangeOutputFormat', async () => {
      const page = await mount('value="20,80" show-output range-output-format="{start} to {end}"');
      const output = page.root!.querySelector('[data-part="output"]')!;
      expect(output.textContent).toBe('20 to 80');
      const [start, end] = inputs(page);
      expect(output.getAttribute('for')).toBe(`${start.id} ${end.id}`);
    });

    it('a thumb never crosses the other: the pair stays ascending and the input snaps back', async () => {
      const page = await mount('value="20,80"');
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaSliderInput', spy);
      const [start, end] = inputs(page);
      start.value = '95';
      start.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect(start.value).toBe('80');
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toEqual([80, 80]);
      end.value = '5';
      end.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      // Already at the start thumb: nothing moved, nothing emitted.
      expect(end.value).toBe('80');
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('arrow keys move one end within the other; Home and End stop at the other thumb', async () => {
      const page = await mount('value="20,80" step="5"');
      const input = vi.fn();
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaSliderInput', input);
      page.root!.addEventListener('emptyTortillaSliderChange', change);
      const [start, end] = inputs(page);
      end.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await page.waitForChanges();
      expect(input.mock.calls[0][0].detail).toEqual([20, 85]);
      // Every key change commits.
      expect(change.mock.calls[0][0].detail).toEqual([20, 85]);
      end.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
      await page.waitForChanges();
      expect(change.mock.calls[1][0].detail).toEqual([20, 20]);
      start.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
      await page.waitForChanges();
      // The end thumb sits at 20, so End for the start thumb is 20 — already there, no event.
      expect(change).toHaveBeenCalledTimes(2);
      start.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      await page.waitForChanges();
      expect(input.mock.calls.at(-1)![0].detail).toEqual([15, 20]);
    });

    it('readonly puts a moved end straight back', async () => {
      const page = await mount('value="20,80" readonly');
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaSliderInput', spy);
      const [, end] = inputs(page);
      end.value = '60';
      end.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect(end.value).toBe('80');
      expect(spy).not.toHaveBeenCalled();
    });

    it('form reset returns to the default pair and reports it', async () => {
      const page = await mount('default-value="30,40"');
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaSliderChange', spy);
      (page.rootInstance as any)._setThumb('end', 90);
      await page.waitForChanges();
      expect(inputs(page)[1].value).toBe('90');
      (page.rootInstance as any).formResetCallback();
      await page.waitForChanges();
      expect(inputs(page).map((i) => i.value)).toEqual(['30', '40']);
      expect(spy.mock.calls[0][0].detail).toEqual([30, 40]);
    });

    it('passes axe with two named thumbs', async () => {
      const page = await mount('value="20,80" show-output');
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });

  const norm = (t: string | null | undefined) => (t ?? '').replace(/\s/g, ' ');
  describe('number formatting', () => {
    it('reads the value through Intl for locale and numberFormat, in the output and aria-valuetext', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Price" value="1234.5" max="5000" step="0.5" locale="de-DE" show-output></empty-tortilla-slider>`,
      });
      expect(page.root!.querySelector('[data-part="output"]')!.textContent).toBe('1.234,5');
      expect(page.root!.querySelector('input')!.getAttribute('aria-valuetext')).toBe('1.234,5');
      (page.root as any).numberFormat = { style: 'currency', currency: 'EUR' };
      await page.waitForChanges();
      expect(norm(page.root!.querySelector('[data-part="output"]')!.textContent)).toBe(
        '1.234,50 €',
      );
    });
  });

  describe('large step, marks, restrictToMarks, minStepsBetweenThumbs', () => {
    const make = async (attrs: string, props: Record<string, unknown> = {}) => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Level" ${attrs}></empty-tortilla-slider>`,
      });
      Object.assign(page.root as any, props);
      await page.waitForChanges();
      return page;
    };
    const ins = (page: any) =>
      Array.from(page.root!.querySelectorAll('input[type="range"]')) as HTMLInputElement[];
    const press = async (page: any, el: HTMLElement, key: string, shiftKey = false) => {
      el.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true }));
      await page.waitForChanges();
    };

    it('Shift+Arrow and PageUp/PageDown move ten steps, clamped to the ends', async () => {
      const page = await make('value="50" step="2"');
      const [input] = ins(page);
      await press(page, input, 'ArrowRight', true);
      expect(input.getAttribute('aria-valuenow')).toBe('70');
      await press(page, input, 'PageDown');
      expect(input.getAttribute('aria-valuenow')).toBe('50');
      await press(page, input, 'PageUp');
      await press(page, input, 'PageUp');
      expect(input.getAttribute('aria-valuenow')).toBe('90');
      await press(page, input, 'PageUp');
      expect(input.getAttribute('aria-valuenow')).toBe('100');
    });

    it('largeStep overrides the ten-step default', async () => {
      const page = await make('value="50" large-step="25"');
      const [input] = ins(page);
      await press(page, input, 'PageUp');
      expect(input.getAttribute('aria-valuenow')).toBe('75');
    });

    it('PageUp/PageDown move each thumb of a range within its reach', async () => {
      const page = await make('range value="20,40"');
      const [start, end] = ins(page);
      await press(page, start, 'PageUp');
      expect(start.getAttribute('aria-valuenow')).toBe('30');
      await press(page, start, 'PageUp');
      expect(start.getAttribute('aria-valuenow')).toBe('40');
      await press(page, end, 'PageDown');
      expect(end.getAttribute('aria-valuenow')).toBe('40');
    });

    it('renders marks as aria-hidden ticks; object marks get a formatted label', async () => {
      const page = await make('value="30"', {
        marks: [0, { value: 50 }, { value: 100, label: 'Max' }, 150],
        numberFormat: { style: 'percent' },
        min: 0,
        max: 100,
      });
      const wrap = page.root!.querySelector('[data-part="marks"]')!;
      expect(wrap.getAttribute('aria-hidden')).toBe('true');
      const marks = page.root!.querySelectorAll('[data-part="mark"]');
      // 150 is outside min–max and dropped.
      expect(marks).toHaveLength(3);
      expect((marks[1] as HTMLElement).style.insetInlineStart).toBe('50%');
      expect(marks[0].getAttribute('data-in-range')).toBe('true');
      expect(marks[1].hasAttribute('data-in-range')).toBe(false);
      const labels = page.root!.querySelectorAll('[data-part="mark-label"]');
      expect(labels).toHaveLength(2);
      expect(labels[0].textContent).toBe((50).toLocaleString('en', { style: 'percent' }));
      expect(labels[1].textContent).toBe('Max');
    });

    it("formats mark labels in the locale's digits", async () => {
      const page = await make('value="10" locale="ar-EG"', { marks: [{ value: 40 }] });
      expect(page.root!.querySelector('[data-part="mark-label"]')!.textContent).toBe(
        (40).toLocaleString('ar-EG'),
      );
    });

    it('restrictToMarks: arrows go mark to mark, Home/End to the outer marks, drags snap', async () => {
      const page = await make('value="20" restrict-to-marks', {
        marks: [{ value: 10 }, { value: 20 }, { value: 50 }, { value: 90 }],
      });
      const [input] = ins(page);
      await press(page, input, 'ArrowRight');
      expect(input.getAttribute('aria-valuenow')).toBe('50');
      await press(page, input, 'ArrowRight');
      expect(input.getAttribute('aria-valuenow')).toBe('90');
      await press(page, input, 'ArrowRight');
      expect(input.getAttribute('aria-valuenow')).toBe('90');
      await press(page, input, 'Home');
      expect(input.getAttribute('aria-valuenow')).toBe('10');
      await press(page, input, 'End');
      expect(input.getAttribute('aria-valuenow')).toBe('90');
      // PageDown: the first mark at least ten steps back (90 → 50, since 80 is no mark).
      await press(page, input, 'PageDown');
      expect(input.getAttribute('aria-valuenow')).toBe('50');
      input.value = '33';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect(input.value).toBe('20');
      expect(input.getAttribute('aria-valuenow')).toBe('20');
    });

    it('minStepsBetweenThumbs keeps the thumbs apart by keyboard and by pointer', async () => {
      const page = await make('range value="20,60" step="5" min-steps-between-thumbs="4"');
      const [start, end] = ins(page);
      await press(page, start, 'End');
      expect(start.getAttribute('aria-valuenow')).toBe('40');
      await press(page, end, 'Home');
      expect(end.getAttribute('aria-valuenow')).toBe('60');
      end.value = '45';
      end.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect(end.value).toBe('60');
    });
  });

  describe('focusableWhenDisabled', () => {
    it('keeps the input focusable as aria-disabled and refuses every change', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Volume" default-value="30" disabled focusable-when-disabled disabled-reason="Muted by the admin"></empty-tortilla-slider>`,
      });
      const input = page.root!.querySelector('input')! as HTMLInputElement;
      expect(input.hasAttribute('disabled')).toBe(false);
      expect(input.getAttribute('aria-disabled')).toBe('true');
      const reason = page.root!.querySelector<HTMLElement>('[data-part="disabled-reason"]')!;
      expect(reason.textContent).toBe('Muted by the admin');
      expect(input.getAttribute('aria-describedby')).toBe(reason.id);
      // The input's description only: not a loose line a reader meets again after the slider.
      expect(reason.getAttribute('aria-hidden')).toBe('true');

      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaSliderInput', spy);
      input.value = '80';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
      expect(input.value).toBe('30');
      expect(page.root!.querySelector('[data-state="disabled"]')).not.toBeNull();
    });

    it('applies to both thumbs in range mode and to a form-level disable', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Price" range focusable-when-disabled></empty-tortilla-slider>`,
      });
      const instance = page.rootInstance as { formDisabledCallback(disabled: boolean): void };
      instance.formDisabledCallback(true);
      await page.waitForChanges();
      const inputs = page.root!.querySelectorAll('input');
      expect(inputs).toHaveLength(2);
      inputs.forEach((i) => {
        expect(i.hasAttribute('disabled')).toBe(false);
        expect(i.getAttribute('aria-disabled')).toBe('true');
      });
      instance.formDisabledCallback(false);
      await page.waitForChanges();
      inputs.forEach((i) => expect(i.hasAttribute('aria-disabled')).toBe(false));
    });

    it('a disabled slider without the prop keeps the native disabled input', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Volume" disabled disabled-reason="Muted"></empty-tortilla-slider>`,
      });
      const input = page.root!.querySelector('input')!;
      expect(input.hasAttribute('disabled')).toBe(true);
      // The reason still describes it — for whoever reaches it by other means.
      expect(input.getAttribute('aria-describedby')).toContain('-reason');
    });
  });

  describe('value write-back (v-model / ngModel read event.target.value)', () => {
    it('single: input, change, a key and a reset leave `value` equal to the emitted value', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Volume" value="10"></empty-tortilla-slider>`,
      });
      const host = page.root as HTMLElement & { value?: unknown };
      const seen: [unknown, unknown][] = [];
      const record = (e: Event) => seen.push([(e as CustomEvent<unknown>).detail, host.value]);
      host.addEventListener('emptyTortillaSliderInput', record);
      host.addEventListener('emptyTortillaSliderChange', record);
      const input = host.querySelector<HTMLInputElement>('input[type="range"]')!;
      input.value = '73';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await page.waitForChanges();
      expect(host.value).toBe(73);
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await page.waitForChanges();
      expect(host.value).toBe(74);
      (host as unknown as { formResetCallback(): void }).formResetCallback();
      await page.waitForChanges();
      // Back to the value it loaded with (no default-value): as a native <input value> resets.
      expect(host.value).toBe(10);
      // input + change (pointer), input + change (the key commits too), change (reset).
      expect(seen.length).toBe(5);
      for (const [detail, target] of seen) expect(target).toEqual(detail);
    });

    it('range: the pair is written back as a copy', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider label="Price" range value="20,80"></empty-tortilla-slider>`,
      });
      const host = page.root as HTMLElement & { value?: unknown };
      const end = host.querySelector<HTMLInputElement>('input[data-thumb="end"]')!;
      end.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      await page.waitForChanges();
      expect(host.value).toEqual([20, 79]);
      const first = host.value;
      end.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      await page.waitForChanges();
      expect(host.value).toEqual([20, 78]);
      expect(first).toEqual([20, 79]);
    });
  });
  describe('B10 audit fixes', () => {
    const mk = async (attrs: string) =>
      newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider ${attrs}></empty-tortilla-slider>`,
      });
    const key = (el: Element, k: string, init: KeyboardEventInit = {}) => {
      const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
      el.dispatchEvent(ev);
      return ev;
    };

    it('range, touch: the press goes to the thumb nearest it, whichever input took it', async () => {
      const page = await mk('label="Price" range value="20,80"');
      const input = vi.fn();
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaSliderInput', input);
      page.root!.addEventListener('emptyTortillaSliderChange', change);
      const control = page.root!.querySelector('[data-part="control"]')!;
      const [start, end] = Array.from(
        page.root!.querySelectorAll<HTMLInputElement>('[data-part="input"]'),
      );
      // mock-doc measures nothing: the pointer reads as `min`, nearest the start thumb. A touch
      // has no pointermove first, so the end input (still in front) is the one the browser hit.
      control.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 0 }));
      end.value = '30';
      end.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect(input.mock.calls.at(-1)![0].detail).toEqual([30, 80]);
      expect(end.value).toBe('80');
      expect(start.value).toBe('30');
      // The input that took the press was put back, so it fires no change of its own (and one
      // it might fire is not the commit): the press commits when the pointer comes up.
      end.dispatchEvent(new Event('change', { bubbles: true }));
      expect(change).not.toHaveBeenCalled();
      control.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
      await page.waitForChanges();
      expect(change).toHaveBeenCalledTimes(1);
      expect(change.mock.calls[0][0].detail).toEqual([30, 80]);
      // The next press starts clean: a press on the input that is its own thumb is not rerouted.
      control.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 0 }));
      start.value = '25';
      start.dispatchEvent(new Event('input', { bubbles: true }));
      start.dispatchEvent(new Event('change', { bubbles: true }));
      control.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
      await page.waitForChanges();
      expect(change).toHaveBeenCalledTimes(2);
      expect(change.mock.calls[1][0].detail).toEqual([25, 80]);
    });

    it('every keyed change commits (emptyTortillaSliderChange), not only Home and End', async () => {
      const page = await mk('label="Volume" value="10"');
      const input = vi.fn();
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaSliderInput', input);
      page.root!.addEventListener('emptyTortillaSliderChange', change);
      const el = page.root!.querySelector('input')!;
      key(el, 'ArrowRight');
      key(el, 'ArrowRight', { shiftKey: true });
      key(el, 'PageUp');
      await page.waitForChanges();
      expect(input).toHaveBeenCalledTimes(3);
      expect(change).toHaveBeenCalledTimes(3);
      expect(change.mock.calls.map((c) => c[0].detail)).toEqual([11, 21, 31]);
      // Nothing moves at an end: nothing is committed.
      key(el, 'Home');
      key(el, 'Home');
      await page.waitForChanges();
      expect(change).toHaveBeenCalledTimes(4);
    });

    it('a fractional step reports the value at the step precision', async () => {
      const page = await mk('label="Mix" min="0" max="1" step="0.1" value="0"');
      const input = vi.fn();
      page.root!.addEventListener('emptyTortillaSliderInput', input);
      const el = page.root!.querySelector('input')!;
      for (let i = 0; i < 3; i++) key(el, 'ArrowRight');
      await page.waitForChanges();
      expect(input.mock.calls.map((c) => c[0].detail)).toEqual([0.1, 0.2, 0.3]);
    });

    it('the default large step (step x 10) lands on the step grid, not on float drift', async () => {
      // 0.07 * 10 is 0.7000000000000001: PageUp and Shift+Arrow must still report 0.7.
      const page = await mk('label="Mix" min="0" max="5" step="0.07" value="0"');
      const input = vi.fn();
      page.root!.addEventListener('emptyTortillaSliderInput', input);
      const el = page.root!.querySelector('input')!;
      key(el, 'PageUp');
      key(el, 'ArrowRight', { shiftKey: true });
      key(el, 'ArrowRight');
      await page.waitForChanges();
      expect(input.mock.calls.map((c) => c[0].detail)).toEqual([0.7, 1.4, 1.47]);
    });

    it('the gap between range thumbs is on the step grid too', async () => {
      // 3 * 0.1 is 0.30000000000000004: the start thumb stops at 0.2, not 0.19999999999999996.
      const page = await mk(
        'label="Mix" range min="0" max="1" step="0.1" min-steps-between-thumbs="3" value="0,0.5"',
      );
      const input = vi.fn();
      page.root!.addEventListener('emptyTortillaSliderInput', input);
      const start = page.root!.querySelector('[data-thumb="start"][data-part="input"]')!;
      key(start, 'End');
      await page.waitForChanges();
      expect(input.mock.calls.at(-1)![0].detail).toEqual([0.2, 0.5]);
    });

    it('neither handles nor cancels Alt/Ctrl/Meta combinations (the native default runs)', async () => {
      const page = await mk('label="Volume" value="10"');
      const input = vi.fn();
      page.root!.addEventListener('emptyTortillaSliderInput', input);
      const el = page.root!.querySelector('input')!;
      expect(key(el, 'ArrowLeft', { altKey: true }).defaultPrevented).toBe(false);
      expect(key(el, 'ArrowLeft', { ctrlKey: true }).defaultPrevented).toBe(false);
      expect(key(el, 'Home', { metaKey: true }).defaultPrevented).toBe(false);
      await page.waitForChanges();
      expect(input).not.toHaveBeenCalled();
      expect(key(el, 'ArrowLeft', { shiftKey: true }).defaultPrevented).toBe(true);
    });

    it('single mode: the host is the only form entry (the inner input has no name), clamped', async () => {
      const page = await mk('label="Volume" name="vol" value="150" max="100"');
      const el = page.root!.querySelector('input')!;
      expect(el.hasAttribute('name')).toBe(false);
      expect(el.getAttribute('aria-valuenow')).toBe('100');
      expect((page.rootInstance as { currentValue: number }).currentValue).toBe(100);
    });

    it('vertical: every input says aria-orientation="vertical", single and range', async () => {
      const single = await mk('label="Bass" orientation="vertical"');
      expect(single.root!.querySelector('input')!.getAttribute('aria-orientation')).toBe(
        'vertical',
      );
      const range = await mk('label="Band" range orientation="vertical"');
      const both = Array.from(range.root!.querySelectorAll('input'));
      expect(both).toHaveLength(2);
      both.forEach((i) => expect(i.getAttribute('aria-orientation')).toBe('vertical'));
      const flat = await mk('label="Volume"');
      expect(flat.root!.querySelector('input')!.hasAttribute('aria-orientation')).toBe(false);
    });

    it('horizontal single mode sizes the fill along the inline axis, not with a width', async () => {
      const page = await mk('label="Volume" value="30"');
      const fill = page.root!.querySelector<HTMLElement>('[data-part="range"]')!;
      expect(fill.style.inlineSize).toBe('30%');
      expect(fill.style.width).toBe('');
    });

    it('vertical: the input stands up (bottom is the minimum); fill, thumbs and marks go by bottom', async () => {
      const single = await mk('label="Bass" orientation="vertical" value="25"');
      (single.root as any).marks = [0, 50];
      await single.waitForChanges();
      const input = single.root!.querySelector<HTMLElement>('input')!;
      expect(input.style.writingMode).toBe('vertical-lr');
      expect(input.style.direction).toBe('rtl');
      const fill = single.root!.querySelector<HTMLElement>('[data-part="range"]')!;
      expect(fill.style.bottom).toBe('0%');
      expect(fill.style.height).toBe('25%');
      expect(fill.style.inlineSize).toBe('');
      const thumb = single.root!.querySelector<HTMLElement>('[data-part="thumb"]')!;
      expect(thumb.style.bottom).toBe('25%');
      expect(thumb.style.insetInlineStart).toBe('');
      const marks = single.root!.querySelectorAll<HTMLElement>('[data-part="mark"]');
      expect(marks[1].style.bottom).toBe('50%');
      expect(marks[1].style.insetInlineStart).toBe('');

      const range = await mk('label="Band" range orientation="vertical" value="20,80"');
      range.root!.querySelectorAll<HTMLElement>('input').forEach((i) => {
        expect(i.style.writingMode).toBe('vertical-lr');
      });
      const span = range.root!.querySelector<HTMLElement>('[data-part="range"]')!;
      expect(span.style.bottom).toBe('20%');
      expect(span.style.height).toBe('60%');
      const thumbs = range.root!.querySelectorAll<HTMLElement>('[data-part="thumb"]');
      expect(thumbs[0].style.bottom).toBe('20%');
      expect(thumbs[1].style.bottom).toBe('80%');

      // Horizontal keeps the input's own writing mode.
      const flat = await mk('label="Volume"');
      expect(flat.root!.querySelector<HTMLElement>('input')!.style.writingMode).toBe('');
    });

    it('range with a slotted label: each thumb is named by the label plus its own word', async () => {
      const fresh = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider range value="20,80"><span slot="label">Price</span></empty-tortilla-slider>`,
      });
      const name = (el: Element) =>
        (el.getAttribute('aria-labelledby') ?? '')
          .split(/\s+/)
          .map((id) => fresh.root!.querySelector(`[id="${id}"]`)?.textContent?.trim() ?? '')
          .join(' ');
      const [start, end] = Array.from(fresh.root!.querySelectorAll('[data-part="input"]'));
      expect(start.hasAttribute('aria-label')).toBe(false);
      expect(name(start)).toBe('Price minimum');
      expect(name(end)).toBe('Price maximum');
      expect(await axe(`<main>${fresh.root!.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('range with a slotted label: a template with {label} inside keeps its word order', async () => {
      const fresh = await newSpecPage({
        components: [EmptyTortillaSlider, EmptyTortillaLabel],
        html: `<empty-tortilla-slider range value="20,80" start-thumb-label="Mínimo de {label}" end-thumb-label="Máx. ({label}) final"><span slot="label">Precio</span></empty-tortilla-slider>`,
      });
      const name = (el: Element) =>
        (el.getAttribute('aria-labelledby') ?? '')
          .split(/\s+/)
          .map((id) => fresh.root!.querySelector(`[id="${id}"]`)?.textContent?.trim() ?? '')
          .join(' ');
      const [start, end] = Array.from(fresh.root!.querySelectorAll('[data-part="input"]'));
      expect(name(start)).toBe('Mínimo de Precio');
      expect(name(end)).toBe('Máx. ( Precio ) final');
      // No empty part is referenced.
      for (const el of [start, end])
        for (const id of el.getAttribute('aria-labelledby')!.split(/\s+/))
          expect(fresh.root!.querySelector(`[id="${id}"]`)!.textContent!.trim()).not.toBe('');
    });
  });

  describe('the value model and the form', () => {
    const C = [EmptyTortillaSlider, EmptyTortillaLabel];
    const make = (attrs = '') =>
      newSpecPage({
        components: C,
        html: `<empty-tortilla-slider label="S" ${attrs}></empty-tortilla-slider>`,
      });
    const inputs = (page: any) =>
      Array.from(page.root!.querySelectorAll('input[type="range"]')) as HTMLInputElement[];
    const key = (el: Element, k: string) =>
      el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

    it('puts an off-step value on the step, in the thumb, aria and the next key', async () => {
      const page = await make('min="0" max="100" step="10" value="33"');
      const [input] = inputs(page);
      expect(input.getAttribute('aria-valuenow')).toBe('30');
      key(input, 'ArrowRight');
      await page.waitForChanges();
      expect(input.getAttribute('aria-valuenow')).toBe('40');
      expect((page.root as any).value).toBe(40);
    });

    it('stops at the last step below an off-grid max, by key and by value', async () => {
      const page = await make('min="0" max="95" step="10" value="95"');
      const [input] = inputs(page);
      expect(input.getAttribute('aria-valuenow')).toBe('90');
      key(input, 'End');
      await page.waitForChanges();
      expect(input.getAttribute('aria-valuenow')).toBe('90');
    });

    it('re-applies the value when min, max or step change', async () => {
      const page = await make('value="500"');
      const [input] = inputs(page);
      expect(input.getAttribute('aria-valuenow')).toBe('100');
      (page.root as any).max = 1000;
      await page.waitForChanges();
      expect(input.getAttribute('aria-valuenow')).toBe('500');
      (page.root as any).min = 600;
      await page.waitForChanges();
      expect(input.getAttribute('aria-valuenow')).toBe('600');
    });

    it('a prevented Change restores the value from before the gesture', async () => {
      const page = await make('value="50"');
      page.root!.addEventListener('emptyTortillaSliderChange', (e) => e.preventDefault());
      const [input] = inputs(page);
      key(input, 'ArrowRight');
      await page.waitForChanges();
      expect((page.root as any).value).toBe(50);
      expect(input.getAttribute('aria-valuenow')).toBe('50');
      expect(input.value).toBe('50');
    });

    it('reset returns to the loaded value without defaultValue, and fires Change only on a change', async () => {
      const page = await make('range value="20,80"');
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaSliderChange', spy);
      key(inputs(page)[1], 'ArrowLeft');
      await page.waitForChanges();
      (page.root as any).formResetCallback();
      (page.root as any).formResetCallback();
      await page.waitForChanges();
      expect((page.root as any).value).toEqual([20, 80]);
      expect(spy.mock.calls.map((c) => c[0].detail)).toEqual([
        [20, 79],
        [20, 80],
      ]);
    });

    it('fires nothing at load or for a programmatic write', async () => {
      const spy = vi.fn();
      const page = await newSpecPage({ components: C, html: '<div></div>' });
      page.doc.addEventListener('emptyTortillaSliderChange', spy);
      page.doc.addEventListener('emptyTortillaSliderInput', spy);
      page.body.innerHTML = '<empty-tortilla-slider default-value="30"></empty-tortilla-slider>';
      await page.waitForChanges();
      (page.body.firstElementChild as any).value = 70;
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
    });

    it('a restored state puts the value back, single and range', async () => {
      const page = await make('range value="10,20"');
      (page.root as any).formStateRestoreCallback('["30","40"]', 'restore');
      await page.waitForChanges();
      expect((page.root as any).value).toEqual([30, 40]);
    });

    it('renders the inner inputs with no name and no form owner', async () => {
      const page = await make('name="p" range');
      for (const input of inputs(page)) {
        expect(input.hasAttribute('name')).toBe(false);
        expect(input.getAttribute('form')).toBe('');
      }
    });

    it('fires Focus and Blur from the inputs', async () => {
      const page = await make();
      const focus = vi.fn();
      const blur = vi.fn();
      page.root!.addEventListener('emptyTortillaSliderFocus', focus);
      page.root!.addEventListener('emptyTortillaSliderBlur', blur);
      inputs(page)[0].dispatchEvent(new FocusEvent('focus'));
      inputs(page)[0].dispatchEvent(new FocusEvent('blur'));
      expect(focus).toHaveBeenCalledTimes(1);
      expect(blur).toHaveBeenCalledTimes(1);
    });

    it('the output is silent by default; outputLive sets its urgency', async () => {
      const page = await make('show-output');
      const output = page.root!.querySelector('output')!;
      expect(output.getAttribute('aria-live')).toBe('off');
      (page.root as any).outputLive = 'polite';
      await page.waitForChanges();
      expect(output.getAttribute('aria-live')).toBe('polite');
    });

    it('reads marks and numberFormat from JSON attributes', async () => {
      const page = await make(
        `marks='[0, {"value": 1, "label": "All"}]' number-format='{"style":"percent"}' max="1" step="0.5" value="0.5"`,
      );
      expect(page.root!.querySelectorAll('[data-part="mark"]').length).toBe(2);
      expect(page.root!.querySelector('[data-part="mark-label"]')!.textContent).toBe('All');
      expect(inputs(page)[0].getAttribute('aria-valuetext')).toBe('50%');
    });

    it('is named by ariaLabelledby, or a <label for> pointing at the host; range thumbs keep their words', async () => {
      const page = await newSpecPage({
        components: C,
        html: `<label for="h">Outside</label><empty-tortilla-slider id="h"></empty-tortilla-slider>
               <span id="n">Price</span><empty-tortilla-slider id="r" range aria-labelledby="n"></empty-tortilla-slider>`,
      });
      const single = page.body.querySelector('#h input')!;
      expect(single.getAttribute('aria-labelledby')).toBe(page.body.querySelector('label')!.id);
      const [start, end] = Array.from(page.body.querySelectorAll('#r input'));
      expect(start.getAttribute('aria-labelledby')).toBe(`n ${start.id}-start-after`);
      expect(end.getAttribute('aria-labelledby')).toContain('n ');
      expect(page.body.querySelector('#r')!.hasAttribute('aria-labelledby')).toBe(false);
    });
  });
});
