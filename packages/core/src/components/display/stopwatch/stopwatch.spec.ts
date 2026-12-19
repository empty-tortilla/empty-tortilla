import { vi } from 'vitest';
import { newSpecPage, SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaStopwatch } from './stopwatch';

async function mount(attrs = ''): Promise<SpecPage> {
  return newSpecPage({
    components: [EmptyTortillaStopwatch],
    html: `<empty-tortilla-stopwatch ${attrs}></empty-tortilla-stopwatch>`,
  });
}

const outer = (page: SpecPage) =>
  page.root!.querySelector<HTMLElement>('[data-empty-tortilla-component-name="stopwatch"]')!;
const face = (page: SpecPage) => page.root!.querySelector<HTMLElement>('[data-part="display"]')!;
const units = (page: SpecPage) =>
  Array.from(page.root!.querySelectorAll('[data-part="unit"]')).map(
    (u) => `${u.getAttribute('data-unit')}=${u.textContent}`,
  );
const text = (page: SpecPage) =>
  Array.from(face(page).querySelectorAll('[data-part="unit"], [data-part="separator"]'))
    .map((n) => n.textContent)
    .join('');
const status = (page: SpecPage) => page.root!.querySelector('[data-part="status"]')!.textContent;

describe('empty-tortilla-stopwatch', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(performance, 'now').mockImplementation(() => Date.now());
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders a zeroed face at rest: minutes and seconds, idle, with a machine duration', async () => {
    const page = await mount('label="Lap"');
    expect(outer(page).getAttribute('data-state')).toBe('idle');
    expect(face(page).getAttribute('role')).toBe('timer');
    expect(face(page).getAttribute('aria-live')).toBe('off');
    expect(face(page).getAttribute('aria-label')).toBe('Lap');
    expect(face(page).getAttribute('datetime')).toBe('PT0S');
    expect(units(page)).toEqual(['minutes=00', 'seconds=00']);
    expect(text(page)).toBe('00:00');
  });

  it('counts up while running, ticks once a second, and pause holds it', async () => {
    const page = await mount('autostart');
    const tick = vi.fn();
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaStopwatchTick', tick);
    page.root!.addEventListener('emptyTortillaStopwatchChange', change);
    expect(outer(page).getAttribute('data-state')).toBe('running');
    vi.advanceTimersByTime(65_000);
    await page.waitForChanges();
    expect(text(page)).toBe('01:05');
    expect(face(page).getAttribute('datetime')).toBe('PT1M5S');
    expect(tick).toHaveBeenCalledTimes(65);
    expect(tick.mock.calls.at(-1)![0].detail).toEqual({ elapsed: 65_000 });
    await (page.root as any).pause();
    await page.waitForChanges();
    expect(outer(page).getAttribute('data-state')).toBe('paused');
    expect(change.mock.calls.at(-1)![0].detail).toBe(false);
    vi.advanceTimersByTime(5000);
    await page.waitForChanges();
    expect(text(page)).toBe('01:05');
    await (page.root as any).start();
    await page.waitForChanges();
    vi.advanceTimersByTime(2000);
    await page.waitForChanges();
    expect(text(page)).toBe('01:07');
  });

  it('shows hours when there are any or when asked, and tenths when asked', async () => {
    const page = await mount('autostart');
    vi.advanceTimersByTime(3_723_000);
    await page.waitForChanges();
    expect(text(page)).toBe('01:02:03');
    expect(face(page).getAttribute('datetime')).toBe('PT1H2M3S');
    const forced = await mount('show-hours');
    expect(text(forced)).toBe('00:00:00');
    const tenths = await mount('show-milliseconds autostart');
    vi.advanceTimersByTime(5500);
    await tenths.waitForChanges();
    expect(text(tenths)).toBe('00:05.5');
  });

  it('records laps with the split since the previous one, announces them, and reset forgets them', async () => {
    const page = await mount('autostart lap-template="Round {index} in {split}, total {time}"');
    const lap = vi.fn();
    page.root!.addEventListener('emptyTortillaStopwatchLap', lap);
    vi.advanceTimersByTime(10_000);
    await page.waitForChanges();
    const first = await (page.root as any).lap();
    expect(first).toEqual({ index: 1, elapsed: 10_000, split: 10_000 });
    vi.advanceTimersByTime(4000);
    await page.waitForChanges();
    const second = await (page.root as any).lap();
    expect(second).toEqual({ index: 2, elapsed: 14_000, split: 4000 });
    await page.waitForChanges();
    expect(status(page)).toBe('Round 2 in 00:04, total 00:14');
    expect(lap).toHaveBeenCalledTimes(2);
    expect(await (page.root as any).laps()).toEqual([first, second]);
    await (page.root as any).reset();
    await page.waitForChanges();
    expect(text(page)).toBe('00:00');
    expect(outer(page).getAttribute('data-state')).toBe('idle');
    expect((page.root as any).running).toBe(false);
    expect(await (page.root as any).laps()).toEqual([]);
  });

  it('announces the time every announceEvery seconds through the template', async () => {
    const page = await mount('announce-every="2" announce-template="{time} so far" autostart');
    vi.advanceTimersByTime(1000);
    await page.waitForChanges();
    expect(status(page)).toBe('');
    vi.advanceTimersByTime(1000);
    await page.waitForChanges();
    expect(status(page)).toBe('00:02 so far');
    vi.advanceTimersByTime(2000);
    await page.waitForChanges();
    expect(status(page)).toBe('00:04 so far');
    // A lap announced twice at the same split still changes the region's text.
    await page.rootInstance.lap();
    await page.waitForChanges();
    const first = status(page);
    await page.rootInstance.lap();
    await page.waitForChanges();
    expect(status(page)).not.toBe(first);
  });

  it('a tick that lands late announces on arrival instead of skipping the announcement it stepped over', async () => {
    const page = await mount('announce-every="2" announce-template="{time} so far" autostart');
    vi.advanceTimersByTime(1000);
    await page.waitForChanges();
    expect(status(page)).toBe('');
    // A throttled tab: a second goes by with no tick, so the next one finds second 3, not 2.
    vi.setSystemTime(Date.now() + 1000);
    vi.advanceTimersByTime(1000);
    await page.waitForChanges();
    expect(status(page)).toBe('00:03 so far');
    // …and the cadence carries on from the multiples, not from the late announcement.
    vi.advanceTimersByTime(1000);
    await page.waitForChanges();
    expect(status(page)).toBe('00:04 so far');
  });

  it('re-aligns its tick after a resume: the face changes when the elapsed time reaches a second', async () => {
    const page = await mount('autostart');
    vi.advanceTimersByTime(900);
    await (page.root as any).pause();
    await (page.root as any).start();
    await page.waitForChanges();
    expect(text(page)).toBe('00:00');
    vi.advanceTimersByTime(99);
    await page.waitForChanges();
    expect(text(page)).toBe('00:00');
    vi.advanceTimersByTime(1);
    await page.waitForChanges();
    // 1 s of run time: on the face now, not a second after the resume.
    expect(text(page)).toBe('00:01');
  });

  it('fires no change at load for autostart', async () => {
    const change = vi.fn();
    const page = await newSpecPage({ components: [EmptyTortillaStopwatch], html: '<div></div>' });
    page.doc.addEventListener('emptyTortillaStopwatchChange', change);
    page.body.innerHTML = '<empty-tortilla-stopwatch autostart></empty-tortilla-stopwatch>';
    await page.waitForChanges();
    expect((page.body.querySelector('empty-tortilla-stopwatch') as any).running).toBe(true);
    expect(change).not.toHaveBeenCalled();
  });

  it('puts the locale’s decimal separator before tenths, the page’s when locale is unset', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaStopwatch],
      html: '<div lang="de"><empty-tortilla-stopwatch show-milliseconds></empty-tortilla-stopwatch></div>',
    });
    const el = page.body.querySelector('empty-tortilla-stopwatch')!;
    expect(el.querySelectorAll('[data-part="separator"]')[1].textContent).toBe(',');
  });

  it('applies class props', async () => {
    const page = await mount(
      'outer-class="o" display-class="d" unit-class="u" separator-class="s"',
    );
    expect(outer(page).classList.contains('o')).toBe(true);
    expect(face(page).classList.contains('d')).toBe(true);
    expect(page.root!.querySelector('[data-part="unit"]')!.classList.contains('u')).toBe(true);
    expect(page.root!.querySelector('[data-part="separator"]')!.classList.contains('s')).toBe(true);
  });

  it('passes axe', async () => {
    vi.useRealTimers();
    const page = await mount('label="Lap"');
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });

  const norm = (t: string | null | undefined) => (t ?? '').replace(/\s/g, ' ');
  it('shows the face in the locale digits', async () => {
    const page = await mount('locale="ar-EG" autostart');
    vi.advanceTimersByTime(90_000);
    await page.waitForChanges();
    expect(norm(text(page))).toBe('٠١:٣٠');
  });
});
