import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Display/Stopwatch',
  component: 'empty-tortilla-stopwatch',
  tags: ['autodocs'],
  args: {
    faceLive: 'off',
    live: 'polite',
    autostart: false,
    showHours: false,
    showMilliseconds: true,
    announceEvery: 0,
    announceTemplate: '{time} elapsed',
    lapTemplate: 'Lap {index}: {split}',
    label: 'Elapsed time',
    onEmptyTortillaStopwatchTick: fn(),
    onEmptyTortillaStopwatchChange: fn(),
    onEmptyTortillaStopwatchLap: fn(),
  },
  argTypes: {
    faceLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    locale: { control: 'text' },
    running: { control: 'boolean' },
    autostart: { control: 'boolean' },
    showHours: { control: 'boolean' },
    showMilliseconds: { control: 'boolean' },
    announceEvery: { control: { type: 'number', min: 0 } },
    announceTemplate: { control: 'text' },
    lapTemplate: { control: 'text' },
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
 * `running` is mutable, so it is bound bare. The buttons call the component's methods; the lap
 * list is the page's — the component records laps and reports them, the story renders them.
 */
const renderStopwatch = (args: Record<string, any>, cls = '') => html`
  <div data-stopwatch-demo class=${cls || nothing}>
    <empty-tortilla-stopwatch
      .live=${args.live ?? 'polite'}
      .faceLive=${args.faceLive ?? 'off'}
      .running=${args.running}
      .autostart=${Boolean(args.autostart)}
      .showHours=${Boolean(args.showHours)}
      .showMilliseconds=${Boolean(args.showMilliseconds)}
      .announceEvery=${args.announceEvery ?? 0}
      .announceTemplate=${args.announceTemplate ?? '{time} elapsed'}
      .lapTemplate=${args.lapTemplate ?? 'Lap {index}: {split}'}
      .label=${args.label ?? 'Elapsed time'}
      .locale=${args.locale}
      .outerClass=${args.outerClass}
      .displayClass=${args.displayClass}
      .unitClass=${args.unitClass}
      .separatorClass=${args.separatorClass}
      @emptyTortillaStopwatchTick=${args.onEmptyTortillaStopwatchTick}
      @emptyTortillaStopwatchChange=${args.onEmptyTortillaStopwatchChange}
      @emptyTortillaStopwatchLap=${(
        e: CustomEvent<{ index: number; elapsed: number; split: number }>,
      ) => {
        args.onEmptyTortillaStopwatchLap?.(e);
        appendLap(e);
      }}
    ></empty-tortilla-stopwatch>
    <div data-controls role="group" aria-label="Stopwatch controls">
      <button
        type="button"
        data-primary
        data-action="start"
        @click=${(e: Event) => watchOf(e).start()}
      >
        <empty-tortilla-icon icon="lucide:play" size="14" aria-hidden="true"></empty-tortilla-icon>
        Start
      </button>
      <button type="button" data-action="pause" @click=${(e: Event) => watchOf(e).pause()}>
        <empty-tortilla-icon icon="lucide:pause" size="14" aria-hidden="true"></empty-tortilla-icon>
        Pause
      </button>
      <button type="button" data-action="lap" @click=${(e: Event) => watchOf(e).lap()}>
        <empty-tortilla-icon icon="lucide:flag" size="14" aria-hidden="true"></empty-tortilla-icon>
        Lap
      </button>
      <button
        type="button"
        data-action="reset"
        @click=${(e: Event) => {
          watchOf(e).reset();
          const list = (e.currentTarget as HTMLElement)
            .closest('[data-stopwatch-demo]')!
            .querySelector('[data-laps]')!;
          list.replaceChildren();
        }}
      >
        <empty-tortilla-icon
          icon="lucide:rotate-ccw"
          size="14"
          aria-hidden="true"
        ></empty-tortilla-icon>
        Reset
      </button>
    </div>
    <ul data-laps aria-label="Laps"></ul>
  </div>
`;

const watchOf = (e: Event) =>
  (e.currentTarget as HTMLElement)
    .closest('[data-stopwatch-demo]')!
    .querySelector<any>('empty-tortilla-stopwatch');

/** Renders a lap into the story's list: the newest first, the split in bold, the total beside it. */
const appendLap = (e: CustomEvent<{ index: number; elapsed: number; split: number }>) => {
  const host = e.currentTarget as HTMLElement;
  const list = host.closest('[data-stopwatch-demo]')!.querySelector('[data-laps]')!;
  const locale = (host as any).locale as string | undefined;
  const fmt = (ms: number) => {
    const s = Math.floor(ms / 1000);
    const pad = (n: number) =>
      new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false }).format(n);
    return `${pad(Math.floor(s / 60))}:${pad(s % 60)}.${new Intl.NumberFormat(locale).format(Math.floor((ms % 1000) / 100))}`;
  };
  const li = document.createElement('li');
  // Spaces and words between the parts, so the row reads "Lap 1 00:03.2 total 00:03.2" even
  // unstyled; the styled stories lay the three parts out as columns.
  li.innerHTML = `<span data-lap-index>Lap ${new Intl.NumberFormat(locale).format(e.detail.index)}</span> <strong data-lap-split>${fmt(e.detail.split)}</strong> <span data-lap-total>total ${fmt(e.detail.elapsed)}</span>`;
  list.prepend(li);
};

