import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, waitFor } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Display/Relative Time',
  component: 'empty-tortilla-relative-time',
  tags: ['autodocs'],
  args: {
    numeric: 'auto',
    unitStyle: 'long',
    tick: true,
    absoluteAfter: 604_800,
    variant: 'caption',
    onEmptyTortillaRelativeTimeChange: fn(),
  },
  argTypes: {
    datetime: { control: 'text' },
    locale: { control: 'text' },
    numeric: { control: 'inline-radio', options: ['auto', 'always'] },
    unitStyle: { control: 'inline-radio', options: ['long', 'short', 'narrow'] },
    tick: { control: 'boolean' },
    absoluteAfter: { control: 'number' },
    absoluteFormat: { control: 'object' },
    labels: { control: 'object' },
    variant: {
      control: 'select',
      options: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'body', 'caption', 'blockquote'],
    },
    outerClass: { control: 'text' },
    textClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderRelativeTime = (args: Record<string, any>, datetime?: string) => html`
  <empty-tortilla-relative-time
    .datetime=${datetime ?? args.datetime}
    .locale=${args.locale}
    .numeric=${args.numeric ?? 'auto'}
    .unitStyle=${args.unitStyle ?? 'long'}
    .tick=${args.tick ?? true}
    .absoluteAfter=${args.absoluteAfter ?? 604_800}
    .absoluteFormat=${args.absoluteFormat}
    .labels=${args.labels}
    .variant=${args.variant ?? 'caption'}
    .outerClass=${args.outerClass}
    .textClass=${args.textClass}
    @emptyTortillaRelativeTimeChange=${args.onEmptyTortillaRelativeTimeChange}
  ></empty-tortilla-relative-time>
`;

const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000).toISOString();

/** Sample instants in both directions, computed when the story renders. */
const SAMPLES: Array<[string, number]> = [
  ['Draft saved', -30_000],
  ['Comment posted', -5 * 60_000],
  ['Invoice sent', -26 * 3_600_000],
  ['Meeting starts', 2 * 3_600_000],
  ['Trial ends', 3 * 86_400_000],
  ['Account created', -30 * 86_400_000],
];
const renderSamples = (args: Record<string, any>) => {
  const now = Date.now();
  return html`
    <ul data-samples>
      ${SAMPLES.map(
        ([label, offset]) => html`
          <li>
            <span data-sample-label>${label}</span>
            ${renderRelativeTime(args, new Date(now + offset).toISOString())}
          </li>
        `,
      )}
    </ul>
  `;
};

const play = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const times = canvasElement.querySelectorAll<HTMLElement>(
    '[data-empty-tortilla-component-name="relative-time"]',
  );
  expect(times.length).toBeGreaterThan(0);
  // English by default; the Custom labels story renders "… back" / "just now".
  await waitFor(() => expect(times[0].textContent).toMatch(/ago|yesterday|last|now|back/));
  expect(times[0]).toHaveAttribute('datetime', expect.stringMatching(/^\d{4}-/));
  expect(times[0]).toHaveAttribute('title', expect.stringMatching(/\d{4}/));
  expect(times[0].querySelector('[data-empty-tortilla-component-name="text"]')).not.toBeNull();
  // Both directions render (checked on the attribute, so the locale stories pass too).
  const directions = Array.from(times).map((t) => t.getAttribute('data-direction'));
  expect(directions).toContain('future');
  expect(directions).toContain('past');
  // The month-old instant is past `absoluteAfter`: a date, not "last month".
  expect(Array.from(times).some((t) => t.getAttribute('data-unit') === 'absolute')).toBe(true);
};

/**
 * Bare by design: a sentence and a plain list of samples with no styles.
 *
 * The distance from `datetime` to now as a phrase — "3 minutes ago", "yesterday", "in 2 hours"
 * — rounded to the nearest whole unit, in both directions, kept current while `tick`, and
 * past `absoluteAfter` seconds (a week) the absolute date. The `<time>` carries the instant, its
 * `title` the full date. `empty-tortilla-timer mode="relative"` composes this.
 */
