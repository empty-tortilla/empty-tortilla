import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaMeter } from './meter';

const make = (html: string) => newSpecPage({ components: [EmptyTortillaMeter], html });

/** Builds element-first: `segments` is an array, so it only crosses as a JS property, and it
 * must be set before connection because render reads it. */
async function makeWithSegments(props: Record<string, unknown>) {
  const page = await newSpecPage({ components: [EmptyTortillaMeter], html: '<div></div>' });
  const el = page.doc.createElement('empty-tortilla-meter') as unknown as HTMLElement &
    Record<string, unknown>;
  Object.assign(el, props);
  page.root!.appendChild(el);
  await page.waitForChanges();
  return el;
}

const levelOf = (el: HTMLElement) =>
  el.querySelector('[data-empty-tortilla-component-name="meter"]')!.getAttribute('data-level');

describe('empty-tortilla-meter', () => {
  it('exposes role="meter", not progressbar', async () => {
    // The distinction is the whole reason this component exists: progress only moves forward
    // and tells a screen reader something is loading; a meter is a level.
    const page = await make(`<empty-tortilla-meter value="50"></empty-tortilla-meter>`);
    const meter = page.root!.querySelector('[data-part="meter"]')!;
    expect(meter.getAttribute('role')).toBe('meter');
  });

  it('publishes the ARIA value range', async () => {
    const page = await make(
      `<empty-tortilla-meter label="Disk" value="82" min="0" max="100"></empty-tortilla-meter>`,
    );
    const meter = page.root!.querySelector('[data-part="meter"]')!;
    expect(meter.getAttribute('aria-valuemin')).toBe('0');
    expect(meter.getAttribute('aria-valuemax')).toBe('100');
    expect(meter.getAttribute('aria-valuenow')).toBe('82');
    // The visible label names it.
    const label = page.root!.querySelector('[data-part="label"]')!;
    expect(meter.getAttribute('aria-labelledby')).toBe(label.id);
    expect(label.textContent).toBe('Disk');
  });

  it('a slot-only label and readout render, and the slotted label names the meter', async () => {
    const page = await make(
      `<empty-tortilla-meter value="50"><span slot="label">Disk usage</span><span slot="value-text">50 GB</span></empty-tortilla-meter>`,
    );
    const label = page.root!.querySelector('[data-part="label"]')!;
    const meter = page.root!.querySelector('[data-part="meter"]')!;
    expect(label.textContent).toContain('Disk usage');
    expect(meter.getAttribute('aria-labelledby')).toBe(label.id);
    expect(page.root!.querySelector('[data-part="value-text"]')!.textContent).toContain('50 GB');
  });

  it('ariaLabel names a meter with no visible label; ariaLabelledby wins over the label', async () => {
    const bare = await make(
      `<empty-tortilla-meter value="50" aria-label="Battery"></empty-tortilla-meter>`,
    );
    const m1 = bare.root!.querySelector('[data-part="meter"]')!;
    expect(m1.getAttribute('aria-label')).toBe('Battery');
    expect(m1.hasAttribute('aria-labelledby')).toBe(false);
    const ext = await make(
      `<empty-tortilla-meter value="50" label="Disk" aria-labelledby="elsewhere"></empty-tortilla-meter>`,
    );
    expect(ext.root!.querySelector('[data-part="meter"]')!.getAttribute('aria-labelledby')).toBe(
      'elsewhere',
    );
  });

  it('announces a human readout in place of the raw number', async () => {
    const page = await make(
      `<empty-tortilla-meter value="82" value-text="82 GB of 100 GB"></empty-tortilla-meter>`,
    );
    expect(page.root!.querySelector('[data-part="meter"]')!.getAttribute('aria-valuetext')).toBe(
      '82 GB of 100 GB',
    );
    expect(page.root!.querySelector('[data-part="value-text"]')!.textContent).toContain('82 GB');
  });

  it('fills proportionally, using a logical inline-size', async () => {
    const page = await make(
      `<empty-tortilla-meter value="25" min="0" max="100"></empty-tortilla-meter>`,
    );
    const fill = page.root!.querySelector('[data-part="fill"]') as HTMLElement;
    // inline-size rather than width: a vertical meter is a legitimate layout.
    expect(fill.style.inlineSize).toBe('25%');
  });

  it('handles a non-zero minimum', async () => {
    const page = await make(
      `<empty-tortilla-meter value="150" min="100" max="200"></empty-tortilla-meter>`,
    );
    expect((page.root!.querySelector('[data-part="fill"]') as HTMLElement).style.inlineSize).toBe(
      '50%',
    );
  });

  it('clamps a value outside the range instead of overflowing', async () => {
    const over = await make(`<empty-tortilla-meter value="150" max="100"></empty-tortilla-meter>`);
    expect((over.root!.querySelector('[data-part="fill"]') as HTMLElement).style.inlineSize).toBe(
      '100%',
    );
    const under = await make(`<empty-tortilla-meter value="-5" min="0"></empty-tortilla-meter>`);
    expect((under.root!.querySelector('[data-part="fill"]') as HTMLElement).style.inlineSize).toBe(
      '0%',
    );
  });

  it('survives a degenerate range rather than emitting NaN', async () => {
    const page = await make(
      `<empty-tortilla-meter value="5" min="10" max="10"></empty-tortilla-meter>`,
    );
    const size = (page.root!.querySelector('[data-part="fill"]') as HTMLElement).style.inlineSize;
    expect(size).not.toContain('NaN');
  });

  describe('threshold levels', () => {
    it('reports no level when nothing was declared to judge against', async () => {
      const page = await make(`<empty-tortilla-meter value="82"></empty-tortilla-meter>`);
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="meter"]')!
          .getAttribute('data-level'),
      ).toBe('none');
    });

    it('treats low as good when optimum sits below the low band (disk usage)', async () => {
      const good = await make(
        `<empty-tortilla-meter value="20" low="50" high="80" optimum="0"></empty-tortilla-meter>`,
      );
      expect(
        good
          .root!.querySelector('[data-empty-tortilla-component-name="meter"]')!
          .getAttribute('data-level'),
      ).toBe('optimum');
      const bad = await make(
        `<empty-tortilla-meter value="95" low="50" high="80" optimum="0"></empty-tortilla-meter>`,
      );
      expect(
        bad
          .root!.querySelector('[data-empty-tortilla-component-name="meter"]')!
          .getAttribute('data-level'),
      ).toBe('critical');
    });

    it('treats high as good when optimum sits above the high band (battery)', async () => {
      const good = await make(
        `<empty-tortilla-meter value="95" low="20" high="80" optimum="100"></empty-tortilla-meter>`,
      );
      expect(
        good
          .root!.querySelector('[data-empty-tortilla-component-name="meter"]')!
          .getAttribute('data-level'),
      ).toBe('optimum');
      const bad = await make(
        `<empty-tortilla-meter value="5" low="20" high="80" optimum="100"></empty-tortilla-meter>`,
      );
      expect(
        bad
          .root!.querySelector('[data-empty-tortilla-component-name="meter"]')!
          .getAttribute('data-level'),
      ).toBe('critical');
    });

    it('reports the adjacent band as suboptimum', async () => {
      const page = await make(
        `<empty-tortilla-meter value="65" low="50" high="80" optimum="0"></empty-tortilla-meter>`,
      );
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="meter"]')!
          .getAttribute('data-level'),
      ).toBe('suboptimum');
    });
  });

  describe('arbitrary segments', () => {
    // Four bands, which the native low/high/optimum model simply cannot express.
    const STRENGTH = [
      { to: 25, level: 'weak' },
      { to: 50, level: 'fair' },
      { to: 75, level: 'good' },
      { level: 'strong' },
    ];

    it('resolves a value into its band, by the consumer’s own names', async () => {
      for (const [value, level] of [
        [10, 'weak'],
        [40, 'fair'],
        [60, 'good'],
        [90, 'strong'],
      ] as const) {
        const el = await makeWithSegments({ value, segments: STRENGTH });
        expect(levelOf(el)).toBe(level);
      }
    });

    it('treats each bound as inclusive', async () => {
      const el = await makeWithSegments({ value: 25, segments: STRENGTH });
      expect(levelOf(el)).toBe('weak');
      const next = await makeWithSegments({ value: 26, segments: STRENGTH });
      expect(
        next
          .querySelector('[data-empty-tortilla-component-name="meter"]')!
          .getAttribute('data-level'),
      ).toBe('fair');
    });

    it('runs the last band to max when it declares no bound', async () => {
      const el = await makeWithSegments({ value: 100, segments: STRENGTH });
      expect(levelOf(el)).toBe('strong');
    });

    it('sorts bands itself, so declaration order does not matter', async () => {
      const el = await makeWithSegments({
        value: 40,
        segments: [
          { level: 'strong' },
          { to: 50, level: 'fair' },
          { to: 25, level: 'weak' },
          { to: 75, level: 'good' },
        ],
      });
      expect(levelOf(el)).toBe('fair');
    });

    it('lands a value past every bound in the last band', async () => {
      const el = await makeWithSegments({
        value: 100,
        max: 100,
        segments: [
          { to: 10, level: 'low' },
          { to: 20, level: 'mid' },
        ],
      });
      expect(levelOf(el)).toBe('mid');
    });

    it('supports two bands as readily as six', async () => {
      const two = await makeWithSegments({
        value: 80,
        segments: [{ to: 50, level: 'under' }, { level: 'over' }],
      });
      expect(levelOf(two)).toBe('over');

      const six = await makeWithSegments({
        value: 210,
        max: 300,
        segments: [
          { to: 50, level: 'good' },
          { to: 100, level: 'moderate' },
          { to: 150, level: 'unhealthy-sensitive' },
          { to: 200, level: 'unhealthy' },
          { to: 300, level: 'very-unhealthy' },
          { level: 'hazardous' },
        ],
      });
      expect(levelOf(six)).toBe('very-unhealthy');
    });

    it('takes precedence over the low/high/optimum shorthand', async () => {
      // Declaring both is a mistake worth noticing; segments winning outright is easier to
      // reason about than silently merging two band models.
      const el = await makeWithSegments({
        value: 90,
        low: 50,
        high: 80,
        optimum: 0,
        segments: [{ to: 95, level: 'fine' }, { level: 'over' }],
      });
      expect(levelOf(el)).toBe('fine');
    });

    it('publishes the band on the meter element too, for styling either', async () => {
      const el = await makeWithSegments({ value: 10, segments: STRENGTH });
      expect(el.querySelector('[data-part="meter"]')!.getAttribute('data-level')).toBe('weak');
    });

    it('clamps before matching, so an out-of-range value still lands in a band', async () => {
      const el = await makeWithSegments({ value: 500, max: 100, segments: STRENGTH });
      expect(levelOf(el)).toBe('strong');
    });

    it('reports no level for an empty segment list', async () => {
      const el = await makeWithSegments({ value: 40, segments: [] });
      expect(levelOf(el)).toBe('none');
    });
  });

  it('passes axe', async () => {
    const page = await make(
      `<empty-tortilla-meter label="Disk usage" value="82" low="50" high="80" optimum="0" value-text="82 GB of 100 GB"></empty-tortilla-meter>`,
    );
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });

  const norm = (t: string | null | undefined) => (t ?? '').replace(/\s/g, ' ');
  describe('number formatting', () => {
    it('fills a valueText template with numbers formatted for the locale', async () => {
      const page = await make(
        `<empty-tortilla-meter label="Storage" value="1234.5" max="2000" locale="de-DE" value-text="{value} of {max} GB ({percent}%)"></empty-tortilla-meter>`,
      );
      expect(norm(page.root!.querySelector('[role="meter"]')!.getAttribute('aria-valuetext'))).toBe(
        '1.234,5 of 2.000 GB (62%)',
      );
    });

    it('keeps a plain valueText as given', async () => {
      const page = await make(
        `<empty-tortilla-meter label="Storage" value="82" value-text="82 GB of 100 GB"></empty-tortilla-meter>`,
      );
      expect(page.root!.querySelector('[role="meter"]')!.getAttribute('aria-valuetext')).toBe(
        '82 GB of 100 GB',
      );
    });
  });

  it('takes segments and numberFormat as JSON attributes', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaMeter],
      html: `<empty-tortilla-meter lang="en" value="80" value-text="{value}" number-format='{"minimumFractionDigits":1}' segments='[{"level":"low","from":0,"to":50},{"level":"high","from":50,"to":100}]'></empty-tortilla-meter>`,
    });
    const meter = page.root!.querySelector('[role="meter"]')!;
    expect(meter.getAttribute('data-level')).toBe('high');
    expect(meter.getAttribute('aria-valuetext')).toBe('80.0');
  });

  it('moves a host aria-label onto the meter', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaMeter],
      html: `<empty-tortilla-meter aria-label="Disk" value="10"></empty-tortilla-meter>`,
    });
    expect(page.root!.hasAttribute('aria-label')).toBe(false);
    expect(page.root!.querySelector('[role="meter"]')!.getAttribute('aria-label')).toBe('Disk');
  });
});

