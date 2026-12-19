import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaDateTimePicker } from './date-time-picker';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaDatePicker } from '../date-picker/date-picker';
import { EmptyTortillaPopover } from '../../overlay/popover/popover';
import { EmptyTortillaCalendar } from '../calendar/calendar';
import { EmptyTortillaTimePicker } from '../time-picker/time-picker';
import { EmptyTortillaLabel } from '../label/label';
import { EmptyTortillaListbox } from '../listbox/listbox';

describe('empty-tortilla-date-time-picker', () => {
  describe('rendering', () => {
    it('renders label, trigger, and panel', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDateTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaTimePicker,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-time-picker label="Appointment" minute-step="15"></empty-tortilla-date-time-picker>`,
      });
      expect(page.root!.querySelector('empty-tortilla-label')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="trigger"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="panel"]')).not.toBeNull();
    });

    it('panel is hidden by default', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDateTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaTimePicker,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-time-picker label="Appointment" minute-step="15"></empty-tortilla-date-time-picker>`,
      });
      expect(page.root!.querySelector('[data-part="panel"]')!.hasAttribute('hidden')).toBe(true);
    });

    it('trigger has aria-haspopup="dialog"', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDateTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaTimePicker,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-time-picker label="Appointment" minute-step="15"></empty-tortilla-date-time-picker>`,
      });
      expect(page.root!.querySelector('[data-part="trigger"]')!.getAttribute('aria-haspopup')).toBe(
        'dialog',
      );
    });

    it('panel has role="dialog" and is not aria-modal', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDateTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaTimePicker,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-time-picker label="Appointment" minute-step="15"></empty-tortilla-date-time-picker>`,
      });
      const panel = page.root!.querySelector('[data-part="panel"]')!;
      expect(panel.getAttribute('role')).toBe('dialog');
      expect(panel.hasAttribute('aria-modal')).toBe(false);
    });

    it('shows placeholder attribute and empty value when no value', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDateTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaTimePicker,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-time-picker label="Appointment" placeholder="Pick date &amp; time"></empty-tortilla-date-time-picker>`,
      });
      const trigger = page.root!.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
      expect(trigger.placeholder).toBe('Pick date & time');
      expect(trigger.value).toBe('');
    });

    it('does not render error part when not invalid', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDateTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaTimePicker,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-time-picker label="Appointment" minute-step="15"></empty-tortilla-date-time-picker>`,
      });
      expect(page.root!.querySelector('[data-part="error"]')).toBeNull();
    });

    it('renders error part when invalid', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDateTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaTimePicker,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-time-picker label="Appointment" invalid error-text="Required"></empty-tortilla-date-time-picker>`,
      });
      expect(page.root!.querySelector('[data-part="error"]')).not.toBeNull();
    });
  });

  describe('state', () => {
    it('sets data-state="disabled" when disabled', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDateTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaTimePicker,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-time-picker label="Appointment" minute-step="15" disabled></empty-tortilla-date-time-picker>`,
      });
      // Preset convention: the component name and its data-state sit on the host itself.
      expect(page.root!.getAttribute('data-empty-tortilla-component-name')).toBe(
        'date-time-picker',
      );
      expect(page.root!.getAttribute('data-state')).toBe('disabled');
    });

    it('trigger is disabled when disabled prop is set', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDateTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaTimePicker,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-time-picker label="Appointment" minute-step="15" disabled></empty-tortilla-date-time-picker>`,
      });
      expect(page.root!.querySelector('[data-part="trigger"]')!.hasAttribute('disabled')).toBe(
        true,
      );
    });
  });

  describe('events', () => {
    it('emits emptyTortillaDateTimePickerOpen once when trigger is clicked, not the inner one', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDateTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaTimePicker,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-time-picker label="Appointment" minute-step="15"></empty-tortilla-date-time-picker>`,
      });
      const opened = vi.fn();
      const inner = vi.fn();
      page.root!.addEventListener('emptyTortillaDateTimePickerOpen', opened);
      page.root!.addEventListener('emptyTortillaDatePickerOpen', inner);
      page.root!.querySelector<HTMLButtonElement>('[data-part="trigger"]')!.click();
      await page.waitForChanges();
      expect(opened).toHaveBeenCalledTimes(1);
      expect(inner).not.toHaveBeenCalled();
      // A write from script opens and closes it too, with the events.
      const closed = vi.fn();
      page.root!.addEventListener('emptyTortillaDateTimePickerClose', closed);
      (page.root as any).open = false;
      await page.waitForChanges();
      expect(closed).toHaveBeenCalledTimes(1);
    });
  });

  describe('accessibility', () => {
    // Two allowances on both audits, because this composite is the heaviest tree in the
    // library — a full calendar plus the hour and minute columns.
    //
    // `minute-step="15"`: the picker otherwise renders every minute of the hour, and axe
    // walking those ~60 extra option nodes took each audit from ~4s to ~14s. Four options
    // exercise the same column markup, roles and labelling as sixty.
    //
    // And a 40s ceiling rather than 20s: even trimmed these run ~9s alone, and the suite
    // runs spec files in parallel, so the old limit was marginal before this and tipped
    // over after. The tests are slow because the audit is real, not because they hang.
    it('passes axe audit — closed', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDateTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaTimePicker,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-time-picker label="Appointment" minute-step="15"></empty-tortilla-date-time-picker>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    }, 40_000);

    it('passes axe audit — disabled', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDateTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaTimePicker,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-time-picker label="Appointment" minute-step="15" disabled></empty-tortilla-date-time-picker>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    }, 40_000);
  });
  describe('form-level disable', () => {
    // These components are form-associated only so the platform hands them
    // formDisabledCallback — the single way a custom element learns it sits inside a
    // disabled <fieldset>. The group's disable stays out of the `disabled` prop, so it
    // can be released again.
    it('applies and then releases a disable coming from the form', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDateTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaTimePicker,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-time-picker label="Appointment" minute-step="15"></empty-tortilla-date-time-picker>`,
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
  describe('manual input', () => {
    it('commits a full typed datetime on blur and emits emptyTortillaDateTimePickerChange', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDateTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaTimePicker,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-time-picker label="Appointment" minute-step="15"></empty-tortilla-date-time-picker>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaDateTimePickerChange', spy);
      const trigger = page.root!.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
      trigger.value = '2026-08-23T15:45';
      trigger.dispatchEvent(new Event('input', { bubbles: true }));
      trigger.dispatchEvent(new Event('blur', { bubbles: true }));
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('2026-08-23T15:45');
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toBe('2026-08-23T15:45');
    });

    it('accepts a date-only typed string combined with an already-picked time', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDateTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaTimePicker,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-time-picker label="Appointment" value="2026-01-01T09:00"></empty-tortilla-date-time-picker>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaDateTimePickerChange', spy);
      const trigger = page.root!.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
      trigger.value = '2026-08-23';
      trigger.dispatchEvent(new Event('input', { bubbles: true }));
      trigger.dispatchEvent(new Event('blur', { bubbles: true }));
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('2026-08-23T09:00');
      expect(spy.mock.calls[0][0].detail).toBe('2026-08-23T09:00');
    });

    it('accepts a date-only typed string as a pending partial pick when no time is set yet', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDateTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaTimePicker,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-time-picker label="Appointment" minute-step="15"></empty-tortilla-date-time-picker>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaDateTimePickerChange', spy);
      const trigger = page.root!.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
      trigger.value = '2026-08-23';
      trigger.dispatchEvent(new Event('input', { bubbles: true }));
      trigger.dispatchEvent(new Event('blur', { bubbles: true }));
      await page.waitForChanges();
      // Incomplete (no time yet) — not committed as `value`, not marked invalid either.
      expect(page.rootInstance.value).toBeUndefined();
      expect(spy).not.toHaveBeenCalled();
      expect(trigger.getAttribute('aria-invalid')).not.toBe('true');
    });

    it('reverts to the previous value on blur when typed text is unparseable', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDateTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaTimePicker,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-time-picker label="Appointment" value="2026-08-23T15:45"></empty-tortilla-date-time-picker>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaDateTimePickerChange', spy);
      const trigger = page.root!.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
      trigger.value = 'not a datetime';
      trigger.dispatchEvent(new Event('input', { bubbles: true }));
      trigger.dispatchEvent(new Event('blur', { bubbles: true }));
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('2026-08-23T15:45');
      expect(spy).not.toHaveBeenCalled();
      expect(trigger.getAttribute('aria-invalid')).toBe('true');
    });

    it('does not commit typed text while readonly', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDateTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaTimePicker,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-time-picker label="Appointment" value="2026-08-23T15:45" readonly></empty-tortilla-date-time-picker>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaDateTimePickerChange', spy);
      const trigger = page.root!.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
      expect(trigger.readOnly).toBe(true);
      trigger.value = '2026-01-01T00:00';
      trigger.dispatchEvent(new Event('input', { bubbles: true }));
      trigger.dispatchEvent(new Event('blur', { bubbles: true }));
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('2026-08-23T15:45');
      expect(spy).not.toHaveBeenCalled();
    });

    it('does not commit typed text while disabled', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDateTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaTimePicker,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-time-picker label="Appointment" value="2026-08-23T15:45" disabled></empty-tortilla-date-time-picker>`,
      });
      const trigger = page.root!.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
      expect(trigger.disabled).toBe(true);
    });
  });

  describe('composition', () => {
    // The time half is empty-tortilla-time-picker in inline mode, not a second
    // hand-rolled copy of the column logic — that duplication is what let read-only
    // and disabled guards drift apart between the two components.
    it('renders its time half as an inline empty-tortilla-time-picker', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDateTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaTimePicker,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-time-picker label="When" value="2026-08-23T14:30" open></empty-tortilla-date-time-picker>`,
      });
      const embedded = page.root!.querySelector('empty-tortilla-time-picker');
      expect(embedded).not.toBeNull();
      // Embedded inline: it contributes columns, not a second trigger or dialog.
      expect(page.root!.querySelectorAll('[data-part="trigger"]')).toHaveLength(1);
      expect(page.root!.querySelectorAll('[role="dialog"]')).toHaveLength(1);
      expect(page.root!.querySelector('[data-part="columns"]')).not.toBeNull();
    });

    it('assembles the datetime from both halves and hides the inner time event', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaDateTimePicker,
          EmptyTortillaListbox,
          EmptyTortillaDatePicker,
          EmptyTortillaPopover,
          EmptyTortillaCalendar,
          EmptyTortillaTimePicker,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-date-time-picker value="2026-08-23T14:30" hour-cycle="24" open></empty-tortilla-date-time-picker>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaDateTimePickerChange', spy);
      const inner = vi.fn();
      page.root!.addEventListener('emptyTortillaTimePickerChange', inner);
      page.root!.addEventListener('emptyTortillaDatePickerChange', inner);

      const hours = Array.from(
        page.root!.querySelectorAll(
          '[data-part="column"][data-column="hour"] [data-part="option"]',
        ),
      );
      (hours[9] as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();

      // One event, and it carries the assembled datetime — never the bare time the
      // embedded picker emitted.
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toBe('2026-08-23T09:30');
      expect(inner).not.toHaveBeenCalled();
    });
  });

  it('required reaches the composed pickers as aria-required', async () => {
    const page = await newSpecPage({
      components: [
        EmptyTortillaDateTimePicker,
        EmptyTortillaField,
        EmptyTortillaDatePicker,
        EmptyTortillaPopover,
        EmptyTortillaCalendar,
        EmptyTortillaTimePicker,
        EmptyTortillaLabel,
        EmptyTortillaListbox,
      ],
      html: `<empty-tortilla-date-time-picker label="When" required></empty-tortilla-date-time-picker>`,
    });
    const triggers = Array.from(page.root!.querySelectorAll('input[role="combobox"]'));
    expect(triggers.length).toBeGreaterThan(0);
    for (const t of triggers) expect(t.getAttribute('aria-required')).toBe('true');
  });
});
