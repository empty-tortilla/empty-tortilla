import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaTextarea } from './textarea';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaTextField } from '../text-field/text-field';
import { EmptyTortillaLabel } from '../label/label';

describe('empty-tortilla-textarea', () => {
  describe('rendering', () => {
    it('renders a label and textarea', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio"></empty-tortilla-textarea>`,
      });
      expect(page.root!.querySelector('label')).not.toBeNull();
      expect(page.root!.querySelector('textarea')).not.toBeNull();
    });

    it('links label to textarea via htmlFor/id', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio"></empty-tortilla-textarea>`,
      });
      const label = page.root!.querySelector('label')!;
      const textarea = page.root!.querySelector('textarea')!;
      expect(label.getAttribute('for')).toBe(textarea.getAttribute('id'));
    });

    it('uses input-id prop as the textarea id', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" input-id="my-bio"></empty-tortilla-textarea>`,
      });
      expect(page.root!.querySelector('textarea')!.getAttribute('id')).toBe('my-bio');
    });

    it('renders all data-part attributes', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" helper-text="Hint"></empty-tortilla-textarea>`,
      });
      const parts = ['input', 'helper'];
      for (const part of parts) {
        expect(page.root!.querySelector(`[data-part="${part}"]`)).not.toBeNull();
      }
      expect(page.root!.querySelector('empty-tortilla-label')).not.toBeNull();
    });

    it('does not render error part when not invalid', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio"></empty-tortilla-textarea>`,
      });
      expect(page.root!.querySelector('[data-part="error"]')).toBeNull();
    });

    it('renders error part when invalid', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" invalid error-text="Bio is required"></empty-tortilla-textarea>`,
      });
      expect(page.root!.querySelector('[data-part="error"]')).not.toBeNull();
    });

    it('defaults rows to 3', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio"></empty-tortilla-textarea>`,
      });
      expect(page.root!.querySelector('textarea')!.getAttribute('rows')).toBe('3');
    });

    it('applies a custom rows value', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" rows="8"></empty-tortilla-textarea>`,
      });
      expect(page.root!.querySelector('textarea')!.getAttribute('rows')).toBe('8');
    });

    it('defaults resize to vertical via inline style', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio"></empty-tortilla-textarea>`,
      });
      expect((page.root!.querySelector('textarea') as HTMLElement).style.resize).toBe('vertical');
    });

    it('applies a custom resize value', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" resize="none"></empty-tortilla-textarea>`,
      });
      expect((page.root!.querySelector('textarea') as HTMLElement).style.resize).toBe('none');
    });

    it('sets the initial textarea value from the value prop', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" value="Hello there"></empty-tortilla-textarea>`,
      });
      expect(page.root!.querySelector('textarea')!.value).toBe('Hello there');
    });
  });

  describe('state', () => {
    it('sets data-state="disabled" when disabled', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" disabled></empty-tortilla-textarea>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="textarea"]')!
          .getAttribute('data-state'),
      ).toBe('disabled');
    });

    it('sets data-state="invalid" when invalid', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" invalid></empty-tortilla-textarea>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="textarea"]')!
          .getAttribute('data-state'),
      ).toBe('invalid');
    });

    it('sets aria-invalid on the textarea when invalid', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" invalid></empty-tortilla-textarea>`,
      });
      expect(page.root!.querySelector('textarea')!.getAttribute('aria-invalid')).toBe('true');
    });
  });

  describe('class props', () => {
    it('applies outerClass to the outer element', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" outer-class="my-field"></empty-tortilla-textarea>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="textarea"]')!
          .classList.contains('my-field'),
      ).toBe(true);
    });

    it('applies inputClass to the textarea element', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" input-class="border rounded"></empty-tortilla-textarea>`,
      });
      expect(page.root!.querySelector('textarea')!.classList.contains('border')).toBe(true);
    });
  });

  describe('events', () => {
    it('emits emptyTortillaTextareaInput with the current value', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio"></empty-tortilla-textarea>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTextareaInput', (e: Event) =>
        spy((e as CustomEvent).detail),
      );

      const textarea = page.root!.querySelector('textarea')!;
      textarea.value = 'hello';
      textarea.dispatchEvent(new InputEvent('input'));

      expect(spy).toHaveBeenCalledWith('hello');
    });

    it('emits emptyTortillaTextareaChange on native change', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio"></empty-tortilla-textarea>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTextareaChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );

      const textarea = page.root!.querySelector('textarea')!;
      textarea.value = 'committed';
      textarea.dispatchEvent(new Event('change'));

      expect(spy).toHaveBeenCalledWith('committed');
    });
  });

  describe('initial-value animation', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it('shows the value instantly when animateInitialValue is unset', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" value="Hello there"></empty-tortilla-textarea>`,
      });
      expect(page.root!.querySelector('textarea')!.value).toBe('Hello there');
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="textarea"]')!
          .getAttribute('data-state'),
      ).toBe('default');
    });

    it('reveals the value character-by-character when animateInitialValue is set', async () => {
      vi.useFakeTimers();
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" value="Hello" animate-initial-value initial-value-animation-duration="50"></empty-tortilla-textarea>`,
      });
      const textarea = page.root!.querySelector('textarea')!;

      // Immediately after mount, nothing has been revealed yet.
      expect(textarea.value).toBe('');
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="textarea"]')!
          .getAttribute('data-state'),
      ).toBe('animating');

      vi.advanceTimersByTime(10);
      expect(textarea.value).toBe('H');

      vi.advanceTimersByTime(1000);
      await page.waitForChanges();
      expect(textarea.value).toBe('Hello');
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="textarea"]')!
          .getAttribute('data-state'),
      ).toBe('default');
    });

    it('does not animate when disabled', async () => {
      vi.useFakeTimers();
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" value="Hello" animate-initial-value disabled></empty-tortilla-textarea>`,
      });
      expect(page.root!.querySelector('textarea')!.value).toBe('Hello');
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="textarea"]')!
          .getAttribute('data-state'),
      ).toBe('disabled');
    });

    it('never animates a value the user types after mount', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" animate-initial-value></empty-tortilla-textarea>`,
      });
      const textarea = page.root!.querySelector('textarea')!;
      textarea.value = 'typed';
      textarea.dispatchEvent(new InputEvent('input'));
      await page.waitForChanges();

      expect(textarea.value).toBe('typed');
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="textarea"]')!
          .getAttribute('data-state'),
      ).toBe('default');
    });
  });

  describe('initial-value animation — the end', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    const outerState = (page: { root?: Element | null }) =>
      page
        .root!.querySelector('[data-empty-tortilla-component-name="textarea"]')!
        .getAttribute('data-state');

    it('holds "animating" for a beat once the text is in, then settles', async () => {
      vi.useFakeTimers();
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        // 100 ms per character: the whole text is in at 500 ms.
        html: `<empty-tortilla-textarea label="Bio" value="Hello" animate-initial-value initial-value-animation-duration="500"></empty-tortilla-textarea>`,
      });
      const textarea = page.root!.querySelector('textarea')!;
      vi.advanceTimersByTime(500);
      await page.waitForChanges();
      expect(textarea.value).toBe('Hello');
      // The last character has landed; the state has not switched with it.
      expect(outerState(page)).toBe('animating');
      vi.advanceTimersByTime(350);
      await page.waitForChanges();
      expect(outerState(page)).toBe('animating');
      vi.advanceTimersByTime(100);
      await page.waitForChanges();
      expect(outerState(page)).toBe('default');
      expect(textarea.value).toBe('Hello');
    });

    it('a focus during the beat settles it at once', async () => {
      vi.useFakeTimers();
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" value="Hello" animate-initial-value initial-value-animation-duration="500"></empty-tortilla-textarea>`,
      });
      const textarea = page.root!.querySelector('textarea')!;
      vi.advanceTimersByTime(600);
      await page.waitForChanges();
      expect(outerState(page)).toBe('animating');
      textarea.dispatchEvent(new FocusEvent('focus'));
      await page.waitForChanges();
      expect(outerState(page)).not.toBe('animating');
      expect(textarea.value).toBe('Hello');
    });
  });

  describe('initial-value animation — interrupted', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it('a focus during the reveal ends it: the full value is shown and no later tick rewrites it', async () => {
      vi.useFakeTimers();
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" value="Hello world" animate-initial-value initial-value-animation-duration="1100"></empty-tortilla-textarea>`,
      });
      const textarea = page.root!.querySelector('textarea')!;
      vi.advanceTimersByTime(250);
      expect(textarea.value).toBe('He');

      textarea.dispatchEvent(new FocusEvent('focus'));
      await page.waitForChanges();
      expect(textarea.value).toBe('Hello world');
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="textarea"]')!
          .getAttribute('data-state'),
      ).not.toBe('animating');

      // The user's edit is not overwritten by a later tick.
      textarea.value = 'Hello worldXY';
      vi.advanceTimersByTime(2000);
      expect(textarea.value).toBe('Hello worldXY');
    });

    it('a value set during the reveal is applied at once and ends it', async () => {
      vi.useFakeTimers();
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" value="Hello world" animate-initial-value initial-value-animation-duration="1100"></empty-tortilla-textarea>`,
      });
      const textarea = page.root!.querySelector('textarea')!;
      vi.advanceTimersByTime(250);
      (page.root as HTMLElement & { value: string }).value = 'Replaced';
      await page.waitForChanges();
      expect(textarea.value).toBe('Replaced');
      vi.advanceTimersByTime(2000);
      expect(textarea.value).toBe('Replaced');
    });

    it('a move during the reveal ends it with the full value in place', async () => {
      vi.useFakeTimers();
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<div id="a"><empty-tortilla-textarea label="Bio" value="Hello world" animate-initial-value initial-value-animation-duration="1100"></empty-tortilla-textarea></div><div id="b"></div>`,
      });
      const host = page.body.querySelector('empty-tortilla-textarea')!;
      const textarea = host.querySelector('textarea')!;
      vi.advanceTimersByTime(250);
      expect(textarea.value).toBe('He');
      page.body.querySelector('#b')!.appendChild(host);
      await Promise.resolve();
      await Promise.resolve();
      vi.advanceTimersByTime(2000);
      await page.waitForChanges();
      expect(textarea.value).toBe('Hello world');
    });
  });

  describe('form lifecycle', () => {
    const components = [
      EmptyTortillaTextarea,
      EmptyTortillaTextField,
      EmptyTortillaLabel,
      EmptyTortillaField,
    ];

    it('formResetCallback emits emptyTortillaTextareaChange once when the text changed', async () => {
      const page = await newSpecPage({
        components,
        html: `<empty-tortilla-textarea label="Bio" value="seed"></empty-tortilla-textarea>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTextareaChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      const instance = page.rootInstance as EmptyTortillaTextarea;
      // Unchanged: a reset is silent.
      instance.formResetCallback();
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();

      instance.value = 'changed';
      await page.waitForChanges();
      instance.formResetCallback();
      await page.waitForChanges();
      expect(spy.mock.calls).toEqual([['seed']]);
      expect(page.root!.querySelector('textarea')!.value).toBe('seed');
    });

    it('resets to defaultValue, which also seeds an unset value', async () => {
      const page = await newSpecPage({
        components,
        html: `<empty-tortilla-textarea label="Bio" default-value="start"></empty-tortilla-textarea>`,
      });
      const instance = page.rootInstance as EmptyTortillaTextarea;
      expect(instance.value).toBe('start');
      instance.value = 'other';
      await page.waitForChanges();
      instance.formResetCallback();
      await page.waitForChanges();
      expect(instance.value).toBe('start');
    });

    it('takes the composed text-field out of every form: this host is the control', async () => {
      const page = await newSpecPage({
        components,
        html: `<form><empty-tortilla-textarea label="Bio" name="bio"></empty-tortilla-textarea></form>`,
      });
      const field = page.body.querySelector('empty-tortilla-text-field')!;
      expect(field.getAttribute('form')).toBe('');
      expect(field.hasAttribute('name')).toBe(false);
      expect(page.body.querySelector('textarea')!.hasAttribute('name')).toBe(false);
    });

    it('a prevented change puts the committed text back', async () => {
      const page = await newSpecPage({
        components,
        html: `<empty-tortilla-textarea label="Bio" value="kept"></empty-tortilla-textarea>`,
      });
      page.root!.addEventListener('emptyTortillaTextareaChange', (e) => e.preventDefault());
      const textarea = page.root!.querySelector('textarea')!;
      textarea.dispatchEvent(new FocusEvent('focus'));
      textarea.value = 'rejected';
      textarea.dispatchEvent(new InputEvent('input'));
      textarea.dispatchEvent(new Event('change'));
      await page.waitForChanges();
      expect((page.rootInstance as EmptyTortillaTextarea).value).toBe('kept');
      expect(textarea.value).toBe('kept');
    });

    it('formStateRestoreCallback restores the text without an event', async () => {
      const page = await newSpecPage({
        components,
        html: `<empty-tortilla-textarea label="Bio"></empty-tortilla-textarea>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTextareaChange', spy);
      (page.rootInstance as EmptyTortillaTextarea).formStateRestoreCallback('["back"]');
      await page.waitForChanges();
      expect((page.rootInstance as EmptyTortillaTextarea).value).toBe('back');
      expect(page.root!.querySelector('textarea')!.value).toBe('back');
      expect(spy).not.toHaveBeenCalled();
    });

    it('moves a host aria-label onto the textarea', async () => {
      const page = await newSpecPage({
        components,
        html: `<empty-tortilla-textarea aria-label="Notes"></empty-tortilla-textarea>`,
      });
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
      expect(page.root!.querySelector('textarea')!.getAttribute('aria-label')).toBe('Notes');
    });

    it('restores the initial value on formResetCallback', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" value="seed"></empty-tortilla-textarea>`,
      });
      const instance = page.rootInstance as EmptyTortillaTextarea;
      const textarea = page.root!.querySelector('textarea')!;

      textarea.value = 'changed';
      instance.value = 'changed';

      instance.formResetCallback();
      await page.waitForChanges();

      expect(instance.value).toBe('seed');
    });

    it('sets disabled via formDisabledCallback', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio"></empty-tortilla-textarea>`,
      });
      const instance = page.rootInstance as EmptyTortillaTextarea;

      instance.formDisabledCallback(true);
      await page.waitForChanges();

      expect(page.root!.querySelector('textarea')!.hasAttribute('disabled')).toBe(true);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — default state', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio"></empty-tortilla-textarea>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — invalid state', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" invalid error-text="Bio is required"></empty-tortilla-textarea>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — disabled state', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" disabled></empty-tortilla-textarea>`,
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
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio"></empty-tortilla-textarea>`,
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
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea disabled label="Bio"></empty-tortilla-textarea>`,
      });
      const instance = page.rootInstance as { formDisabledCallback(disabled: boolean): void };
      instance.formDisabledCallback(true);
      await page.waitForChanges();
      instance.formDisabledCallback(false);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-state="disabled"]')).not.toBeNull();
    });
  });

  describe('character count (showCount)', () => {
    it('forwards the count to the composed text-field', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" show-count maxlength="10" value="Hello" count-class="c"></empty-tortilla-textarea>`,
      });
      const count = page.root!.querySelector('[data-part="count"]')!;
      expect(count.textContent).toBe('5 / 10');
      expect(count.classList.contains('c')).toBe(true);
      expect(page.root!.querySelector('textarea')!.hasAttribute('maxlength')).toBe(false);
    });

    it('forwards maxwords and threshold', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTextarea,
          EmptyTortillaTextField,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-textarea label="Bio" show-count maxwords="4" threshold="75" value="one two"></empty-tortilla-textarea>`,
      });
      const count = page.root!.querySelector('[data-part="count"]')!;
      const area = page.root!.querySelector('textarea')!;
      expect(count.textContent).toBe('2 / 4');
      // Out of view by an inline style, never `hidden` (see text-field).
      expect((count as HTMLElement).style.display).toBe('none');
      expect(count.hasAttribute('hidden')).toBe(false);
      expect(area.getAttribute('aria-describedby') ?? '').not.toContain('-count');
      (page.root as any).value = 'one two three';
      await page.waitForChanges();
      expect((count as HTMLElement).style.display).not.toBe('none');
      // Through the hidden copy that stands still while the field has focus (see text-field).
      const described = page.root!.querySelector(`[id="${area.id}-count-description"]`)!;
      expect(area.getAttribute('aria-describedby')!.split(' ')).toContain(described.id);
      expect(described.textContent).toBe('3 / 4');
    });
  });
});
