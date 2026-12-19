import { newSpecPage } from '@stencil/core/testing';
import { vi } from 'vitest';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaForm } from './form';
import { EmptyTortillaBlockUi } from '../../feedback/block-ui/block-ui';
import { EmptyTortillaSpinner } from '../../feedback/spinner/spinner';

const COMPONENTS = [EmptyTortillaForm, EmptyTortillaBlockUi, EmptyTortillaSpinner];

const FIELDS = `
  <label for="email">Email</label>
  <input id="email" name="email" type="email" required />
  <label for="age">Age</label>
  <input id="age" name="age" type="number" min="18" value="12" />
  <button type="submit">Send</button>
`;

const make = (attrs = '', fields = FIELDS) =>
  newSpecPage({
    components: COMPONENTS,
    html: `<empty-tortilla-form ${attrs}>${fields}</empty-tortilla-form>`,
  });

/** Past the two frames the summary's announcement waits for (render, then the focus move). */
const frames = () => new Promise((r) => setTimeout(r, 80));

/** Past the announcer's first-write wait (its lanes exist from the first render). */
const ready = () => new Promise((r) => setTimeout(r, 200));

/** The entries the summary's announcer wrote in one lane: one text node each, never child blocks. */
const said = (page: any, lane: string) =>
  Array.from(
    page.root!.querySelectorAll(`[data-part="summary-status"] [data-lane="${lane}"] > div`),
  ).map((entry: any) => (entry.children.length ? 'child blocks' : entry.textContent));

const root = (page: any) =>
  page.root!.querySelector('[data-empty-tortilla-component-name="form"]')!;
const summary = (page: any) => page.root!.querySelector('[data-part="summary"]')!;
const form = (page: any) => page.root!.querySelector('form')!;

/**
 * mock-doc has no constraint validation: `form.checkValidity()` exists but never fires
 * `invalid`. The specs drive the same path the browser would — an `invalid` event at each
 * failing control while the check runs — by stubbing `checkValidity` to dispatch them.
 */
function failing(page: any, ids: string[]) {
  const f = form(page) as HTMLFormElement & { checkValidity: () => boolean };
  f.checkValidity = () => {
    for (const id of ids) {
      const el = page.root!.querySelector(`#${id}`) as HTMLElement & { validationMessage?: string };
      el.validationMessage = el.validationMessage || `${id} is invalid`;
      // Browsers fire `invalid` non-bubbling and the component listens in the capture phase;
      // mock-doc has no capture phase, so the stub bubbles to reach the same listener.
      el.dispatchEvent(new Event('invalid', { bubbles: true, cancelable: true }));
    }
    return ids.length === 0;
  };
}