describe('empty-tortilla-meter — name and value once each', () => {
  it('the visible readout repeats aria-valuetext, so it is hidden as text; the label too', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaMeter],
      html: `<empty-tortilla-meter label="Disk usage" value="42" value-text="{value} GB of {max} GB"></empty-tortilla-meter>`,
    });
    const meter = page.root!.querySelector('[role="meter"]')!;
    const readout = page.root!.querySelector('[data-part="value-text"]')!;
    const label = page.root!.querySelector('[data-part="label"]')!;
    expect(meter.getAttribute('aria-valuetext')).toBe('42 GB of 100 GB');
    expect(readout.getAttribute('aria-hidden')).toBe('true');
    expect(label.getAttribute('aria-hidden')).toBe('true');
    expect(meter.getAttribute('aria-labelledby')).toBe(label.id);
  });

  it('a slotted readout with no valueText is the only value text, so it stays readable', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaMeter],
      html: `<empty-tortilla-meter value="50" label="Disk"><span slot="value-text">50 GB</span></empty-tortilla-meter>`,
    });
    expect(page.root!.querySelector('[role="meter"]')!.hasAttribute('aria-valuetext')).toBe(false);
    expect(page.root!.querySelector('[data-part="value-text"]')!.hasAttribute('aria-hidden')).toBe(
      false,
    );
  });
});
