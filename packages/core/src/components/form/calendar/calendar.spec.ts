import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaCalendar } from './calendar';

describe('empty-tortilla-calendar', () => {
  describe('rendering', () => {
    it('renders a grid with navigation buttons and month-year label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-03-15"></empty-tortilla-calendar>`,
      });
      expect(page.root!.querySelector('[data-part="grid"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="previous-button"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="next-button"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="month-year"]')).not.toBeNull();
    });

    it('renders 42 day buttons (6 rows × 7 cols)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-03-15"></empty-tortilla-calendar>`,
      });
      const buttons = page.root!.querySelectorAll('[data-part="day-button"]');
      expect(buttons.length).toBe(42);
    });

    it('marks the selected date with aria-selected="true"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-03-15" value="2026-03-15"></empty-tortilla-calendar>`,
      });
      const selected = page.root!.querySelectorAll('[data-part="day-cell"][aria-selected="true"]');
      expect(selected.length).toBe(1);
    });

    it('marks the focused day with tabIndex=0', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-03-15"></empty-tortilla-calendar>`,
      });
      const focused = page.root!.querySelector<HTMLElement>(
        '[data-part="day-button"][tabindex="0"]',
      );
      expect(focused).not.toBeNull();
    });

    it('applies data-today="true" to today\'s button', async () => {
      // This test is inherently date-dependent; just ensure the attribute exists on one button.
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar></empty-tortilla-calendar>`,
      });
      const todayBtn = page.root!.querySelector('[data-part="day-button"][data-today="true"]');
      expect(todayBtn).not.toBeNull();
    });

    it('marks days before minDate with aria-disabled="true"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-03-15" min-date="2026-03-14"></empty-tortilla-calendar>`,
      });
      const disabled = page.root!.querySelectorAll(
        '[data-part="day-button"][aria-disabled="true"]',
      );
      expect(disabled.length).toBeGreaterThan(0);
    });

    it('marks outside-month days with data-outside-month="true"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-03-15"></empty-tortilla-calendar>`,
      });
      const outside = page.root!.querySelectorAll(
        '[data-part="day-button"][data-outside-month="true"]',
      );
      expect(outside.length).toBeGreaterThan(0);
    });
  });

  describe('events', () => {
    it('emits emptyTortillaCalendarSelect when a non-disabled day is clicked', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-03-15"></empty-tortilla-calendar>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCalendarSelect', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      const btn = page.root!.querySelector<HTMLButtonElement>(
        '[data-part="day-button"]:not([aria-disabled="true"])',
      )!;
      btn.click();
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    it('does not emit when a disabled day is clicked', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-03-15" min-date="2026-03-14"></empty-tortilla-calendar>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCalendarSelect', spy);
      const disabled = page.root!.querySelector<HTMLButtonElement>(
        '[data-part="day-button"][aria-disabled="true"]',
      )!;
      disabled.click();
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('accessibility', () => {
    it('passes axe audit', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-03-15"></empty-tortilla-calendar>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
      // A month grid is some 300 nodes for axe to walk in mock-doc: about 3.5 s alone, and past
      // the 10 s default when the whole suite runs under coverage on a busy machine (twice on
      // 2026-12-06). The same allowance as the two-month audit below.
    }, 30_000);
  });
  describe('disabled', () => {
    const HTML = `<empty-tortilla-calendar focused-date="2026-08-23"></empty-tortilla-calendar>`;

    it('turns off navigation, day buttons and selection', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-08-23" disabled></empty-tortilla-calendar>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="calendar"]')!
          .getAttribute('data-state'),
      ).toBe('disabled');
      expect(
        page.root!.querySelector('[data-part="previous-button"]')!.hasAttribute('disabled'),
      ).toBe(true);
      expect(page.root!.querySelector('[data-part="next-button"]')!.hasAttribute('disabled')).toBe(
        true,
      );
      const days = Array.from(page.root!.querySelectorAll('[data-part="day-button"]'));
      expect(days.length).toBeGreaterThan(0);
      days.forEach((day) => {
        expect(day.hasAttribute('disabled')).toBe(true);
        expect(day.getAttribute('data-state')).toBe('disabled');
      });

      // …and activating one emits nothing.
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCalendarSelect', spy);
      (days[10] as HTMLElement).click();
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
    });

    it('leaves the month view put when navigation is attempted while disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-08-23" disabled></empty-tortilla-calendar>`,
      });
      const monthYear = () => page.root!.querySelector('[data-part="month-year"]')!.textContent;
      const before = monthYear();
      (page.root!.querySelector('[data-part="next-button"]') as HTMLElement).click();
      await page.waitForChanges();
      expect(monthYear()).toBe(before);
    });

    it('applies and then releases a disable coming from the form', async () => {
      const page = await newSpecPage({ components: [EmptyTortillaCalendar], html: HTML });
      const instance = page.rootInstance as { formDisabledCallback(disabled: boolean): void };
      const root = () =>
        page.root!.querySelector('[data-empty-tortilla-component-name="calendar"]')!;

      instance.formDisabledCallback(true);
      await page.waitForChanges();
      expect(root().getAttribute('data-state')).toBe('disabled');
      // The group's disable never becomes an attribute on the host.
      expect(page.root!.hasAttribute('disabled')).toBe(false);

      instance.formDisabledCallback(false);
      await page.waitForChanges();
      expect(root().getAttribute('data-state')).toBe('default');
      expect(page.root!.querySelector('[data-part="next-button"]')!.hasAttribute('disabled')).toBe(
        false,
      );
    });

    it('keeps the aria-disabled treatment for individually ruled-out dates', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-08-23" min-date="2026-08-10"></empty-tortilla-calendar>`,
      });
      // A date before minDate is aria-disabled but still reachable in the grid —
      // only a whole-calendar disable takes the buttons out of the tab order.
      const ruledOut = page.root!.querySelector('[data-part="day-button"][data-state="disabled"]')!;
      expect(ruledOut.getAttribute('aria-disabled')).toBe('true');
      expect(ruledOut.hasAttribute('disabled')).toBe(false);
    });
  });
  describe('roving tabindex across month changes', () => {
    const tabbableDate = (root: HTMLElement) =>
      root
        .querySelector('[data-part="day-button"][tabindex="0"]')
        ?.closest('[data-date]')
        ?.getAttribute('data-date') ?? null;

    // Regression: paging moved the view but left the focused date — the grid's only
    // tabbable day — behind in the previous month, so the displayed month had no
    // tabbable day and the keyboard could not reach, navigate or select a date.
    it('moves the tabbable day into the month being displayed', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2024-06-15"></empty-tortilla-calendar>`,
      });
      expect(tabbableDate(page.root!)).toBe('2024-06-15');

      (page.root!.querySelector('[data-part="next-button"]') as HTMLElement).click();
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('[data-part="day-button"][tabindex="0"]')).toHaveLength(1);
      expect(tabbableDate(page.root!)).toBe('2024-07-15');

      (page.root!.querySelector('[data-part="previous-button"]') as HTMLElement).click();
      await page.waitForChanges();
      expect(tabbableDate(page.root!)).toBe('2024-06-15');
    });

    it('clamps to the last day when the new month is shorter', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2024-08-31"></empty-tortilla-calendar>`,
      });
      (page.root!.querySelector('[data-part="next-button"]') as HTMLElement).click();
      await page.waitForChanges();
      expect(tabbableDate(page.root!)).toBe('2024-09-30');
    });

    it('falls back to the first of the month if the focused date is out of view', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2024-06-15"></empty-tortilla-calendar>`,
      });
      // Reaching into the view state directly: no public path desyncs them any more,
      // and this pins the invariant the render relies on — exactly one tabbable day,
      // always one that is on display.
      const instance = page.rootInstance as unknown as { _viewMonth: number };
      instance._viewMonth = 9;
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('[data-part="day-button"][tabindex="0"]')).toHaveLength(1);
      expect(tabbableDate(page.root!)).toBe('2024-10-01');
    });

    it('keeps the selected day marked while paging away and back', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2024-06-15" value="2024-06-15"></empty-tortilla-calendar>`,
      });
      (page.root!.querySelector('[data-part="next-button"]') as HTMLElement).click();
      await page.waitForChanges();
      expect(
        page.root!.querySelector('[data-part="day-button"][data-state="selected"]'),
      ).toBeNull();

      (page.root!.querySelector('[data-part="previous-button"]') as HTMLElement).click();
      await page.waitForChanges();
      expect(
        page
          .root!.querySelector('[data-part="day-button"][data-state="selected"]')!
          .closest('[data-date]')!
          .getAttribute('data-date'),
      ).toBe('2024-06-15');
    });
  });

  describe('dayDescription', () => {
    it("describes a day's button by its texts, hidden in the cell, and leaves the rest alone", async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-04-15"></empty-tortilla-calendar>`,
      });
      const button = (date: string) =>
        page.root!.querySelector(`[data-date="${date}"] [data-part="day-button"]`)!;
      // Unset: no description anywhere (every other calendar user).
      expect(page.root!.querySelectorAll('[aria-describedby]')).toHaveLength(0);
      expect(page.root!.querySelector('[data-part="day-description"]')).toBeNull();
      page.rootInstance.dayDescription = (date: string) =>
        date === '2026-04-15' ? ['2 events', 'Press Enter'] : date === '2026-04-16' ? '' : null;
      await page.waitForChanges();
      const texts = Array.from(
        page.root!.querySelectorAll('[data-date="2026-04-15"] [data-part="day-description"]'),
      );
      expect(texts.map((t) => t.textContent)).toEqual(['2 events', 'Press Enter']);
      expect(texts.every((t) => t.hasAttribute('hidden'))).toBe(true);
      expect(button('2026-04-15').getAttribute('aria-describedby')).toBe(
        texts.map((t) => t.id).join(' '),
      );
      // Its name is still the date alone; an empty text describes nothing.
      expect(button('2026-04-15').getAttribute('aria-label')).toBe('Wednesday, April 15, 2026');
      expect(button('2026-04-16').hasAttribute('aria-describedby')).toBe(false);
      expect(button('2026-04-17').hasAttribute('aria-describedby')).toBe(false);
      // Ids are unique across the grid.
      const ids = Array.from(page.root!.querySelectorAll('[data-part="day-description"]')).map(
        (t) => t.id,
      );
      expect(new Set(ids).size).toBe(ids.length);
    });
  });

  describe('renderDay', () => {
    it("renders the prop's content inside each day cell, under the button", async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-04-15" readonly></empty-tortilla-calendar>`,
      });
      page.rootInstance.renderDay = (date: string) => (date === '2026-04-15' ? 'Launch day' : '');
      page.rootInstance.dayContentClass = 'events';
      await page.waitForChanges();
      const cell = page.root!.querySelector('[data-date="2026-04-15"]')!;
      const content = cell.querySelector('[data-part="day-content"]')!;
      expect(content.textContent).toBe('Launch day');
      expect(content.className).toBe('events');
      expect(cell.querySelector('[data-part="day-button"]')!.nextElementSibling).toBe(content);
      // A real DOM node is rendered as markup.
      page.rootInstance.renderDay = (date: string) => {
        if (date !== '2026-04-16') return null;
        const em = document.createElement('em');
        em.textContent = 'Review';
        return em;
      };
      await page.waitForChanges();
      expect(
        page.root!.querySelector('[data-date="2026-04-16"] [data-part="day-content"] em')!
          .textContent,
      ).toBe('Review');
    });

    it('renders no content wrapper without the prop', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-04-15"></empty-tortilla-calendar>`,
      });
      expect(page.root!.querySelector('[data-part="day-content"]')).toBeNull();
    });
  });

  describe('range mode', () => {
    const mount = async (attrs = '') => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-03-15" range ${attrs}></empty-tortilla-calendar>`,
      });
      return page;
    };
    const cell = (page: any, iso: string) =>
      page.root!.querySelector(`[data-part="day-cell"][data-date="${iso}"]`) as HTMLElement;
    const btn = (page: any, iso: string) =>
      cell(page, iso).querySelector('[data-part="day-button"]') as HTMLElement;

    it('draws a controlled span: selected ends, in-range middle, aria-selected on all of it', async () => {
      const page = await mount('value="2026-03-10/2026-03-13"');
      expect(
        page.root!.querySelector('[data-part="grid"]')!.getAttribute('aria-multiselectable'),
      ).toBe('true');
      expect(btn(page, '2026-03-10').getAttribute('data-state')).toBe('selected');
      expect(btn(page, '2026-03-10').getAttribute('data-range')).toBe('start');
      expect(btn(page, '2026-03-11').getAttribute('data-state')).toBe('in-range');
      expect(btn(page, '2026-03-12').getAttribute('data-range')).toBe('middle');
      expect(btn(page, '2026-03-13').getAttribute('data-state')).toBe('selected');
      expect(btn(page, '2026-03-13').getAttribute('data-range')).toBe('end');
      expect(btn(page, '2026-03-14').getAttribute('data-range')).toBeNull();
      for (const iso of ['2026-03-10', '2026-03-11', '2026-03-12', '2026-03-13']) {
        expect(cell(page, iso).getAttribute('aria-selected')).toBe('true');
      }
      expect(cell(page, '2026-03-14').getAttribute('aria-selected')).toBe('false');
      expect(btn(page, '2026-03-11').hasAttribute('data-preview')).toBe(false);
    });

    it('two activations pick the span, ascending whichever order they come in', async () => {
      const page = await mount();
      const range = vi.fn();
      const select = vi.fn();
      page.root!.addEventListener('emptyTortillaCalendarChange', range);
      page.root!.addEventListener('emptyTortillaCalendarSelect', select);
      btn(page, '2026-03-20').click();
      await page.waitForChanges();
      // The first day is pending: a Select, no Change and no value yet.
      expect(range).not.toHaveBeenCalled();
      expect((page.root as any).value).toBeUndefined();
      expect(select.mock.calls[0][0].detail).toBe('2026-03-20');
      expect(btn(page, '2026-03-20').getAttribute('data-state')).toBe('selected');
      expect(cell(page, '2026-03-20').getAttribute('aria-selected')).toBe('true');
      // An earlier day as the second click becomes the start.
      btn(page, '2026-03-17').click();
      await page.waitForChanges();
      expect(range.mock.calls[0][0].detail).toEqual(['2026-03-17', '2026-03-20']);
      expect((page.root as any).value).toEqual(['2026-03-17', '2026-03-20']);
      expect(btn(page, '2026-03-17').getAttribute('data-range')).toBe('start');
      expect(btn(page, '2026-03-18').getAttribute('data-state')).toBe('in-range');
      expect(btn(page, '2026-03-20').getAttribute('data-range')).toBe('end');
      // A third click starts over.
      btn(page, '2026-03-25').click();
      await page.waitForChanges();
      expect(range).toHaveBeenCalledTimes(1);
      expect(select).toHaveBeenCalledTimes(3);
      expect(btn(page, '2026-03-17').getAttribute('data-range')).toBeNull();
      expect(btn(page, '2026-03-18').getAttribute('data-state')).toBe('default');
    });

    it('the same day twice is a one-day span', async () => {
      const page = await mount();
      const range = vi.fn();
      page.root!.addEventListener('emptyTortillaCalendarChange', range);
      btn(page, '2026-03-20').click();
      btn(page, '2026-03-20').click();
      await page.waitForChanges();
      expect(range.mock.calls[0][0].detail).toEqual(['2026-03-20', '2026-03-20']);
      expect(btn(page, '2026-03-20').getAttribute('data-range')).toBe('start');
    });

    it('previews the span from the pending start to the day under the pointer, uncommitted', async () => {
      const page = await mount();
      btn(page, '2026-03-10').click();
      await page.waitForChanges();
      btn(page, '2026-03-13').dispatchEvent(new Event('pointerenter', { bubbles: false }));
      await page.waitForChanges();
      expect(btn(page, '2026-03-13').getAttribute('data-range')).toBe('end');
      expect(btn(page, '2026-03-13').getAttribute('data-preview')).toBe('true');
      expect(btn(page, '2026-03-13').getAttribute('data-state')).toBe('in-range');
      expect(btn(page, '2026-03-11').getAttribute('data-state')).toBe('in-range');
      expect(btn(page, '2026-03-11').getAttribute('data-preview')).toBe('true');
      // The pending start is the only committed day.
      expect(btn(page, '2026-03-10').getAttribute('data-state')).toBe('selected');
      expect(cell(page, '2026-03-10').getAttribute('aria-selected')).toBe('true');
      expect(cell(page, '2026-03-13').getAttribute('aria-selected')).toBe('false');
      // Hovering before the start previews the other way round.
      btn(page, '2026-03-08').dispatchEvent(new Event('pointerenter'));
      await page.waitForChanges();
      expect(btn(page, '2026-03-08').getAttribute('data-range')).toBe('start');
      expect(btn(page, '2026-03-10').getAttribute('data-range')).toBe('end');
      expect(btn(page, '2026-03-10').getAttribute('data-state')).toBe('selected');
      // Leaving the grid drops the preview.
      page.root!.querySelector('[data-part="grid"]')!.dispatchEvent(new Event('pointerleave'));
      await page.waitForChanges();
      expect(btn(page, '2026-03-08').getAttribute('data-range')).toBeNull();
    });

    it('previews to the keyboard focus while no pointer is over the grid', async () => {
      const page = await mount();
      btn(page, '2026-03-10').click();
      await page.waitForChanges();
      btn(page, '2026-03-10').dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
      );
      await page.waitForChanges();
      expect(btn(page, '2026-03-11').getAttribute('data-range')).toBe('end');
      expect(btn(page, '2026-03-11').getAttribute('data-preview')).toBe('true');
    });

    it('readonly draws the span but never changes it', async () => {
      const page = await mount('value="2026-03-10/2026-03-13" readonly');
      const range = vi.fn();
      page.root!.addEventListener('emptyTortillaCalendarChange', range);
      btn(page, '2026-03-20').click();
      await page.waitForChanges();
      expect(range).not.toHaveBeenCalled();
      expect(btn(page, '2026-03-10').getAttribute('data-range')).toBe('start');
    });

    it('puts aria-readonly on the grid, never on the role-less wrapper, and passes axe', async () => {
      const page = await mount('value="2026-03-10/2026-03-13" readonly');
      const wrapper = page.root!.querySelector('[data-empty-tortilla-component-name="calendar"]')!;
      expect(wrapper.hasAttribute('aria-readonly')).toBe(false);
      expect(page.root!.querySelector('[role="grid"]')!.getAttribute('aria-readonly')).toBe('true');
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
      // The month grid again (see "passes axe audit"): past 10 s under coverage on a busy machine.
    }, 30_000);

    it('passes axe with a span drawn', async () => {
      const page = await mount('value="2026-03-10/2026-03-13"');
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    }, 30_000);
  });

  describe('view selector (viewSelector)', () => {
    const mount = (attrs = '') =>
      newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar view-selector focused-date="2026-04-15" value="2026-04-10" ${attrs}></empty-tortilla-calendar>`,
      });
    const label = (page: any) =>
      page.root!.querySelector('[data-part="month-year"]') as HTMLButtonElement;
    const grid = (page: any) => page.root!.querySelector('[data-part="view-grid"]') as HTMLElement;
    const btns = (page: any) =>
      Array.from(page.root!.querySelectorAll('[data-part="view-button"]')) as HTMLButtonElement[];
    const key = (el: Element, k: string) =>
      el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

    it('is a span without the prop and a button with it', async () => {
      const plain = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-04-15"></empty-tortilla-calendar>`,
      });
      expect(plain.root!.querySelector('[data-part="month-year"]')!.tagName).toBe('SPAN');
      expect(plain.root!.querySelector('[data-part="view-grid"]')).toBeNull();
      const page = await mount();
      expect(label(page).tagName).toBe('BUTTON');
      expect(label(page).getAttribute('aria-label')).toBe('April 2026, choose month and year');
      expect(label(page).textContent).toBe('April 2026');
    });

    it('opens the months, then the years; a pick narrows back down to the days', async () => {
      const page = await mount();
      label(page).click();
      await page.waitForChanges();
      expect(grid(page).getAttribute('data-view')).toBe('months');
      expect(btns(page).length).toBe(12);
      expect(btns(page)[3].getAttribute('data-state')).toBe('selected');
      expect(btns(page)[3].getAttribute('data-current')).toBe('true');
      expect(btns(page)[3].textContent).toBe('April');
      // Another year: April is the month on view (current) but no longer the picked one.
      (page.root!.querySelector('[data-part="next-button"]') as HTMLButtonElement).click();
      await page.waitForChanges();
      expect(btns(page)[3].getAttribute('data-state')).toBe('default');
      expect(btns(page)[3].getAttribute('data-current')).toBe('true');
      (page.root!.querySelector('[data-part="previous-button"]') as HTMLButtonElement).click();
      await page.waitForChanges();
      expect(label(page).textContent).toBe('2026');
      expect(page.root!.querySelector('[data-part="grid"]')!.hasAttribute('hidden')).toBe(true);
      label(page).click();
      await page.waitForChanges();
      expect(grid(page).getAttribute('data-view')).toBe('years');
      expect(btns(page)[0].textContent).toBe('2016');
      expect(btns(page)[10].getAttribute('data-state')).toBe('selected');
      // The locale's own span of years (Intl `formatRange`, thin spaces around the dash).
      expect(label(page).textContent!.replace(/\s/g, ' ')).toBe('2016 – 2027');
      // Next pages twelve years.
      (page.root!.querySelector('[data-part="next-button"]') as HTMLButtonElement).click();
      await page.waitForChanges();
      expect(btns(page)[0].textContent).toBe('2028');
      btns(page)[1].click(); // 2029
      await page.waitForChanges();
      expect(grid(page).getAttribute('data-view')).toBe('months');
      expect(label(page).textContent).toBe('2029');
      btns(page)[5].click(); // June
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="view-grid"]')).toBeNull();
      expect(label(page).textContent).toBe('June 2029');
      // The same day of the month, now in June 2029, is the tabbable day.
      expect(
        page
          .root!.querySelector('[data-date="2029-06-15"] [data-part="day-button"]')!
          .getAttribute('tabindex'),
      ).toBe('0');
    });

    it('arrows rove the grid, Escape steps back a view, min/max disable months and years', async () => {
      const page = await mount('min-date="2026-03-10" max-date="2027-01-05"');
      label(page).click();
      await page.waitForChanges();
      expect(btns(page)[0].getAttribute('data-state')).toBe('disabled'); // January 2026
      expect(btns(page)[2].getAttribute('data-state')).toBe('default'); // March 2026
      key(grid(page), 'ArrowRight');
      await page.waitForChanges();
      expect(btns(page)[4].getAttribute('tabindex')).toBe('0');
      key(grid(page), 'ArrowDown');
      await page.waitForChanges();
      expect(btns(page)[7].getAttribute('tabindex')).toBe('0');
      label(page).click();
      await page.waitForChanges();
      expect(btns(page)[0].getAttribute('data-state')).toBe('disabled'); // 2016
      expect(btns(page)[11].getAttribute('data-state')).toBe('default'); // 2027
      key(grid(page), 'Escape');
      await page.waitForChanges();
      expect(grid(page).getAttribute('data-view')).toBe('months');
      key(grid(page), 'Escape');
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="view-grid"]')).toBeNull();
    });

    it('formats the years for the locale and passes axe in each view', async () => {
      const page = await mount('locale="ar-EG"');
      label(page).click();
      await page.waitForChanges();
      expect(label(page).textContent).toBe('٢٠٢٦');
      label(page).click();
      await page.waitForChanges();
      expect(btns(page)[0].textContent).toBe('٢٠١٦');
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('after a year change, Escape back to the days keeps the tabbable day the focused date', async () => {
      const page = await mount();
      label(page).click(); // months
      await page.waitForChanges();
      label(page).click(); // years
      await page.waitForChanges();
      btns(page)[11].click(); // 2027 -> its months
      await page.waitForChanges();
      key(grid(page), 'Escape'); // back to the days, without a month pick
      await page.waitForChanges();
      expect(label(page).textContent).toBe('April 2027');
      const tabbable = page.root!.querySelector('[data-part="day-button"][tabindex="0"]')!;
      // The same day of the month, in the month now shown — the date focus is sent to.
      expect(tabbable.closest('[data-part="day-cell"]')!.getAttribute('data-date')).toBe(
        '2027-04-15',
      );
    });

    it("the months view's Next year, then Escape, moves the focused date into the shown month", async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar view-selector focused-date="2024-02-29"></empty-tortilla-calendar>`,
      });
      label(page).click();
      await page.waitForChanges();
      (page.root!.querySelector('[data-part="next-button"]') as HTMLButtonElement).click();
      await page.waitForChanges();
      key(grid(page), 'Escape');
      await page.waitForChanges();
      expect(label(page).textContent).toBe('February 2025');
      // Clamped into the shorter month.
      expect(
        page
          .root!.querySelector('[data-date="2025-02-28"] [data-part="day-button"]')!
          .getAttribute('tabindex'),
      ).toBe('0');
    });

    it('the label button name contains its visible text in all three views', async () => {
      const page = await mount();
      const name = () => label(page).getAttribute('aria-label')!;
      expect(name()).toBe('April 2026, choose month and year');
      label(page).click();
      await page.waitForChanges();
      expect(name()).toBe('2026, choose year');
      label(page).click();
      await page.waitForChanges();
      expect(name().replace(/\s/g, ' ')).toBe('2016 – 2027, back to days');
    });

    it('a translated template places the visible text; a string without the token is used as written', async () => {
      const page = await mount(
        'choose-month-label="{label} : choisir le mois" choose-year-label="Choisir l\'année"',
      );
      expect(label(page).getAttribute('aria-label')).toBe('April 2026 : choisir le mois');
      label(page).click();
      await page.waitForChanges();
      expect(label(page).getAttribute('aria-label')).toBe("Choisir l'année");
    });

    it('prev/next update a live region in viewSelector mode', async () => {
      const page = await mount();
      const live = () => page.root!.querySelector('[aria-live="polite"]');
      expect(live()).not.toBeNull();
      (page.root!.querySelector('[data-part="next-button"]') as HTMLButtonElement).click();
      await page.waitForChanges();
      expect(live()!.textContent).toBe('May 2026');
      label(page).click();
      await page.waitForChanges();
      (page.root!.querySelector('[data-part="next-button"]') as HTMLButtonElement).click();
      await page.waitForChanges();
      expect(live()!.textContent).toBe('2027');
    });

    it("writes the day numbers in the locale's digits", async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-03-15" locale="ar-EG"></empty-tortilla-calendar>`,
      });
      const day = page.root!.querySelector('[data-date="2026-03-15"] [data-part="day-button"]')!;
      expect(day.textContent).toBe((15).toLocaleString('ar-EG'));
    });
  });

  describe('non-Gregorian locale defaults', () => {
    it('fa: every day button names the day it shows, under a Gregorian header', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-09-15" locale="fa"></empty-tortilla-calendar>`,
      });
      expect(page.root!.querySelector('[data-part="month-year"]')!.textContent).toContain('۲۰۲۶');
      const inMonth = Array.from(
        page.root!.querySelectorAll<HTMLElement>(
          '[data-part="day-button"]:not([data-outside-month])',
        ),
      );
      expect(inMonth.length).toBe(30);
      for (const btn of inMonth) {
        // "سه‌شنبه ۱ سپتامبر ۲۰۲۶": the weekday, then the visible number as a word of its own.
        const words = btn.getAttribute('aria-label')!.replace(/[،,]/g, ' ').split(/\s+/);
        expect(words).toContain(btn.textContent);
        expect(btn.getAttribute('aria-label')).toContain('سپتامبر');
      }
    });

    it('fa: the month names in the view selector are Gregorian', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar view-selector focused-date="2026-09-15" locale="fa"></empty-tortilla-calendar>`,
      });
      (page.root!.querySelector('[data-part="month-year"]') as HTMLButtonElement).click();
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('[data-part="view-button"]')[0].textContent).toBe(
        'ژانویه',
      );
    });
  });

  describe('Shift+PageUp/PageDown (year)', () => {
    const key = async (page: any, iso: string, k: string, shiftKey = false) => {
      const btn = page.root!.querySelector(`[data-date="${iso}"] [data-part="day-button"]`)!;
      btn.dispatchEvent(new KeyboardEvent('keydown', { key: k, shiftKey, bubbles: true }));
      await page.waitForChanges();
    };
    const tabbable = (root: HTMLElement) =>
      root
        .querySelector('[data-part="day-button"][tabindex="0"]')
        ?.closest('[data-date]')
        ?.getAttribute('data-date');

    it('moves a year with Shift and a month without', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-03-15"></empty-tortilla-calendar>`,
      });
      await key(page, '2026-03-15', 'PageDown', true);
      expect(tabbable(page.root!)).toBe('2027-03-15');
      await key(page, '2027-03-15', 'PageUp', true);
      expect(tabbable(page.root!)).toBe('2026-03-15');
      await key(page, '2026-03-15', 'PageUp');
      expect(tabbable(page.root!)).toBe('2026-02-15');
    });

    it('clamps 29 February to the 28th of the next year', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2028-02-29"></empty-tortilla-calendar>`,
      });
      await key(page, '2028-02-29', 'PageDown', true);
      expect(tabbable(page.root!)).toBe('2029-02-28');
    });
  });

  describe('modified keys', () => {
    const press = (el: Element, init: KeyboardEventInit) => {
      const ev = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
      el.dispatchEvent(ev);
      return ev.defaultPrevented;
    };
    const tabbable = (root: HTMLElement) =>
      root
        .querySelector('[data-part="day-button"][tabindex="0"]')
        ?.closest('[data-date]')
        ?.getAttribute('data-date');

    it('day grid: Alt/Ctrl/Meta combinations are the browser’s; Shift+PageDown still jumps a year', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-03-15"></empty-tortilla-calendar>`,
      });
      const day = () =>
        page.root!.querySelector(
          '[data-date="2026-03-15"] [data-part="day-button"]',
        ) as HTMLElement;
      for (const init of [
        { key: 'ArrowLeft', altKey: true },
        { key: 'ArrowRight', ctrlKey: true },
        { key: 'ArrowLeft', metaKey: true },
        { key: 'Home', ctrlKey: true },
        { key: 'Enter', ctrlKey: true },
      ]) {
        expect(press(day(), init)).toBe(false);
      }
      await page.waitForChanges();
      expect(tabbable(page.root!)).toBe('2026-03-15');
      expect((page.root as any).value).toBeFalsy();
      expect(press(day(), { key: 'PageDown', shiftKey: true })).toBe(true);
      await page.waitForChanges();
      expect(tabbable(page.root!)).toBe('2027-03-15');
    });

    it('month/year grid: Alt/Ctrl/Meta + arrows are the browser’s', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar view-selector focused-date="2026-04-15"></empty-tortilla-calendar>`,
      });
      (page.root!.querySelector('[data-part="month-year"]') as HTMLButtonElement).click();
      await page.waitForChanges();
      const grid = page.root!.querySelector('[data-part="view-grid"]') as HTMLElement;
      const active = () =>
        page.root!.querySelector('[data-part="view-button"][tabindex="0"]')?.textContent;
      const before = active();
      expect(press(grid, { key: 'ArrowRight', altKey: true })).toBe(false);
      expect(press(grid, { key: 'ArrowDown', metaKey: true })).toBe(false);
      expect(press(grid, { key: 'End', ctrlKey: true })).toBe(false);
      await page.waitForChanges();
      expect(active()).toBe(before);
    });
  });

  describe('isDateUnavailable', () => {
    const weekends = (iso: string) => {
      const [y, m, d] = iso.split('-').map(Number);
      const dow = new Date(y, m - 1, d).getDay();
      return dow === 0 || dow === 6;
    };

    it('rules out the days the predicate returns true for, without emitting', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-04-15"></empty-tortilla-calendar>`,
      });
      (page.root as any).isDateUnavailable = weekends;
      await page.waitForChanges();
      const sat = page.root!.querySelector('[data-date="2026-04-11"] [data-part="day-button"]')!;
      const tue = page.root!.querySelector('[data-date="2026-04-14"] [data-part="day-button"]')!;
      expect(sat.getAttribute('aria-disabled')).toBe('true');
      expect(sat.getAttribute('data-state')).toBe('disabled');
      expect(tue.hasAttribute('aria-disabled')).toBe(false);
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCalendarSelect', spy);
      (sat as HTMLElement).click();
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
      (tue as HTMLElement).click();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('treats a throwing predicate as ruling nothing out', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-04-15"></empty-tortilla-calendar>`,
      });
      (page.root as any).isDateUnavailable = () => {
        throw new Error('boom');
      };
      await page.waitForChanges();
      expect(
        page.root!.querySelectorAll('[data-part="day-button"][aria-disabled="true"]'),
      ).toHaveLength(0);
    });
  });

  describe('numberOfMonths', () => {
    const tabbable = (root: HTMLElement) =>
      root
        .querySelector('[data-part="day-button"][tabindex="0"]')
        ?.closest('[data-date]')
        ?.getAttribute('data-date');
    const months = (root: HTMLElement) =>
      Array.from(root.querySelectorAll('[data-part="month-panel"]')).map((m) =>
        m.getAttribute('data-month'),
      );
    const key = async (page: any, iso: string, k: string) => {
      const btn = page.root!.querySelector(`[data-date="${iso}"] [data-part="day-button"]`)!;
      btn.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
      await page.waitForChanges();
    };

    it('renders one captioned grid per month, each with only its own days', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-04-15" number-of-months="2"></empty-tortilla-calendar>`,
      });
      expect(months(page.root!)).toEqual(['2026-04', '2026-05']);
      const grids = page.root!.querySelectorAll('[data-part="grid"]');
      expect(grids).toHaveLength(2);
      const captions = page.root!.querySelectorAll('[data-part="month-caption"]');
      expect(captions).toHaveLength(2);
      expect(grids[1].getAttribute('aria-labelledby')).toBe(captions[1].id);
      expect(captions[1].textContent).toBe('May 2026');
      // 30 April days + 31 May days, each exactly once.
      expect(page.root!.querySelectorAll('[data-part="day-button"]')).toHaveLength(61);
      expect(
        page.root!.querySelectorAll('[data-date="2026-05-01"] [data-part="day-button"]'),
      ).toHaveLength(1);
      expect(page.root!.querySelectorAll('[data-part="day-button"][tabindex="0"]')).toHaveLength(1);
      // The span the locale's way (Intl `formatRange`), not two labels joined.
      expect(
        page.root!.querySelector('[data-part="month-year"]')!.textContent!.replace(/\s/g, ' '),
      ).toBe('April – May 2026');
    });

    it('a single month keeps the old shape: no captions, outside days still buttons', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-04-15"></empty-tortilla-calendar>`,
      });
      expect(page.root!.querySelector('[data-part="month-caption"]')).toBeNull();
      expect(page.root!.querySelectorAll('[data-part="day-button"]')).toHaveLength(42);
      expect(page.root!.querySelector('[data-part="grid"]')!.getAttribute('aria-label')).toBe(
        'April 2026',
      );
    });

    it("the grids sit in an application named by the months on show, so the keys are the grid's in every reader", async () => {
      // NVDA stays in browse mode on a button inside a grid cell: the arrows read letters.
      const one = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-04-15"></empty-tortilla-calendar>`,
      });
      const months = one.root!.querySelector('[data-part="months"]')!;
      expect(months.getAttribute('role')).toBe('application');
      expect(months.getAttribute('aria-label')).toBe('April 2026');
      expect(months.querySelector('[data-part="grid"]')).not.toBeNull();
      // The header's buttons are outside it: read and pressed as any button.
      expect(
        one.root!.querySelector('[data-part="header"]')!.closest('[role="application"]'),
      ).toBeNull();
      const two = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-04-15" number-of-months="2" locale="en-US"></empty-tortilla-calendar>`,
      });
      const label = two.root!.querySelector('[data-part="months"]')!.getAttribute('aria-label')!;
      expect(label).toContain('2026');
      expect(label).not.toBe('April 2026');
    });

    it('arrows walk into the next grid without paging, and page once past the last', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-04-30" number-of-months="2"></empty-tortilla-calendar>`,
      });
      await key(page, '2026-04-30', 'ArrowRight');
      expect(tabbable(page.root!)).toBe('2026-05-01');
      expect(months(page.root!)).toEqual(['2026-04', '2026-05']);
      await key(page, '2026-05-01', 'ArrowLeft');
      expect(months(page.root!)).toEqual(['2026-04', '2026-05']);
      // Into June: the view moves by one month, so May stays on show beside it.
      (page.root as any).focusedDate = '2026-05-31';
      await page.waitForChanges();
      await key(page, '2026-05-31', 'ArrowRight');
      expect(tabbable(page.root!)).toBe('2026-06-01');
      expect(months(page.root!)).toEqual(['2026-05', '2026-06']);
      // Back before the first: that month becomes the first.
      await key(page, '2026-06-01', 'PageUp');
      await key(page, '2026-05-01', 'PageUp');
      expect(tabbable(page.root!)).toBe('2026-04-01');
      expect(months(page.root!)).toEqual(['2026-04', '2026-05']);
    });

    it('prev/next page by the number of months shown', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-05-10" number-of-months="2"></empty-tortilla-calendar>`,
      });
      expect(months(page.root!)).toEqual(['2026-05', '2026-06']);
      (page.root!.querySelector('[data-part="next-button"]') as HTMLElement).click();
      await page.waitForChanges();
      expect(months(page.root!)).toEqual(['2026-07', '2026-08']);
      expect(tabbable(page.root!)).toBe('2026-07-10');
      (page.root!.querySelector('[data-part="previous-button"]') as HTMLElement).click();
      await page.waitForChanges();
      expect(months(page.root!)).toEqual(['2026-05', '2026-06']);
    });

    it('draws a range across the month boundary', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-04-15" number-of-months="2" range value="2026-04-28/2026-05-03"></empty-tortilla-calendar>`,
      });
      const cell = (iso: string) => page.root!.querySelector(`[data-date="${iso}"]`)!;
      expect(cell('2026-04-28').getAttribute('data-range')).toBe('start');
      expect(cell('2026-04-30').getAttribute('data-range')).toBe('middle');
      expect(cell('2026-05-01').getAttribute('data-range')).toBe('middle');
      expect(cell('2026-05-03').getAttribute('data-range')).toBe('end');
    });

    it('clicking a day in the second month keeps the view', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-04-15" number-of-months="2" range></empty-tortilla-calendar>`,
      });
      (
        page.root!.querySelector('[data-date="2026-05-12"] [data-part="day-button"]') as HTMLElement
      ).click();
      await page.waitForChanges();
      expect(months(page.root!)).toEqual(['2026-04', '2026-05']);
    });

    it('has no axe violations with two months', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-04-15" number-of-months="2"></empty-tortilla-calendar>`,
      });
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
      // Two month grids are some 600 nodes for axe to walk in mock-doc: about 7.5 s on an idle
      // machine, too close to the 10 s default under coverage (2026-11-22).
    }, 30_000);
  });

  describe('value model', () => {
    const mount = (attrs = '') =>
      newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<empty-tortilla-calendar focused-date="2026-04-15" ${attrs}></empty-tortilla-calendar>`,
      });
    const btn = (page: any, iso: string) =>
      page.root!.querySelector(`[data-date="${iso}"] [data-part="day-button"]`) as HTMLElement;

    it('a pick writes value and fires a cancelable Change; a prevented one restores it', async () => {
      const page = await mount('value="2026-04-10"');
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaCalendarChange', change);
      btn(page, '2026-04-20').click();
      await page.waitForChanges();
      expect(change.mock.calls[0][0].detail).toBe('2026-04-20');
      expect((page.root as any).value).toBe('2026-04-20');
      page.root!.addEventListener('emptyTortillaCalendarChange', (e) => e.preventDefault());
      btn(page, '2026-04-22').click();
      await page.waitForChanges();
      expect((page.root as any).value).toBe('2026-04-20');
      expect(btn(page, '2026-04-20').getAttribute('data-state')).toBe('selected');
    });

    it('defaultValue seeds the value; reset returns to it, firing once; restore fires nothing', async () => {
      const page = await mount('default-value="2026-04-10"');
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaCalendarChange', change);
      expect((page.root as any).value).toBe('2026-04-10');
      (page.root as any).value = '2026-04-25';
      await page.waitForChanges();
      expect(change).not.toHaveBeenCalled();
      page.rootInstance.formResetCallback();
      page.rootInstance.formResetCallback();
      await page.waitForChanges();
      expect((page.root as any).value).toBe('2026-04-10');
      expect(change).toHaveBeenCalledTimes(1);
      page.rootInstance.formStateRestoreCallback(JSON.stringify(['2026-04-03']));
      await page.waitForChanges();
      expect((page.root as any).value).toBe('2026-04-03');
      expect(change).toHaveBeenCalledTimes(1);
    });

    it('a composed calendar takes no part in forms: reset leaves it alone', async () => {
      const page = await mount('value="2026-04-10" data-composed="date-picker"');
      (page.root as any).value = '2026-04-25';
      await page.waitForChanges();
      page.rootInstance.formResetCallback();
      expect((page.root as any).value).toBe('2026-04-25');
    });

    it("a selected day's button says so; other days are named by the date alone", async () => {
      const page = await mount('value="2026-04-10" selected-day-label="{date} (choisi)"');
      expect(btn(page, '2026-04-10').getAttribute('aria-label')).toBe(
        'Friday, April 10, 2026 (choisi)',
      );
      expect(btn(page, '2026-04-11').getAttribute('aria-label')).toBe('Saturday, April 11, 2026');
    });

    it('a pick is announced; empty templates announce nothing', async () => {
      const page = await mount('locale="en-US"');
      const region = () =>
        Array.from(page.root!.querySelectorAll('[role="status"]')).pop()?.textContent;
      btn(page, '2026-04-20').click();
      await page.waitForChanges();
      expect(region()).toBe('Selected: Apr 20, 2026');
      const quiet = await mount('selected-announcement="" range-start-announcement=""');
      expect(quiet.root!.querySelector('[role="status"]')).toBeNull();
    });

    it('the first day of the week and the locale follow the page when unset', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCalendar],
        html: `<div lang="de-DE"><empty-tortilla-calendar focused-date="2026-04-15"></empty-tortilla-calendar></div>`,
      });
      // The header's spoken text is the whole weekday; the letter shown is hidden from readers.
      const spoken = (root: Element) =>
        root.querySelector('[data-part="weekday"] span:not([aria-hidden])')!.textContent;
      expect(spoken(page.body)).toBe('Montag');
      const us = await mount('locale="en-US"');
      expect(spoken(us.root!)).toBe('Sunday');
      const set = await mount('locale="en-US" first-day-of-week="1"');
      expect(spoken(set.root!)).toBe('Monday');
    });

    it('each weekday header reads the whole weekday: the shown letter is for the eye only', async () => {
      const page = await mount('locale="en-US"');
      const headers = Array.from(page.root!.querySelectorAll('[data-part="weekday"]'));
      expect(headers.map((th) => th.querySelector('[aria-hidden="true"]')!.textContent)).toEqual([
        'S',
        'M',
        'T',
        'W',
        'T',
        'F',
        'S',
      ]);
      // Content, not an attribute: Tuesday and Thursday are told apart by every reader.
      expect(headers.map((th) => th.querySelector('span:not([aria-hidden])')!.textContent)).toEqual(
        ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      );
      expect(
        headers.every((th) => !th.hasAttribute('aria-label') && !th.hasAttribute('abbr')),
      ).toBe(true);
    });

    it('a day button is named with its weekday, in the locale (Thursday, April 16, 2026)', async () => {
      const page = await mount('locale="en-US"');
      expect(btn(page, '2026-04-16').getAttribute('aria-label')).toBe('Thursday, April 16, 2026');
      const fr = await mount('locale="fr-FR"');
      expect(btn(fr, '2026-04-16').getAttribute('aria-label')).toBe('jeudi 16 avril 2026');
    });

    it('disabled-dates takes a comma list in HTML', async () => {
      const page = await mount('disabled-dates="2026-04-16, 2026-04-17"');
      expect(btn(page, '2026-04-16').getAttribute('aria-disabled')).toBe('true');
      expect(btn(page, '2026-04-17').getAttribute('aria-disabled')).toBe('true');
      expect(btn(page, '2026-04-18').hasAttribute('aria-disabled')).toBe(false);
    });

    it('a bad value is no value; nothing fires at load', async () => {
      const change = vi.fn();
      const page = await mount('value="2026-02-30"');
      page.root!.addEventListener('emptyTortillaCalendarChange', change);
      expect((page.root as any).value).toBeNull();
      expect(change).not.toHaveBeenCalled();
    });
  });
});
