import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Display/Timer',
  component: 'empty-tortilla-timer',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    faceLive: 'off',
    mode: 'countdown',
    duration: 90_000,
    autostart: false,
    announceOverdueOnStart: true,
    showHours: false,
    showMilliseconds: false,
    announceEvery: 0,
    completeLabel: 'Time is up',
    announceTemplate: '{time} remaining',
    label: 'Break',
    unitDisplay: 'long',
    maxUnits: 2,
    onEmptyTortillaTimerTick: fn(),
    onEmptyTortillaTimerComplete: fn(),
    onEmptyTortillaTimerChange: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    faceLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    locale: { control: 'text' },
    mode: { control: 'inline-radio', options: ['countdown', 'relative'] },
    duration: { control: { type: 'number', min: 1000, step: 1000 } },
    datetime: { control: 'text' },
    labels: { control: 'object' },
    unitDisplay: { control: 'inline-radio', options: ['long', 'short', 'narrow'] },
    maxUnits: { control: { type: 'number', min: 1, max: 4 } },
    running: { control: 'boolean' },
    autostart: { control: 'boolean' },
    announceOverdueOnStart: { control: 'boolean' },
    showHours: { control: 'boolean' },
    showMilliseconds: { control: 'boolean' },
    announceEvery: { control: { type: 'number', min: 0 } },
    completeLabel: { control: 'text' },
    announceTemplate: { control: 'text' },
    label: { control: 'text' },
    outerClass: { control: 'text' },
    displayClass: { control: 'text' },
    unitClass: { control: 'text' },
    separatorClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Every prop bound through args so any story's Controls panel works.
 * `announceOverdueOnStart` defaults to true, so it is bound as a property (an attribute
 * binding could not turn it off), and before `datetime`: a new deadline that has already passed
 * is announced or not by the value set in the same render. `running` is mutable (the component sets it to false at the end), so it is bound bare. The
 * buttons call the component's methods: Start (`start()`), Pause (`pause()`, keeps the elapsed
 * time) and, on a countdown, Reset (`reset()`: stops and shows the full `duration` again). A
 * relative-time timer gets no Reset: it counts to a fixed `datetime`, so there is no start to go
 * back to, and `reset()` there only stops the clock, which Pause already does.
 */
const renderTimer = (args: Record<string, any>, cls = '', controls = true) => html`
  <div data-timer-demo class=${cls || nothing}>
    <empty-tortilla-timer
      .live=${args.live ?? 'polite'}
      .faceLive=${args.faceLive ?? 'off'}
      .mode=${args.mode ?? 'countdown'}
      .duration=${args.duration ?? 90_000}
      .announceOverdueOnStart=${args.announceOverdueOnStart ?? true}
      .datetime=${resolveDatetime(args.datetime)}
      .labels=${args.labels}
      .unitDisplay=${args.unitDisplay ?? 'long'}
      .maxUnits=${args.maxUnits ?? 2}
      .running=${args.running}
      .autostart=${Boolean(args.autostart)}
      .showHours=${Boolean(args.showHours)}
      .showMilliseconds=${Boolean(args.showMilliseconds)}
      .announceEvery=${args.announceEvery ?? 0}
      .completeLabel=${args.completeLabel ?? 'Time is up'}
      .announceTemplate=${args.announceTemplate ?? '{time} remaining'}
      .label=${args.label ?? 'Break'}
      .outerClass=${args.outerClass}
      .locale=${args.locale}
      .displayClass=${args.displayClass}
      .unitClass=${args.unitClass}
      .separatorClass=${args.separatorClass}
      @emptyTortillaTimerTick=${args.onEmptyTortillaTimerTick}
      @emptyTortillaTimerComplete=${args.onEmptyTortillaTimerComplete}
      @emptyTortillaTimerChange=${args.onEmptyTortillaTimerChange}
    ></empty-tortilla-timer>
    ${controls ? renderControls(args.mode !== 'relative') : ''}
  </div>
`;

