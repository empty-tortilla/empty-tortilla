import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { EmptyTortillaDateTimePicker } from './date-time-picker';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaDatePicker } from '../date-picker/date-picker';
import { EmptyTortillaPopover } from '../../overlay/popover/popover';
import { EmptyTortillaCalendar } from '../calendar/calendar';
import { EmptyTortillaTimePicker } from '../time-picker/time-picker';
import { EmptyTortillaLabel } from '../label/label';
import { EmptyTortillaListbox } from '../listbox/listbox';

/** The preset carries date-picker's whole surface: every prop forwarded, every slot reachable. */
const C = [
  EmptyTortillaDateTimePicker,
  EmptyTortillaListbox,
  EmptyTortillaDatePicker,
  EmptyTortillaPopover,
  EmptyTortillaCalendar,
  EmptyTortillaTimePicker,
  EmptyTortillaLabel,
  EmptyTortillaField,
];
const mount = (attrs = '', inner = '') =>
  newSpecPage({
    components: C,
    html: `<empty-tortilla-date-time-picker label="Date et heure" ${attrs}>${inner}</empty-tortilla-date-time-picker>`,
  });
const trigger = (page: any) =>
  page.root!.querySelector('[data-part="trigger"]') as HTMLInputElement;
// The last thing the composed picker's announcer said ('' for nothing), once its wait is over.
const status = async (page: any) => {
  await new Promise((r) => setTimeout(r, 600));
  await page.waitForChanges();
  return (
    [...page.root!.querySelectorAll('[data-part="announcer"] [data-lane] > div')].pop()
      ?.textContent ?? ''
  );
};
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

describe('empty-tortilla-date-time-picker — forwarding', () => {
  it('panelLabel and panelNameFormat name the dialog', async () => {
    const page = await mount('panel-label="Choisir" panel-name-format="{panel} : {label}"');
    expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('aria-label')).toBe(
      'Choisir : Date et heure',
    );
  });

  it('invalidInputAnnouncement and unavailableDateAnnouncement are used', async () => {
    const page = await mount(
      'invalid-input-announcement="Incompris {text}" unavailable-date-announcement="{date} indisponible" min-date="2026-01-01"',
    );
    await typeAndBlur(page, 'zzz');
    expect(await status(page)).toBe('Incompris zzz');
    await typeAndBlur(page, '2019-12-25T10:30');
    expect(await status(page)).toBe('Dec 25, 2019 indisponible');
  });

  it('selectedAnnouncement and the month-button labels are forwarded', async () => {
    const page = await mount(
      'open value="2026-01-09T10:30" selected-announcement="Choisi {value}" previous-month-label="Préc." next-month-label="Suiv."',
    );
    expect(
      page.root!.querySelector('[data-part="previous-button"]')!.getAttribute('aria-label'),
    ).toBe('Préc.');
    expect(page.root!.querySelector('[data-part="next-button"]')!.getAttribute('aria-label')).toBe(
      'Suiv.',
    );
    await typeAndBlur(page, '2026-01-10T11:00');
    expect(await status(page)).toMatch(/^Choisi /);
  });

  it('numberOfMonths renders that many grids, with the month classes', async () => {
    const page = await mount(
      'open number-of-months="2" calendar-months-class="ms" calendar-month-caption-class="mc"',
    );
    expect(page.root!.querySelectorAll('[data-part="grid"]')).toHaveLength(2);
    expect(page.root!.querySelector('[data-part="months"]')!.classList.contains('ms')).toBe(true);
    expect(page.root!.querySelector('[data-part="month-caption"]')!.classList.contains('mc')).toBe(
      true,
    );
  });

  it('without helper content the trigger is described by nothing', async () => {
    const bare = await mount();
    expect(trigger(bare).hasAttribute('aria-describedby')).toBe(false);
  });

  it('the host submits (the composed date-picker gets no name); emptying the text clears the value', async () => {
    const page = await mount('name="when" value="2026-01-02T10:30"');
    const inner = page.root!.querySelector('empty-tortilla-date-picker')!;
    expect((inner as any).name).toBeUndefined();
    expect(inner.getAttribute('data-composed')).toBe('date-time-picker');
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaDateTimePickerChange', change);
    await typeAndBlur(page, '');
    expect((page.root as any).value).toBeNull();
    expect(change).toHaveBeenCalledTimes(1);
    expect(change.mock.calls[0][0].detail).toBeNull();
  });

  it('an untouched field stays valid in a locale the parser could not read before', async () => {
    const page = await mount('locale="pt-BR" value="2026-11-10T10:30"');
    await typeAndBlur(page);
    expect(trigger(page).hasAttribute('aria-invalid')).toBe(false);
    expect(await status(page)).toBe('');
  });
});
