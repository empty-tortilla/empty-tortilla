import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaInputOtp } from './input-otp';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaLabel } from '../label/label';

describe('empty-tortilla-input-otp', () => {
  describe('rendering', () => {
    it('renders its outer element and group by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp></empty-tortilla-input-otp>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="input-otp"]'),
      ).not.toBeNull();
      expect(page.root!.querySelector('[data-part="group"]')).not.toBeNull();
    });

    it('renders 4 inputs by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp></empty-tortilla-input-otp>`,
      });
      expect(page.root!.querySelectorAll('[data-part="input"]')).toHaveLength(4);
    });

    it('renders length prop number of inputs', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp length="6"></empty-tortilla-input-otp>`,
      });
      expect(page.root!.querySelectorAll('[data-part="input"]')).toHaveLength(6);
    });

    it('renders label when provided', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp label="Enter code"></empty-tortilla-input-otp>`,
      });
      expect(page.root!.querySelector('label')?.textContent).toBe('Enter code');
    });

    it('renders no label text when the label prop is absent (the group is named by aria-label)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp></empty-tortilla-input-otp>`,
      });
      expect(page.root!.querySelector('label')?.textContent?.trim() ?? '').toBe('');
      expect(page.root!.querySelector('[data-part="group"]')!.getAttribute('aria-label')).toBe(
        'One-time password',
      );
    });

    it('applies outerClass', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp outer-class="otp-root"></empty-tortilla-input-otp>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="input-otp"]')!
          .classList.contains('otp-root'),
      ).toBe(true);
    });

    it('applies inputClass to every input', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp input-class="otp-input"></empty-tortilla-input-otp>`,
      });
      const inputs = page.root!.querySelectorAll('[data-part="input"]');
      inputs.forEach((input) => expect(input.classList.contains('otp-input')).toBe(true));
    });

    it('data-index reflects 0-based position', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp length="3"></empty-tortilla-input-otp>`,
      });
      const inputs = page.root!.querySelectorAll('[data-part="input"]');
      inputs.forEach((input, i) => expect(input.getAttribute('data-index')).toBe(String(i)));
    });
  });

  describe('value / state', () => {
    it('defaultValue pre-fills inputs', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp default-value="1234"></empty-tortilla-input-otp>`,
      });
      const inputs = page.root!.querySelectorAll<HTMLInputElement>('[data-part="input"]');
      expect(inputs[0].value).toBe('1');
      expect(inputs[1].value).toBe('2');
      expect(inputs[2].value).toBe('3');
      expect(inputs[3].value).toBe('4');
    });

    it('partial defaultValue leaves remaining inputs empty', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp default-value="12"></empty-tortilla-input-otp>`,
      });
      const inputs = page.root!.querySelectorAll<HTMLInputElement>('[data-part="input"]');
      expect(inputs[0].value).toBe('1');
      expect(inputs[1].value).toBe('2');
      expect(inputs[2].value).toBe('');
      expect(inputs[3].value).toBe('');
    });

    it('root data-state is default by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp></empty-tortilla-input-otp>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="input-otp"]')!
          .getAttribute('data-state'),
      ).toBe('default');
    });

    it('root data-state is disabled when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp disabled></empty-tortilla-input-otp>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="input-otp"]')!
          .getAttribute('data-state'),
      ).toBe('disabled');
    });

    it('root data-state is invalid when invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp invalid></empty-tortilla-input-otp>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="input-otp"]')!
          .getAttribute('data-state'),
      ).toBe('invalid');
    });

    it('each input data-state matches root state', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp disabled></empty-tortilla-input-otp>`,
      });
      const inputs = page.root!.querySelectorAll('[data-part="input"]');
      inputs.forEach((input) => expect(input.getAttribute('data-state')).toBe('disabled'));
    });

    it('inputs are disabled when disabled prop set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp disabled></empty-tortilla-input-otp>`,
      });
      const inputs = page.root!.querySelectorAll<HTMLInputElement>('[data-part="input"]');
      inputs.forEach((input) => expect(input.disabled).toBe(true));
    });

    it('inputs are readOnly when readonly prop set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp readonly></empty-tortilla-input-otp>`,
      });
      const inputs = page.root!.querySelectorAll<HTMLInputElement>('[data-part="input"]');
      inputs.forEach((input) => expect(input.readOnly).toBe(true));
    });
  });

  describe('readonly state and modified keys', () => {
    const mount = (attrs: string) =>
      newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp ${attrs}></empty-tortilla-input-otp>`,
      });
    const states = (page: Awaited<ReturnType<typeof mount>>) => ({
      root: page
        .root!.querySelector('[data-empty-tortilla-component-name="input-otp"]')!
        .getAttribute('data-state'),
      boxes: [...page.root!.querySelectorAll('[data-part="input"]')].map((i) =>
        i.getAttribute('data-state'),
      ),
      field: (page.root!.querySelector('empty-tortilla-field') as any).state,
    });

    it('a read-only OTP publishes data-state="readonly" on its root, boxes and field', async () => {
      const page = await mount('readonly length="2"');
      expect(states(page)).toEqual({
        root: 'readonly',
        boxes: ['readonly', 'readonly'],
        field: 'readonly',
      });
    });

    it('ranks the states like every form control: disabled › readonly › invalid', async () => {
      expect(states(await mount('readonly invalid length="1"')).root).toBe('readonly');
      expect(states(await mount('disabled readonly invalid length="1"')).root).toBe('disabled');
    });

    it('Alt/Ctrl/Meta + arrows, Home and Backspace are left to the browser', async () => {
      const page = await mount('default-value="123"');
      const box = page.root!.querySelectorAll<HTMLInputElement>('[data-part="input"]')[2];
      for (const init of [
        { key: 'ArrowLeft', altKey: true },
        { key: 'Home', altKey: true },
        { key: 'ArrowRight', metaKey: true },
        { key: 'Backspace', ctrlKey: true },
      ]) {
        const ev = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
        box.dispatchEvent(ev);
        expect(ev.defaultPrevented).toBe(false);
      }
      await page.waitForChanges();
      const values = [...page.root!.querySelectorAll<HTMLInputElement>('[data-part="input"]')];
      expect(values.map((i) => i.value)).toEqual(['1', '2', '3', '']);
      const plain = new KeyboardEvent('keydown', {
        key: 'ArrowLeft',
        bubbles: true,
        cancelable: true,
      });
      box.dispatchEvent(plain);
      expect(plain.defaultPrevented).toBe(true);
    });
  });

  describe('ARIA', () => {
    it('group has role="group"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp></empty-tortilla-input-otp>`,
      });
      expect(page.root!.querySelector('[data-part="group"]')!.getAttribute('role')).toBe('group');
    });

    it('group has default aria-label when no label provided', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp></empty-tortilla-input-otp>`,
      });
      expect(page.root!.querySelector('[data-part="group"]')!.getAttribute('aria-label')).toBe(
        'One-time password',
      );
    });

    it('ariaLabel prop overrides default group label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp aria-label="Verification code"></empty-tortilla-input-otp>`,
      });
      expect(page.root!.querySelector('[data-part="group"]')!.getAttribute('aria-label')).toBe(
        'Verification code',
      );
    });

    it('group uses aria-labelledby when label prop is set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp label="Enter code"></empty-tortilla-input-otp>`,
      });
      const group = page.root!.querySelector('[data-part="group"]')!;
      const labelEl = page.root!.querySelector('label')!;
      expect(group.getAttribute('aria-labelledby')).toBe(labelEl.id);
      expect(group.getAttribute('aria-label')).toBeNull();
    });

    it('each input has aria-label indicating position', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp length="4"></empty-tortilla-input-otp>`,
      });
      const inputs = page.root!.querySelectorAll('[data-part="input"]');
      expect(inputs[0].getAttribute('aria-label')).toBe('Digit 1 of 4');
      expect(inputs[3].getAttribute('aria-label')).toBe('Digit 4 of 4');
    });

    it('first input has autocomplete="one-time-code"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp></empty-tortilla-input-otp>`,
      });
      const inputs = page.root!.querySelectorAll('[data-part="input"]');
      expect(inputs[0].getAttribute('autocomplete')).toBe('one-time-code');
    });

    it('subsequent inputs have autocomplete="off"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp></empty-tortilla-input-otp>`,
      });
      const inputs = page.root!.querySelectorAll('[data-part="input"]');
      [1, 2, 3].forEach((i) => expect(inputs[i].getAttribute('autocomplete')).toBe('off'));
    });

    it('group aria-disabled is set when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp disabled></empty-tortilla-input-otp>`,
      });
      expect(page.root!.querySelector('[data-part="group"]')!.getAttribute('aria-disabled')).toBe(
        'true',
      );
    });

    it('aria-invalid is on every box when invalid, not on the group', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp invalid></empty-tortilla-input-otp>`,
      });
      expect(page.root!.querySelector('[data-part="group"]')!.hasAttribute('aria-invalid')).toBe(
        false,
      );
      const inputs = Array.from(page.root!.querySelectorAll('[data-part="input"]'));
      expect(inputs.map((i) => i.getAttribute('aria-invalid'))).toEqual([
        'true',
        'true',
        'true',
        'true',
      ]);
    });
  });

  describe('accessibility', () => {
    it('passes axe — default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp></empty-tortilla-input-otp>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — with label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp label="Verification code"></empty-tortilla-input-otp>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp aria-label="Code" disabled></empty-tortilla-input-otp>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp aria-label="Code" invalid></empty-tortilla-input-otp>`,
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
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp></empty-tortilla-input-otp>`,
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

  describe('autosubmit and masking', () => {
    const type = (input: HTMLInputElement, char: string) => {
      input.value = char;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const make = (attrs: string) =>
      newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<form><empty-tortilla-input-otp length="3" ${attrs}></empty-tortilla-input-otp></form>`,
      });
    const boxes = (page: any) =>
      Array.from(page.root!.querySelectorAll('[data-part="input"]')) as HTMLInputElement[];

    it('submits the owning form once the last box is typed', async () => {
      const page = await make('autosubmit');
      const form = page.body.querySelector('form')! as HTMLFormElement;
      let submits = 0;
      (form as any).requestSubmit = () => submits++;
      const [a, b, c] = boxes(page);
      type(a, '1');
      type(b, '2');
      await page.waitForChanges();
      expect(submits).toBe(0);
      type(c, '3');
      await page.waitForChanges();
      expect(submits).toBe(1);
    });

    it('does not submit when off, or when the complete event is cancelled', async () => {
      for (const [attrs, cancel] of [
        ['', false],
        ['autosubmit', true],
      ] as const) {
        const page = await make(attrs);
        const form = page.body.querySelector('form')! as HTMLFormElement;
        let submits = 0;
        (form as any).requestSubmit = () => submits++;
        if (cancel)
          page.root!.addEventListener('emptyTortillaInputOtpComplete', (e) => e.preventDefault());
        boxes(page).forEach((box, i) => type(box, String(i + 1)));
        await page.waitForChanges();
        expect(submits).toBe(0);
      }
    });

    it('shows the mask character but keeps the real code in events and value', async () => {
      const page = await make('mask default-value="12"');
      const seen: string[] = [];
      page.root!.addEventListener('emptyTortillaInputOtpComplete', (e: any) => seen.push(e.detail));
      const [a, b, c] = boxes(page);
      expect(a.value).toBe('•');
      expect(b.value).toBe('•');
      expect(c.value).toBe('');
      type(c, '9');
      await page.waitForChanges();
      expect(c.value).toBe('•');
      expect(seen).toEqual(['129']);
    });

    it('uses a custom mask character, and rejects a letter without revealing the code', async () => {
      const page = await make('mask mask-char="*" default-value="1"');
      const [a] = boxes(page);
      expect(a.value).toBe('*');
      type(a, 'x');
      await page.waitForChanges();
      expect(a.value).toBe('*');
    });

    // The host submits under `name` (FormData is covered in input-otp.form.e2e.ts): no box is
    // named, and none has a form owner.
    it('names no box; every box has form=""', async () => {
      const page = await make('name="pin"');
      for (const box of boxes(page)) {
        expect(box.hasAttribute('name')).toBe(false);
        expect(box.getAttribute('form')).toBe('');
      }
    });

    it('drops the numeric pattern while masked, so the mask never invalidates the form', async () => {
      const masked = await make('mask input-mode="numeric"');
      expect(boxes(masked)[0].hasAttribute('pattern')).toBe(false);
      const plain = await make('input-mode="numeric"');
      expect(boxes(plain)[0].getAttribute('pattern')).toBe('[0-9]*');
    });

    // `inputMode` is typed `string` (lib.dom's own type for the property): only `text` lifts
    // the digit filter, and the keyboard hint and pattern follow the same rule.
    it('treats every inputMode but "text" as numeric: filter, keyboard hint and pattern', async () => {
      const other = await make('input-mode="decimal"');
      const [a] = boxes(other);
      expect(a.getAttribute('inputmode')).toBe('numeric');
      expect(a.getAttribute('pattern')).toBe('[0-9]*');
      type(a, 'x');
      await other.waitForChanges();
      expect(a.value).toBe('');

      const text = await make('input-mode="text"');
      const [b] = boxes(text);
      expect(b.getAttribute('inputmode')).toBe('text');
      expect(b.hasAttribute('pattern')).toBe(false);
      type(b, 'x');
      await text.waitForChanges();
      expect(b.value).toBe('x');
    });
  });

  describe('locale', () => {
    it('formats the digit labels for the locale', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp locale="ar-EG"></empty-tortilla-input-otp>`,
      });
      expect(page.root!.querySelector('input')!.getAttribute('aria-label')).toBe('Digit ١ of ٤');
    });
  });

  describe('distribution, digits, disabled, labelling, value', () => {
    const make = (attrs = '') =>
      newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<form><empty-tortilla-input-otp ${attrs}></empty-tortilla-input-otp></form>`,
      });
    const boxes = (page: any) =>
      Array.from(page.root!.querySelectorAll('[data-part="input"]')) as HTMLInputElement[];
    const input = (el: HTMLInputElement, value: string) => {
      el.value = value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };

    it('a multi-character value on one box is distributed from it, skipping non-digits', async () => {
      const page = await make('length="6"');
      const [first] = boxes(page);
      input(first, '12a3۴5');
      await page.waitForChanges();
      expect(boxes(page).map((b) => b.value)).toEqual(['1', '2', '3', '4', '5', '']);
      expect((page.root as any).value).toBe('12345');
    });

    it('the boxes have no maxlength, so a whole code can arrive in one', async () => {
      const page = await make();
      expect(boxes(page).some((b) => b.hasAttribute('maxlength'))).toBe(false);
    });

    it('reflects disabled set as a property', async () => {
      const page = await make();
      (page.root as any).disabled = true;
      await page.waitForChanges();
      expect(page.root!.hasAttribute('disabled')).toBe(true);
    });

    it("the label's for is the first box, and the description ids derive from it", async () => {
      const page = await make('label="Code" helper-text="Hint" invalid error-text="Wrong"');
      const label = page.root!.querySelector('label')!;
      const [first, second] = boxes(page);
      expect(first.id).toBeTruthy();
      expect(label.getAttribute('for')).toBe(first.id);
      const ids = first.getAttribute('aria-describedby')!.split(' ');
      expect(ids).toEqual([`${first.id}-helper`, `${first.id}-error`]);
      for (const id of ids) expect(page.root!.querySelector(`#${id}`)).not.toBeNull();
      expect(second.hasAttribute('aria-describedby')).toBe(false);
      expect(
        page.root!.querySelector('[data-part="group"]')!.getAttribute('aria-describedby'),
      ).toBe(ids.join(' '));
    });

    it('value mirrors the typed characters, and a form reset restores it', async () => {
      const page = await make('default-value="9"');
      const [a, b] = boxes(page);
      input(a, '1');
      input(b, '2');
      await page.waitForChanges();
      expect((page.root as any).value).toBe('12');
      (page.rootInstance as any).formResetCallback();
      await page.waitForChanges();
      expect((page.root as any).value).toBe('9');
      expect(boxes(page).map((x) => x.value)).toEqual(['9', '', '', '']);
    });
  });

  describe('the value model', () => {
    const make = (attrs = '') =>
      newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-input-otp ${attrs}></empty-tortilla-input-otp>`,
      });
    const boxes = (page: any) =>
      Array.from(page.root!.querySelectorAll('[data-part="input"]')) as HTMLInputElement[];
    const key = async (page: any, el: HTMLElement, k: string) => {
      const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
      el.dispatchEvent(ev);
      await page.waitForChanges();
      return ev.defaultPrevented;
    };
    const changes = (page: any) => {
      const seen: string[] = [];
      page.root!.addEventListener('emptyTortillaInputOtpChange', (e: CustomEvent) =>
        seen.push(e.detail),
      );
      return seen;
    };

    it('Delete clears the box in place and keeps focus there', async () => {
      const page = await make('value="1234"');
      const seen = changes(page);
      const third = boxes(page)[2];
      third.focus();
      expect(await key(page, third, 'Delete')).toBe(true);
      expect(boxes(page).map((b) => b.value)).toEqual(['1', '2', '', '4']);
      expect(seen).toEqual(['124']);
      // An empty box: nothing to delete, left to the browser.
      expect(await key(page, third, 'Delete')).toBe(false);
    });

    it('the group is always left to right and the arrows are not mirrored', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputOtp, EmptyTortillaLabel, EmptyTortillaField],
        html: `<div dir="rtl"><empty-tortilla-input-otp></empty-tortilla-input-otp></div>`,
      });
      const root = page.body.querySelector('empty-tortilla-input-otp')!;
      expect(root.querySelector('[data-part="group"]')!.getAttribute('dir')).toBe('ltr');
      const all = Array.from(root.querySelectorAll<HTMLInputElement>('[data-part="input"]'));
      let focused = -1;
      all.forEach((b, i) => (b.focus = () => (focused = i)));
      all[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      await page.waitForChanges();
      expect(focused).toBe(0);
    });

    it('a prevented Change puts the previous characters back', async () => {
      const page = await make('value="12"');
      page.root!.addEventListener('emptyTortillaInputOtpChange', (e) => e.preventDefault());
      const third = boxes(page)[2];
      third.value = '3';
      third.dispatchEvent(
        new InputEvent('input', { bubbles: true, inputType: 'insertText', data: '3' }),
      );
      await page.waitForChanges();
      expect((page.root as any).value).toBe('12');
      expect(boxes(page).map((b) => b.value)).toEqual(['1', '2', '', '']);
    });

    it('no event at load or for a programmatic write; reset emits only when changed', async () => {
      const page = await make('default-value="12"');
      const seen = changes(page);
      (page.root as any).value = '99';
      await page.waitForChanges();
      expect(boxes(page)[0].value).toBe('9');
      (page.root as any).value = '12';
      await page.waitForChanges();
      (page.root as any).formResetCallback();
      expect(seen).toEqual([]);
      (page.root as any).value = '77';
      await page.waitForChanges();
      (page.root as any).formResetCallback();
      await page.waitForChanges();
      expect(seen).toEqual(['12']);
      expect(boxes(page).map((b) => b.value)).toEqual(['1', '2', '', '']);
    });

    it('a restored state fills the boxes with no event', async () => {
      const page = await make();
      const seen = changes(page);
      (page.root as any).formStateRestoreCallback('["4321"]');
      await page.waitForChanges();
      expect(boxes(page).map((b) => b.value)).toEqual(['4', '3', '2', '1']);
      expect(seen).toEqual([]);
    });

    it('required: aria-required on the first box and the label marker', async () => {
      const page = await make('required label="Code"');
      const [first, second] = boxes(page);
      expect(first.getAttribute('aria-required')).toBe('true');
      expect(second.hasAttribute('aria-required')).toBe(false);
      expect(page.root!.hasAttribute('required')).toBe(true);
    });

    it('moves a host aria-label onto the group', async () => {
      const page = await make('aria-label="Code"');
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
      expect(page.root!.querySelector('[data-part="group"]')!.getAttribute('aria-label')).toBe(
        'Code',
      );
    });
  });
});