const renderControls = (withReset: boolean) => html`
  <div data-controls role="group" aria-label="Timer controls">
    <button
      type="button"
      data-primary
      data-action="start"
      @click=${(e: Event) => timerOf(e).start()}
    >
      <empty-tortilla-icon icon="lucide:play" size="14" aria-hidden="true"></empty-tortilla-icon>
      Start
    </button>
    <button type="button" data-action="pause" @click=${(e: Event) => timerOf(e).pause()}>
      <empty-tortilla-icon icon="lucide:pause" size="14" aria-hidden="true"></empty-tortilla-icon>
      Pause
    </button>
    ${withReset
      ? html`<button type="button" data-action="reset" @click=${(e: Event) => timerOf(e).reset()}>
          <empty-tortilla-icon
            icon="lucide:rotate-ccw"
            size="14"
            aria-hidden="true"
          ></empty-tortilla-icon>
          Reset
        </button>`
      : ''}
  </div>
`;

const timerOf = (e: Event) =>
  (e.currentTarget as HTMLElement)
    .closest('[data-timer-demo]')!
    .querySelector<any>('empty-tortilla-timer');

const play = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const outer = canvasElement.querySelector<HTMLElement>(
    '[data-empty-tortilla-component-name="timer"]',
  )!;
  expect(canvas.getByRole('timer')).toBeInTheDocument();
  await userEvent.click(canvas.getByRole('button', { name: 'Start' }));
  await waitFor(() => expect(outer).toHaveAttribute('data-state', 'running'));
  expect(args.onEmptyTortillaTimerChange).toHaveBeenCalled();
  await userEvent.click(canvas.getByRole('button', { name: 'Pause' }));
  await waitFor(() => expect(['paused', 'idle']).toContain(outer.getAttribute('data-state')));
  await userEvent.click(canvas.getByRole('button', { name: 'Reset' }));
  await waitFor(() => expect(outer).toHaveAttribute('data-state', 'idle'));
};

/**
 * Bare by design: a 90-second countdown and three plain buttons, with no styles. Start, Pause
 * and Reset call the timer's methods.
 */
export const Default: Story = {
  render: (args) => renderTimer(args),
  play: inTestRunner(play),
};

/**
 * Mirrors the component's visually-hidden live region into a visible list, so what a screen
 * reader hears can be seen: story-only, a `MutationObserver` on the `status` part.
 */
const renderAnnouncementLog = (
  emptyHint = 'Nothing yet — the first announcement lands at the first multiple of announceEvery.',
) => html`
  <div class="announcements" aria-hidden="true">
    <p class="announcements-title">Announced (mirrors the live region)</p>
    <ol class="announcements-list" data-empty-hint=${emptyHint}></ol>
  </div>
`;
// Watches the timer itself, not its status part: the part is not there until the component has
// loaded, and an announcement made at the start (a deadline already passed) lands right then.
// One observer per demo, however often the story re-renders.
const mirrored = new WeakSet<HTMLElement>();
const mirrorAnnouncements = (root: HTMLElement) => {
  const timer = root.querySelector('empty-tortilla-timer');
  const list = root.querySelector('.announcements-list');
  if (!timer || !list || mirrored.has(root)) return;
  mirrored.add(root);
  let last = '';
  const read = () => {
    const raw = timer.querySelector('[data-part="status"]')?.textContent ?? '';
    if (raw === last) return;
    last = raw;
    const text = raw.replace(/\u200B/g, '');
    if (!text) return;
    const li = document.createElement('li');
    li.textContent = `${new Date().toLocaleTimeString()} — ${text}`;
    list.prepend(li);
  };
  new MutationObserver(read).observe(timer, {
    childList: true,
    characterData: true,
    subtree: true,
  });
  read();
};
const ANNOUNCE_LOG_CSS = html`<style>
  .announcements {
    margin-top: 12px;
    max-width: 24rem;
    font-family: ui-sans-serif, system-ui, sans-serif;
    font-size: 13px;
    color: var(--demo-fg-muted);
  }
  .announcements-title {
    margin: 0 0 4px;
    font-weight: 600;
    color: var(--demo-fg);
  }
  .announcements-list {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 2px;
  }
  .announcements-list li {
    padding: 4px 8px;
    border-radius: var(--demo-radius);
    background: var(--demo-muted);
    font-variant-numeric: tabular-nums;
  }
  .announcements-list:empty::before {
    content: attr(data-empty-hint);
    color: var(--demo-fg-subtle);
  }
</style>`;

/**
 * `role="timer"` is `aria-live="off"`, so the face itself is never read out; a visually-hidden
 * `role="status"` region announces "{time} remaining" every `announceEvery` seconds and
 * `completeLabel` at zero. The list under the timer mirrors that region (story-only) so the
 * announcements can be seen: here every 5 seconds over a 15-second countdown.
 */
