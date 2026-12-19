import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaTimePicker } from './time-picker';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaLabel } from '../label/label';
import { EmptyTortillaListbox } from '../listbox/listbox';
import { EmptyTortillaPopover } from '../../overlay/popover/popover';

describe('empty-tortilla-time-picker', () => {
  describe('rendering', () => {
    it('renders label, trigger, and panel parts', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Start time"></empty-tortilla-time-picker>`,
      });
      expect(page.root!.querySelector('empty-tortilla-label')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="trigger"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="panel"]')).not.toBeNull();
    });

    it('panel is hidden by default', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Start time"></empty-tortilla-time-picker>`,
      });
      expect(page.root!.querySelector('[data-part="panel"]')!.hasAttribute('hidden')).toBe(true);
    });

    it('trigger has aria-haspopup="dialog"', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Start time"></empty-tortilla-time-picker>`,
      });
      expect(page.root!.querySelector('[data-part="trigger"]')!.getAttribute('aria-haspopup')).toBe(
        'dialog',
      );
    });

    it('trigger has aria-expanded="false" by default', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Start time"></empty-tortilla-time-picker>`,
      });
      expect(page.root!.querySelector('[data-part="trigger"]')!.getAttribute('aria-expanded')).toBe(
        'false',
      );
    });

    it('panel has role="dialog" and is not aria-modal', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Start time"></empty-tortilla-time-picker>`,
      });
      const panel = page.root!.querySelector('[data-part="panel"]')!;
      expect(panel.getAttribute('role')).toBe('dialog');
      expect(panel.hasAttribute('aria-modal')).toBe(false);
    });

    it('shows placeholder attribute and empty value when no value', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Time" placeholder="Pick a time"></empty-tortilla-time-picker>`,
      });
      const trigger = page.root!.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
      expect(trigger.placeholder).toBe('Pick a time');
      expect(trigger.value).toBe('');
    });

    it('shows the formatted value in the trigger input when set', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Time" value="09:30"></empty-tortilla-time-picker>`,
      });
      const trigger = page.root!.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
      expect(trigger.value).not.toBe('');
      expect(trigger.value).toContain('9');
    });

    it('does not render error part when not invalid', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Time"></empty-tortilla-time-picker>`,
      });
      expect(page.root!.querySelector('[data-part="error"]')).toBeNull();
    });

    it('renders error part when invalid', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Time" invalid error-text="Required"></empty-tortilla-time-picker>`,
      });
      expect(page.root!.querySelector('[data-part="error"]')).not.toBeNull();
    });
  });

  describe('state', () => {
    it('sets data-state="disabled" when disabled', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Time" disabled></empty-tortilla-time-picker>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="time-picker"]')!
          .getAttribute('data-state'),
      ).toBe('disabled');
    });

    it('trigger is disabled when disabled prop is set', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Time" disabled></empty-tortilla-time-picker>`,
      });
      expect(page.root!.querySelector('[data-part="trigger"]')!.hasAttribute('disabled')).toBe(
        true,
      );
    });
  });

  describe('columns', () => {
    it('renders hour and minute columns', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Time" open></empty-tortilla-time-picker>`,
      });
      const hourCol = page.root!.querySelector('[data-part="column"][data-column="hour"]');
      const minCol = page.root!.querySelector('[data-part="column"][data-column="minute"]');
      expect(hourCol).not.toBeNull();
      expect(minCol).not.toBeNull();
    });

    it('does not render seconds column by default', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Time" open></empty-tortilla-time-picker>`,
      });
      expect(page.root!.querySelector('[data-part="column"][data-column="second"]')).toBeNull();
    });

    it('renders seconds column when show-seconds is set', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Time" open show-seconds></empty-tortilla-time-picker>`,
      });
      expect(page.root!.querySelector('[data-part="column"][data-column="second"]')).not.toBeNull();
    });
  });

  describe('manual input', () => {
    it('commits valid typed text on blur and emits emptyTortillaTimePickerChange', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Time"></empty-tortilla-time-picker>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTimePickerChange', spy);
      const trigger = page.root!.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
      trigger.value = '15:45';
      trigger.dispatchEvent(new Event('input', { bubbles: true }));
      trigger.dispatchEvent(new Event('blur', { bubbles: true }));
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('15:45');
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toBe('15:45');
    });

    it('reverts to the previous value on blur when typed text is unparseable', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Time" value="09:30"></empty-tortilla-time-picker>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTimePickerChange', spy);
      const trigger = page.root!.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
      trigger.value = 'not a time';
      trigger.dispatchEvent(new Event('input', { bubbles: true }));
      trigger.dispatchEvent(new Event('blur', { bubbles: true }));
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('09:30');
      expect(spy).not.toHaveBeenCalled();
      expect(trigger.getAttribute('aria-invalid')).toBe('true');
    });

    it('does not commit typed text while readonly', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Time" value="09:30" readonly></empty-tortilla-time-picker>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTimePickerChange', spy);
      const trigger = page.root!.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
      expect(trigger.readOnly).toBe(true);
      // Simulates a programmatic input event bypassing the native readOnly block.
      trigger.value = '15:45';
      trigger.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      trigger.dispatchEvent(new Event('blur', { bubbles: true }));
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('09:30');
      expect(spy).not.toHaveBeenCalled();
    });

    it('does not commit typed text while disabled', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Time" value="09:30" disabled></empty-tortilla-time-picker>`,
      });
      const trigger = page.root!.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
      expect(trigger.disabled).toBe(true);
    });

    it('Enter commits and closes an open panel', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Time" open></empty-tortilla-time-picker>`,
      });
      const trigger = page.root!.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
      trigger.value = '15:45';
      trigger.dispatchEvent(new Event('input', { bubbles: true }));
      trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('15:45');
      expect(page.rootInstance.open).toBe(false);
    });

    it('resyncs the trigger text when value changes externally while not editing', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Time" value="09:30" hour-cycle="24"></empty-tortilla-time-picker>`,
      });
      page.rootInstance.value = '14:00';
      await page.waitForChanges();
      const trigger = page.root!.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
      expect(trigger.value).toContain('14'); // 24-hour display by default (hourCycle=24)
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — closed', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Start time"></empty-tortilla-time-picker>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — disabled', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Start time" disabled></empty-tortilla-time-picker>`,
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
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Start time"></empty-tortilla-time-picker>`,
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
  describe('inline mode', () => {
    // The primitive form a composed control embeds — empty-tortilla-date-time-picker
    // uses it for its whole time half, the way date-picker uses calendar.
    it('renders the columns with no trigger and no dialog', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker label="Start" value="09:30" inline></empty-tortilla-time-picker>`,
      });
      expect(page.root!.querySelector('[data-part="trigger"]')).toBeNull();
      expect(page.root!.querySelector('[data-part="panel"]')).toBeNull();
      expect(page.root!.querySelector('[data-part="columns"]')).not.toBeNull();
      expect(page.root!.querySelectorAll('[data-part="option"]').length).toBeGreaterThan(0);
    });

    it('still selects and emits', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker value="09:30" inline hour-cycle="24"></empty-tortilla-time-picker>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTimePickerChange', spy);
      const hours = Array.from(
        page.root!.querySelectorAll(
          '[data-part="column"][data-column="hour"] [data-part="option"]',
        ),
      );
      (hours[11] as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toBe('11:30');
    });

    it('keeps helper and error text, which belong to the field either way', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaPopover,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-time-picker inline helper-text="Opening hours" invalid error-text="Too late"></empty-tortilla-time-picker>`,
      });
      expect(page.root!.querySelector('[data-part="helper"]')!.textContent).toContain(
        'Opening hours',
      );
      expect(page.root!.querySelector('[data-part="error"]')!.textContent).toContain('Too late');
    });
  });

  it('offers a full minute column when minuteStep arrives as undefined', async () => {
    // A wrapper passing an explicit `undefined` clobbers the class-field default, and
    // the old `Math.max(1, undefined)` was NaN — `i += NaN` left exactly one minute to pick.
    const page = await newSpecPage({
      components: [
        EmptyTortillaTimePicker,
        EmptyTortillaListbox,
        EmptyTortillaPopover,
        EmptyTortillaLabel,
        EmptyTortillaField,
      ],
      html: `<empty-tortilla-time-picker label="Time" open></empty-tortilla-time-picker>`,
    });
    (page.rootInstance as { minuteStep?: number }).minuteStep = undefined;
    await page.waitForChanges();

    const minutes = page.root!.querySelectorAll(
      '[data-part="column"][data-column="minute"] [data-part="option"]',
    );
    expect(minutes.length).toBe(60);
  });

  describe('segmented input (inputMode="segmented")', () => {
    const SEG_COMPONENTS = [
      EmptyTortillaTimePicker,
      EmptyTortillaField,
      EmptyTortillaLabel,
      EmptyTortillaListbox,
      EmptyTortillaPopover,
    ];
    const mount = (attrs = '') =>
      newSpecPage({
        components: SEG_COMPONENTS,
        // The first `hour-cycle` wins: a test's own comes before the 24-hour default here.
        html: `<empty-tortilla-time-picker label="Meeting time" input-mode="segmented" ${attrs} hour-cycle="24"></empty-tortilla-time-picker>`,
      });
    const seg = (page: any, type: string) =>
      page.root!.querySelector(`[data-part="segment"][data-type="${type}"]`) as HTMLElement;
    const types = (page: any) =>
      Array.from(page.root!.querySelectorAll('[data-part="segment"]')).map((el: any) =>
        el.getAttribute('data-type'),
      );
    const key = (el: Element, k: string) =>
      el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    const type = async (page: any, t: string, digits: string) => {
      for (const d of digits) key(seg(page, t), d);
      await page.waitForChanges();
    };

    it('renders hour and minute segments (24-hour) that commit once both are set', async () => {
      const page = await mount();
      expect(types(page)).toEqual(['hour', 'minute']);
      expect(page.root!.querySelector('[data-part="trigger"]')).toBeNull();
      expect(seg(page, 'hour').getAttribute('aria-valuemax')).toBe('23');
      expect(seg(page, 'minute').getAttribute('aria-label')).toBe('Min');
      const calls: string[] = [];
      page.root!.addEventListener('emptyTortillaTimePickerChange', (e: any) =>
        calls.push(e.detail),
      );
      await type(page, 'hour', '09');
      expect(calls).toEqual([]);
      await type(page, 'minute', '30');
      expect(calls).toEqual(['09:30']);
      expect((page.root as any).value).toBe('09:30');
      expect(seg(page, 'hour').textContent).toBe('09');
    });

    it('adds the day period under a 12-hour cycle; a/p and the arrows set it', async () => {
      const page = await mount('hour-cycle="12"');
      expect(types(page)).toEqual(['hour', 'minute', 'dayPeriod']);
      expect(seg(page, 'hour').getAttribute('aria-valuemin')).toBe('1');
      expect(seg(page, 'hour').getAttribute('aria-valuemax')).toBe('12');
      const calls: string[] = [];
      page.root!.addEventListener('emptyTortillaTimePickerChange', (e: any) =>
        calls.push(e.detail),
      );
      await type(page, 'hour', '9');
      await type(page, 'minute', '30');
      expect(calls).toEqual([]);
      key(seg(page, 'dayPeriod'), 'p');
      await page.waitForChanges();
      expect(calls).toEqual(['21:30']);
      expect(seg(page, 'dayPeriod').textContent).toBe('PM');
      expect(seg(page, 'dayPeriod').getAttribute('aria-valuenow')).toBe('1');
      key(seg(page, 'dayPeriod'), 'ArrowUp');
      await page.waitForChanges();
      expect(calls.at(-1)).toBe('09:30');
      expect(seg(page, 'dayPeriod').getAttribute('aria-valuetext')).toBe('AM');
    });

    it('fills the segments from value; seconds appear with showSeconds; inline ignores the mode', async () => {
      const page = await mount('value="15:45:07" show-seconds');
      expect(types(page)).toEqual(['hour', 'minute', 'second']);
      expect(seg(page, 'hour').getAttribute('aria-valuenow')).toBe('15');
      expect(seg(page, 'second').textContent).toBe('07');
      const inline = await mount('inline');
      expect(inline.root!.querySelectorAll('[data-part="segment"]').length).toBe(0);
    });

    it('passes axe', async () => {
      const page = await mount('value="09:30" hour-cycle="12"');
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });

  describe('footer slot', () => {
    const COMPS = [
      EmptyTortillaTimePicker,
      EmptyTortillaField,
      EmptyTortillaLabel,
      EmptyTortillaListbox,
      EmptyTortillaPopover,
    ];
    it('renders the footer only when the slot has content, and a slotted button can close the panel', async () => {
      const bare = await newSpecPage({
        components: COMPS,
        html: `<empty-tortilla-time-picker label="Meeting time"></empty-tortilla-time-picker>`,
      });
      expect(bare.root!.querySelector('[data-part="footer"]')).toBeNull();
      const page = await newSpecPage({
        components: COMPS,
        html: `<empty-tortilla-time-picker label="Meeting time" open footer-class="f"><button slot="footer" type="button">Done</button></empty-tortilla-time-picker>`,
      });
      const footer = page.root!.querySelector('[data-part="footer"]')!;
      expect(footer).not.toBeNull();
      expect(footer.classList.contains('f')).toBe(true);
      expect(footer.querySelector('button')!.textContent).toBe('Done');
      expect((page.root as any).open).toBe(true);
      (page.root as any).open = false;
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="panel"]')!.hasAttribute('hidden')).toBe(true);
    });
  });

  describe('required is exposed to assistive tech', () => {
    const C = [
      EmptyTortillaTimePicker,
      EmptyTortillaField,
      EmptyTortillaLabel,
      EmptyTortillaListbox,
      EmptyTortillaPopover,
    ];
    it('required sets aria-required on the trigger', async () => {
      const page = await newSpecPage({
        components: C,
        html: `<empty-tortilla-time-picker label="Time" required></empty-tortilla-time-picker>`,
      });
      expect(
        page.root!.querySelector('input[role="combobox"]')!.getAttribute('aria-required'),
      ).toBe('true');
    });

    it('segmented: on each spinbutton, not on the group', async () => {
      const page = await newSpecPage({
        components: C,
        html: `<empty-tortilla-time-picker label="Time" input-mode="segmented" required></empty-tortilla-time-picker>`,
      });
      const segs = Array.from(page.root!.querySelectorAll('[role="spinbutton"]'));
      expect(segs.length).toBeGreaterThan(0);
      for (const s of segs) expect(s.getAttribute('aria-required')).toBe('true');
      expect(page.root!.querySelector('[role="group"]')!.hasAttribute('aria-required')).toBe(false);
    });
  });
  describe('translatable copy and locale digits', () => {
    const C = [
      EmptyTortillaTimePicker,
      EmptyTortillaField,
      EmptyTortillaLabel,
      EmptyTortillaListbox,
      EmptyTortillaPopover,
    ];
    const optionLabels = (page: any, column: string) =>
      Array.from(
        page.root!.querySelectorAll(
          `[data-part="column"][data-column="${column}"] [data-part="option"]`,
        ),
      ).map((el: any) => el.textContent.trim());

    it('text mode: the open button after the input is named after the panel, focusable but not a Tab stop, and opens it', async () => {
      const page = await newSpecPage({
        components: C,
        html: `<empty-tortilla-time-picker label="Meeting time"></empty-tortilla-time-picker>`,
      });
      const open = page.root!.querySelector('[data-part="open-button"]') as HTMLButtonElement;
      expect(open.tagName).toBe('BUTTON');
      expect(open.getAttribute('tabindex')).toBe('-1');
      expect(open.getAttribute('aria-label')).toBe('Pick a time — Meeting time');
      expect(open.getAttribute('aria-haspopup')).toBe('dialog');
      expect(page.root!.querySelector('[data-part="trigger"]')!.nextElementSibling).toBe(open);
      // No icon slotted: a chevron, so the button is never an empty box.
      expect(open.querySelector('[data-part="icon"] svg')).not.toBeNull();
      open.click();
      await page.waitForChanges();
      expect((page.root as any).open).toBe(true);
      expect(open.getAttribute('aria-expanded')).toBe('true');

      // Segmented: a Tab stop. Inline: no trigger, so no button.
      const seg = await newSpecPage({
        components: C,
        html: `<empty-tortilla-time-picker label="Meeting time" input-mode="segmented"></empty-tortilla-time-picker>`,
      });
      expect(seg.root!.querySelector('[data-part="open-button"]')!.hasAttribute('tabindex')).toBe(
        false,
      );
      const inline = await newSpecPage({
        components: C,
        html: `<empty-tortilla-time-picker label="Meeting time" inline></empty-tortilla-time-picker>`,
      });
      expect(inline.root!.querySelector('[data-part="open-button"]')).toBeNull();
    });

    it('panelLabel and panelNameFormat name the dialog and the open button', async () => {
      const page = await newSpecPage({
        components: C,
        html: `<empty-tortilla-time-picker label="Heure" panel-label="Choisir une heure" panel-name-format="{label} : {panel}"></empty-tortilla-time-picker>`,
      });
      expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('aria-label')).toBe(
        'Heure : Choisir une heure',
      );
      const seg = await newSpecPage({
        components: C,
        html: `<empty-tortilla-time-picker input-mode="segmented" label="Heure" panel-label="Choisir une heure"></empty-tortilla-time-picker>`,
      });
      expect(seg.root!.querySelector('[data-part="open-button"]')!.getAttribute('aria-label')).toBe(
        'Choisir une heure — Heure',
      );
      const bare = await newSpecPage({
        components: C,
        html: `<empty-tortilla-time-picker panel-label="Choisir une heure"></empty-tortilla-time-picker>`,
      });
      expect(bare.root!.querySelector('[data-part="panel"]')!.getAttribute('aria-label')).toBe(
        'Choisir une heure',
      );
    });

    it('selectedAnnouncement is used for a typed time; a column pick is not announced', async () => {
      const page = await newSpecPage({
        components: C,
        html: `<empty-tortilla-time-picker value="09:30" hour-cycle="24" open selected-announcement="Choisi : {value}"></empty-tortilla-time-picker>`,
      });
      const status = () => page.root!.querySelector('[role="status"]')!.textContent;
      const hours = page.root!.querySelectorAll(
        '[data-part="column"][data-column="hour"] [data-part="option"]',
      );
      (hours[10] as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      // The column already says the option.
      expect((page.root as any).value).toBe('10:30');
      expect(status()).toBe('');
      const input = page.root!.querySelector('[data-part="trigger"]') as HTMLInputElement;
      input.value = '11:15';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('blur', { bubbles: true }));
      await page.waitForChanges();
      expect(status()).toBe('Choisi : 11:15');
    });

    it('period options use the locale strings (ja)', async () => {
      const page = await newSpecPage({
        components: C,
        html: `<empty-tortilla-time-picker inline locale="ja" hour-cycle="12" value="10:30"></empty-tortilla-time-picker>`,
      });
      expect(optionLabels(page, 'period')).toEqual(['午前', '午後']);
    });

    it('column digits follow the locale numbering system (ar-EG)', async () => {
      const page = await newSpecPage({
        components: C,
        html: `<empty-tortilla-time-picker inline locale="ar-EG" hour-cycle="24" value="10:30"></empty-tortilla-time-picker>`,
      });
      expect(optionLabels(page, 'minute')[5]).toBe('٠٥');
      expect(optionLabels(page, 'hour')[6]).toBe('٠٦');
      const twelve = await newSpecPage({
        components: C,
        html: `<empty-tortilla-time-picker inline locale="ar-EG" hour-cycle="12"></empty-tortilla-time-picker>`,
      });
      expect(optionLabels(twelve, 'hour')[5]).toBe('٦');
    });
  });

  describe('inline: the columns are a group', () => {
    const C = [
      EmptyTortillaTimePicker,
      EmptyTortillaField,
      EmptyTortillaLabel,
      EmptyTortillaListbox,
      EmptyTortillaPopover,
    ];
    it('named by the label and described by helper and error', async () => {
      const page = await newSpecPage({
        components: C,
        html: `<empty-tortilla-time-picker inline label="Start time" helper-text="Opening hours" invalid error-text="Too late"></empty-tortilla-time-picker>`,
      });
      const columns = page.root!.querySelector('[data-part="columns"]')!;
      expect(columns.getAttribute('role')).toBe('group');
      const labelId = columns.getAttribute('aria-labelledby')!;
      expect(page.root!.querySelector(`[id="${labelId}"]`)!.textContent).toContain('Start time');
      const described = columns.getAttribute('aria-describedby')!.split(' ');
      expect(described).toHaveLength(2);
      const text = described.map((id) => page.root!.querySelector(`[id="${id}"]`)!.textContent);
      expect(text.join('|')).toContain('Opening hours');
      expect(text.join('|')).toContain('Too late');
      expect(columns.hasAttribute('aria-invalid')).toBe(false);
    });

    it('without a label: still a group, unnamed, so its helper text describes something', async () => {
      const page = await newSpecPage({
        components: C,
        html: `<empty-tortilla-time-picker inline helper-text="Opening hours"></empty-tortilla-time-picker>`,
      });
      const columns = page.root!.querySelector('[data-part="columns"]')!;
      expect(columns.getAttribute('role')).toBe('group');
      expect(columns.hasAttribute('aria-labelledby')).toBe(false);
      const described = columns.getAttribute('aria-describedby')!;
      expect(page.root!.querySelector(`[id="${described}"]`)!.textContent).toContain(
        'Opening hours',
      );
    });

    it('re-rendering the columns builds no new number formatter', async () => {
      const page = await newSpecPage({
        components: C,
        html: `<empty-tortilla-time-picker inline show-seconds value="09:30:00"></empty-tortilla-time-picker>`,
      });
      const Native = Intl.NumberFormat;
      let built = 0;
      // A function, not an arrow: formatNumber calls it with `new`.
      const spy = vi.spyOn(Intl, 'NumberFormat').mockImplementation(function (
        ...args: ConstructorParameters<typeof Intl.NumberFormat>
      ) {
        built++;
        return new Native(...args);
      } as unknown as typeof Intl.NumberFormat);
      try {
        page.root!.setAttribute('value', '10:45:15');
        await page.waitForChanges();
      } finally {
        spy.mockRestore();
      }
      const second = page.root!.querySelectorAll(
        '[data-part="column"][data-column="second"] [data-part="option"]',
      )[15];
      expect(second.textContent!.trim()).toBe('15');
      // Before: one per option (24 hours + 60 minutes + 60 seconds) on every render.
      expect(built).toBe(0);
    });

    it('segmented: the columns group is named too', async () => {
      const page = await newSpecPage({
        components: C,
        html: `<empty-tortilla-time-picker input-mode="segmented" label="Start time"></empty-tortilla-time-picker>`,
      });
      const columns = page.root!.querySelector('[data-part="columns"]')!;
      expect(columns.getAttribute('role')).toBe('group');
      expect(columns.getAttribute('aria-labelledby')).toBeTruthy();
    });
  });
});