const play = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const outer = canvasElement.querySelector<HTMLElement>(
    '[data-empty-tortilla-component-name="stopwatch"]',
  )!;
  expect(canvas.getByRole('timer')).toBeInTheDocument();
  await userEvent.click(canvas.getByRole('button', { name: 'Start' }));
  await waitFor(() => expect(outer).toHaveAttribute('data-state', 'running'));
  expect(args.onEmptyTortillaStopwatchChange).toHaveBeenCalled();
  await userEvent.click(canvas.getByRole('button', { name: 'Lap' }));
  await waitFor(() => expect(canvasElement.querySelectorAll('[data-laps] li')).toHaveLength(1));
  expect(args.onEmptyTortillaStopwatchLap).toHaveBeenCalled();
  await userEvent.click(canvas.getByRole('button', { name: 'Pause' }));
  await waitFor(() => expect(['paused', 'idle']).toContain(outer.getAttribute('data-state')));
  await userEvent.click(canvas.getByRole('button', { name: 'Reset' }));
  await waitFor(() => expect(outer).toHaveAttribute('data-state', 'idle'));
  expect(canvasElement.querySelectorAll('[data-laps] li')).toHaveLength(0);
};

/**
 * Bare by design: the time, four plain buttons and the lap list, with no styles. Start, Pause,
 * Lap and Reset call the stopwatch's methods. Each lap is listed newest first: its split, then
 * the total so far. The list is the story's own markup, built from the lap event.
 */
export const Default: Story = {
  render: (args) => renderStopwatch(args),
  play: inTestRunner(play),
};

/**
 * Mirrors the component's visually-hidden live region into a visible list, so what a screen
 * reader hears can be seen: story-only, a `MutationObserver` on the `status` part.
 */
const mirrorAnnouncements = (root: HTMLElement) => {
  const status = root.querySelector('[data-part="status"]');
  const list = root.querySelector('.announcements-list');
  if (!status || !list) return;
  new MutationObserver(() => {
    const text = (status.textContent ?? '').replace(/\u200B/g, '');
    if (!text) return;
    const li = document.createElement('li');
    li.textContent = `${new Date().toLocaleTimeString()} — ${text}`;
    list.prepend(li);
  }).observe(status, { childList: true, characterData: true, subtree: true });
};

/**
 * `role="timer"` is `aria-live="off"`, so the face itself is never read out; a visually-hidden
 * `role="status"` region announces "{time} elapsed" every `announceEvery` seconds and each lap
 * through `lapTemplate`. The list under the controls mirrors that region (story-only) so the
 * announcements can be seen: whole seconds, announced every 5 seconds.
 */