export const Announcing: Story = {
  args: { duration: 15_000, announceEvery: 5, autostart: true },
  render: (args) => html`
    ${ANNOUNCE_LOG_CSS}
    <div
      class="announcing-demo"
      ${ref((el) => el && requestAnimationFrame(() => mirrorAnnouncements(el as HTMLElement)))}
    >
      ${renderTimer(args)}${renderAnnouncementLog()}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const outer = canvasElement.querySelector<HTMLElement>(
      '[data-empty-tortilla-component-name="timer"]',
    )!;
    await waitFor(() => expect(outer).toHaveAttribute('data-state', 'running'));
    // The region is polite, atomic and empty until the first multiple of announceEvery.
    const status = canvasElement.querySelector('[data-part="status"]')!;
    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(status).toHaveAttribute('aria-atomic', 'true');
    await waitFor(() => expect(status.textContent).toMatch(/^00:10 remaining/), {
      timeout: 7000,
    });
    await waitFor(() =>
      expect(canvasElement.querySelectorAll('.announcements-list li')).toHaveLength(1),
    );
  }),
};

/** A deadline ahead: "1 minute, 20 seconds left" ticks by the second, "35 days left" by the hour. */
const inMs = (ms: number) => new Date(Date.now() + ms).toISOString();

// The relative stories seed `datetime` (Controls needs a value) with this placeholder, fixed
// when the file loads. Rendering swaps it for a deadline 80 seconds from the render itself, so
// a story opened late in a session does not start out overdue; any other value typed into
// Controls is used as given.
const SEEDED_DEADLINE = inMs(80_000);
// The same for the Already overdue story: a deadline 2 minutes and 5 seconds before the render.
const SEEDED_OVERDUE = inMs(-125_000);
const resolveDatetime = (datetime?: string) => {
  if (datetime === SEEDED_DEADLINE) return inMs(80_000);
  if (datetime === SEEDED_OVERDUE) return inMs(-125_000);
  return datetime;
};
const relativePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const [display] = canvas.getAllByRole('timer');
  // English by default; the Custom labels story renders "encore …" / "… de retard".
  await waitFor(() =>
    expect(display.textContent).toMatch(/left$|overdue$|^encore |retard$|rest\.$/),
  );
  expect(display).toHaveAttribute('datetime', expect.stringMatching(/^P/));
  expect(display).toHaveAttribute('data-direction', expect.stringMatching(/left|overdue/));
  expect(display.querySelector('[data-part="unit"]')).not.toBeNull();
  // No Reset on a relative timer (nothing to go back to); Pause freezes the face as it is.
  expect(canvas.queryByRole('button', { name: 'Reset' })).toBeNull();
  await userEvent.click(canvas.getByRole('button', { name: 'Pause' }));
  await waitFor(() => expect(display.textContent).toMatch(/left$|^encore |rest\.$/));
  // Every sample renders both a "left" and an "overdue" face.
  const faces = canvas.getAllByRole('timer');
  await waitFor(() => {
    expect(faces.some((t) => /overdue$|retard$/.test(t.textContent ?? ''))).toBe(true);
    expect(
      faces.filter((t) => /left$|encore|rest\.$/.test(t.textContent ?? '')).length,
    ).toBeGreaterThan(1);
  });
};

/**
 * Sample deadlines, computed when the story renders (not when it loads). The list turns
 * `announceOverdueOnStart` off: its deadlines load together, and the one already late
 * should not open the page with an announcement (nor repeat it when a control re-renders the
 * story and moves every deadline).
 */
const SAMPLE_DEADLINES: Array<[string, number]> = [
  ['Offer expires', 30_000],
  ['Meeting starts', 80_000],
  ['Build finishes', 2 * 3_600_000 + 15 * 60_000],
  ['Trial ends', 35 * 86_400_000],
  ['Invoice was due', -3 * 3_600_000 - 20 * 60_000],
];
const renderSamples = (args: Record<string, any>, cls: string) => {
  const now = Date.now();
  return html`
    <ul class="samples">
      ${SAMPLE_DEADLINES.map(
        ([label, offset]) => html`
          <li>
            <span class="sample-label">${label}</span>
            ${renderTimer(
              {
                ...args,
                label,
                datetime: new Date(now + offset).toISOString(),
                autostart: true,
                announceOverdueOnStart: false,
                announceEvery: 0,
              },
              cls,
              false,
            )}
          </li>
        `,
      )}
    </ul>
  `;
};

/**
 * `mode="relative"` counts down to `datetime` in words: the two largest non-zero units — "1
 * minute, 20 seconds left", "35 days left" (days at most; `maxUnits` trims to one) — in the
 * locale's unit words and list joiner, inside the `left` template; at the deadline it completes
 * once and turns to "… overdue", still counting while running — and from then on the periodic
 * announcement reads the face ("2 minutes overdue"), not `announceTemplate`. The tick lands exactly when the
 * smallest shown unit changes. Start and Pause keep their meaning (Pause freezes the face);
 * there is no Reset, since a countdown to a fixed moment has no start to go back to.
 *
 * The meeting starts 80 seconds after the story renders (change any control to restart it, or
 * type an ISO date-time into `datetime` to pin your own). The list below shows sample deadlines
 * in both directions, also computed when the story renders.
 */
export const RelativeTime: Story = {
  name: 'Relative time',
  args: {
    mode: 'relative',
    datetime: SEEDED_DEADLINE,
    label: 'Meeting starts',
    autostart: true,
    announceEvery: 10,
    announceTemplate: '{time} to go',
    completeLabel: 'Meeting started',
  },
  render: (args) => html`${renderTimer(args)}${renderSamples(args, '')}`,
  play: inTestRunner(relativePlay),
};

/**
 * `labels` replaces the words per locale, the same object `empty-tortilla-relative-time` takes.
 * French gets its own "encore {time}" / "{time} de retard" templates and unit words at every
 * length — `long` "1 minute et 20 secondes", `short` "1 mn et 20 s", `narrow` "1mn20s" — chosen
 * by `unitDisplay` (a flat words object is the `long` form only); an entry may also give a
 * template per length. A length the entry does not name falls to `Intl`'s own words for that
 * length, and a locale without an entry keeps `Intl` throughout with the English template — the
 * English rows below use the same object and get nothing from it but `Intl`.
 */
export const RelativeTimeLabels: Story = {
  name: 'Relative time — Custom labels',
  args: {
    mode: 'relative',
    datetime: SEEDED_DEADLINE,
    label: 'Réunion',
    autostart: true,
    locale: 'fr',
    labels: {
      fr: {
        left: { long: 'encore {time}', short: 'encore {time}', narrow: '{time} rest.' },
        overdue: '{time} de retard',
        units: {
          day: {
            long: { one: 'jour', other: 'jours' },
            short: { one: 'j', other: 'j' },
            narrow: { one: '{count}j', other: '{count}j' },
          },
          hour: {
            long: { one: 'heure', other: 'heures' },
            short: { one: 'h', other: 'h' },
            narrow: { one: '{count}h', other: '{count}h' },
          },
          minute: {
            long: { one: 'minute', other: 'minutes' },
            short: { one: 'mn', other: 'mn' },
            narrow: { one: '{count}mn', other: '{count}mn' },
          },
          second: {
            long: { one: 'seconde', other: 'secondes' },
            short: { one: 's', other: 's' },
            narrow: { one: '{count}s', other: '{count}s' },
          },
        },
      },
    },
  },
  render: (args) => html`
    ${renderTimer(args)}
    <p class="sample-label">French, long — the words the entry names:</p>
    ${renderSamples(args, '')}
    <p class="sample-label">French, short:</p>
    ${renderSamples({ ...args, unitDisplay: 'short' }, '')}
    <p class="sample-label">French, narrow, one unit at most:</p>
    ${renderSamples({ ...args, unitDisplay: 'narrow', maxUnits: 1 }, '')}
    <p class="sample-label">English, short — no entry, so Intl's own words and template:</p>
    ${renderSamples({ ...args, locale: 'en', unitDisplay: 'short' }, '')}
  `,
  play: inTestRunner(async (ctx) => {
    await relativePlay(ctx);
    const faces = within(ctx.canvasElement).getAllByRole('timer');
    await waitFor(() => {
      const texts = faces.map((t) => t.textContent ?? '');
      expect(texts.some((t) => /^encore .* (mn|s)$/.test(t))).toBe(true);
      expect(texts.some((t) => /\d+(mn|s|h|j) rest\.$/.test(t))).toBe(true);
      expect(texts.some((t) => /(sec|min|hr|days?) left$/.test(t))).toBe(true);
    });
  }),
};

/**
 * A deadline that has already passed when the clock starts. By default the timer says so once:
 * the live region announces the overdue face ("2 minutes, 5 seconds overdue") and
 * `emptyTortillaTimerComplete` fires once, the same whether the clock was started by
 * `autostart`, `running` or `start()`. With `announceOverdueOnStart` off it shows
 * the same face and does neither: use that for deadlines that load already late, a list of due
 * dates, so the page does not open with a burst of announcements.
 *
 * The first timer follows the control; the second has it off, for comparison. Both were due 2
 * minutes and 5 seconds before the story rendered, and the lists mirror their live regions
 * (story-only). Pause and Start again: a deadline is dealt with once, so nothing more is
 * announced. Changing a control re-renders the story with a new deadline, which starts over.
 */
export const RelativeTimeAlreadyOverdue: Story = {
  name: 'Relative time — Already overdue',
  args: {
    mode: 'relative',
    datetime: SEEDED_OVERDUE,
    label: 'Invoice due',
    autostart: true,
    announceOverdueOnStart: true,
  },
  render: (args) => {
    const mirror = () =>
      ref((el) => el && requestAnimationFrame(() => mirrorAnnouncements(el as HTMLElement)));
    const hint = 'Nothing announced.';
    return html`
      ${ANNOUNCE_LOG_CSS}
      <style>
        .overdue-demo {
          margin-bottom: 24px;
        }
      </style>
      <div class="overdue-demo" data-overdue-demo="control" ${mirror()}>
        <p class="sample-label">announceOverdueOnStart as the control sets it:</p>
        ${renderTimer(args)}${renderAnnouncementLog(hint)}
      </div>
      <div class="overdue-demo" data-overdue-demo="off" ${mirror()}>
        <p class="sample-label">announceOverdueOnStart off:</p>
        ${renderTimer({ ...args, announceOverdueOnStart: false })} ${renderAnnouncementLog(hint)}
      </div>
    `;
  },
  play: inTestRunner(async ({ args, canvasElement }) => {
    const demo = (name: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-overdue-demo="${name}"]`)!;
    const status = (name: string) => demo(name).querySelector('[data-part="status"]');
    const said = (name: string) => demo(name).querySelectorAll('.announcements-list li');
    // Both started past their deadline and show the overdue face…
    for (const name of ['control', 'off']) {
      await waitFor(() =>
        expect(within(demo(name)).getByRole('timer')).toHaveAttribute('data-direction', 'overdue'),
      );
    }
    // …the first says so, once, and fires Complete once; the second does neither.
    await waitFor(() => expect(status('control')?.textContent).toMatch(/^2 minutes, .* overdue$/));
    await waitFor(() => expect(said('control')).toHaveLength(1));
    expect(status('off')?.textContent).toBe('');
    expect(said('off')).toHaveLength(0);
    expect(args.onEmptyTortillaTimerComplete).toHaveBeenCalledTimes(1);
    // A pause and a resume repeat nothing.
    const outer = demo('control').querySelector<HTMLElement>(
      '[data-empty-tortilla-component-name="timer"]',
    )!;
    const timer = demo('control').querySelector<HTMLElement>('empty-tortilla-timer')!;
    await userEvent.click(within(demo('control')).getByRole('button', { name: 'Pause' }));
    await waitFor(() => expect(timer).not.toHaveAttribute('running'));
    await userEvent.click(within(demo('control')).getByRole('button', { name: 'Start' }));
    await waitFor(() => expect(timer).toHaveAttribute('running'));
    expect(outer).toHaveAttribute('data-state', 'complete');
    expect(args.onEmptyTortillaTimerComplete).toHaveBeenCalledTimes(1);
    expect(said('control')).toHaveLength(1);
  }),
};

