import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaPasswordInput } from './password-input';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaButton } from '../../interactive/button/button';
import { EmptyTortillaTextField } from '../text-field/text-field';
import { EmptyTortillaLabel } from '../label/label';

const COMPONENTS = [
  EmptyTortillaPasswordInput,
  EmptyTortillaTextField,
  EmptyTortillaLabel,
  EmptyTortillaField,
  EmptyTortillaButton,
];

describe('empty-tortilla-password-input', () => {
  describe('rendering', () => {
    it('composes an inner empty-tortilla-text-field', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input label="Password"></empty-tortilla-password-input>`,
      });
      expect(page.root!.querySelector('empty-tortilla-text-field')).not.toBeNull();
    });

    it('renders the inner input with type="password" by default', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input label="Password"></empty-tortilla-password-input>`,
      });
      expect(page.root!.querySelector('input')!.getAttribute('type')).toBe('password');
    });

    it('renders a toggle button', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input label="Password"></empty-tortilla-password-input>`,
      });
      expect(page.root!.querySelector('[data-part="toggle-button"]')).not.toBeNull();
    });

    it('forwards the label prop through to the inner text-field', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input label="Password"></empty-tortilla-password-input>`,
      });
      expect(page.root!.querySelector('label')!.textContent).toContain('Password');
    });

    it('forwards value/placeholder/required/maxlength/minlength; the host submits under name', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input
          value="secret"
          name="pw"
          placeholder="Enter password"
          required
          maxlength="20"
          minlength="8"
        ></empty-tortilla-password-input>`,
      });
      const input = page.root!.querySelector('input')!;
      expect(input.value).toBe('secret');
      // The host is the form control: neither the input nor the composed field carries the
      // name, and the composed field is in no form.
      expect(input.hasAttribute('name')).toBe(false);
      const field = page.root!.querySelector('empty-tortilla-text-field')!;
      expect(field.hasAttribute('name')).toBe(false);
      expect(field.getAttribute('form')).toBe('');
      expect((page.root as HTMLElement & { name: string }).name).toBe('pw');
      expect(input.getAttribute('placeholder')).toBe('Enter password');
      expect(input.hasAttribute('required')).toBe(true);
      expect(input.getAttribute('maxlength')).toBe('20');
      expect(input.getAttribute('minlength')).toBe('8');
    });

    it('does not render a strength block when no strength slot content is provided', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input></empty-tortilla-password-input>`,
      });
      expect(page.root!.querySelector('[data-part="strength"]')).toBeNull();
    });

    it('renders a strength block when strength slot content is provided', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input><span slot="strength">Weak</span></empty-tortilla-password-input>`,
      });
      expect(page.root!.querySelector('[data-part="strength"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="strength"]')!.textContent).toContain('Weak');
    });
  });

  describe('visibility toggle', () => {
    it('is masked (type="password") by default', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input></empty-tortilla-password-input>`,
      });
      expect(page.root!.querySelector('input')!.getAttribute('type')).toBe('password');
    });

    it('clicking the toggle flips type to "text" and back', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input></empty-tortilla-password-input>`,
      });
      const toggle = page.root!.querySelector<HTMLButtonElement>(
        '[data-part="toggle-button"] button',
      )!;
      toggle.click();
      await page.waitForChanges();
      expect(page.root!.querySelector('input')!.getAttribute('type')).toBe('text');

      toggle.click();
      await page.waitForChanges();
      expect(page.root!.querySelector('input')!.getAttribute('type')).toBe('password');
    });

    it('emits emptyTortillaPasswordInputRevealedChange with the new value on toggle', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input></empty-tortilla-password-input>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaPasswordInputRevealedChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      page.root!.querySelector<HTMLButtonElement>('[data-part="toggle-button"] button')!.click();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledWith(true);
    });

    it('the toggle button aria-label reflects the revealed state', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input show-label="Reveal" hide-label="Conceal"></empty-tortilla-password-input>`,
      });
      const toggle = page.root!.querySelector<HTMLButtonElement>(
        '[data-part="toggle-button"] button',
      )!;
      expect(toggle.getAttribute('aria-label')).toBe('Reveal');
      toggle.click();
      await page.waitForChanges();
      expect(
        page
          .root!.querySelector<HTMLButtonElement>('[data-part="toggle-button"] button')!
          .getAttribute('aria-label'),
      ).toBe('Conceal');
    });

    it('clicking the toggle does nothing while disabled', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input disabled></empty-tortilla-password-input>`,
      });
      expect(
        page.root!.querySelector('[data-part="toggle-button"]')!.hasAttribute('disabled'),
      ).toBe(true);
    });

    it('clicking the toggle does nothing while readonly, and the button is disabled', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input readonly></empty-tortilla-password-input>`,
      });
      const toggle = page.root!.querySelector<HTMLButtonElement>(
        '[data-part="toggle-button"] button',
      )!;
      expect(toggle.hasAttribute('disabled')).toBe(true);
      toggle.click();
      await page.waitForChanges();
      expect(page.root!.querySelector('input')!.getAttribute('type')).toBe('password');
    });

    it('the built-in toggle is a plain button: no aria-pressed in either state', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input></empty-tortilla-password-input>`,
      });
      const button = () =>
        page.root!.querySelector<HTMLButtonElement>('[data-part="toggle-button"] button')!;
      expect(button().hasAttribute('aria-pressed')).toBe(false);
      button().click();
      await page.waitForChanges();
      expect(page.root!.querySelector('input')!.getAttribute('type')).toBe('text');
      expect(button().hasAttribute('aria-pressed')).toBe(false);
    });

    it("the inner field's emptyTortillaTextFieldInput / emptyTortillaTextFieldChange update value", async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input></empty-tortilla-password-input>`,
      });
      const field = page.root!.querySelector('empty-tortilla-text-field')!;
      field.dispatchEvent(
        new CustomEvent('emptyTortillaTextFieldInput', { detail: 'abc', bubbles: true }),
      );
      await page.waitForChanges();
      expect((page.root as any).value).toBe('abc');
      field.dispatchEvent(
        new CustomEvent('emptyTortillaTextFieldChange', { detail: 'abcd', bubbles: true }),
      );
      await page.waitForChanges();
      expect((page.root as any).value).toBe('abcd');
    });
  });

  describe('custom toggle (`toggle` slot)', () => {
    it('renders a plain div wrapper instead of a <button> when the toggle slot has content', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input>
          <button slot="toggle" data-testid="my-toggle">Custom</button>
        </empty-tortilla-password-input>`,
      });
      const toggle = page.root!.querySelector('[data-part="toggle-button"]')!;
      expect(toggle.tagName).toBe('DIV');
      expect(toggle.querySelector('[data-testid="my-toggle"]')).not.toBeNull();
    });

    it('does not render its own default show/hide button content when a custom toggle is provided', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input>
          <button slot="toggle">Custom</button>
        </empty-tortilla-password-input>`,
      });
      expect(page.root!.querySelectorAll('button').length).toBe(1);
    });

    it('a click bubbling up from inside the custom toggle still flips visibility', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input>
          <button slot="toggle" data-testid="my-toggle">Custom</button>
        </empty-tortilla-password-input>`,
      });
      page.root!.querySelector<HTMLButtonElement>('[data-testid="my-toggle"]')!.click();
      await page.waitForChanges();
      expect(page.root!.querySelector('input')!.getAttribute('type')).toBe('text');
    });

    it('the wrapper carries data-state reflecting revealed, for the slotted content to key off of', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input>
          <button slot="toggle" data-testid="my-toggle">Custom</button>
        </empty-tortilla-password-input>`,
      });
      const wrapper = page.root!.querySelector('[data-part="toggle-button"]')!;
      expect(wrapper.getAttribute('data-state')).toBe('hidden');
      page.root!.querySelector<HTMLButtonElement>('[data-testid="my-toggle"]')!.click();
      await page.waitForChanges();
      expect(
        page.root!.querySelector('[data-part="toggle-button"]')!.getAttribute('data-state'),
      ).toBe('revealed');
    });
  });

  describe('events', () => {
    it('emits emptyTortillaPasswordInputInput with the current value, forwarded from the inner text-field', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input></empty-tortilla-password-input>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaPasswordInputInput', (e: Event) =>
        spy((e as CustomEvent).detail),
      );

      const input = page.root!.querySelector('input')!;
      input.value = 'hunter2';
      input.dispatchEvent(new InputEvent('input'));

      expect(spy).toHaveBeenCalledWith('hunter2');
    });

    it("the inner text-field's event is stopped at the boundary; only the forwarded one reaches the host", async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input></empty-tortilla-password-input>`,
      });
      const innerSpy = vi.fn();
      page.root!.addEventListener('emptyTortillaTextFieldInput', innerSpy);
      const outerSpy = vi.fn();
      page.root!.addEventListener('emptyTortillaPasswordInputInput', outerSpy);

      const input = page.root!.querySelector('input')!;
      input.value = 'x';
      input.dispatchEvent(new InputEvent('input', { bubbles: true }));

      expect(outerSpy).toHaveBeenCalledTimes(1);
      expect(innerSpy).not.toHaveBeenCalled();
    });
  });

  describe('value model', () => {
    it('defaultValue seeds the value; reset returns to it and fires Change only when it changed', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input default-value="start"></empty-tortilla-password-input>`,
      });
      const instance = page.rootInstance as EmptyTortillaPasswordInput;
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaPasswordInputChange', (e) =>
        spy((e as CustomEvent).detail),
      );
      expect(instance.value).toBe('start');
      instance.formResetCallback();
      expect(spy).not.toHaveBeenCalled();
      instance.value = 'typed';
      await page.waitForChanges();
      instance.formResetCallback();
      await page.waitForChanges();
      expect(spy.mock.calls).toEqual([['start']]);
      expect(page.root!.querySelector('input')!.value).toBe('start');
    });

    it('a prevented Change puts the committed text back', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input value="kept"></empty-tortilla-password-input>`,
      });
      page.root!.addEventListener('emptyTortillaPasswordInputChange', (e) => e.preventDefault());
      const input = page.root!.querySelector('input')!;
      input.dispatchEvent(new FocusEvent('focus'));
      input.value = 'rejected';
      input.dispatchEvent(new InputEvent('input'));
      input.dispatchEvent(new Event('change'));
      await page.waitForChanges();
      expect((page.rootInstance as EmptyTortillaPasswordInput).value).toBe('kept');
      expect(input.value).toBe('kept');
    });

    it('formStateRestoreCallback restores the text without an event', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input></empty-tortilla-password-input>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaPasswordInputChange', spy);
      (page.rootInstance as EmptyTortillaPasswordInput).formStateRestoreCallback('["back"]');
      await page.waitForChanges();
      expect(page.root!.querySelector('input')!.value).toBe('back');
      expect(spy).not.toHaveBeenCalled();
    });

    it('moves a host aria-label onto the input', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input aria-label="PIN"></empty-tortilla-password-input>`,
      });
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
      expect(page.root!.querySelector('input')!.getAttribute('aria-label')).toBe('PIN');
    });

    it('a form-level disable disables the input and the toggle', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input></empty-tortilla-password-input>`,
      });
      (page.rootInstance as EmptyTortillaPasswordInput).formDisabledCallback(true);
      await page.waitForChanges();
      expect(page.root!.querySelector('input')!.hasAttribute('disabled')).toBe(true);
      expect(page.root!.hasAttribute('disabled')).toBe(false);
    });
  });

  describe('class props', () => {
    it('applies outerClass to this component’s own wrapper, not the inner text-field', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input outer-class="my-root"></empty-tortilla-password-input>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="password-input"]')!
          .classList.contains('my-root'),
      ).toBe(true);
    });

    it('applies toggleButtonClass to the toggle button', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input toggle-button-class="my-toggle"></empty-tortilla-password-input>`,
      });
      // `toggleButtonClass` lands on the composed toggle's own <button>, one level inside the part.
      expect(
        page
          .root!.querySelector('[data-part="toggle-button"] button')!
          .classList.contains('my-toggle'),
      ).toBe(true);
    });

    it('forwards inputClass to the inner input', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input input-class="my-input"></empty-tortilla-password-input>`,
      });
      expect(page.root!.querySelector('input')!.classList.contains('my-input')).toBe(true);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — masked', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input label="Password"></empty-tortilla-password-input>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — revealed', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input label="Password" revealed></empty-tortilla-password-input>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  describe('privacy', () => {
    const announcer = (page: { root?: Element | null }) =>
      page.root!.querySelector('[data-part="announcer"]')!;

    it('turns spellcheck, autocapitalize and autocorrect off on the input', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input label="Password"></empty-tortilla-password-input>`,
      });
      const input = page.root!.querySelector('input')!;
      expect(input.getAttribute('spellcheck')).toBe('false');
      expect(input.getAttribute('autocapitalize')).toBe('off');
      expect(input.getAttribute('autocorrect')).toBe('off');
    });

    it('announces each visibility change in a polite status region', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input label="Password"></empty-tortilla-password-input>`,
      });
      const a = announcer(page);
      expect(a.getAttribute('role')).toBe('status');
      expect(a.textContent).toBe('');
      page.root!.querySelector<HTMLButtonElement>('[data-part="toggle-button"] button')!.click();
      await page.waitForChanges();
      expect(announcer(page).textContent).toBe('Your password is visible');
      page.root!.querySelector<HTMLButtonElement>('[data-part="toggle-button"] button')!.click();
      await page.waitForChanges();
      expect(announcer(page).textContent).toBe('Your password is hidden');
    });

    it('announcement texts are props', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-password-input label="Mot de passe" revealed-announcement="Mot de passe affiché" hidden-announcement="Mot de passe masqué"></empty-tortilla-password-input>`,
      });
      page.root!.querySelector<HTMLButtonElement>('[data-part="toggle-button"] button')!.click();
      await page.waitForChanges();
      expect(announcer(page).textContent).toBe('Mot de passe affiché');
    });

    it('hides a shown password when its form submits or resets', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<form><empty-tortilla-password-input label="Password" revealed></empty-tortilla-password-input></form>`,
      });
      const field = page.body.querySelector('empty-tortilla-password-input') as any;
      const changes: boolean[] = [];
      field.addEventListener(
        'emptyTortillaPasswordInputRevealedChange',
        (e: CustomEvent<boolean>) => changes.push(e.detail),
      );
      const form = page.body.querySelector('form')!;
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await page.waitForChanges();
      expect(field.revealed).toBe(false);
      expect(field.querySelector('input')!.getAttribute('type')).toBe('password');
      expect(changes).toEqual([false]);
      expect(field.querySelector('[data-part="announcer"]')!.textContent).toBe(
        'Your password is hidden',
      );

      field.revealed = true;
      await page.waitForChanges();
      form.dispatchEvent(new Event('reset', { bubbles: true }));
      await page.waitForChanges();
      expect(field.revealed).toBe(false);
    });

    it('leaves it shown with hideOnSubmit=false, or when another form submits', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<form id="a"><empty-tortilla-password-input label="Password" revealed></empty-tortilla-password-input></form><form id="b"></form>`,
      });
      const field = page.body.querySelector('empty-tortilla-password-input') as any;
      page.body
        .querySelector('#b')!
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await page.waitForChanges();
      expect(field.revealed).toBe(true);
      field.hideOnSubmit = false;
      await page.waitForChanges();
      page.body
        .querySelector('#a')!
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await page.waitForChanges();
      expect(field.revealed).toBe(true);
    });
  });
});