describe('empty-tortilla-time-picker — round C fixes', () => {
  const C = [
    EmptyTortillaTimePicker,
    EmptyTortillaListbox,
    EmptyTortillaPopover,
    EmptyTortillaLabel,
    EmptyTortillaField,
  ];

  it('inline with no helper and no error renders no empty helper part', async () => {
    // Composed into date-picker's time section, an empty helper span picked up the picker's
    // own `[data-part="helper"]` rule and left a gap under the columns.
    const page = await newSpecPage({
      components: C,
      html: `<empty-tortilla-time-picker inline value="09:30"></empty-tortilla-time-picker>`,
    });
    expect(page.root!.querySelector('[data-part="helper"]')).toBeNull();
    expect(page.root!.querySelector('[data-part="columns"]')).not.toBeNull();
    const labelled = await newSpecPage({
      components: C,
      html: `<empty-tortilla-time-picker inline label="Start" value="09:30"></empty-tortilla-time-picker>`,
    });
    expect(labelled.root!.querySelector('[data-part="helper"]')).toBeNull();
    const columns = labelled.root!.querySelector('[data-part="columns"]')!;
    const id = columns.getAttribute('aria-labelledby')!;
    expect(labelled.root!.querySelector(`[id="${id}"]`)!.textContent).toContain('Start');
  });

  it('inline: slotted helper and error text render in its own parts and describe the columns', async () => {
    const page = await newSpecPage({
      components: C,
      html: `<empty-tortilla-time-picker inline invalid value="09:30"><b slot="helper">Local time</b><b slot="error">Required</b></empty-tortilla-time-picker>`,
    });
    const columns = page.root!.querySelector('[data-part="columns"]')!;
    const ids = columns.getAttribute('aria-describedby')!.split(' ');
    expect(ids).toHaveLength(2);
    const [helper, error] = ids.map((i) => page.root!.querySelector(`[id="${i}"]`)!);
    expect(helper.getAttribute('data-part')).toBe('helper');
    expect(helper.textContent).toBe('Local time');
    expect(error.getAttribute('data-part')).toBe('error');
    expect(error.getAttribute('role')).toBe('alert');
    expect(error.textContent).toBe('Required');
    // Siblings of the columns, so a change to either leaves the columns where they are.
    expect(helper.parentElement).toBe(columns.parentElement);
    expect(error.parentElement).toBe(columns.parentElement);
  });

  it('segmented: a label given only through the slot still names the segment group', async () => {
    const page = await newSpecPage({
      components: C,
      html: `<empty-tortilla-time-picker input-mode="segmented"><span slot="label">Arrival</span></empty-tortilla-time-picker>`,
    });
    const group = page.root!.querySelector('[data-part="segments"]')!;
    const id = group.getAttribute('aria-labelledby')!;
    expect(id).toBeTruthy();
    expect(page.root!.querySelector(`[id="${id}"]`)!.textContent).toContain('Arrival');
  });
});