/**
 * The classes both Tailwind stories put on the wrapper to dress the story's own button row
 * (Start / Pause, and Reset on a countdown): the secondary button, on every one of them (the
 * Styled story then turns Start into the primary).
 */
const TW_CONTROLS =
  '[&_[data-controls]]:flex [&_[data-controls]]:flex-wrap [&_[data-controls]]:gap-2 ' +
  '[&_[data-controls]_button]:inline-flex [&_[data-controls]_button]:cursor-pointer [&_[data-controls]_button]:items-center [&_[data-controls]_button]:gap-1.5 [&_[data-controls]_button]:rounded-md [&_[data-controls]_button]:border [&_[data-controls]_button]:border-line-strong [&_[data-controls]_button]:bg-surface [&_[data-controls]_button]:h-9 [&_[data-controls]_button]:px-3 [&_[data-controls]_button]:text-sm [&_[data-controls]_button]:font-medium [&_[data-controls]_button]:text-fg [&_[data-controls]_button:hover]:bg-muted [&_[data-controls]_button:focus-visible]:outline-2 [&_[data-controls]_button:focus-visible]:outline-offset-2 [&_[data-controls]_button:focus-visible]:outline-ring';

export const TailwindRelativeTime: Story = {
  name: 'Tailwind — Relative time',
  parameters: { tailwind: true },
  args: {
    mode: 'relative',
    datetime: SEEDED_DEADLINE,
    label: 'Meeting starts',
    autostart: true,
    announceEvery: 10,
    announceTemplate: '{time} to go',
    completeLabel: 'Meeting started',
    outerClass:
      'inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-fg-muted shadow-sm data-[state=running]:border-success data-[state=paused]:border-warning data-[state=complete]:border-danger data-[state=complete]:bg-danger-soft',
    displayClass:
      'data-[direction=overdue]:text-danger-fg [&_[data-part=unit]]:font-semibold [&_[data-part=unit]]:text-fg [&_[data-part=unit]]:tabular-nums data-[direction=overdue]:[&_[data-part=unit]]:text-danger-fg',
  },
  render: (args) => html`
    <div class="grid gap-6">
      ${renderTimer(args, `[&_[data-controls]]:mt-2 ${TW_CONTROLS}`)}
      <div
        class="[&_.samples]:m-0 [&_.samples]:grid [&_.samples]:max-w-md [&_.samples]:list-none [&_.samples]:gap-2 [&_.samples]:p-0 [&_.samples>li]:flex [&_.samples>li]:flex-wrap [&_.samples>li]:items-center [&_.samples>li]:justify-between [&_.samples>li]:gap-x-4 [&_.samples>li]:gap-y-1 [&_.samples>li]:border-b [&_.samples>li]:border-line [&_.samples>li]:pb-2 [&_.sample-label]:text-sm [&_.sample-label]:text-fg"
      >
        ${renderSamples(args, '')}
      </div>
    </div>
  `,
  play: inTestRunner(relativePlay),
};

