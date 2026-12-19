import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaRating } from './rating';
import { EmptyTortillaLabel } from '../label/label';
import { EmptyTortillaField } from '../field/field';

describe('empty-tortilla-rating', () => {
  describe('rendering', () => {
    it('renders root, control and 5 items by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating></empty-tortilla-rating>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="rating"]'),
      ).not.toBeNull();
      expect(page.root!.querySelector('[data-part="stars"]')).not.toBeNull();
      expect(page.root!.querySelectorAll('[data-part="item"]')).toHaveLength(5);
    });

    it('renders max prop number of items', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating max="3"></empty-tortilla-rating>`,
      });
      expect(page.root!.querySelectorAll('[data-part="item"]')).toHaveLength(3);
    });

    it('renders label when provided', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating label="Quality"></empty-tortilla-rating>`,
      });
      expect(page.root!.querySelector('label')?.textContent).toContain('Quality');
    });

    it('does not render label element when label prop absent', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating></empty-tortilla-rating>`,
      });
      expect(page.root!.querySelector('[data-part="label"]')).toBeNull();
    });

    it('applies outerClass', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating outer-class="my-rating"></empty-tortilla-rating>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="rating"]')!
          .classList.contains('my-rating'),
      ).toBe(true);
    });

    it('applies itemClass to every item', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating item-class="star"></empty-tortilla-rating>`,
      });
      const items = page.root!.querySelectorAll('[data-part="item"]');
      items.forEach((item) => expect(item.classList.contains('star')).toBe(true));
    });
  });

  describe('value / state', () => {
    it('defaults to 0 — all items empty', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating></empty-tortilla-rating>`,
      });
      const items = page.root!.querySelectorAll('[data-part="item"]');
      items.forEach((item) => expect(item.getAttribute('data-state')).toBe('empty'));
    });

    it('marks items filled up to defaultValue', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating default-value="3"></empty-tortilla-rating>`,
      });
      const items = page.root!.querySelectorAll('[data-part="item"]');
      expect(items[0].getAttribute('data-state')).toBe('filled');
      expect(items[1].getAttribute('data-state')).toBe('filled');
      expect(items[2].getAttribute('data-state')).toBe('filled');
      expect(items[3].getAttribute('data-state')).toBe('empty');
      expect(items[4].getAttribute('data-state')).toBe('empty');
    });

    it('data-index reflects 1-based position', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating></empty-tortilla-rating>`,
      });
      const items = page.root!.querySelectorAll('[data-part="item"]');
      items.forEach((item, i) => expect(item.getAttribute('data-index')).toBe(String(i + 1)));
    });

    it('root data-state is default by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating></empty-tortilla-rating>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="rating"]')!
          .getAttribute('data-state'),
      ).toBe('default');
    });

    it('root data-state is disabled when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating disabled></empty-tortilla-rating>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="rating"]')!
          .getAttribute('data-state'),
      ).toBe('disabled');
    });

    it('root data-state is readonly when readonly', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating readonly></empty-tortilla-rating>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="rating"]')!
          .getAttribute('data-state'),
      ).toBe('readonly');
    });
  });

  describe('ARIA', () => {
    it('control has role=slider', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating aria-label="Rating"></empty-tortilla-rating>`,
      });
      expect(page.root!.querySelector('[data-part="stars"]')!.getAttribute('role')).toBe('slider');
    });

    it('aria-valuemin is 0', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating></empty-tortilla-rating>`,
      });
      expect(page.root!.querySelector('[data-part="stars"]')!.getAttribute('aria-valuemin')).toBe(
        '0',
      );
    });

    it('aria-valuemax reflects max prop', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating max="7"></empty-tortilla-rating>`,
      });
      expect(page.root!.querySelector('[data-part="stars"]')!.getAttribute('aria-valuemax')).toBe(
        '7',
      );
    });

    it('aria-valuenow reflects defaultValue', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating default-value="4"></empty-tortilla-rating>`,
      });
      expect(page.root!.querySelector('[data-part="stars"]')!.getAttribute('aria-valuenow')).toBe(
        '4',
      );
    });

    it('aria-valuetext is "No rating" when value is 0', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating></empty-tortilla-rating>`,
      });
      expect(page.root!.querySelector('[data-part="stars"]')!.getAttribute('aria-valuetext')).toBe(
        'No rating',
      );
    });

    it('aria-valuetext is humanised when value > 0', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating default-value="3"></empty-tortilla-rating>`,
      });
      expect(page.root!.querySelector('[data-part="stars"]')!.getAttribute('aria-valuetext')).toBe(
        '3 out of 5 stars',
      );
    });

    it('a visible label names the slider through aria-labelledby', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating label="Quality"></empty-tortilla-rating>`,
      });
      const stars = page.root!.querySelector('[data-part="stars"]')!;
      expect(stars.hasAttribute('aria-label')).toBe(false);
      expect(stars.getAttribute('aria-labelledby')).toBe(page.root!.querySelector('label')!.id);
    });

    it('ariaLabel names the slider when there is no visible label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating aria-label="Rate the quality"></empty-tortilla-rating>`,
      });
      expect(page.root!.querySelector('[data-part="stars"]')!.getAttribute('aria-label')).toBe(
        'Rate the quality',
      );
    });

    it('control tabindex is 0 by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating></empty-tortilla-rating>`,
      });
      expect(page.root!.querySelector('[data-part="stars"]')!.getAttribute('tabindex')).toBe('0');
    });

    it('control tabindex is -1 when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating disabled></empty-tortilla-rating>`,
      });
      expect(page.root!.querySelector('[data-part="stars"]')!.getAttribute('tabindex')).toBe('-1');
    });

    it('aria-disabled is set when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating disabled></empty-tortilla-rating>`,
      });
      expect(page.root!.querySelector('[data-part="stars"]')!.getAttribute('aria-disabled')).toBe(
        'true',
      );
    });

    it('aria-readonly is set when readonly', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating readonly></empty-tortilla-rating>`,
      });
      expect(page.root!.querySelector('[data-part="stars"]')!.getAttribute('aria-readonly')).toBe(
        'true',
      );
    });
  });

  describe('accessibility', () => {
    it('passes axe — default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating aria-label="Rating"></empty-tortilla-rating>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — with label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating label="Quality" default-value="3"></empty-tortilla-rating>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating aria-label="Rating" disabled></empty-tortilla-rating>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
  describe('form-level disable', () => {
    // These components are form-associated only so the platform hands them
    // formDisabledCallback — the single way a custom element learns it sits inside a
    // disabled <fieldset>. The group's disable stays out of the `disabled` prop, so it
    // can be released again.
    it('applies and then releases a disable coming from the form', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating label="Score"></empty-tortilla-rating>`,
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

  const norm = (t: string | null | undefined) => (t ?? '').replace(/\s/g, ' ');
  describe('number formatting', () => {
    it('reads value and max in the locale digits', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating label="Quality" value="3" max="5" locale="ar-EG"></empty-tortilla-rating>`,
      });
      expect(
        norm(page.root!.querySelector('[role="slider"]')!.getAttribute('aria-valuetext')),
      ).toBe('٣ out of ٥ stars');
    });
  });

  describe('controlled value', () => {
    const mount = (attrs: string) =>
      newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating aria-label="Rating" ${attrs}></empty-tortilla-rating>`,
      });
    const slider = (page: Awaited<ReturnType<typeof mount>>) =>
      page.root!.querySelector('[role="slider"]')!;
    const filled = (page: Awaited<ReturnType<typeof mount>>) =>
      page.root!.querySelectorAll('[data-part="item"][data-state="filled"]').length;

    it('follows a value set after load, without a change event', async () => {
      const page = await mount('value="2"');
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaRatingChange', change);
      expect(slider(page).getAttribute('aria-valuenow')).toBe('2');
      (page.root as HTMLElement & { value?: number }).value = 4;
      await page.waitForChanges();
      expect(slider(page).getAttribute('aria-valuenow')).toBe('4');
      expect(slider(page).getAttribute('aria-valuetext')).toBe('4 out of 5 stars');
      expect(filled(page)).toBe(4);
      // The page set it: there is nothing to report back.
      expect(change).not.toHaveBeenCalled();
    });

    it('reads as no rating when the value is cleared', async () => {
      const page = await mount('value="3"');
      (page.root as HTMLElement & { value?: number }).value = undefined;
      await page.waitForChanges();
      expect(slider(page).getAttribute('aria-valuenow')).toBe('0');
      expect(slider(page).getAttribute('aria-valuetext')).toBe('No rating');
      expect(filled(page)).toBe(0);
    });

    it('clamps a value above max and reads value="" as no rating', async () => {
      const over = await mount('value="7"');
      expect(slider(over).getAttribute('aria-valuenow')).toBe('5');
      const empty = await mount('value=""');
      expect(slider(empty).getAttribute('aria-valuenow')).toBe('0');
      expect(slider(empty).getAttribute('aria-valuetext')).toBe('No rating');
      slider(empty).dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
      );
      await empty.waitForChanges();
      expect(slider(empty).getAttribute('aria-valuenow')).toBe('1');
    });
  });

  describe('value model', () => {
    const mount = (attrs: string) =>
      newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-rating aria-label="Rating" ${attrs}></empty-tortilla-rating>`,
      });
    const slider = (page: Awaited<ReturnType<typeof mount>>) =>
      page.root!.querySelector<HTMLElement>('[role="slider"]')!;
    const press = (page: Awaited<ReturnType<typeof mount>>, key: string) =>
      slider(page).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

    it('a key writes value back before the change event, with the bare number', async () => {
      const page = await mount('value="2"');
      const seen: Array<[number, number]> = [];
      page.root!.addEventListener('emptyTortillaRatingChange', (e) =>
        seen.push([(e as CustomEvent).detail, (page.root as any).value]),
      );
      press(page, 'ArrowRight');
      await page.waitForChanges();
      expect(seen).toEqual([[3, 3]]);
      expect(slider(page).getAttribute('aria-valuenow')).toBe('3');
    });

    it('a prevented change puts the previous value back', async () => {
      const page = await mount('value="2"');
      page.root!.addEventListener('emptyTortillaRatingChange', (e) => e.preventDefault());
      press(page, 'End');
      await page.waitForChanges();
      expect((page.root as any).value).toBe(2);
      expect(slider(page).getAttribute('aria-valuenow')).toBe('2');
    });

    it('fires nothing at load', async () => {
      const change = vi.fn();
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: '<div></div>',
      });
      page.doc.addEventListener('emptyTortillaRatingChange', change);
      page.root!.innerHTML = '<empty-tortilla-rating default-value="3"></empty-tortilla-rating>';
      await page.waitForChanges();
      expect(change).not.toHaveBeenCalled();
    });

    it('a reset returns to the loaded value and reports it only when it changed', async () => {
      const page = await mount('value="2"');
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaRatingChange', change);
      (page.rootInstance as any).formResetCallback();
      expect(change).not.toHaveBeenCalled();
      press(page, 'ArrowRight');
      await page.waitForChanges();
      change.mockClear();
      (page.rootInstance as any).formResetCallback();
      await page.waitForChanges();
      expect(change).toHaveBeenCalledTimes(1);
      expect(change.mock.calls[0][0].detail).toBe(2);
      expect(slider(page).getAttribute('aria-valuenow')).toBe('2');
    });

    it('a browser restore sets the value without an event', async () => {
      const page = await mount('');
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaRatingChange', change);
      (page.rootInstance as any).formStateRestoreCallback('["4"]');
      await page.waitForChanges();
      expect(slider(page).getAttribute('aria-valuenow')).toBe('4');
      expect(change).not.toHaveBeenCalled();
    });

    it('required: the stars read the required text in their description', async () => {
      const page = await mount('required required-text="Obligatoire"');
      const ids = slider(page).getAttribute('aria-describedby')!.split(' ');
      const text = ids.map((id) => page.root!.querySelector(`[id="${id}"]`)?.textContent);
      expect(text).toContain('Obligatoire');
      expect(slider(page).hasAttribute('aria-required')).toBe(false);
    });

    it('a host aria-label moves onto the stars', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRating, EmptyTortillaField, EmptyTortillaLabel],
        html: '<empty-tortilla-rating aria-label="Service"></empty-tortilla-rating>',
      });
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
      expect(slider(page).getAttribute('aria-label')).toBe('Service');
    });
  });
});
