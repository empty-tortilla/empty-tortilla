import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { EmptyTortillaDatePicker } from './date-picker';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaCalendar } from '../calendar/calendar';
import { EmptyTortillaLabel } from '../label/label';
import { EmptyTortillaPopover } from '../../overlay/popover/popover';
import {
  formatDisplayDate,
  formatDisplayDatetime,
  parseTypedDate,
  parseTypedDatetime,
} from '../calendar/calendar-utils';

/**
 * What the user enters — typed text and segments — and what the picker then holds: only
 * changed text is parsed, an emptied field clears, the calendar's limits apply to every entry
 * path, and the field always shows its value.
 */
const C = [
  EmptyTortillaDatePicker,
  EmptyTortillaField,
  EmptyTortillaCalendar,
  EmptyTortillaLabel,
  EmptyTortillaPopover,
];
const mount = (attrs = '', inner = '') =>
  newSpecPage({
    components: C,
    html: `<empty-tortilla-date-picker label="Date" ${attrs}>${inner}</empty-tortilla-date-picker>`,
  });
const trigger = (page: any) =>
  page.root!.querySelector('[data-part="trigger"]') as HTMLInputElement;
// The picker's own live region, the last one (the composed calendar has its own, earlier).
/**
 * The last thing the picker's announcer said ('' for nothing), once its wait is over: every
 * message is written a moment after the change that caused it.
 */
const status = async (page: any) => {
  await new Promise((r) => setTimeout(r, 600));
  await page.waitForChanges();
  return (
    [...page.root!.querySelectorAll('[data-part="announcer"] [data-lane] > div')].pop()
      ?.textContent ?? ''
  );
};
const rootState = (page: any) =>
  page
    .root!.querySelector('[data-empty-tortilla-component-name="date-picker"]')!
    .getAttribute('data-state');