export const CSSRelativeTime: Story = {
  name: 'CSS — Relative time',
  parameters: { tailwind: false },
  args: {
    mode: 'relative',
    datetime: SEEDED_DEADLINE,
    label: 'Meeting starts',
    autostart: true,
    announceEvery: 10,
    announceTemplate: '{time} to go',
    completeLabel: 'Meeting started',
  },
  render: (args) => html`
    <style>
      .css-relative-demo {
        display: grid;
        gap: 24px;
      }
      .css-relative-demo [data-empty-tortilla-component-name='timer'] {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 6px 12px;
        border: 1px solid var(--demo-line);
        border-radius: 9999px;
        background: var(--demo-surface);
        color: var(--demo-fg-muted);
        font-size: 14px;
        line-height: 20px;
        box-shadow: var(--demo-shadow-sm);
      }
      .css-relative-demo [data-empty-tortilla-component-name='timer'][data-state='running'] {
        border-color: var(--demo-success);
      }
      .css-relative-demo [data-empty-tortilla-component-name='timer'][data-state='paused'] {
        border-color: var(--demo-warning);
      }
      .css-relative-demo [data-empty-tortilla-component-name='timer'][data-state='complete'] {
        border-color: var(--demo-danger);
        background: var(--demo-danger-soft);
      }
      .css-relative-demo [data-part='display'] [data-part='unit'] {
        font-weight: 600;
        color: var(--demo-fg);
        font-variant-numeric: tabular-nums;
      }
      .css-relative-demo [data-part='display'][data-direction='overdue'],
      .css-relative-demo [data-part='display'][data-direction='overdue'] [data-part='unit'] {
        color: var(--demo-danger-fg);
      }
      .css-relative-demo [data-controls] {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 8px;
      }
      /* No preflight here: the buttons get their whole look from these rules. */
      .css-relative-demo [data-controls] button {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        box-sizing: border-box;
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        cursor: pointer;
      }
      /* An icon is a block in the button's flex row, so it centres on the label. */
      .css-relative-demo [data-controls] [data-empty-tortilla-component-name='icon'] {
        display: block;
      }
      .css-relative-demo [data-controls] button:hover {
        background: var(--demo-muted);
      }
      .css-relative-demo [data-controls] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-relative-demo .samples {
        display: grid;
        gap: 8px;
        max-width: 28rem;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .css-relative-demo .samples > li {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 4px 16px;
        padding-bottom: 8px;
        border-bottom: 1px solid var(--demo-line);
      }
      .css-relative-demo .sample-label {
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
    </style>
    <div class="css-relative-demo">${renderTimer(args)}${renderSamples(args, '')}</div>
  `,
  play: inTestRunner(relativePlay),
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    duration: 25 * 60_000,
    label: 'Focus session',
    outerClass:
      'inline-grid gap-4 rounded-lg border border-line bg-surface p-6 text-fg shadow-sm data-[state=running]:border-accent data-[state=running]:ring-1 data-[state=running]:ring-accent data-[state=complete]:border-success data-[state=complete]:bg-success-soft',
    displayClass:
      'flex items-baseline font-mono text-6xl font-semibold tabular-nums tracking-tight',
    unitClass: 'data-[unit=milliseconds]:text-3xl data-[unit=milliseconds]:text-fg-subtle',
    separatorClass: 'mx-1 text-fg-subtle',
  },
  render: (args) =>
    renderTimer(
      args,
      // The buttons under the card: a primary Start, secondary Pause and Reset, one focus
      // outline, icons on the label line.
      `[&_[data-controls]]:mt-3 ${TW_CONTROLS} ` +
        '[&_[data-controls]_button]:motion-safe:transition-[background-color] ' +
        '[&_[data-controls]_[data-primary]]:border-transparent [&_[data-controls]_[data-primary]]:bg-accent [&_[data-controls]_[data-primary]]:text-on-accent [&_[data-controls]_[data-primary]:hover]:bg-accent-hover',
    ),
  play: inTestRunner(play),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { duration: 25 * 60_000, label: 'Focus session' },
  render: (args) => html`
    <style>
      [data-timer-demo].css [data-empty-tortilla-component-name='timer'] {
        display: inline-grid;
        gap: 16px;
        padding: 24px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow-sm);
      }
      [data-timer-demo].css [data-empty-tortilla-component-name='timer'][data-state='running'] {
        border-color: var(--demo-accent);
        box-shadow:
          0 0 0 1px var(--demo-accent),
          var(--demo-shadow-sm);
      }
      [data-timer-demo].css [data-empty-tortilla-component-name='timer'][data-state='complete'] {
        border-color: var(--demo-success);
        background: var(--demo-success-soft);
      }
      [data-timer-demo].css [data-part='display'] {
        display: flex;
        align-items: baseline;
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 60px;
        line-height: 1;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        letter-spacing: -0.025em;
      }
      [data-timer-demo].css [data-part='unit'][data-unit='milliseconds'] {
        font-size: 30px;
        line-height: 36px;
        color: var(--demo-fg-subtle);
      }
      [data-timer-demo].css [data-part='separator'] {
        margin-inline: 4px;
        color: var(--demo-fg-subtle);
      }
      [data-timer-demo].css [data-controls] {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 12px;
      }
      /* The buttons under the card: a primary Start, secondary Pause and Reset, one focus
         outline, icons on the label line. No preflight here, so every property is set. */
      [data-timer-demo].css [data-controls] button {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        box-sizing: border-box;
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        cursor: pointer;
      }
      /* An icon is a block in the button's flex row, so it centres on the label. */
      [data-timer-demo].css [data-controls] [data-empty-tortilla-component-name='icon'] {
        display: block;
      }
      [data-timer-demo].css [data-controls] button:hover {
        background: var(--demo-muted);
      }
      [data-timer-demo].css [data-controls] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      [data-timer-demo].css [data-controls] [data-primary] {
        border-color: transparent;
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      [data-timer-demo].css [data-controls] [data-primary]:hover {
        background: var(--demo-accent-hover);
      }
      @media (prefers-reduced-motion: no-preference) {
        [data-timer-demo].css [data-controls] button {
          transition: background-color 0.15s cubic-bezier(0.4, 0, 0.2, 1);
        }
      }
    </style>
    ${renderTimer(args, 'css')}
  `,
  play: inTestRunner(play),
};