describe('empty-tortilla-time-picker — value model and locale', () => {
  const C = [
    EmptyTortillaTimePicker,
    EmptyTortillaListbox,
    EmptyTortillaPopover,
    EmptyTortillaLabel,
    EmptyTortillaField,
  ];
  const mount = (html: string) => newSpecPage({ components: C, html });

  it('the hour cycle follows the locale when unset', async () => {
    const us = await mount(
      `<empty-tortilla-time-picker locale="en-US" value="14:30"></empty-tortilla-time-picker>`,
    );
    expect((us.root!.querySelector('[data-part="trigger"]') as HTMLInputElement).value).toMatch(
      /PM/,
    );
    const de = await mount(
      `<empty-tortilla-time-picker locale="de-DE" value="14:30"></empty-tortilla-time-picker>`,
    );
    expect((de.root!.querySelector('[data-part="trigger"]') as HTMLInputElement).value).toBe(
      '14:30',
    );
    const page = await mount(
      `<div lang="de"><empty-tortilla-time-picker value="14:30"></empty-tortilla-time-picker></div>`,
    );
    expect((page.body.querySelector('[data-part="trigger"]') as HTMLInputElement).value).toBe(
      '14:30',
    );
  });

  it('a 12-hour hour pick with no period yet makes a morning time', async () => {
    const page = await mount(
      `<empty-tortilla-time-picker inline hour-cycle="12"></empty-tortilla-time-picker>`,
    );
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaTimePickerChange', change);
    const opt = (col: string, i: number) =>
      page.root!.querySelectorAll(`[data-column="${col}"] [data-part="option"]`)[i] as HTMLElement;
    opt('hour', 2).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await page.waitForChanges();
    opt('minute', 15).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await page.waitForChanges();
    expect(change.mock.calls.at(-1)![0].detail).toBe('03:15');
  });

  it('defaultValue seeds; reset returns to it once; restore and writes fire nothing', async () => {
    const page = await mount(
      `<empty-tortilla-time-picker hour-cycle="24" default-value="09:30"></empty-tortilla-time-picker>`,
    );
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaTimePickerChange', change);
    expect((page.root as any).value).toBe('09:30');
    (page.root as any).value = '11:00';
    await page.waitForChanges();
    page.rootInstance.formResetCallback();
    page.rootInstance.formResetCallback();
    expect((page.root as any).value).toBe('09:30');
    expect(change).toHaveBeenCalledTimes(1);
    page.rootInstance.formStateRestoreCallback(JSON.stringify(['07:45']));
    expect((page.root as any).value).toBe('07:45');
    expect(change).toHaveBeenCalledTimes(1);
  });

  it('the columns exist only while the panel is open; show()/hide() fire Open/Close', async () => {
    const page = await mount(`<empty-tortilla-time-picker label="T"></empty-tortilla-time-picker>`);
    const opened = vi.fn();
    const closed = vi.fn();
    page.root!.addEventListener('emptyTortillaTimePickerOpen', opened);
    page.root!.addEventListener('emptyTortillaTimePickerClose', closed);
    expect(page.root!.querySelector('empty-tortilla-listbox')).toBeNull();
    await (page.root as any).show();
    await page.waitForChanges();
    expect(page.root!.querySelector('empty-tortilla-listbox')).not.toBeNull();
    expect(opened).toHaveBeenCalledTimes(1);
    await (page.root as any).hide();
    await page.waitForChanges();
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it('each column list is named by its visible label, by reference, with no name of its own', async () => {
    const page = await mount(
      `<empty-tortilla-time-picker label="T" inline hour-cycle="24" hour-label="Heure" minute-label="Minute"></empty-tortilla-time-picker>`,
    );
    await page.waitForChanges();
    const lists = Array.from(
      page.root!.querySelectorAll<HTMLElement>('[data-part="column"] [role="listbox"]'),
    );
    expect(lists.length).toBe(2);
    const names = lists.map((list) => {
      expect(list.hasAttribute('aria-label')).toBe(false);
      const label = page.root!.querySelector(`[id="${list.getAttribute('aria-labelledby')}"]`)!;
      expect(label.getAttribute('data-part')).toBe('column-label');
      return label.textContent;
    });
    expect(names).toEqual(['Heure', 'Minute']);
  });

  it('a column label is hidden as text, so the panel holds no loose text before the lists', async () => {
    // Orca speaks an opening dialog by its own text when it has some: the labels read as the
    // panel ("Hour Min") before the first list read them again as its name.
    const page = await mount(
      `<empty-tortilla-time-picker label="Meeting time" hour-cycle="24" default-open></empty-tortilla-time-picker>`,
    );
    await page.waitForChanges();
    const labels = Array.from(page.root!.querySelectorAll('[data-part="column-label"]'));
    expect(labels.length).toBe(2);
    labels.forEach((l) => expect(l.getAttribute('aria-hidden')).toBe('true'));
    // Still the lists' names, by reference (a hidden node referenced by aria-labelledby names).
    const lists = Array.from(page.root!.querySelectorAll('[data-part="column"] [role="listbox"]'));
    expect(lists.map((l) => l.getAttribute('aria-labelledby'))).toEqual(labels.map((l) => l.id));
  });

  it('default-open opens at load without an event', async () => {
    const opened = vi.fn();
    const page = await mount(
      `<empty-tortilla-time-picker label="T" default-open></empty-tortilla-time-picker>`,
    );
    page.root!.addEventListener('emptyTortillaTimePickerOpen', opened);
    expect((page.root as any).open).toBe(true);
    expect(opened).not.toHaveBeenCalled();
  });
});