export const Default: Story = {
  args: { datetime: minutesAgo(3) },
  render: (args) => html`
    <p>Saved ${renderRelativeTime(args)}</p>
    ${renderSamples(args)}
  `,
  play: inTestRunner(play),
};

/**
 * `labels` replaces the words per locale, at each length `unitStyle` may select: English gets a
 * "{time} back" template and its own words — `long` "3 minutes back", `short` "3 mins back",
 * `narrow` "3m back" (a flat words object would be the `long` form only, and a template may be
 * one string or one per length); Arabic its own day words in the singular, dual and paucal
 * forms (`Intl.PluralRules` picks the form); French keeps every `Intl` default because it has
 * no entry. A length an entry does not name falls to `Intl`'s own words for that length. An
 * entry with a template is numeric throughout ("1 day back", not "yesterday").
 */
export const CustomLabels: Story = {
  name: 'Custom labels',
  args: {
    datetime: minutesAgo(3),
    labels: {
      en: {
        past: '{time} back',
        now: { long: 'just now', short: 'now', narrow: 'now' },
        units: {
          second: {
            long: { one: 'second', other: 'seconds' },
            short: { one: 'sec', other: 'secs' },
            narrow: { one: '{count}s', other: '{count}s' },
          },
          minute: {
            long: { one: 'minute', other: 'minutes' },
            short: { one: 'min', other: 'mins' },
            narrow: { one: '{count}m', other: '{count}m' },
          },
          hour: {
            long: { one: 'hour', other: 'hours' },
            short: { one: 'hr', other: 'hrs' },
            narrow: { one: '{count}h', other: '{count}h' },
          },
        },
      },
      ar: {
        units: {
          day: { one: 'يوم', two: 'يومان', few: '{count} أيام', other: '{count} يومًا' },
        },
      },
    },
  },
  render: (args) => html`
    <p>Saved ${renderRelativeTime(args)}</p>
    <p data-sample-label>English, long:</p>
    ${renderSamples(args)}
    <p data-sample-label>English, short:</p>
    ${renderSamples({ ...args, unitStyle: 'short' })}
    <p data-sample-label>English, narrow (days are not named: Intl's own "3d"):</p>
    ${renderSamples({ ...args, unitStyle: 'narrow' })}
    <p dir="rtl" lang="ar">
      ${renderRelativeTime(
        { ...args, locale: 'ar-EG' },
        new Date(Date.now() + 2 * 86_400_000).toISOString(),
      )}
    </p>
    <p lang="fr">${renderRelativeTime({ ...args, locale: 'fr' })}</p>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    await play({ canvasElement });
    const texts = () =>
      Array.from(
        canvasElement.querySelectorAll('[data-empty-tortilla-component-name="relative-time"]'),
      ).map((t) => t.textContent ?? '');
    await waitFor(() => {
      expect(texts()[0]).toMatch(/^3 minutes back$/);
      expect(texts()).toContainEqual('5 mins back');
      expect(texts()).toContainEqual('5m back');
    });
  }),
};

/**
 * The words come from `Intl` in the reader's language: one instant three minutes ago in five
 * locales, then every sample in French.
 */
export const Locales: Story = {
  args: { datetime: minutesAgo(3) },
  render: (args) => html`
    <p><strong>Three minutes ago, in five locales</strong></p>
    <ul data-samples>
      ${['en', 'fr', 'de-DE', 'ja', 'ar-EG'].map(
        (locale) => html`
          <li>
            <span data-sample-label>${locale}</span>
            ${renderRelativeTime({ ...args, locale })}
          </li>
        `,
      )}
    </ul>
    <p><strong>Every sample in French (<code>locale="fr"</code>)</strong></p>
    ${renderSamples({ ...args, locale: 'fr' })}
  `,
  play: inTestRunner(play),
};

// A relative phrase is a neutral chip; one that lies ahead is tinted (its words already say
// "in …"), and past the absolute threshold the date is plain meta text.
export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    datetime: minutesAgo(3),
    unitStyle: 'short',
    outerClass:
      'inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-fg tabular-nums data-[direction=future]:bg-info-soft data-[direction=future]:text-info-fg data-[unit=absolute]:bg-transparent data-[unit=absolute]:px-0 data-[unit=absolute]:text-fg-subtle',
  },
  render: (args) => html`
    <div
      class="grid gap-4 [&_[data-samples]]:m-0 [&_[data-samples]]:grid [&_[data-samples]]:max-w-md [&_[data-samples]]:list-none [&_[data-samples]]:gap-2 [&_[data-samples]]:p-0 [&_[data-samples]>li]:flex [&_[data-samples]>li]:flex-wrap [&_[data-samples]>li]:items-center [&_[data-samples]>li]:justify-between [&_[data-samples]>li]:gap-x-4 [&_[data-samples]>li]:gap-y-1 [&_[data-samples]>li]:border-b [&_[data-samples]>li]:border-line [&_[data-samples]>li]:pb-2 [&_[data-samples]>li>empty-tortilla-relative-time]:flex [&_[data-sample-label]]:text-sm [&_[data-sample-label]]:text-fg"
    >
      <p class="m-0 text-sm text-fg-muted">Saved ${renderRelativeTime(args)}</p>
      ${renderSamples(args)}
    </div>
  `,
  play: inTestRunner(play),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { datetime: minutesAgo(3), unitStyle: 'short' },
  render: (args) => html`
    <style>
      .relative-time-demo {
        display: grid;
        gap: 16px;
      }
      .relative-time-demo p {
        margin: 0;
        color: var(--demo-fg-muted);
        font-size: 14px;
        line-height: 20px;
      }
      .relative-time-demo [data-empty-tortilla-component-name='relative-time'] {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 2px 10px;
        border-radius: 9999px;
        background: var(--demo-muted);
        color: var(--demo-fg);
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
      }
      .relative-time-demo
        [data-empty-tortilla-component-name='relative-time'][data-direction='future'] {
        background: var(--demo-info-soft);
        color: var(--demo-info-fg);
      }
      .relative-time-demo
        [data-empty-tortilla-component-name='relative-time'][data-unit='absolute'] {
        padding-inline: 0;
        background: transparent;
        color: var(--demo-fg-subtle);
      }
      .relative-time-demo [data-samples] {
        display: grid;
        gap: 8px;
        max-inline-size: 28rem;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .relative-time-demo [data-samples] > li {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 4px 16px;
        padding-block-end: 8px;
        border-block-end: 1px solid var(--demo-line);
      }
      /* The host is the flex item: as a flex box itself it holds the badge with no line box
         around it, so the badge is centred on the row instead of sitting on a baseline. */
      .relative-time-demo [data-samples] > li > empty-tortilla-relative-time {
        display: flex;
      }
      .relative-time-demo [data-sample-label] {
        color: var(--demo-fg);
        font-size: 14px;
        line-height: 20px;
      }
    </style>
    <div class="relative-time-demo">
      <p>Saved ${renderRelativeTime(args)}</p>
      ${renderSamples(args)}
    </div>
  `,
  play: inTestRunner(play),
};

// ── Compact (narrow units) ─────────────────────────────────────────────────
// A dense notification feed: `unitStyle="narrow"` with `numeric="always"` gives "5m ago",
// "1d ago", "in 2h" — a short, fixed-shape stamp that fits the end of a row. The stamp is meta
// text; a coming event keeps the info tint as text, and past the threshold the date stays plain.

const FEED: Array<[string, string, number]> = [
  ['Draft saved', 'Q4 planning brief', -30_000],
  ['Maya commented', '“Can we move the launch a week?”', -5 * 60_000],
  ['Invoice sent', 'INV-1042 to Northwind', -26 * 3_600_000],
  ['Design review', 'Starts in the Atrium room', 2 * 3_600_000],
  ['Trial ends', 'Upgrade to keep your projects', 3 * 86_400_000],
  ['Account created', 'Welcome to the workspace', -30 * 86_400_000],
];

const renderFeed = (
  args: Record<string, any>,
  cls: { list?: string; row?: string; title?: string; detail?: string } = {},
) => {
  const now = Date.now();
  return html`
    <ul class="feed ${cls.list ?? ''}" aria-label="Notifications">
      ${FEED.map(
        ([title, detail, offset]) => html`
          <li class="feed-row ${cls.row ?? ''}">
            <span class="feed-text">
              <span class="feed-title ${cls.title ?? ''}">${title}</span>
              <span class="feed-detail ${cls.detail ?? ''}" title=${detail}>${detail}</span>
            </span>
            ${renderRelativeTime(args, new Date(now + offset).toISOString())}
          </li>
        `,
      )}
    </ul>
  `;
};

export const TailwindCompact: Story = {
  name: 'Tailwind — Compact (narrow units)',
  parameters: { tailwind: true },
  args: {
    datetime: minutesAgo(3),
    unitStyle: 'narrow',
    numeric: 'always',
    outerClass:
      'text-xs leading-5 text-fg-subtle tabular-nums data-[direction=future]:font-medium data-[direction=future]:text-info-fg',
  },
  render: (args) =>
    renderFeed(args, {
      list: 'm-0 w-full max-w-sm list-none divide-y divide-line rounded-lg border border-line bg-surface p-0 shadow-sm',
      row: 'flex items-start justify-between gap-3 px-4 py-3 [&_.feed-text]:grid [&_.feed-text]:min-w-0 [&_.feed-text]:gap-0.5 [&>empty-tortilla-relative-time]:flex [&>empty-tortilla-relative-time]:shrink-0',
      title: 'text-sm font-medium text-fg',
      detail: 'truncate text-sm text-fg-muted',
    }),
  play: inTestRunner(play),
};

export const CSSCompact: Story = {
  name: 'CSS — Compact (narrow units)',
  parameters: { tailwind: false },
  args: { datetime: minutesAgo(3), unitStyle: 'narrow', numeric: 'always' },
  render: (args) => html`
    <style>
      .relative-time-feed .feed {
        box-sizing: border-box;
        inline-size: 100%;
        max-inline-size: 24rem;
        margin: 0;
        padding: 0;
        list-style: none;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      .relative-time-feed .feed-row {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 16px;
      }
      .relative-time-feed .feed-row + .feed-row {
        border-block-start: 1px solid var(--demo-line);
      }
      .relative-time-feed .feed-text {
        display: grid;
        gap: 2px;
        min-inline-size: 0;
      }
      .relative-time-feed .feed-title {
        color: var(--demo-fg);
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
      }
      .relative-time-feed .feed-detail {
        overflow: hidden;
        color: var(--demo-fg-muted);
        font-size: 14px;
        line-height: 20px;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      /* The host is the flex item: a flex box itself, so the stamp has no line box around it. */
      .relative-time-feed .feed-row > empty-tortilla-relative-time {
        display: flex;
        flex-shrink: 0;
      }
      /* The stamp: meta text on the title's 20px line, so the two share a centre; a coming
         event in the info colour, weighted so it is not hue alone. */
      .relative-time-feed [data-empty-tortilla-component-name='relative-time'] {
        color: var(--demo-fg-subtle);
        font-size: 12px;
        line-height: 20px;
        font-variant-numeric: tabular-nums;
      }
      .relative-time-feed
        [data-empty-tortilla-component-name='relative-time'][data-direction='future'] {
        color: var(--demo-info-fg);
        font-weight: 500;
      }
    </style>
    <div class="relative-time-feed">${renderFeed(args)}</div>
  `,
  play: inTestRunner(play),
};