export const Announcing: Story = {
  args: { showMilliseconds: false, announceEvery: 5, autostart: true },
  render: (args) => html`
    <style>
      .announcing-demo .announcements {
        margin-top: 12px;
        max-width: 24rem;
        font-family: ui-sans-serif, system-ui, sans-serif;
        font-size: 13px;
        color: var(--demo-fg-muted);
      }
      .announcing-demo .announcements-title {
        margin: 0 0 4px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .announcing-demo .announcements-list {
        margin: 0;
        padding: 0;
        list-style: none;
        display: grid;
        gap: 2px;
      }
      .announcing-demo .announcements-list li {
        padding: 4px 8px;
        border-radius: var(--demo-radius);
        background: var(--demo-muted);
        font-variant-numeric: tabular-nums;
      }
      .announcing-demo .announcements-list:empty::before {
        content: 'Nothing yet — the first announcement lands at the first multiple of announceEvery.';
        color: var(--demo-fg-subtle);
      }
    </style>
    <div
      class="announcing-demo"
      ${ref((el) => el && requestAnimationFrame(() => mirrorAnnouncements(el as HTMLElement)))}
    >
      ${renderStopwatch(args)}
      <div class="announcements" aria-hidden="true">
        <p class="announcements-title">Announced (mirrors the live region)</p>
        <ol class="announcements-list"></ol>
      </div>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const outer = canvasElement.querySelector<HTMLElement>(
      '[data-empty-tortilla-component-name="stopwatch"]',
    )!;
    await waitFor(() => expect(outer).toHaveAttribute('data-state', 'running'));
    const status = canvasElement.querySelector('[data-part="status"]')!;
    expect(status).toHaveAttribute('aria-live', 'polite');
    // A lap is announced at once; the periodic announcement lands at 5 s.
    await userEvent.click(canvas.getByRole('button', { name: 'Lap' }));
    await waitFor(() => expect(status.textContent).toMatch(/^Lap 1: /));
    await waitFor(() => expect(status.textContent).toMatch(/^00:05 elapsed/), { timeout: 7000 });
    await waitFor(() =>
      expect(
        canvasElement.querySelectorAll('.announcements-list li').length,
      ).toBeGreaterThanOrEqual(2),
    );
  }),
};

const TW_CONTROLS =
  '[&_[data-controls]]:mt-3 [&_[data-controls]]:flex [&_[data-controls]]:flex-wrap [&_[data-controls]]:gap-2 ' +
  '[&_[data-controls]_button]:inline-flex [&_[data-controls]_button]:cursor-pointer [&_[data-controls]_button]:items-center [&_[data-controls]_button]:gap-1.5 [&_[data-controls]_button]:rounded-md [&_[data-controls]_button]:border [&_[data-controls]_button]:h-9 [&_[data-controls]_button]:px-3 [&_[data-controls]_button]:text-sm [&_[data-controls]_button]:font-medium [&_[data-controls]_button]:motion-safe:transition-[background-color] [&_[data-controls]_button:focus-visible]:outline-2 [&_[data-controls]_button:focus-visible]:outline-offset-2 [&_[data-controls]_button:focus-visible]:outline-ring ' +
  '[&_[data-controls]_button:not([data-primary])]:border-line-strong [&_[data-controls]_button:not([data-primary])]:bg-surface [&_[data-controls]_button:not([data-primary])]:text-fg [&_[data-controls]_button:not([data-primary]):hover]:bg-muted ' +
  '[&_[data-controls]_[data-primary]]:border-transparent [&_[data-controls]_[data-primary]]:bg-accent [&_[data-controls]_[data-primary]]:text-on-accent [&_[data-controls]_[data-primary]:hover]:bg-accent-hover ' +
  // While it runs, Start steps back to the secondary look: it is no longer the next action.
  '[&:has([data-state=running])_[data-controls]_button[data-primary]]:border-line-strong [&:has([data-state=running])_[data-controls]_button[data-primary]]:bg-surface [&:has([data-state=running])_[data-controls]_button[data-primary]]:text-fg [&:has([data-state=running])_[data-controls]_button[data-primary]:hover]:bg-muted ' +
  '[&_[data-laps]]:m-0 [&_[data-laps]]:mt-3 [&_[data-laps]]:grid [&_[data-laps]]:max-w-xs [&_[data-laps]]:list-none [&_[data-laps]]:gap-1 [&_[data-laps]]:p-0 [&_[data-laps]:empty]:hidden ' +
  '[&_[data-laps]_li]:grid [&_[data-laps]_li]:grid-cols-[3.5rem_1fr_auto] [&_[data-laps]_li]:items-baseline [&_[data-laps]_li]:gap-3 [&_[data-laps]_li]:rounded-md [&_[data-laps]_li]:bg-muted [&_[data-laps]_li]:px-3 [&_[data-laps]_li]:py-1.5 [&_[data-laps]_li]:font-mono [&_[data-laps]_li]:text-sm [&_[data-laps]_li]:tabular-nums ' +
  '[&_[data-lap-index]]:text-xs [&_[data-lap-index]]:font-semibold [&_[data-lap-index]]:uppercase [&_[data-lap-index]]:text-fg-subtle [&_[data-lap-split]]:text-fg [&_[data-lap-total]]:text-xs [&_[data-lap-total]]:text-fg-subtle';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    showHours: true,
    label: 'Workout',
    // The border carries the state: solid green while running, dashed amber while paused.
    outerClass:
      'inline-grid max-w-full gap-4 rounded-lg border-2 border-line bg-surface p-4 text-fg shadow-sm sm:p-6 data-[state=running]:border-success data-[state=paused]:border-dashed data-[state=paused]:border-warning',
    displayClass:
      'flex items-baseline font-mono text-4xl sm:text-6xl font-semibold tabular-nums tracking-tight',
    unitClass:
      'data-[unit=milliseconds]:text-xl sm:data-[unit=milliseconds]:text-3xl data-[unit=milliseconds]:text-fg-subtle',
    separatorClass: 'mx-1 text-fg-subtle',
  },
  render: (args) => renderStopwatch(args, TW_CONTROLS),
  play: inTestRunner(play),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { showHours: true, label: 'Workout' },
  render: (args) => html`
    <style>
      [data-stopwatch-demo].css {
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      /* The border carries the state: solid green while running, dashed amber while paused. */
      [data-stopwatch-demo].css [data-empty-tortilla-component-name='stopwatch'] {
        display: inline-grid;
        box-sizing: border-box;
        max-inline-size: 100%;
        gap: 16px;
        padding: 16px;
        border: 2px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow-sm);
      }
      [data-stopwatch-demo].css
        [data-empty-tortilla-component-name='stopwatch'][data-state='running'] {
        border-color: var(--demo-success);
      }
      [data-stopwatch-demo].css
        [data-empty-tortilla-component-name='stopwatch'][data-state='paused'] {
        border-style: dashed;
        border-color: var(--demo-warning);
      }
      [data-stopwatch-demo].css [data-part='display'] {
        display: flex;
        align-items: baseline;
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 36px;
        line-height: 1.1;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        letter-spacing: -0.025em;
      }
      [data-stopwatch-demo].css [data-part='unit'][data-unit='milliseconds'] {
        font-size: 20px;
        color: var(--demo-fg-subtle);
      }
      [data-stopwatch-demo].css [data-part='separator'] {
        margin: 0 4px;
        color: var(--demo-fg-subtle);
      }
      /* The face grows once there is room for it. */
      @media (min-width: 640px) {
        [data-stopwatch-demo].css [data-empty-tortilla-component-name='stopwatch'] {
          padding: 24px;
        }
        [data-stopwatch-demo].css [data-part='display'] {
          font-size: 60px;
          line-height: 1;
        }
        [data-stopwatch-demo].css [data-part='unit'][data-unit='milliseconds'] {
          font-size: 30px;
        }
      }
      [data-stopwatch-demo].css [data-controls] {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 12px;
      }
      [data-stopwatch-demo].css [data-controls] button {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font: inherit;
        font-size: 14px;
        line-height: calc(20 / 14);
        font-weight: 500;
        box-sizing: border-box;
        height: 36px;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        cursor: pointer;
      }
      /* An icon is a block in the button's flex row, so it centres on the label. */
      [data-stopwatch-demo].css [data-controls] [data-empty-tortilla-component-name='icon'] {
        display: block;
      }
      [data-stopwatch-demo].css [data-controls] button:hover {
        background: var(--demo-muted);
      }
      [data-stopwatch-demo].css [data-controls] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      [data-stopwatch-demo].css [data-controls] [data-primary] {
        border-color: transparent;
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      [data-stopwatch-demo].css [data-controls] [data-primary]:hover {
        background: var(--demo-accent-hover);
      }
      /* While it runs, Start steps back to the secondary look: it is no longer the next
         action. */
      [data-stopwatch-demo].css:has([data-state='running']) [data-controls] [data-primary] {
        border-color: var(--demo-line-strong);
        background: var(--demo-surface);
        color: var(--demo-fg);
      }
      [data-stopwatch-demo].css:has([data-state='running']) [data-controls] [data-primary]:hover {
        background: var(--demo-muted);
      }
      @media (prefers-reduced-motion: no-preference) {
        [data-stopwatch-demo].css [data-controls] button {
          transition: background-color 0.15s ease;
        }
      }
      /* The laps: newest first, the split in bold, the running total beside it. */
      [data-stopwatch-demo].css [data-laps] {
        display: grid;
        gap: 4px;
        max-width: 20rem;
        margin: 12px 0 0;
        padding: 0;
        list-style: none;
      }
      [data-stopwatch-demo].css [data-laps]:empty {
        display: none;
      }
      [data-stopwatch-demo].css [data-laps] li {
        display: grid;
        grid-template-columns: 3.5rem 1fr auto;
        align-items: baseline;
        gap: 12px;
        padding: 6px 12px;
        border-radius: var(--demo-radius);
        background: var(--demo-muted);
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 14px;
        line-height: calc(20 / 14);
        font-variant-numeric: tabular-nums;
      }
      [data-stopwatch-demo].css [data-lap-index] {
        font-size: 12px;
        font-weight: 600;
        text-transform: uppercase;
        color: var(--demo-fg-subtle);
      }
      [data-stopwatch-demo].css [data-lap-split] {
        color: var(--demo-fg);
      }
      [data-stopwatch-demo].css [data-lap-total] {
        font-size: 12px;
        color: var(--demo-fg-subtle);
      }
    </style>
    ${renderStopwatch(args, 'css')}
  `,
  play: inTestRunner(play),
};
