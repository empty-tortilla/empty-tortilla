import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaTextField } from './text-field';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaLabel } from '../label/label';

describe('empty-tortilla-text-field', () => {
  describe('rendering', () => {
    it('renders a label and input', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTextField, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-text-field label="Email"></empty-tortilla-text-field>`,
      });
      expect(page.root!.querySelector('label')).not.toBeNull();
      expect(page.root!.querySelector('input')).not.toBeNull();
    });

    it('links label to input via htmlFor/id', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTextField, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-text-field label="Email"></empty-tortilla-text-field>`,
      });
      const label = page.root!.querySelector('label')!;
      const input = page.root!.querySelector('input')!;
      expect(label.getAttribute('for')).toBe(input.getAttribute('id'));
    });

    it('uses input-id prop as the input id', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTextField, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-text-field label="Email" input-id="my-email"></empty-tortilla-text-field>`,
      });
      expect(page.root!.querySelector('input')!.getAttribute('id')).toBe('my-email');
    });

    it('renders all data-part attributes', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTextField, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-text-field label="Name" helper-text="Hint"></empty-tortilla-text-field>`,
      });
      const parts = ['input-wrapper', 'prefix', 'input', 'suffix', 'helper'];
      for (const part of parts) {
        expect(page.root!.querySelector(`[data-part="${part}"]`)).not.toBeNull();
      }
      expect(page.root!.querySelector('empty-tortilla-label')).not.toBeNull();
    });

    it('does not render error part when not invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTextField, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-text-field label="Name"></empty-tortilla-text-field>`,
      });
      expect(page.root!.querySelector('[data-part="error"]')).toBeNull();
    });

    it('renders error part when invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTextField, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-text-field label="Email" invalid error-text="Email is required"></empty-tortilla-text-field>`,
      });
      expect(page.root!.querySelector('[data-part="error"]')).not.toBeNull();
    });
  });

  describe('state', () => {
    it('sets data-state="disabled" when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTextField, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-text-field label="Email" disabled></empty-tortilla-text-field>`,
      });
      expect(
        page
          .root!.querySelector('> [data-empty-tortilla-component-name="text-field"]')!
          .getAttribute('data-state'),
      ).toBe('disabled');
    });

    it('sets data-state="invalid" when invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTextField, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-text-field label="Email" invalid></empty-tortilla-text-field>`,
      });
      expect(
        page
          .root!.querySelector('> [data-empty-tortilla-component-name="text-field"]')!
          .getAttribute('data-state'),
      ).toBe('invalid');
    });

    it('sets aria-invalid on the input when invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTextField, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-text-field label="Email" invalid></empty-tortilla-text-field>`,
      });
      expect(page.root!.querySelector('input')!.getAttribute('aria-invalid')).toBe('true');
    });
  });

  describe('class props', () => {
    it('applies outerClass to the outer element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTextField, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-text-field label="Email" outer-class="my-field"></empty-tortilla-text-field>`,
      });
      expect(
        page
          .root!.querySelector('> [data-empty-tortilla-component-name="text-field"]')!
          .classList.contains('my-field'),
      ).toBe(true);
    });

    it('applies inputClass to the input element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTextField, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-text-field label="Email" input-class="border rounded"></empty-tortilla-text-field>`,
      });
      expect(page.root!.querySelector('input')!.classList.contains('border')).toBe(true);
    });
  });

  describe('events', () => {
    it('emits emptyTortillaTextFieldInput with the current value', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTextField, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-text-field label="Name"></empty-tortilla-text-field>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTextFieldInput', (e: Event) =>
        spy((e as CustomEvent).detail),
      );

      const input = page.root!.querySelector('input')!;
      input.value = 'hello';
      input.dispatchEvent(new InputEvent('input'));

      expect(spy).toHaveBeenCalledWith('hello');
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — default state', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTextField, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-text-field label="Email address"></empty-tortilla-text-field>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — invalid state', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTextField, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-text-field label="Email" invalid error-text="Enter a valid email"></empty-tortilla-text-field>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — disabled state', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTextField, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-text-field label="Email" disabled></empty-tortilla-text-field>`,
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
        components: [EmptyTortillaTextField, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-text-field label="Email"></empty-tortilla-text-field>`,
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
        components: [EmptyTortillaTextField, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-text-field disabled label="Email"></empty-tortilla-text-field>`,
      });
      const instance = page.rootInstance as { formDisabledCallback(disabled: boolean): void };
      instance.formDisabledCallback(true);
      await page.waitForChanges();
      instance.formDisabledCallback(false);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-state="disabled"]')).not.toBeNull();
    });
  });

  describe('multiline', () => {
    it('renders a <textarea> as the input part, with rows and resize', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTextField, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-text-field label="Bio" multiline rows="5" resize="none"></empty-tortilla-text-field>`,
      });
      const control = page.root!.querySelector<HTMLElement>('[data-part="input"]')!;
      expect(control.tagName).toBe('TEXTAREA');
      expect(control.getAttribute('rows')).toBe('5');
      expect(control.style.resize).toBe('none');
      expect(page.root!.querySelector('input')).toBeNull();
    });

    it('defaults to three rows, resizable vertically', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTextField, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-text-field label="Bio" multiline></empty-tortilla-text-field>`,
      });
      const control = page.root!.querySelector<HTMLElement>('textarea')!;
      expect(control.getAttribute('rows')).toBe('3');
      expect(control.style.resize).toBe('vertical');
    });

    it('getInputElement() returns the textarea', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTextField, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-text-field label="Bio" multiline></empty-tortilla-text-field>`,
      });
      const el = await (
        page.root as HTMLElement & { getInputElement(): Promise<HTMLElement | null> }
      ).getInputElement();
      expect(el?.tagName).toBe('TEXTAREA');
    });

    it('the label is linked to the textarea', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTextField, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-text-field label="Bio" multiline></empty-tortilla-text-field>`,
      });
      const control = page.root!.querySelector('textarea')!;
      expect(page.root!.querySelector('label')!.getAttribute('for')).toBe(control.id);
    });
  });

  describe('character count (showCount)', () => {
    const COMPS = [EmptyTortillaTextField, EmptyTortillaField, EmptyTortillaLabel];
    const mount = (attrs = '') =>
      newSpecPage({
        components: COMPS,
        html: `<empty-tortilla-text-field label="Bio" show-count ${attrs}></empty-tortilla-text-field>`,
      });
    const count = (page: any) => page.root!.querySelector('[data-part="count"]') as HTMLElement;
    const input = (page: any) => page.root!.querySelector('input') as HTMLInputElement;
    const outer = (page: any) =>
      page.root!.querySelector('[data-empty-tortilla-component-name="text-field"]') as HTMLElement;

    /** The hidden copy of the count that the control's description points at. */
    const described = (page: any) =>
      page.root!.querySelector(`[id="${input(page).id}-count-description"]`) as HTMLElement | null;
    /**
     * Whether a node handed to the field's slot is taken out of view the way that holds there:
     * an inline `display: none`, and never the `hidden` attribute, which the runtime that
     * places slotted nodes rewrites as it moves them.
     */
    const undrawn = (el: HTMLElement) => {
      expect(el.hasAttribute('hidden')).toBe(false);
      return el.style.display === 'none';
    };

    it('renders the count, in the description through a hidden copy, and drops the native maxlength', async () => {
      const page = await mount('maxlength="20" value="Hello"');
      expect(count(page).textContent).toBe('5 / 20');
      expect(count(page).getAttribute('data-state')).toBe('default');
      expect(count(page).id).toBe(`${input(page).id}-count`);
      const ids = input(page).getAttribute('aria-describedby')!.split(' ');
      expect(ids).toContain(described(page)!.id);
      expect(ids).not.toContain(count(page).id);
      expect(undrawn(described(page)!)).toBe(true);
      expect(undrawn(count(page))).toBe(false);
      expect(described(page)!.textContent).toBe('5 / 20');
      expect(input(page).hasAttribute('maxlength')).toBe(false);
      const bare = await mount('value="Hi"');
      expect(count(bare).textContent).toBe('2');
      const off = await newSpecPage({
        components: COMPS,
        html: `<empty-tortilla-text-field label="Bio" maxlength="20"></empty-tortilla-text-field>`,
      });
      expect(off.root!.querySelector('[data-part="count"]')).toBeNull();
      expect(off.root!.querySelector('input')!.getAttribute('maxlength')).toBe('20');
    });

    it('past a soft maxlength the count reads the overrun and the field is invalid', async () => {
      const page = await mount('maxlength="5" value="Hello"');
      (page.root as any).value = 'Hello, world';
      await page.waitForChanges();
      expect(count(page).textContent).toBe('7 over the limit');
      expect(count(page).getAttribute('data-state')).toBe('over');
      expect(input(page).getAttribute('aria-invalid')).toBe('true');
      expect(outer(page).getAttribute('data-state')).toBe('invalid');
      (page.root as any).value = 'Hi';
      await page.waitForChanges();
      expect(count(page).textContent).toBe('2 / 5');
      expect(input(page).hasAttribute('aria-invalid')).toBe(false);
      expect(outer(page).getAttribute('data-state')).toBe('default');
    });

    it('formats the count for the locale and templates both labels', async () => {
      const page = await mount(
        'maxlength="1000" value="Hello" locale="de-DE" count-label="{count} von {max}" over-limit-label="{over} zu viel"',
      );
      expect(count(page).textContent).toBe('5 von 1.000');
      (page.root as any).value = 'x'.repeat(1003);
      await page.waitForChanges();
      expect(count(page).textContent).toBe('3 zu viel');
    });

    it('announces the count half a second after typing, not on every keystroke', async () => {
      const page = await mount('maxlength="10"');
      const status = page.root!.querySelector('[data-part="count-status"]')!;
      const el = input(page);
      el.value = 'abc';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect(status.textContent).toBe('');
      await new Promise((r) => setTimeout(r, 600));
      await page.waitForChanges();
      expect(status.textContent).toBe('3 / 10');
    });

    it('the description keeps the count it had when focus arrived, and catches up when focus leaves', async () => {
      // NVDA speaks a focused field's description each time it changes: with the live count in
      // it, the helper and the count were read after every key.
      const page = await mount('maxlength="10" value="ab" helper-text="Short"');
      const el = input(page);
      expect(described(page)!.textContent).toBe('2 / 10');
      el.dispatchEvent(new Event('focus'));
      await page.waitForChanges();
      el.value = 'abcde';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect(count(page).textContent).toBe('5 / 10');
      expect(described(page)!.textContent).toBe('2 / 10');
      // A value written from outside while the user is in the field does not move it either.
      (page.root as any).value = 'abcdefg';
      await page.waitForChanges();
      expect(count(page).textContent).toBe('7 / 10');
      expect(described(page)!.textContent).toBe('2 / 10');
      el.dispatchEvent(new Event('blur'));
      await page.waitForChanges();
      expect(described(page)!.textContent).toBe('7 / 10');
      // Without focus it follows the value at once.
      (page.root as any).value = 'a';
      await page.waitForChanges();
      expect(described(page)!.textContent).toBe('1 / 10');
    });

    it('a count that crosses the threshold while the field has focus joins the description after it', async () => {
      const page = await mount('maxlength="10" threshold="50" value="ab"');
      const el = input(page);
      expect(described(page)).toBeNull();
      el.dispatchEvent(new Event('focus'));
      await page.waitForChanges();
      el.value = 'abcdefg';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect(undrawn(count(page))).toBe(false);
      expect(described(page)).toBeNull();
      expect(el.getAttribute('aria-describedby') ?? '').not.toContain('-count');
      el.dispatchEvent(new Event('blur'));
      await page.waitForChanges();
      expect(described(page)!.textContent).toBe('7 / 10');
      expect(undrawn(described(page)!)).toBe(true);
      expect(undrawn(count(page))).toBe(false);
      expect(el.getAttribute('aria-describedby')!.split(' ')).toContain(described(page)!.id);
    });

    it('passes axe', async () => {
      const page = await mount('maxlength="20" value="Hello" helper-text="Keep it short"');
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('maxwords counts words against a soft limit and keeps a maxlength beside it native', async () => {
      const page = await mount('maxwords="3" maxlength="100" value="  one two\nthree "');
      expect(count(page).textContent).toBe('3 / 3');
      expect(input(page).getAttribute('maxlength')).toBe('100');
      (page.root as any).value = 'one two three four five';
      await page.waitForChanges();
      expect(count(page).textContent).toBe('2 over the limit');
      expect(input(page).getAttribute('aria-invalid')).toBe('true');
      const bare = await mount('maxwords="3" value="a b"');
      expect(input(bare).hasAttribute('maxlength')).toBe(false);
      expect(count(bare).textContent).toBe('2 / 3');
    });

    it('threshold hides the count, and keeps it out of the description, until the text reaches that share', async () => {
      const page = await mount('maxlength="10" threshold="80" value="abc" helper-text="Short"');
      expect(undrawn(count(page))).toBe(true);
      // A hidden element named by aria-describedby is still read on focus: the id must be gone.
      const before = input(page).getAttribute('aria-describedby') ?? '';
      expect(before).not.toContain('-count');
      expect(described(page)).toBeNull();
      expect(before).toContain('-helper');
      (page.root as any).value = 'abcdefgh';
      await page.waitForChanges();
      expect(undrawn(count(page))).toBe(false);
      expect(input(page).getAttribute('aria-describedby')!.split(' ')).toContain(
        described(page)!.id,
      );
      expect(described(page)!.textContent).toBe('8 / 10');
      expect(count(page).textContent).toBe('8 / 10');
      const words = await mount('maxwords="4" threshold="50" value="one"');
      expect(undrawn(count(words))).toBe(true);
      (words.root as any).value = 'one two';
      await words.waitForChanges();
      expect(undrawn(count(words))).toBe(false);
      // And back under it.
      (words.root as any).value = 'one';
      await words.waitForChanges();
      expect(undrawn(count(words))).toBe(true);
      const unlimited = await mount('threshold="50" value="x"');
      expect(undrawn(count(unlimited))).toBe(false);
    });

    it('a count switched on after the first render is under its threshold as one that loaded with it', async () => {
      const page = await newSpecPage({
        components: COMPS,
        html: `<empty-tortilla-text-field label="Bio" maxlength="10" threshold="80" value="abc"></empty-tortilla-text-field>`,
      });
      expect(page.root!.querySelector('[data-part="count"]')).toBeNull();
      (page.root as any).showCount = true;
      await page.waitForChanges();
      expect(undrawn(count(page))).toBe(true);
      expect(described(page)).toBeNull();
      (page.root as any).value = 'abcdefghi';
      await page.waitForChanges();
      expect(undrawn(count(page))).toBe(false);
      expect(undrawn(described(page)!)).toBe(true);
      // The live region keeps its place and its element as the two join and leave beside it.
      const status = page.root!.querySelector('[data-part="count-status"]')!;
      (page.root as any).value = 'ab';
      await page.waitForChanges();
      expect(described(page)).toBeNull();
      expect(page.root!.querySelector('[data-part="count-status"]')).toBe(status);
      (page.root as any).value = 'abcdefghi';
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="count-status"]')).toBe(status);
      expect(status.getAttribute('aria-live')).toBe('polite');
    });

    it('nothing is announced while the count is under the threshold', async () => {
      const page = await mount('maxlength="10" threshold="50"');
      const status = page.root!.querySelector('[data-part="count-status"]')!;
      const el = input(page);
      el.value = 'ab';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 600));
      await page.waitForChanges();
      expect(status.textContent).toBe('');
      el.value = 'abcdef';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 600));
      await page.waitForChanges();
      expect(status.textContent).toBe('6 / 10');
    });

    it('the live region is emptied when the text drops back under the threshold', async () => {
      const page = await mount(
        'maxwords="4" threshold="75" over-limit-label="{over} words too many"',
      );
      const status = page.root!.querySelector('[data-part="count-status"]')!;
      const el = input(page);
      const type = async (text: string, wait = 600) => {
        el.value = text;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        await new Promise((r) => setTimeout(r, wait));
        await page.waitForChanges();
      };
      await type('a b c d e f g');
      expect(status.textContent).toBe('3 words too many');
      // Typed back under the threshold: nothing is said, and nothing is left to be met.
      await type('a b', 0);
      expect(status.textContent).toBe('');
      // Showing again, it does not start from the old phrase.
      await type('a b c', 0);
      expect(status.textContent).toBe('');
      await new Promise((r) => setTimeout(r, 600));
      await page.waitForChanges();
      expect(status.textContent).toBe('3 / 4');
      // A write to `value` empties it as typing does.
      (page.root as any).value = '';
      await page.waitForChanges();
      expect(status.textContent).toBe('');
      // And so does a write that lands while an announcement is still waiting.
      await type('a b c d', 0);
      (page.root as any).value = 'a';
      await new Promise((r) => setTimeout(r, 600));
      await page.waitForChanges();
      expect(status.textContent).toBe('');
    });

    it('the live region is emptied when the count is switched off', async () => {
      const page = await mount('maxlength="10"');
      const el = input(page);
      el.value = 'abcdef';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 600));
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="count-status"]')!.textContent).toBe('6 / 10');
      (page.root as any).showCount = false;
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="count-status"]')).toBeNull();
      (page.root as any).showCount = true;
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="count-status"]')!.textContent).toBe('');
    });

    it('word counts are formatted for the locale', async () => {
      const words = Array.from({ length: 1200 }, () => 'w').join(' ');
      const page = await newSpecPage({
        components: COMPS,
        html: `<empty-tortilla-text-field label="Bio" show-count maxwords="2000" locale="de-DE"></empty-tortilla-text-field>`,
      });
      (page.root as any).value = words;
      await page.waitForChanges();
      expect(count(page).textContent).toBe('1.200 / 2.000');
    });
  });

  describe('the value model and the form', () => {
    const C = [EmptyTortillaTextField, EmptyTortillaLabel, EmptyTortillaField];
    const make = (attrs = '') =>
      newSpecPage({
        components: C,
        html: `<empty-tortilla-text-field label="T" ${attrs}></empty-tortilla-text-field>`,
      });
    const input = (page: any) => page.root!.querySelector('input') as HTMLInputElement;

    it('starts from defaultValue when value is unset; value wins when both are set', async () => {
      expect(input(await make('default-value="a"')).value).toBe('a');
      expect(input(await make('default-value="a" value="b"')).value).toBe('b');
    });

    it('renders the inner input with no name and no form owner', async () => {
      const page = await make('name="email"');
      expect(input(page).hasAttribute('name')).toBe(false);
      expect(input(page).getAttribute('form')).toBe('');
    });

    it('a prevented Change restores the text committed before', async () => {
      const page = await make('value="first"');
      page.root!.addEventListener('emptyTortillaTextFieldChange', (e) => e.preventDefault());
      input(page).value = 'second';
      input(page).dispatchEvent(new Event('input'));
      input(page).dispatchEvent(new Event('change'));
      await page.waitForChanges();
      expect((page.root as any).value).toBe('first');
      expect(input(page).value).toBe('first');
    });

    it('Change carries the text and fires once per commit', async () => {
      const page = await make('value="a"');
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTextFieldChange', spy);
      input(page).value = 'ab';
      input(page).dispatchEvent(new Event('input'));
      input(page).dispatchEvent(new Event('change'));
      input(page).dispatchEvent(new Event('change'));
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toBe('ab');
    });

    it('Enter fires Submit after the keydown, in a single-line field only', async () => {
      vi.useFakeTimers();
      try {
        const page = await make('value="q"');
        const spy = vi.fn();
        page.root!.addEventListener('emptyTortillaTextFieldSubmit', spy);
        input(page).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
        expect(spy).not.toHaveBeenCalled();
        vi.runAllTimers();
        expect(spy).toHaveBeenCalledTimes(1);
        expect(spy.mock.calls[0][0].detail).toBe('q');
        const multi = await make('multiline');
        const other = vi.fn();
        multi.root!.addEventListener('emptyTortillaTextFieldSubmit', other);
        multi
          .root!.querySelector('textarea')!
          .dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
        vi.runAllTimers();
        expect(other).not.toHaveBeenCalled();
      } finally {
        vi.useRealTimers();
      }
    });

    it('reset returns to defaultValue, else the loaded text, and fires Change only on a change', async () => {
      const page = await make('default-value="d"');
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTextFieldChange', spy);
      (page.root as any).value = 'x';
      await page.waitForChanges();
      (page.root as any).formResetCallback();
      (page.root as any).formResetCallback();
      await page.waitForChanges();
      expect(input(page).value).toBe('d');
      expect(spy).toHaveBeenCalledTimes(1);
      const loaded = await make('value="v"');
      (loaded.root as any).value = 'y';
      (loaded.root as any).formResetCallback();
      await loaded.waitForChanges();
      expect(input(loaded).value).toBe('v');
    });

    it('fires nothing at load or for a programmatic write', async () => {
      const spy = vi.fn();
      const page = await newSpecPage({ components: C, html: '<div></div>' });
      page.doc.addEventListener('emptyTortillaTextFieldChange', spy);
      page.doc.addEventListener('emptyTortillaTextFieldInput', spy);
      page.body.innerHTML =
        '<empty-tortilla-text-field default-value="a"></empty-tortilla-text-field>';
      await page.waitForChanges();
      (page.body.firstElementChild as any).value = 'b';
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
    });

    it('a restored state puts the text back', async () => {
      const page = await make();
      (page.root as any).formStateRestoreCallback('["back"]', 'restore');
      await page.waitForChanges();
      expect(input(page).value).toBe('back');
    });

    it('is named by a <label for> pointing at the host when it has no name of its own', async () => {
      const page = await newSpecPage({
        components: C,
        html: '<label for="h">Outside</label><empty-tortilla-text-field id="h"></empty-tortilla-text-field>',
      });
      const label = page.body.querySelector('label')!;
      const inner = page.body.querySelector('input')!;
      expect(label.id).toBeTruthy();
      expect(inner.getAttribute('aria-labelledby')).toBe(label.id);
    });

    it('moves a host aria-label onto the input', async () => {
      const page = await newSpecPage({
        components: C,
        html: '<empty-tortilla-text-field aria-label="Search"></empty-tortilla-text-field>',
      });
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
      expect(input(page).getAttribute('aria-label')).toBe('Search');
    });
  });
});
