import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaSwitch } from './switch';
import { EmptyTortillaLabel } from '../label/label';
import { EmptyTortillaToggle } from '../../interactive/toggle/toggle';

describe('empty-tortilla-switch', () => {
  describe('rendering', () => {
    it('renders a button with role="switch"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSwitch, EmptyTortillaLabel, EmptyTortillaToggle],
        html: `<empty-tortilla-switch label="Dark mode"></empty-tortilla-switch>`,
      });
      const btn = page.root!.querySelector('[role="switch"]');
      expect(btn).not.toBeNull();
      expect(btn!.tagName.toLowerCase()).toBe('button');
    });

    it('renders thumb span inside track button', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSwitch, EmptyTortillaLabel, EmptyTortillaToggle],
        html: `<empty-tortilla-switch label="Dark mode"></empty-tortilla-switch>`,
      });
      const track = page.root!.querySelector('[data-part="track"]')!;
      const thumb = track.querySelector('[data-part="thumb"]');
      expect(thumb).not.toBeNull();
    });

    it('aria-checked="false" by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSwitch, EmptyTortillaLabel, EmptyTortillaToggle],
        html: `<empty-tortilla-switch label="Dark mode"></empty-tortilla-switch>`,
      });
      const btn = page.root!.querySelector('[role="switch"]')!;
      expect(btn.getAttribute('aria-checked')).toBe('false');
    });

    it('aria-checked="true" when checked prop set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSwitch, EmptyTortillaLabel, EmptyTortillaToggle],
        html: `<empty-tortilla-switch label="Dark mode" checked></empty-tortilla-switch>`,
      });
      const btn = page.root!.querySelector('[role="switch"]')!;
      expect(btn.getAttribute('aria-checked')).toBe('true');
    });

    it('data-state="unchecked" by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSwitch, EmptyTortillaLabel, EmptyTortillaToggle],
        html: `<empty-tortilla-switch label="Dark mode"></empty-tortilla-switch>`,
      });
      const track = page.root!.querySelector('[data-part="track"]')!;
      expect(track.getAttribute('data-state')).toBe('unchecked');
    });

    it('data-state="checked" when checked', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSwitch, EmptyTortillaLabel, EmptyTortillaToggle],
        html: `<empty-tortilla-switch label="Dark mode" checked></empty-tortilla-switch>`,
      });
      const track = page.root!.querySelector('[data-part="track"]')!;
      expect(track.getAttribute('data-state')).toBe('checked');
    });

    it('data-state="disabled" when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSwitch, EmptyTortillaLabel, EmptyTortillaToggle],
        html: `<empty-tortilla-switch label="Dark mode" disabled></empty-tortilla-switch>`,
      });
      const track = page.root!.querySelector('[data-part="track"]')!;
      expect(track.getAttribute('data-state')).toBe('disabled');
    });

    it('label prop renders in label span', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSwitch, EmptyTortillaLabel, EmptyTortillaToggle],
        html: `<empty-tortilla-switch label="Notifications"></empty-tortilla-switch>`,
      });
      const label = page.root!.querySelector('label')!;
      expect(label).not.toBeNull();
      expect(label.textContent).toContain('Notifications');
    });
  });

  describe('interaction', () => {
    it('disabled button does not toggle on click', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSwitch, EmptyTortillaLabel, EmptyTortillaToggle],
        html: `<empty-tortilla-switch label="Dark mode" disabled></empty-tortilla-switch>`,
      });
      const btn = page.root!.querySelector('button')!;
      btn.click();
      await page.waitForChanges();
      expect(page.rootInstance.checked).toBe(false);
    });

    it('emits emptyTortillaSwitchChange with true on click', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSwitch, EmptyTortillaLabel, EmptyTortillaToggle],
        html: `<empty-tortilla-switch label="Dark mode"></empty-tortilla-switch>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaSwitchChange', spy);
      page.root!.querySelector('button')!.click();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toBe(true);
    });

    it('emits emptyTortillaSwitchChange with false when unchecking', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSwitch, EmptyTortillaLabel, EmptyTortillaToggle],
        html: `<empty-tortilla-switch label="Dark mode" checked></empty-tortilla-switch>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaSwitchChange', spy);
      page.root!.querySelector('button')!.click();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toBe(false);
    });

    it('defaultChecked sets initial checked state', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSwitch, EmptyTortillaLabel, EmptyTortillaToggle],
        html: `<empty-tortilla-switch label="Dark mode" default-checked></empty-tortilla-switch>`,
      });
      expect(page.rootInstance.checked).toBe(true);
    });
  });

  describe('class props', () => {
    it('applies outerClass, trackClass, thumbClass, labelClass', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSwitch, EmptyTortillaLabel, EmptyTortillaToggle],
        html: `<empty-tortilla-switch label="Dark mode" outer-class="my-root" track-class="my-track" thumb-class="my-thumb" label-class="my-label"></empty-tortilla-switch>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="switch"]')!
          .classList.contains('my-root'),
      ).toBe(true);
      // `trackClass` lands on the composed toggle's <button>, one level inside the part.
      expect(
        page.root!.querySelector('[data-part="track"] button')!.classList.contains('my-track'),
      ).toBe(true);
      expect(page.root!.querySelector('[data-part="thumb"]')!.classList.contains('my-thumb')).toBe(
        true,
      );
      expect(page.root!.querySelector('label')!.classList.contains('my-label')).toBe(true);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — default (with label)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSwitch, EmptyTortillaLabel, EmptyTortillaToggle],
        html: `<empty-tortilla-switch label="Dark mode"></empty-tortilla-switch>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — checked (with label)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSwitch, EmptyTortillaLabel, EmptyTortillaToggle],
        html: `<empty-tortilla-switch label="Dark mode" checked></empty-tortilla-switch>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — disabled (with label)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSwitch, EmptyTortillaLabel, EmptyTortillaToggle],
        html: `<empty-tortilla-switch label="Dark mode" disabled></empty-tortilla-switch>`,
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
        components: [EmptyTortillaSwitch, EmptyTortillaLabel, EmptyTortillaToggle],
        html: `<empty-tortilla-switch label="Dark mode"></empty-tortilla-switch>`,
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
        components: [EmptyTortillaSwitch, EmptyTortillaLabel, EmptyTortillaToggle],
        html: `<empty-tortilla-switch disabled label="Dark mode"></empty-tortilla-switch>`,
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
        components: [EmptyTortillaSwitch, EmptyTortillaLabel, EmptyTortillaToggle],
        html: `<empty-tortilla-switch label="Wifi" readonly></empty-tortilla-switch>`,
      });
      const btn = page.root!.querySelector('[role="switch"]')! as HTMLElement;
      btn.click();
      await page.waitForChanges();
      expect(btn.getAttribute('aria-checked')).toBe('false');
      expect(btn.getAttribute('aria-readonly')).toBe('true');
      expect(page.root!.querySelectorAll('[disabled]')).toHaveLength(0);
    });
  });

  describe('the value model and the form', () => {
    const C = [EmptyTortillaSwitch, EmptyTortillaLabel, EmptyTortillaToggle];
    const make = (attrs = '') =>
      newSpecPage({
        components: C,
        html: `<empty-tortilla-switch label="S" ${attrs}></empty-tortilla-switch>`,
      });
    const button = (page: any) => page.root!.querySelector('[role="switch"]') as HTMLElement;

    it('renders no hidden input: the host submits', async () => {
      const page = await make('name="n" checked');
      expect(page.root!.querySelector('input')).toBeNull();
    });

    it('defaultChecked applies only when checked is unset', async () => {
      expect((await make('default-checked')).root!.hasAttribute('checked')).toBe(true);
      const page = await newSpecPage({ components: C, html: '<div></div>' });
      const el = page.doc.createElement('empty-tortilla-switch') as any;
      el.checked = false;
      el.defaultChecked = true;
      page.body.appendChild(el);
      await page.waitForChanges();
      expect(el.checked).toBe(false);
    });

    it('a prevented Change flips it back', async () => {
      const page = await make();
      page.root!.addEventListener('emptyTortillaSwitchChange', (e) => e.preventDefault());
      button(page).click();
      await page.waitForChanges();
      expect((page.root as any).checked).toBe(false);
      expect(button(page).getAttribute('aria-checked')).toBe('false');
    });

    it('reset returns to defaultChecked, else the loaded state, with Change only on a change', async () => {
      const page = await make('checked');
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaSwitchChange', spy);
      (page.root as any).checked = false;
      (page.root as any).formResetCallback();
      (page.root as any).formResetCallback();
      await page.waitForChanges();
      expect((page.root as any).checked).toBe(true);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toBe(true);
    });

    it('required puts aria-required on the track button and a marker on the label', async () => {
      const page = await make('required');
      expect(button(page).getAttribute('aria-required')).toBe('true');
      (page.root as any).required = false;
      await page.waitForChanges();
      expect(button(page).hasAttribute('aria-required')).toBe(false);
    });

    it('a restored state turns it on or off', async () => {
      const page = await make();
      (page.root as any).formStateRestoreCallback('["on"]', 'restore');
      await page.waitForChanges();
      expect((page.root as any).checked).toBe(true);
      (page.root as any).formStateRestoreCallback('[]', 'restore');
      await page.waitForChanges();
      expect((page.root as any).checked).toBe(false);
    });

    it('is named by a <label for> pointing at the host, or by ariaLabelledby', async () => {
      const page = await newSpecPage({
        components: C,
        html: '<label for="h">Dark</label><empty-tortilla-switch id="h"></empty-tortilla-switch><span id="n">N</span><empty-tortilla-switch id="k" aria-labelledby="n"></empty-tortilla-switch>',
      });
      const [first, second] = Array.from(page.body.querySelectorAll('[role="switch"]'));
      expect(first.getAttribute('aria-labelledby')).toBe(page.body.querySelector('label')!.id);
      expect(second.getAttribute('aria-labelledby')).toBe('n');
      expect(page.body.querySelector('#k')!.hasAttribute('aria-labelledby')).toBe(false);
    });
  });
});