const typeAndBlur = async (page: any, text?: string) => {
  const input = trigger(page);
  input.dispatchEvent(new Event('focus'));
  if (text !== undefined) {
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
  input.dispatchEvent(new Event('blur'));
  await page.waitForChanges();
};

describe('empty-tortilla-date-picker — entry', () => {
  describe('typed text', () => {
    it.each(['en', 'pt-BR', 'ru', 'zh-CN', 'ar-EG', 'he', 'hi', 'vi'])(
      'focus then blur without typing stays valid and silent (%s)',
      async (locale) => {
        for (const attrs of [`locale="${locale}"`, `locale="${locale}" value="2026-11-10"`]) {
          const page = await mount(attrs);
          const change = vi.fn();
          page.root!.addEventListener('emptyTortillaDatePickerChange', change);
          await typeAndBlur(page);
          expect(trigger(page).hasAttribute('aria-invalid')).toBe(false);
          expect(rootState(page)).not.toBe('invalid');
          expect(await status(page)).toBe('');
          expect(change).not.toHaveBeenCalled();
        }
      },
    );

    it('showTime and range: an untouched field stays valid too', async () => {
      for (const attrs of [
        'show-time locale="pt-BR" value="2026-11-10T10:30"',
        'show-time',
        'range locale="ru" value="2026-11-10/2026-11-12"',
        'range',
      ]) {
        const page = await mount(attrs);
        await typeAndBlur(page);
        expect(trigger(page).hasAttribute('aria-invalid')).toBe(false);
      }
    });

    // th (Buddhist era) and fa (Persian calendar) show text the parser cannot read back, so
    // only "do not parse what this component wrote" keeps an untouched field valid.
    it.each([
      'locale="th" value="2026-11-10"',
      'locale="fa" value="2026-11-10"',
      'locale="th" show-time value="2026-11-10T10:30"',
      'locale="fa" show-time value="2026-11-10T10:30"',
      'locale="th" range value="2026-11-10/2026-11-12"',
      'locale="fa" range value="2026-11-10/2026-11-12"',
    ])('an untouched field whose text the parser cannot read stays valid (%s)', async (attrs) => {
      const page = await mount(attrs);
      const before = (page.root as any).value;
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaDatePickerChange', change);
      await typeAndBlur(page);
      expect(trigger(page).hasAttribute('aria-invalid')).toBe(false);
      expect(rootState(page)).not.toBe('invalid');
      expect(await status(page)).toBe('');
      expect(change).not.toHaveBeenCalled();
      expect((page.root as any).value).toBe(before);
    });

    it('emptying the text clears the value: one change event with a null detail, no invalid mark', async () => {
      for (const attrs of [
        'value="2026-01-02"',
        'show-time value="2026-01-02T10:30"',
        'range value="2026-01-02/2026-01-05"',
      ]) {
        const page = await mount(attrs);
        const change = vi.fn();
        page.root!.addEventListener('emptyTortillaDatePickerChange', change);
        await typeAndBlur(page, '');
        // Cleared is `null`, the empty value.
        expect((page.root as any).value).toBeNull();
        expect(trigger(page).value).toBe('');
        expect(trigger(page).hasAttribute('aria-invalid')).toBe(false);
        expect(change).toHaveBeenCalledTimes(1);
        expect(change.mock.calls[0][0].detail).toBeNull();
        expect(page.root!.querySelector('[aria-selected="true"]')).toBeNull();
      }
    });

    it('a typed date outside minDate/maxDate or ruled out is rejected and announced', async () => {
      const page = await mount('value="2026-05-01" min-date="2026-01-01" max-date="2026-12-31"');
      (page.root as any).disabledDates = ['2026-03-03'];
      (page.root as any).isDateUnavailable = (iso: string) => iso === '2026-04-04';
      await page.waitForChanges();
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaDatePickerChange', change);
      for (const text of ['12/25/2019', '2027-01-01', '03/03/2026', '2026-04-04']) {
        await typeAndBlur(page, text);
        expect((page.root as any).value).toBe('2026-05-01');
        expect(trigger(page).value).toBe('May 1, 2026');
        expect(trigger(page).getAttribute('aria-invalid')).toBe('true');
        expect(await status(page)).toMatch(/ is not available$/);
      }
      expect(change).not.toHaveBeenCalled();
      await typeAndBlur(page, '2026-06-01');
      expect((page.root as any).value).toBe('2026-06-01');
      expect(trigger(page).hasAttribute('aria-invalid')).toBe(false);
      expect(change).toHaveBeenCalledTimes(1);
    });

    it('unavailableDateAnnouncement is the hook; ranges and datetimes check their dates', async () => {
      const page = await mount(
        'min-date="2026-01-01" unavailable-date-announcement="{date} indisponible"',
      );
      await typeAndBlur(page, '2019-12-25');
      expect(await status(page)).toBe('Dec 25, 2019 indisponible');
      const range = await mount('range min-date="2026-01-01"');
      await typeAndBlur(range, '2019-12-25 – 2026-02-01');
      expect((range.root as any).value).toBeUndefined();
      expect(trigger(range).getAttribute('aria-invalid')).toBe('true');
      const dt = await mount('show-time min-date="2026-01-01"');
      await typeAndBlur(dt, '2019-12-25T10:30');
      expect((dt.root as any).value).toBeUndefined();
      expect(trigger(dt).getAttribute('aria-invalid')).toBe('true');
    });
  });

  describe('the picker reads its own display text back', () => {
    it.each([
      'en',
      'fr',
      'de-DE',
      'pt-BR',
      'pt-PT',
      'es',
      'it',
      'ru',
      'uk',
      'el',
      'hu',
      'zh-CN',
      'ja',
      'ko',
      'ar-EG',
      'ar',
      'he',
      'hi',
      'vi',
      'fi',
      'id',
      'pl',
      'tr',
      'nl',
      'sv',
      'ca',
      'cs',
      'bn',
    ])('%s', (locale) => {
      for (const iso of ['2026-11-10', '2026-04-25', '2026-01-02', '2026-05-31']) {
        expect(parseTypedDate(formatDisplayDate(iso, locale), { locale })).toBe(iso);
      }
      for (const hourCycle of [12, 24] as const) {
        for (const dt of ['2026-11-10T22:05', '2026-11-10T09:05']) {
          const shown = formatDisplayDatetime(dt, locale, hourCycle);
          expect(parseTypedDatetime(shown, { locale, hourCycle })).toBe(dt);
        }
      }
    });
  });

  describe('form participation', () => {
    it('formResetCallback restores the loaded value and fires one Change', async () => {
      const page = await mount('value="2026-01-02"');
      (page.root as any).name = 'start';
      await page.waitForChanges();
      (page.root as any).value = '2026-05-05';
      await page.waitForChanges();
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaDatePickerChange', change);
      page.rootInstance.formResetCallback();
      await page.waitForChanges();
      expect((page.root as any).value).toBe('2026-01-02');
      expect(trigger(page).value).toBe('Jan 2, 2026');
      expect(change).toHaveBeenCalledTimes(1);
      expect(change.mock.calls[0][0].detail).toBe('2026-01-02');
    });
  });

  describe('segmented', () => {
    const seg = (page: any, type: string) =>
      page.root!.querySelector(`[data-part="segment"][data-type="${type}"]`) as HTMLElement;
    const key = (el: Element, k: string) =>
      el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

    it('a month step clamps the day to the new month', async () => {
      const page = await mount('input-mode="segmented" value="2026-01-31"');
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaDatePickerChange', change);
      key(seg(page, 'month'), 'ArrowUp');
      await page.waitForChanges();
      expect(seg(page, 'day').getAttribute('aria-valuenow')).toBe('28');
      expect(Number(seg(page, 'day').getAttribute('aria-valuenow'))).toBeLessThanOrEqual(
        Number(seg(page, 'day').getAttribute('aria-valuemax')),
      );
      expect((page.root as any).value).toBe('2026-02-28');
      expect(change).toHaveBeenCalledTimes(1);
    });

    it('a segmented date outside minDate is not committed and is flagged', async () => {
      const page = await mount('input-mode="segmented" min-date="2026-01-01"');
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaDatePickerChange', change);
      for (const [t, digits] of [
        ['month', '12'],
        ['day', '25'],
        ['year', '2019'],
      ] as const) {
        for (const d of digits) key(seg(page, t), d);
        await page.waitForChanges();
      }
      expect((page.root as any).value).toBeUndefined();
      expect(change).not.toHaveBeenCalled();
      expect(seg(page, 'year').getAttribute('aria-invalid')).toBe('true');
      expect(await status(page)).toMatch(/ is not available$/);
    });

    it('a slotted label names the segment group', async () => {
      const page = await newSpecPage({
        components: C,
        html: `<empty-tortilla-date-picker input-mode="segmented"><span slot="label">Birthday</span></empty-tortilla-date-picker>`,
      });
      const group = page.root!.querySelector('[data-part="segments"]')!;
      const id = group.getAttribute('aria-labelledby');
      expect(id).toBeTruthy();
      expect(page.root!.querySelector(`[id="${id}"]`)!.textContent).toContain('Birthday');
    });
  });

  describe('copy is translatable', () => {
    it('month buttons, the selection announcement and the dialog name take props', async () => {
      const page = await mount(
        'open locale="fr" value="2026-01-09" previous-month-label="Mois précédent" next-month-label="Mois suivant" selected-announcement="Choisi : {value}" panel-label="Choisir" panel-name-format="{label} : {panel}"',
      );
      expect(
        page.root!.querySelector('[data-part="previous-button"]')!.getAttribute('aria-label'),
      ).toBe('Mois précédent');
      expect(
        page.root!.querySelector('[data-part="next-button"]')!.getAttribute('aria-label'),
      ).toBe('Mois suivant');
      expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('aria-label')).toBe(
        'Date : Choisir',
      );
      (
        page.root!.querySelector('[data-date="2026-01-10"] [data-part="day-button"]') as HTMLElement
      ).click();
      await page.waitForChanges();
      expect(await status(page)).toBe('Choisi : 10 janv. 2026');
    });
  });

  describe('read-only calendar', () => {
    it('the composed calendar host carries no aria-readonly; its grid does', async () => {
      const page = await mount('open readonly value="2026-01-02"');
      expect(
        page.root!.querySelector('empty-tortilla-calendar')!.hasAttribute('aria-readonly'),
      ).toBe(false);
      expect(page.root!.querySelector('[role="grid"]')!.getAttribute('aria-readonly')).toBe('true');
    });
  });
});
