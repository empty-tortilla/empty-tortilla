import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaDatePicker } from './date-picker';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaCalendar } from '../calendar/calendar';
import { EmptyTortillaLabel } from '../label/label';
import { EmptyTortillaPopover } from '../../overlay/popover/popover';
import { EmptyTortillaTimePicker } from '../time-picker/time-picker';
import { EmptyTortillaListbox } from '../listbox/listbox';

describe('empty-tortilla-date-picker', () => {
  describe('rendering', () => {
    it('renders label, trigger, and panel', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="Date"></empty-tortilla-date-picker>`,
      });
      expect(page.root!.querySelector('empty-tortilla-label')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="trigger"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="panel"]')).not.toBeNull();
    });

    it('panel is hidden by default', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="Date"></empty-tortilla-date-picker>`,
      });
      expect(page.root!.querySelector('[data-part="panel"]')!.hasAttribute('hidden')).toBe(true);
    });

    it('trigger has aria-haspopup="dialog"', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="Date"></empty-tortilla-date-picker>`,
      });
      expect(page.root!.querySelector('[data-part="trigger"]')!.getAttribute('aria-haspopup')).toBe(
        'dialog',
      );
    });

    it('trigger has aria-expanded="false" by default', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="Date"></empty-tortilla-date-picker>`,
      });
      expect(page.root!.querySelector('[data-part="trigger"]')!.getAttribute('aria-expanded')).toBe(
        'false',
      );
    });

    it('panel has role="dialog" and is not aria-modal', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="Date"></empty-tortilla-date-picker>`,
      });
      const panel = page.root!.querySelector('[data-part="panel"]')!;
      expect(panel.getAttribute('role')).toBe('dialog');
      expect(panel.hasAttribute('aria-modal')).toBe(false);
    });

    it('shows placeholder attribute and empty value when no value', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="Date" placeholder="Pick a date"></empty-tortilla-date-picker>`,
      });
      const trigger = page.root!.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
      expect(trigger.placeholder).toBe('Pick a date');
      expect(trigger.value).toBe('');
    });

    it('shows the formatted value in the trigger input when set', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="Date" value="2026-08-23"></empty-tortilla-date-picker>`,
      });
      const trigger = page.root!.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
      expect(trigger.value).not.toBe('');
    });

    it('does not render error part when not invalid', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="Date"></empty-tortilla-date-picker>`,
      });
      expect(page.root!.querySelector('[data-part="error"]')).toBeNull();
    });

    it('renders error part when invalid', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="Date" invalid error-text="Required"></empty-tortilla-date-picker>`,
      });
      expect(page.root!.querySelector('[data-part="error"]')).not.toBeNull();
    });
  });

  describe('state', () => {
    it('sets data-state="disabled" when disabled', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="Date" disabled></empty-tortilla-date-picker>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="date-picker"]')!
          .getAttribute('data-state'),
      ).toBe('disabled');
    });

    it('trigger is disabled when disabled prop is set', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="Date" disabled></empty-tortilla-date-picker>`,
      });
      expect(page.root!.querySelector('[data-part="trigger"]')!.hasAttribute('disabled')).toBe(
        true,
      );
    });
  });

  describe('events', () => {
    it('emits emptyTortillaDatePickerOpen when trigger is clicked, and nothing at load', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="Date"></empty-tortilla-date-picker>`,
      });
      const opened = vi.fn();
      const closed = vi.fn();
      page.root!.addEventListener('emptyTortillaDatePickerOpen', opened);
      page.root!.addEventListener('emptyTortillaDatePickerClose', closed);
      page.root!.querySelector<HTMLButtonElement>('[data-part="trigger"]')!.click();
      await page.waitForChanges();
      expect(opened).toHaveBeenCalledTimes(1);
      // hide() closes, and says so.
      await (page.root as any).hide();
      await page.waitForChanges();
      expect(closed).toHaveBeenCalledTimes(1);
      await (page.root as any).show();
      await page.waitForChanges();
      expect(opened).toHaveBeenCalledTimes(2);
    });
  });

  describe('manual input', () => {
    it('commits valid typed text on blur and emits emptyTortillaDatePickerChange', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="Date"></empty-tortilla-date-picker>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaDatePickerChange', spy);
      const trigger = page.root!.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
      trigger.value = '2026-08-23';
      trigger.dispatchEvent(new Event('input', { bubbles: true }));
      trigger.dispatchEvent(new Event('blur', { bubbles: true }));
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('2026-08-23');
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toBe('2026-08-23');
    });

    it('reverts to the previous value on blur when typed text is unparseable', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="Date" value="2026-08-23"></empty-tortilla-date-picker>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaDatePickerChange', spy);
      const trigger = page.root!.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
      trigger.value = 'not a date';
      trigger.dispatchEvent(new Event('input', { bubbles: true }));
      trigger.dispatchEvent(new Event('blur', { bubbles: true }));
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('2026-08-23');
      expect(spy).not.toHaveBeenCalled();
      expect(trigger.getAttribute('aria-invalid')).toBe('true');
    });

    it('does not commit typed text while readonly', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="Date" value="2026-08-23" readonly></empty-tortilla-date-picker>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaDatePickerChange', spy);
      const trigger = page.root!.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
      expect(trigger.readOnly).toBe(true);
      trigger.value = '2026-01-01';
      trigger.dispatchEvent(new Event('input', { bubbles: true }));
      trigger.dispatchEvent(new Event('blur', { bubbles: true }));
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('2026-08-23');
      expect(spy).not.toHaveBeenCalled();
    });

    it('does not commit typed text while disabled', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="Date" value="2026-08-23" disabled></empty-tortilla-date-picker>`,
      });
      const trigger = page.root!.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
      expect(trigger.disabled).toBe(true);
    });

    it('resolves ambiguous numeric dates using the given locale', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="Date" locale="fr"></empty-tortilla-date-picker>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaDatePickerChange', spy);
      const trigger = page.root!.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
      trigger.value = '01/02/2026'; // day-first under fr => Feb 1
      trigger.dispatchEvent(new Event('input', { bubbles: true }));
      trigger.dispatchEvent(new Event('blur', { bubbles: true }));
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('2026-02-01');
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — closed', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="Appointment date"></empty-tortilla-date-picker>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('builds the calendar and time columns only while the panel is open', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="When" show-time value="2026-03-16T09:30"></empty-tortilla-date-picker>`,
      });
      const root = page.root as HTMLElement & { open?: boolean };
      const count = (sel: string) => root.querySelectorAll(sel).length;
      expect(count('empty-tortilla-calendar')).toBe(0);
      expect(count('empty-tortilla-time-picker')).toBe(0);
      expect(count('[data-part="day-button"]')).toBe(0);
      root.open = true;
      await page.waitForChanges();
      expect(count('empty-tortilla-calendar')).toBe(1);
      expect(count('empty-tortilla-time-picker')).toBe(1);
      expect(
        root.querySelector('[data-date="2026-03-16"] [data-part="day-button"]'),
      ).not.toBeNull();
      root.open = false;
      await page.waitForChanges();
      expect(count('empty-tortilla-calendar')).toBe(0);
    });

    it('passes axe audit — disabled', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="Appointment date" disabled></empty-tortilla-date-picker>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — invalid', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="Appointment date" invalid error-text="Date is required"></empty-tortilla-date-picker>`,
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
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="Date"></empty-tortilla-date-picker>`,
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

  describe('range mode', () => {
    const mount = async (attrs = '') => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-picker label="Stay" range display-format="YYYY-MM-DD" ${attrs}></empty-tortilla-date-picker>`,
      });
      return page;
    };
    const day = (page: any, iso: string) =>
      page.root!.querySelector(`[data-date="${iso}"] [data-part="day-button"]`) as HTMLElement;
    const trigger = (page: any) =>
      page.root!.querySelector('[data-part="trigger"]') as HTMLInputElement;

    it('shows both ends of an interval value and hands the span to the calendar', async () => {
      const page = await mount('open value="2026-03-10/2026-03-14"');
      expect(trigger(page).value).toBe('2026-03-10 – 2026-03-14');
      const calendar = page.root!.querySelector('empty-tortilla-calendar') as any;
      expect(calendar.range).toBe(true);
      expect(calendar.value).toEqual(['2026-03-10', '2026-03-14']);
      // The range value is the two ends (an HTML interval attribute is read as them).
      expect(page.rootInstance.value).toEqual(['2026-03-10', '2026-03-14']);
      expect((page.root!.querySelector('empty-tortilla-popover') as any).label).toBe(
        'Pick a date range — Stay',
      );
      expect(page.root!.querySelector('[data-part="time-section"]')).toBeNull();
    });

    it('rangeDisplayFormat shapes the trigger text', async () => {
      const page = await mount(
        'value="2026-03-10/2026-03-14" range-display-format="from {start} to {end}"',
      );
      expect(trigger(page).value).toBe('from 2026-03-10 to 2026-03-14');
    });

    it('the first day keeps the panel open, the second commits the interval and closes', async () => {
      const page = await mount('value="2026-03-10/2026-03-14" open');
      const change = vi.fn();
      const closed = vi.fn();
      page.root!.addEventListener('emptyTortillaDatePickerChange', change);
      page.root!.addEventListener('emptyTortillaDatePickerClose', closed);
      day(page, '2026-03-20').click();
      await page.waitForChanges();
      expect(change).not.toHaveBeenCalled();
      expect(page.rootInstance.open).toBe(true);
      expect(page.rootInstance.value).toEqual(['2026-03-10', '2026-03-14']);
      day(page, '2026-03-24').click();
      await page.waitForChanges();
      expect(change).toHaveBeenCalledTimes(1);
      expect(change.mock.calls[0][0].detail).toEqual(['2026-03-20', '2026-03-24']);
      expect(page.rootInstance.value).toEqual(['2026-03-20', '2026-03-24']);
      expect(page.rootInstance.open).toBe(false);
      expect(closed).toHaveBeenCalledTimes(1);
      expect(trigger(page).value).toBe('2026-03-20 – 2026-03-24');
    });

    it('reopening drops a half-picked span', async () => {
      const page = await mount('value="2026-03-10/2026-03-14" open');
      day(page, '2026-03-20').click();
      await page.waitForChanges();
      const pending = () =>
        page
          .root!.querySelector('[data-part="day-cell"][data-range="start"]')
          ?.getAttribute('data-date');
      expect(pending()).toBe('2026-03-20');
      page.rootInstance.open = false;
      await page.waitForChanges();
      page.rootInstance.open = true;
      await page.waitForChanges();
      // Each opening composes a fresh calendar (back on the selected day, in the day view).
      const reopened = page.root!.querySelector('empty-tortilla-calendar') as any;
      expect(reopened.value).toEqual(['2026-03-10', '2026-03-14']);
      expect(pending()).toBe('2026-03-10');
      expect(page.rootInstance.value).toEqual(['2026-03-10', '2026-03-14']);
    });

    it('typed text is two dates around a separator, in either order; garbage reverts', async () => {
      const page = await mount('value="2026-03-10/2026-03-14"');
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaDatePickerChange', spy);
      const type = async (text: string) => {
        trigger(page).value = text;
        trigger(page).dispatchEvent(new Event('input', { bubbles: true }));
        trigger(page).dispatchEvent(new Event('blur', { bubbles: true }));
        await page.waitForChanges();
      };
      await type('2026-04-25 to 2026-04-20');
      expect(page.rootInstance.value).toEqual(['2026-04-20', '2026-04-25']);
      await type('2026-05-01 – 2026-05-03');
      expect(page.rootInstance.value).toEqual(['2026-05-01', '2026-05-03']);
      await type('2026-06-01/2026-06-02');
      expect(page.rootInstance.value).toEqual(['2026-06-01', '2026-06-02']);
      await type('2026-06-01 - 2026-06-09');
      expect(page.rootInstance.value).toEqual(['2026-06-01', '2026-06-09']);
      expect(spy).toHaveBeenCalledTimes(4);
      await type('next week sometime');
      expect(page.rootInstance.value).toEqual(['2026-06-01', '2026-06-09']);
      expect(trigger(page).value).toBe('2026-06-01 – 2026-06-09');
      expect(trigger(page).getAttribute('aria-invalid')).toBe('true');
      expect(spy).toHaveBeenCalledTimes(4);
    });

    it('passes axe with an interval shown', async () => {
      const page = await mount('value="2026-03-10/2026-03-14"');
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });

  describe('the open button', () => {
    const COMPONENTS = [
      EmptyTortillaDatePicker,
      EmptyTortillaField,
      EmptyTortillaCalendar,
      EmptyTortillaLabel,
      EmptyTortillaPopover,
    ];
    const mount = (attrs = '', inner = '') =>
      newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-date-picker label="Appointment date" ${attrs}>${inner}</empty-tortilla-date-picker>`,
      });
    const button = (page: any) =>
      page.root!.querySelector('[data-part="open-button"]') as HTMLButtonElement;

    it('text mode: a button after the input, named after the panel, focusable but not a Tab stop', async () => {
      const page = await mount();
      const open = button(page);
      expect(open.tagName).toBe('BUTTON');
      expect(open.getAttribute('type')).toBe('button');
      expect(open.getAttribute('tabindex')).toBe('-1');
      expect(open.getAttribute('aria-label')).toBe('Pick a date — Appointment date');
      expect(open.getAttribute('aria-haspopup')).toBe('dialog');
      expect(open.getAttribute('aria-expanded')).toBe('false');
      expect(open.hasAttribute('aria-controls')).toBe(false);
      // After the input, inside the same wrapper.
      const input = page.root!.querySelector('[data-part="trigger"]')!;
      expect(input.nextElementSibling).toBe(open);
      // The icon part is the button's content.
      expect(open.querySelector('[data-part="icon"]')).not.toBeNull();
    });

    it('segmented mode: the same button is a Tab stop (there is no input to open from)', async () => {
      const page = await mount('input-mode="segmented"');
      expect(button(page).hasAttribute('tabindex')).toBe(false);
    });

    it('opens the panel and says so; a second click closes it', async () => {
      const page = await mount();
      const opened = vi.fn();
      page.root!.addEventListener('emptyTortillaDatePickerOpen', opened);
      button(page).click();
      await page.waitForChanges();
      expect((page.root as any).open).toBe(true);
      expect(opened).toHaveBeenCalledTimes(1);
      expect(button(page).getAttribute('aria-expanded')).toBe('true');
      expect(button(page).getAttribute('aria-controls')).toBeTruthy();
      button(page).click();
      await page.waitForChanges();
      expect((page.root as any).open).toBe(false);
    });

    it('disabled with the picker', async () => {
      const page = await mount('disabled');
      expect(button(page).hasAttribute('disabled')).toBe(true);
    });

    it('draws a chevron when no icon is slotted; a slotted icon takes its place', async () => {
      const bare = await mount();
      const glyph = button(bare).querySelector('[data-part="icon"] svg')!;
      expect(glyph).not.toBeNull();
      expect(glyph.getAttribute('aria-hidden')).toBe('true');
      // Plain content of the icon part, not a part of its own.
      expect(glyph.hasAttribute('data-part')).toBe(false);

      const withIcon = await mount('', '<span slot="icon">📅</span>');
      expect(button(withIcon).querySelector('svg')).toBeNull();
      expect(button(withIcon).textContent).toContain('📅');
    });
  });

  describe('segmented input (inputMode="segmented")', () => {
    const SEG_COMPONENTS = [
      EmptyTortillaDatePicker,
      EmptyTortillaField,
      EmptyTortillaCalendar,
      EmptyTortillaLabel,
      EmptyTortillaPopover,
    ];
    const mount = (attrs = '') =>
      newSpecPage({
        components: SEG_COMPONENTS,
        html: `<empty-tortilla-date-picker label="Appointment date" input-mode="segmented" ${attrs}></empty-tortilla-date-picker>`,
      });
    const seg = (page: any, type: string, which = 'start') =>
      page.root!.querySelector(
        `[data-part="segment"][data-type="${type}"][id$="-${which}-${type}"]`,
      ) as HTMLElement;
    const types = (page: any) =>
      Array.from(page.root!.querySelectorAll('[data-part="segment"]')).map((el: any) =>
        el.getAttribute('data-type'),
      );
    const key = (el: Element, k: string) =>
      el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    const type = async (page: any, t: string, digits: string, which = 'start') => {
      for (const d of digits) key(seg(page, t, which), d);
      await page.waitForChanges();
    };

    it('a two-digit year is the year within fifty years of today, not the year 26', async () => {
      const page = await mount('locale="en-US"');
      await type(page, 'month', '3');
      await type(page, 'day', '15');
      await type(page, 'year', '26');
      seg(page, 'year').dispatchEvent(new Event('blur'));
      await page.waitForChanges();
      const year = new Date().getFullYear();
      const full = 2026 > year + 50 ? 1926 : 2026;
      expect(page.rootInstance.value).toBe(`${full}-03-15`);
    });

    it('renders spinbutton segments in the locale order, with no text input', async () => {
      const page = await mount();
      expect(types(page)).toEqual(['month', 'day', 'year']);
      expect(page.root!.querySelector('[data-part="trigger"]')).toBeNull();
      const month = seg(page, 'month');
      expect(month.getAttribute('role')).toBe('spinbutton');
      expect(month.getAttribute('aria-label')).toBe('Month');
      expect(month.getAttribute('aria-valuemin')).toBe('1');
      expect(month.getAttribute('aria-valuemax')).toBe('12');
      expect(month.hasAttribute('aria-valuenow')).toBe(false);
      expect(month.textContent).toBe('mm');
      expect(month.getAttribute('data-state')).toBe('empty');
      const group = page.root!.querySelector('[data-part="segments"]')!;
      expect(group.getAttribute('role')).toBe('group');
      expect(group.getAttribute('aria-labelledby')).toBeTruthy();
      const open = page.root!.querySelector('[data-part="open-button"]')!;
      expect(open.getAttribute('aria-haspopup')).toBe('dialog');
      // The dialog's full name — panelLabel and the field's label — as the panel's own.
      expect(open.getAttribute('aria-label')).toBe('Pick a date — Appointment date');
      const de = await newSpecPage({
        components: SEG_COMPONENTS,
        html: `<empty-tortilla-date-picker label="Datum" input-mode="segmented" locale="de-DE"></empty-tortilla-date-picker>`,
      });
      expect(types(de)).toEqual(['day', 'month', 'year']);
    });

    it('typed digits fill the segments and commit once the date is whole', async () => {
      const page = await mount();
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaDatePickerChange', change);
      await type(page, 'month', '3');
      expect(seg(page, 'month').getAttribute('aria-valuenow')).toBe('3');
      expect(seg(page, 'month').textContent).toBe('03');
      expect(seg(page, 'month').getAttribute('aria-valuetext')).toBe('March');
      expect(change).not.toHaveBeenCalled();
      await type(page, 'day', '16');
      await type(page, 'year', '2026');
      expect(change).toHaveBeenCalledTimes(1);
      expect(change.mock.calls[0][0].detail).toBe('2026-03-16');
      expect((page.root as any).value).toBe('2026-03-16');
      expect(seg(page, 'year').textContent).toBe('2026');
      // A further edit re-commits.
      key(seg(page, 'day'), 'ArrowUp');
      await page.waitForChanges();
      expect(change.mock.calls.at(-1)![0].detail).toBe('2026-03-17');
    });

    it('arrows step and wrap, Home/End go to the ends, Backspace clears', async () => {
      const page = await mount('value="2026-01-31"');
      key(seg(page, 'month'), 'ArrowDown');
      await page.waitForChanges();
      expect(seg(page, 'month').getAttribute('aria-valuenow')).toBe('12');
      key(seg(page, 'month'), 'ArrowUp');
      await page.waitForChanges();
      expect(seg(page, 'month').getAttribute('aria-valuenow')).toBe('1');
      key(seg(page, 'day'), 'End');
      await page.waitForChanges();
      expect(seg(page, 'day').getAttribute('aria-valuenow')).toBe('31');
      key(seg(page, 'year'), 'Backspace');
      await page.waitForChanges();
      expect(seg(page, 'year').hasAttribute('aria-valuenow')).toBe(false);
      expect(seg(page, 'year').textContent).toBe('yyyy');
      expect(seg(page, 'year').getAttribute('data-state')).toBe('empty');
    });

    it('fills the segments from value and formats them for the locale', async () => {
      const page = await mount('value="2026-03-16" locale="ar-EG"');
      expect(seg(page, 'day').textContent).toBe('١٦');
      expect(seg(page, 'year').textContent).toBe('٢٠٢٦');
      (page.root as any).value = '2027-12-01';
      await page.waitForChanges();
      expect(seg(page, 'month').getAttribute('aria-valuenow')).toBe('12');
    });

    it('a range field is two named groups; both halves commit the ordered interval', async () => {
      const page = await mount('range');
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaDatePickerChange', change);
      const groups = page.root!.querySelectorAll('[data-part="segments"]');
      expect(groups.length).toBe(2);
      expect(groups[0].getAttribute('aria-label')).toBe('Appointment date start');
      expect(groups[1].getAttribute('aria-label')).toBe('Appointment date end');
      await type(page, 'month', '3', 'end');
      await type(page, 'day', '20', 'end');
      await type(page, 'year', '2026', 'end');
      expect(change).not.toHaveBeenCalled();
      await type(page, 'month', '3');
      await type(page, 'day', '25');
      await type(page, 'year', '2026');
      // Typed later than the end but earlier in time: the interval is still ascending.
      expect(change.mock.calls.at(-1)![0].detail).toEqual(['2026-03-20', '2026-03-25']);
    });

    it('read-only refuses edits, disabled leaves the tab order, Enter opens the panel', async () => {
      const ro = await mount('readonly value="2026-03-16"');
      key(seg(ro, 'month'), 'ArrowUp');
      await ro.waitForChanges();
      expect(seg(ro, 'month').getAttribute('aria-valuenow')).toBe('3');
      expect(seg(ro, 'month').getAttribute('aria-readonly')).toBe('true');
      const dis = await mount('disabled');
      expect(seg(dis, 'month').getAttribute('tabindex')).toBe('-1');
      expect(dis.root!.querySelector('[data-part="open-button"]')!.hasAttribute('disabled')).toBe(
        true,
      );
      const page = await mount();
      const opened = vi.fn();
      page.root!.addEventListener('emptyTortillaDatePickerOpen', opened);
      key(seg(page, 'month'), 'Enter');
      await page.waitForChanges();
      expect((page.root as any).open).toBe(true);
      expect(opened).toHaveBeenCalledTimes(1);
    });

    it('passes axe', async () => {
      const page = await mount('value="2026-03-16" helper-text="Type or pick"');
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });

  describe('footer slot', () => {
    it('renders the footer only when the slot has content', async () => {
      const COMPS = [
        EmptyTortillaDatePicker,
        EmptyTortillaField,
        EmptyTortillaCalendar,
        EmptyTortillaLabel,
        EmptyTortillaPopover,
      ];
      const bare = await newSpecPage({
        components: COMPS,
        html: `<empty-tortilla-date-picker label="Date"></empty-tortilla-date-picker>`,
      });
      expect(bare.root!.querySelector('[data-part="footer"]')).toBeNull();
      const page = await newSpecPage({
        components: COMPS,
        html: `<empty-tortilla-date-picker label="Date" show-time footer-class="f"><button slot="footer" type="button">Done</button></empty-tortilla-date-picker>`,
      });
      const footer = page.root!.querySelector('[data-part="footer"]')!;
      expect(footer.classList.contains('f')).toBe(true);
      expect(footer.querySelector('button')!.textContent).toBe('Done');
    });
  });

  describe('calendar pass-through (numberOfMonths, isDateUnavailable)', () => {
    const components = [
      EmptyTortillaDatePicker,
      EmptyTortillaPopover,
      EmptyTortillaCalendar,
      EmptyTortillaLabel,
      EmptyTortillaField,
    ];

    it('shows two month grids and forwards the month classes', async () => {
      const page = await newSpecPage({
        components,
        html: `<empty-tortilla-date-picker label="Stay" open range number-of-months="2" value="2026-04-28/2026-05-03" calendar-months-class="ms" calendar-month-caption-class="mc"></empty-tortilla-date-picker>`,
      });
      const cal = page.root!.querySelector('empty-tortilla-calendar') as any;
      expect(cal.numberOfMonths).toBe(2);
      expect(page.root!.querySelectorAll('[data-part="grid"]')).toHaveLength(2);
      expect(page.root!.querySelector('[data-part="months"]')!.classList.contains('ms')).toBe(true);
      expect(
        page.root!.querySelector('[data-part="month-caption"]')!.classList.contains('mc'),
      ).toBe(true);
    });

    it('rules out the days the predicate returns true for', async () => {
      const page = await newSpecPage({
        components,
        html: `<empty-tortilla-date-picker label="Date" open value="2026-04-15"></empty-tortilla-date-picker>`,
      });
      (page.root as any).isDateUnavailable = (iso: string) => iso === '2026-04-16';
      await page.waitForChanges();
      const btn = page.root!.querySelector('[data-date="2026-04-16"] [data-part="day-button"]')!;
      expect(btn.getAttribute('aria-disabled')).toBe('true');
    });
  });

  describe('required is exposed to assistive tech', () => {
    const C = [
      EmptyTortillaDatePicker,
      EmptyTortillaField,
      EmptyTortillaCalendar,
      EmptyTortillaLabel,
      EmptyTortillaPopover,
    ];
    it('required sets aria-required on the trigger; absent otherwise', async () => {
      const page = await newSpecPage({
        components: C,
        html: `<empty-tortilla-date-picker label="Date" required></empty-tortilla-date-picker>`,
      });
      expect(
        page.root!.querySelector('input[role="combobox"]')!.getAttribute('aria-required'),
      ).toBe('true');
      const bare = await newSpecPage({
        components: C,
        html: `<empty-tortilla-date-picker label="Date"></empty-tortilla-date-picker>`,
      });
      expect(
        bare.root!.querySelector('input[role="combobox"]')!.hasAttribute('aria-required'),
      ).toBe(false);
    });

    it('segmented: on each spinbutton, not on the group', async () => {
      const page = await newSpecPage({
        components: C,
        html: `<empty-tortilla-date-picker label="Date" input-mode="segmented" required></empty-tortilla-date-picker>`,
      });
      const segs = Array.from(page.root!.querySelectorAll('[role="spinbutton"]'));
      expect(segs.length).toBeGreaterThan(0);
      for (const s of segs) expect(s.getAttribute('aria-required')).toBe('true');
      expect(page.root!.querySelector('[role="group"]')!.hasAttribute('aria-required')).toBe(false);
    });
  });
});

describe('empty-tortilla-date-picker — round C fixes', () => {
  const C = [
    EmptyTortillaDatePicker,
    EmptyTortillaField,
    EmptyTortillaCalendar,
    EmptyTortillaLabel,
    EmptyTortillaPopover,
  ];

  it('segmented range: rangeSegmentsClass lands on the range-segments group', async () => {
    const page = await newSpecPage({
      components: C,
      html: `<empty-tortilla-date-picker label="Stay" range input-mode="segmented" range-segments-class="flex gap-2"></empty-tortilla-date-picker>`,
    });
    const group = page.root!.querySelector('[data-part="range-segments"]')!;
    expect(group.getAttribute('class')).toBe('flex gap-2');
    expect(group.getAttribute('data-state')).toBe('closed');
  });

  it('showTime: the time section holds no empty helper part of its own', async () => {
    const page = await newSpecPage({
      components: [...C, EmptyTortillaTimePicker, EmptyTortillaListbox],
      html: `<empty-tortilla-date-picker label="When" open show-time helper-text="Local time" value="2026-03-16T09:30"></empty-tortilla-date-picker>`,
    });
    const section = page.root!.querySelector('[data-part="time-section"]')!;
    expect(section.querySelector('[data-part="columns"]')).not.toBeNull();
    expect(section.querySelector('[data-part="helper"]')).toBeNull();
    // The picker's own helper is still there.
    expect(page.root!.querySelectorAll('[data-part="helper"]')).toHaveLength(1);
  });

  it('showTime: the time columns are a group named by timeLabel', async () => {
    const page = await newSpecPage({
      components: [...C, EmptyTortillaTimePicker, EmptyTortillaListbox],
      html: `<empty-tortilla-date-picker label="When" open show-time value="2026-03-16T09:30"></empty-tortilla-date-picker>`,
    });
    const columns = () =>
      page.root!.querySelector('[data-part="time-section"] [data-part="columns"]')!;
    expect(columns().getAttribute('role')).toBe('group');
    expect(columns().getAttribute('aria-label')).toBe('Time');

    page.root!.timeLabel = 'Heure';
    await page.waitForChanges();
    expect(columns().getAttribute('aria-label')).toBe('Heure');
  });

  it('segmented: a label given only through the slot still names the segment group', async () => {
    const page = await newSpecPage({
      components: C,
      html: `<empty-tortilla-date-picker input-mode="segmented"><span slot="label">Arrival</span></empty-tortilla-date-picker>`,
    });
    const group = page.root!.querySelector('[data-part="segments"]')!;
    const id = group.getAttribute('aria-labelledby')!;
    expect(id).toBeTruthy();
    expect(page.root!.querySelector(`[id="${id}"]`)!.textContent).toContain('Arrival');
  });
});