describe('empty-tortilla-form', () => {
  describe('rendering', () => {
    it('renders a novalidate form with the summary mounted and hidden', async () => {
      const page = await make();
      expect(form(page).hasAttribute('novalidate')).toBe(true);
      expect(summary(page)).not.toBeNull();
      expect(summary(page).hasAttribute('hidden')).toBe(true);
      // Not a live region (no role switch at submit): the announcer beside the form reads it.
      expect(summary(page).getAttribute('role')).toBe('group');
      expect(summary(page).hasAttribute('aria-live')).toBe(false);
      expect(
        Array.from(page.root!.querySelectorAll('[data-part="summary-status"] [data-lane]')).map(
          (l: Element) => l.getAttribute('aria-live'),
        ),
      ).toEqual(['polite', 'assertive']);
      expect(root(page).getAttribute('data-state')).toBe('default');
    });

    it('composes block-ui around the content and locks it while busy', async () => {
      const page = await make('busy busy-label="Envoi"');
      expect(root(page).getAttribute('data-state')).toBe('busy');
      const content = page.root!.querySelector('empty-tortilla-block-ui [data-part="content"]')!;
      expect(content.hasAttribute('inert')).toBe(true);
      expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe('Envoi');
    });

    it('forwards overlayClass and spinnerClass to the composed block-ui', async () => {
      const page = await make('busy overlay-class="cover" spinner-class="spin"');
      const overlay = page.root!.querySelector('empty-tortilla-block-ui [data-part="overlay"]')!;
      expect(overlay.classList.contains('cover')).toBe(true);
      const spinner = overlay.querySelector('[data-empty-tortilla-component-name="spinner"]')!;
      expect(spinner.classList.contains('spin')).toBe(true);
    });

    // The `overlay` slot is forwarded through block-ui's light-DOM slot polyfill: form.e2e.ts.
    it('keeps the built-in spinner when the overlay slot is empty', async () => {
      const page = await make('busy');
      const overlay = page.root!.querySelector('empty-tortilla-block-ui [data-part="overlay"]')!;
      expect(overlay.querySelector('empty-tortilla-spinner')).not.toBeNull();
    });
  });

  describe('a failing submit', () => {
    it('lists every invalid control in the summary, in document order, and emits the errors', async () => {
      const page = await make('summary-label="{count} champs à corriger"');
      failing(page, ['age', 'email']);
      const invalid = vi.fn();
      const submit = vi.fn();
      page.root!.addEventListener('emptyTortillaFormInvalid', invalid);
      page.root!.addEventListener('emptyTortillaFormSubmit', submit);
      const e = new Event('submit', { bubbles: true, cancelable: true });
      form(page).dispatchEvent(e);
      await page.waitForChanges();
      expect(e.defaultPrevented).toBe(true);
      expect(submit).not.toHaveBeenCalled();
      expect(invalid).toHaveBeenCalledTimes(1);
      const errors = invalid.mock.calls[0][0].detail.errors;
      expect(errors.map((x: any) => x.name)).toEqual(['email', 'age']);
      expect(errors[0].label).toBe('Email');
      expect(summary(page).hasAttribute('hidden')).toBe(false);
      expect(page.root!.querySelector('[data-part="summary-heading"]')!.textContent).toBe(
        '2 champs à corriger',
      );
      const links = Array.from(page.root!.querySelectorAll('[data-part="summary-link"]'));
      expect(links.map((a) => a.getAttribute('href'))).toEqual(['#email', '#age']);
      expect(links[0].textContent).toBe('Email: email is invalid');
      expect(root(page).getAttribute('data-state')).toBe('invalid');
    });

    it('picks the plural form of the heading, from a JSON attribute', async () => {
      const page = await make(
        `locale="fr" summary-label='{"one":"{count} champ à corriger","other":"{count} champs à corriger"}'`,
      );
      failing(page, ['email']);
      form(page).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="summary-heading"]')!.textContent).toBe(
        '1 champ à corriger',
      );
    });

    it('uses the English singular by default', async () => {
      const page = await make();
      failing(page, ['email']);
      form(page).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="summary-heading"]')!.textContent).toBe(
        '1 field needs attention',
      );
    });

    it('gives a control with no id one, so the summary can link to it', async () => {
      const page = await make(
        '',
        '<input name="nick" aria-label="Nickname" required /><button type="submit">Go</button>',
      );
      const input = page.root!.querySelector('input')!;
      (form(page) as any).checkValidity = () => {
        input.dispatchEvent(new Event('invalid', { bubbles: true, cancelable: true }));
        return false;
      };
      form(page).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await page.waitForChanges();
      expect(input.id).toMatch(/^empty-tortilla-form-control-/);
      const link = page.root!.querySelector('[data-part="summary-link"]')!;
      expect(link.getAttribute('href')).toBe(`#${input.id}`);
      expect(link.textContent).toBe('Nickname: This field is invalid');
    });

    it('re-checks on input once a submit has failed, and drops fixed entries', async () => {
      const page = await make();
      failing(page, ['email', 'age']);
      form(page).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('[data-part="summary-link"]').length).toBe(2);
      failing(page, ['age']);
      page.root!.querySelector('#email')!.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('[data-part="summary-link"]').length).toBe(1);
      failing(page, []);
      page.root!.querySelector('#age')!.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect(summary(page).hasAttribute('hidden')).toBe(true);
      expect(root(page).getAttribute('data-state')).toBe('default');
    });

    it('can hide the summary', async () => {
      const page = await make('summary="false"');
      failing(page, ['email']);
      form(page).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await page.waitForChanges();
      expect(summary(page).hasAttribute('hidden')).toBe(true);
    });
  });

  describe('a passing submit', () => {
    it('emits the values without navigating', async () => {
      const page = await make();
      failing(page, []);
      const submit = vi.fn();
      page.root!.addEventListener('emptyTortillaFormSubmit', submit);
      const e = new Event('submit', { bubbles: true, cancelable: true });
      form(page).dispatchEvent(e);
      await page.waitForChanges();
      expect(e.defaultPrevented).toBe(true);
      expect(submit).toHaveBeenCalledTimes(1);
      expect(submit.mock.calls[0][0].detail.formData).toBeDefined();
      expect(summary(page).hasAttribute('hidden')).toBe(true);
    });

    it('lets the browser submit when nativeSubmit is set', async () => {
      const page = await make('native-submit');
      failing(page, []);
      const e = new Event('submit', { bubbles: true, cancelable: true });
      form(page).dispatchEvent(e);
      expect(e.defaultPrevented).toBe(false);
    });
  });

  describe('methods', () => {
    it('validate() reports and shows the summary without a submit', async () => {
      const page = await make();
      failing(page, ['email']);
      expect(await page.rootInstance.validate()).toBe(false);
      await page.waitForChanges();
      expect(summary(page).hasAttribute('hidden')).toBe(false);
      failing(page, []);
      expect(await page.rootInstance.validate()).toBe(true);
    });

    it('reset() clears the summary', async () => {
      const page = await make();
      failing(page, ['email']);
      form(page).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await page.waitForChanges();
      (form(page) as any).reset = () => {};
      await page.rootInstance.reset();
      await page.waitForChanges();
      expect(summary(page).hasAttribute('hidden')).toBe(true);
    });
  });

  describe('validateOn', () => {
    it('blur: checks only the controls the user has left, before any submit', async () => {
      const page = await make('validate-on="blur"');
      failing(page, ['email', 'age']);
      const email = page.root!.querySelector('#email')!;
      email.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      await page.waitForChanges();
      const links = () => page.root!.querySelectorAll('[data-part="summary-link"]').length;
      expect(links()).toBe(1);
      expect(page.root!.querySelector('[data-part="summary-link"]')!.textContent).toContain(
        'Email',
      );
      page
        .root!.querySelector('#age')!
        .dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      await page.waitForChanges();
      expect(links()).toBe(2);
    });

    it('input: checks a control as it is typed in', async () => {
      const page = await make('validate-on="input"');
      failing(page, ['email', 'age']);
      page.root!.querySelector('#age')!.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      const links = page.root!.querySelectorAll('[data-part="summary-link"]');
      expect(links.length).toBe(1);
      expect(links[0].textContent).toContain('Age');
    });

    it('submit (default): nothing is checked on blur or input', async () => {
      const page = await make();
      failing(page, ['email']);
      page
        .root!.querySelector('#email')!
        .dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      page.root!.querySelector('#email')!.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect(summary(page).hasAttribute('hidden')).toBe(true);
    });
  });

  describe('disabled', () => {
    it('wraps the controls in a box-less fieldset that carries disabled', async () => {
      const page = await make('disabled');
      const fields = page.root!.querySelector('[data-part="fields"]')!;
      expect(fields.tagName.toLowerCase()).toBe('fieldset');
      expect(fields.hasAttribute('disabled')).toBe(true);
      expect((fields as HTMLElement).style.border).toBe('0');
      expect(fields.querySelector('#email')).not.toBeNull();
      (page.root as any).disabled = false;
      await page.waitForChanges();
      expect(fields.hasAttribute('disabled')).toBe(false);
    });
  });

  describe('values and dirtiness', () => {
    it('getValues() reads the named controls; setValues() fills them and reports the change', async () => {
      const page = await make(
        '',
        `<input name="email" value="ada@example.com" /><input name="terms" type="checkbox" value="yes" /><button type="submit">Go</button>`,
      );
      expect(await page.rootInstance.getValues()).toEqual({ email: 'ada@example.com' });
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaFormChange', change);
      await page.rootInstance.setValues({ email: 'grace@example.com', terms: 'yes' });
      await page.waitForChanges();
      expect(await page.rootInstance.getValues()).toEqual({
        email: 'grace@example.com',
        terms: 'yes',
      });
      expect(change).toHaveBeenCalledTimes(1);
      expect(change.mock.calls[0][0].detail).toEqual({
        name: undefined,
        values: { email: 'grace@example.com', terms: 'yes' },
        dirty: true,
      });
      expect(root(page).getAttribute('data-dirty')).toBe('true');
      expect(await page.rootInstance.isDirty()).toBe(true);
    });

    it('an edit fires change with the control name, and back to the loaded values is clean', async () => {
      const page = await make('', `<input name="email" value="ada@example.com" />`);
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaFormChange', change);
      const email = page.root!.querySelector<HTMLInputElement>('input')!;
      email.value = 'grace@example.com';
      email.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect(change.mock.calls[0][0].detail.name).toBe('email');
      expect(change.mock.calls[0][0].detail.dirty).toBe(true);
      expect(root(page).getAttribute('data-dirty')).toBe('true');
      email.value = 'ada@example.com';
      email.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect(change.mock.calls[1][0].detail.dirty).toBe(false);
      expect(root(page).hasAttribute('data-dirty')).toBe(false);
    });

    it('reset() makes the reset values the clean state', async () => {
      const page = await make('', `<input name="email" value="ada@example.com" />`);
      const email = page.root!.querySelector<HTMLInputElement>('input')!;
      email.value = 'x';
      email.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect(root(page).getAttribute('data-dirty')).toBe('true');
      (form(page) as any).reset = () => {
        email.value = 'ada@example.com';
      };
      await page.rootInstance.reset();
      await page.waitForChanges();
      expect(await page.rootInstance.isDirty()).toBe(false);
      expect(root(page).hasAttribute('data-dirty')).toBe(false);
    });

    it('warnOnLeave holds the page while dirty, and only then', async () => {
      const page = await make('warn-on-leave', `<input name="email" value="a" />`);
      const unload = () => {
        const e = new Event('beforeunload', { cancelable: true });
        page.win.dispatchEvent(e);
        return e.defaultPrevented;
      };
      expect(unload()).toBe(false);
      const email = page.root!.querySelector<HTMLInputElement>('input')!;
      email.value = 'b';
      email.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect(unload()).toBe(true);
    });

    it('resetOnSubmit resets once a submit has passed', async () => {
      const page = await make('reset-on-submit', `<input name="email" value="a" />`);
      failing(page, []);
      const reset = vi.fn();
      (form(page) as any).reset = reset;
      form(page).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await page.waitForChanges();
      expect(reset).toHaveBeenCalledTimes(1);
    });
  });

  describe('one edit, one event', () => {
    const frames = () => new Promise((r) => setTimeout(r, 50));

    it('a native input then change with the same values emits once', async () => {
      const page = await make('', `<input name="email" value="a" />`);
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaFormChange', change);
      const email = page.root!.querySelector<HTMLInputElement>('input')!;
      email.value = 'b';
      email.dispatchEvent(new Event('input', { bubbles: true }));
      email.dispatchEvent(new Event('change', { bubbles: true }));
      await page.waitForChanges();
      expect(change).toHaveBeenCalledTimes(1);
    });

    it("a library control's own change event (a switch's) is an edit, read after it renders", async () => {
      const page = await make(
        '',
        `<div id="ctl"><input name="news" type="hidden" value="" /></div>`,
      );
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaFormChange', (e) => {
        if (e.target === page.root) change((e as CustomEvent).detail);
      });
      const hidden = page.root!.querySelector<HTMLInputElement>('input')!;
      const ctl = page.root!.querySelector('#ctl')!;
      ctl.dispatchEvent(
        new CustomEvent('emptyTortillaSwitchChange', { detail: true, bubbles: true }),
      );
      // The control renders its new form value after it reported the edit.
      hidden.value = 'yes';
      ctl.dispatchEvent(
        new CustomEvent('emptyTortillaTextFieldInput', { detail: true, bubbles: true }),
      );
      await frames();
      await page.waitForChanges();
      expect(change).toHaveBeenCalledTimes(1);
      expect(change.mock.calls[0][0]).toMatchObject({ values: { news: 'yes' }, dirty: true });
      expect(await page.rootInstance.isDirty()).toBe(true);
    });

    it('a library edit queued before setErrors does not spend the message it puts there', async () => {
      const page = await make('', `<input id="email" name="email" value="a" />`);
      const email = page.root!.querySelector<HTMLInputElement>('#email')! as any;
      const messages: string[] = [];
      email.setCustomValidity = (m: string) => messages.push(m);
      email.dispatchEvent(
        new CustomEvent('emptyTortillaTextFieldInput', { detail: 'a', bubbles: true }),
      );
      failing(page, ['email']);
      await page.rootInstance.setErrors({ email: 'Taken' });
      await frames();
      await page.waitForChanges();
      expect(messages).toEqual(['Taken']);
    });

    it("a control's change report while a reset settles is not an edit", async () => {
      const page = await make('', `<input name="email" value="a" />`);
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaFormChange', (e) => {
        if (e.target === page.root) change();
      });
      (form(page) as any).reset = () => {
        page
          .root!.querySelector('input')!
          .dispatchEvent(
            new CustomEvent('emptyTortillaTextFieldChange', { detail: 'a', bubbles: true }),
          );
      };
      await page.rootInstance.reset();
      await frames();
      expect(change).not.toHaveBeenCalled();
      expect(await page.rootInstance.isDirty()).toBe(false);
    });
  });

  describe('summary entries', () => {
    it("names a control by its label's text without the aria-hidden required marker", async () => {
      const page = await make(
        '',
        `<label for="email">Email<span aria-hidden="true">*</span></label><input id="email" name="email" required /><button type="submit">Go</button>`,
      );
      failing(page, ['email']);
      form(page).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await page.waitForChanges();
      const link = page.root!.querySelector('[data-part="summary-link"]')!;
      expect(link.textContent).toBe('Email: email is invalid');
    });

    it('lists a host and its own failing inner input once, under the host', async () => {
      const page = await make(
        '',
        `<div id="host" name="agree" data-error="You must accept"><input id="inner" name="agree-inner" required /></div><button type="submit">Go</button>`,
      );
      const hostEl = page.root!.querySelector('#host') as any;
      hostEl.label = 'Agree';
      hostEl.validationMessage = 'You must accept';
      failing(page, ['host', 'inner']);
      form(page).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await page.waitForChanges();
      const links = page.root!.querySelectorAll('[data-part="summary-link"]');
      expect(links.length).toBe(1);
      expect(links[0].textContent).toBe('Agree: You must accept');
    });

    it('generated ids differ between two forms', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-form id="a"><input name="x" aria-label="X" required /></empty-tortilla-form><empty-tortilla-form id="b"><input name="x" aria-label="X" required /></empty-tortilla-form>`,
      });
      const ids: string[] = [];
      for (const id of ['a', 'b']) {
        const host = page.body.querySelector(`#${id}`)!;
        const f = host.querySelector('form') as any;
        const input = host.querySelector('input')!;
        f.checkValidity = () => {
          input.dispatchEvent(new Event('invalid', { bubbles: true, cancelable: true }));
          return false;
        };
        await (host as any).validate();
        ids.push(input.id);
      }
      expect(ids[0]).toMatch(/^empty-tortilla-form-control-/);
      expect(ids[0]).not.toBe(ids[1]);
    });
  });

  describe('server errors', () => {
    it('setErrors() marks native controls with a custom validity and shows the summary', async () => {
      const page = await make();
      const email = page.root!.querySelector<HTMLInputElement>('#email')!;
      const custom = vi.fn((message: string) => {
        (email as { validationMessage: string }).validationMessage = message;
      });
      (email as any).setCustomValidity = custom;
      // mock-doc runs no constraint validation: mirror what the browser would report.
      failing(page, ['email']);
      await page.rootInstance.setErrors({ email: 'Already registered' });
      await page.waitForChanges();
      expect(custom).toHaveBeenCalledWith('Already registered');
      expect(summary(page).hasAttribute('hidden')).toBe(false);
      expect(page.root!.querySelector('[data-part="summary-link"]')!.textContent).toBe(
        'Email: Already registered',
      );
      // Editing the control spends its server error.
      failing(page, []);
      email.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect(custom).toHaveBeenLastCalledWith('');
      expect(summary(page).hasAttribute('hidden')).toBe(true);
    });

    it('setErrors() puts invalid + errorText on a library control and clearErrors() takes them back', async () => {
      const page = await make(
        '',
        `<empty-tortilla-x name="email" label="Email"></empty-tortilla-x><button type="submit">Go</button>`,
      );
      const el = page.root!.querySelector('empty-tortilla-x') as any;
      el.invalid = false;
      el.errorText = 'was';
      failing(page, []);
      // The control is not a real form-associated element here; the summary check would list
      // nothing, but the props are what the assertion is about.
      await page.rootInstance.setErrors({ email: 'Taken' });
      await page.waitForChanges();
      expect(el.invalid).toBe(true);
      expect(el.errorText).toBe('Taken');
      await page.rootInstance.clearErrors();
      await page.waitForChanges();
      expect(el.invalid).toBe(false);
      expect(el.errorText).toBe('was');
      expect(summary(page).hasAttribute('hidden')).toBe(true);
    });
  });

  describe('announcements and messages', () => {
    it('a failing submit focuses the summary, named by all of it, and the announcer stays quiet', async () => {
      const page = await make();
      await ready();
      failing(page, ['email', 'age']);
      const el = summary(page) as HTMLElement;
      const control = vi.fn();
      page.root!.querySelector('#email')!.addEventListener('focus', control);
      let nameAtFocus: string | null = null;
      const focus = vi.spyOn(el, 'focus').mockImplementation(() => {
        nameAtFocus = el.getAttribute('aria-labelledby');
      });
      form(page).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await page.waitForChanges();
      await frames();
      const heading = page.root!.querySelector('[data-part="summary-heading"]')!.id;
      expect(heading).toBeTruthy();
      expect(focus).toHaveBeenCalledTimes(1);
      expect(control).not.toHaveBeenCalled();
      // Named by the whole summary before focus lands: the focus announcement is all of it, one
      // hidden text with a pause between the heading and each entry.
      const name = page.root!.querySelector(`[id="${nameAtFocus}"]`)!;
      expect(name.hasAttribute('hidden')).toBe(true);
      expect(name.textContent).toBe(
        '2 fields need attention. Email: email is invalid. Age: age is invalid',
      );
      await page.waitForChanges();
      expect(el.getAttribute('aria-labelledby')).toBe(nameAtFocus);
      // negative check: nothing else reads it — no entry before, with or after the focus
      await ready();
      expect(said(page, 'assertive')).toEqual([]);
      expect(said(page, 'polite')).toEqual([]);
      // Focus leaves the summary: the heading alone names it again.
      el.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      await page.waitForChanges();
      expect(el.getAttribute('aria-labelledby')).toBe(heading);
      // setErrors fails the same way: the summary focused, the announcer quiet.
      await page.rootInstance.setErrors({ email: 'Taken' });
      await page.waitForChanges();
      await frames();
      expect(focus).toHaveBeenCalledTimes(2);
      await ready();
      expect(said(page, 'assertive')).toEqual([]);
    });

    it('without a summary the first invalid control is focused, whatever focusFirstInvalid says', async () => {
      const page = await make('summary="false"');
      failing(page, ['email', 'age']);
      const control = vi.fn();
      page.root!.querySelector('#email')!.addEventListener('focus', control);
      const focus = vi.spyOn(summary(page) as HTMLElement, 'focus');
      form(page).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await page.waitForChanges();
      await frames();
      expect(control).toHaveBeenCalledTimes(1);
      expect(focus).not.toHaveBeenCalled();
    });

    it('focusFirstInvalid: the control is focused and the announcer reads the summary', async () => {
      const page = await make('focus-first-invalid');
      await ready();
      failing(page, ['email', 'age']);
      const control = vi.fn();
      page.root!.querySelector('#email')!.addEventListener('focus', control);
      form(page).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await page.waitForChanges();
      await frames();
      expect(control).toHaveBeenCalledTimes(1);
      // Not focused: named by its heading alone.
      expect(summary(page).getAttribute('aria-labelledby')).toBe(
        page.root!.querySelector('[data-part="summary-heading"]')!.id,
      );
      expect(said(page, 'assertive')).toEqual([
        '2 fields need attention. Email: email is invalid. Age: age is invalid',
      ]);
    });

    it('keeps each message from the submit while the user edits; a change of the set is polite', async () => {
      // `focusFirstInvalid`: the submits are read by the announcer, at summaryLive.
      const page = await make('focus-first-invalid');
      await ready();
      failing(page, ['email', 'age']);
      form(page).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await page.waitForChanges();
      await frames();
      // The summary is named by its heading, and read as one entry, at summaryLive.
      expect(summary(page).getAttribute('aria-labelledby')).toBe(
        page.root!.querySelector('[data-part="summary-heading"]')!.id,
      );
      expect(said(page, 'assertive')).toEqual([
        '2 fields need attention. Email: email is invalid. Age: age is invalid',
      ]);
      // A browser message that quotes the typed text changes on every key.
      const email = page.root!.querySelector('#email') as any;
      email.validationMessage = 'quotes "a"';
      email.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      await frames();
      const texts = () =>
        Array.from(page.root!.querySelectorAll('[data-part="summary-link"]')).map(
          (a) => a.textContent,
        );
      expect(texts()).toEqual(['Email: email is invalid', 'Age: age is invalid']);
      // negative check: the same set while typing is not read again
      expect(said(page, 'assertive')).toHaveLength(1);
      expect(said(page, 'polite')).toEqual([]);
      // Age fixed: the set changes, the entry goes, and that update is polite.
      failing(page, ['email']);
      email.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      await frames();
      expect(texts()).toEqual(['Email: email is invalid']);
      expect(said(page, 'polite')).toEqual(['1 field needs attention. Email: email is invalid']);
      // A submit announces again, with fresh messages.
      form(page).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await page.waitForChanges();
      await frames();
      expect(texts()).toEqual(['Email: quotes "a"']);
      expect(said(page, 'assertive')).toEqual([
        '2 fields need attention. Email: email is invalid. Age: age is invalid',
        '1 field needs attention. Email: quotes "a"',
      ]);
    });

    it('marks every listed native control invalid, described by its message, until it is fixed', async () => {
      const page = await make(
        '',
        `<label for="email">Email</label>
         <input id="email" name="email" required aria-describedby="hint" />
         <p id="hint">Work address</p>
         <label for="age">Age</label><input id="age" name="age" aria-invalid="false" />
         <button type="submit">Send</button>`,
      );
      const email = page.root!.querySelector<HTMLInputElement>('#email')!;
      const age = page.root!.querySelector<HTMLInputElement>('#age')!;
      failing(page, ['email', 'age']);
      form(page).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await page.waitForChanges();
      // Focus on it says invalid, and its message: the summary entry's message element.
      expect(email.getAttribute('aria-invalid')).toBe('true');
      expect(email.getAttribute('aria-describedby')).toBe('hint email-form-error');
      expect(page.root!.querySelector('#email-form-error')!.textContent).toBe('email is invalid');
      expect(age.getAttribute('aria-invalid')).toBe('true');
      // Email fixed: its mark goes, and what it had comes back; Age keeps its mark.
      failing(page, ['age']);
      email.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect(email.hasAttribute('aria-invalid')).toBe(false);
      expect(email.getAttribute('aria-describedby')).toBe('hint');
      expect(age.getAttribute('aria-invalid')).toBe('true');
      await page.rootInstance.clearErrors();
      await page.waitForChanges();
      expect(age.getAttribute('aria-invalid')).toBe('false');
      expect(age.hasAttribute('aria-describedby')).toBe(false);
    });

    it('marks a listed library control with invalid + its message, silently, and puts it back', async () => {
      const page = await make(
        '',
        `<empty-tortilla-x id="x" name="first" label="First name"></empty-tortilla-x>
         <empty-tortilla-x id="own" name="own" label="Own"></empty-tortilla-x>
         <button type="submit">Send</button>`,
      );
      const el = page.root!.querySelector('#x') as any;
      Object.assign(el, { invalid: false, errorText: 'was', errorLive: 'polite' });
      // A control already invalid of the consumer's own is left as it is.
      const own = page.root!.querySelector('#own') as any;
      Object.assign(own, { invalid: true, errorText: 'Mine', errorLive: 'polite' });
      failing(page, ['x', 'own']);
      form(page).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await page.waitForChanges();
      expect([el.invalid, el.errorText, el.errorLive]).toEqual([true, 'x is invalid', 'off']);
      expect([own.invalid, own.errorText, own.errorLive]).toEqual([true, 'Mine', 'polite']);
      // Fixed: out of the summary, and its own props back.
      failing(page, ['own']);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect([el.invalid, el.errorText, el.errorLive]).toEqual([false, 'was', 'polite']);
    });

    it('silences a library control’s own error line while it shows a server error', async () => {
      const page = await make(
        '',
        `<empty-tortilla-x name="email" label="Email"></empty-tortilla-x><button type="submit">Go</button>`,
      );
      const el = page.root!.querySelector('empty-tortilla-x') as any;
      el.invalid = false;
      el.errorLive = 'polite';
      failing(page, []);
      await page.rootInstance.setErrors({ email: 'Taken' });
      expect(el.errorLive).toBe('off');
      await page.rootInstance.clearErrors();
      expect(el.errorLive).toBe('polite');
    });

    it('shows invalidLabel for a control that gave only the generic message', async () => {
      const page = await make(
        'invalid-label="Champ invalide"',
        `<label for="n">Nom</label><input id="n" name="n" /><button type="submit">Go</button>`,
      );
      const input = page.root!.querySelector('#n') as any;
      input.validationMessage = 'This field is invalid';
      (form(page) as any).checkValidity = () => {
        input.dispatchEvent(new Event('invalid', { bubbles: true, cancelable: true }));
        return false;
      };
      await page.rootInstance.validate();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="summary-link"]')!.textContent).toBe(
        'Nom: Champ invalide',
      );
    });
  });

  describe('setValues and host-submitted controls', () => {
    it('writes the library control, never a hidden input of the same name inside it', async () => {
      const page = await make(
        '',
        `<empty-tortilla-x name="sw"><input type="hidden" name="sw" value="on" /></empty-tortilla-x>`,
      );
      const host = page.root!.querySelector('empty-tortilla-x') as any;
      host.checked = true;
      await page.rootInstance.setValues({ sw: false });
      expect(host.checked).toBe(false);
      expect((page.root!.querySelector('input[type="hidden"]') as HTMLInputElement).value).toBe(
        'on',
      );
    });

    it('reads every entry of a list value where FormData is not available', async () => {
      const page = await make('', `<empty-tortilla-x name="price"></empty-tortilla-x>`);
      (page.root!.querySelector('empty-tortilla-x') as any).value = ['10', '90'];
      expect(await page.rootInstance.getValues()).toEqual({ price: ['10', '90'] });
    });
  });

  describe('accessibility', () => {
    it('passes axe with and without a summary', async () => {
      const page = await make();
      expect((await axe(page.root as HTMLElement)).violations).toEqual([]);
      failing(page, ['email']);
      form(page).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await page.waitForChanges();
      expect((await axe(page.root as HTMLElement)).violations).toEqual([]);
    });
  });
});
