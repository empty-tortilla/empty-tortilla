import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaStatistic } from './statistic';

const make = (html: string) => newSpecPage({ components: [EmptyTortillaStatistic], html });

describe('empty-tortilla-statistic', () => {
  it('renders label, figure and adornments from props', async () => {
    const page = await make(
      `<empty-tortilla-statistic label="Revenue" value="84,204" value-prefix="$" value-suffix="/mo"></empty-tortilla-statistic>`,
    );
    expect(page.root!.querySelector('[data-part="label"]')!.textContent).toContain('Revenue');
    expect(page.root!.querySelector('[data-part="figure"]')!.textContent).toContain('84,204');
    expect(page.root!.querySelector('[data-part="prefix"]')!.textContent).toContain('$');
    expect(page.root!.querySelector('[data-part="suffix"]')!.textContent).toContain('/mo');
  });

  it('omits optional parts entirely rather than rendering empty boxes', async () => {
    const page = await make(`<empty-tortilla-statistic value="1"></empty-tortilla-statistic>`);
    expect(page.root!.querySelector('[data-part="label"]')).toBeNull();
    expect(page.root!.querySelector('[data-part="prefix"]')).toBeNull();
    expect(page.root!.querySelector('[data-part="suffix"]')).toBeNull();
    expect(page.root!.querySelector('[data-part="trend"]')).toBeNull();
    expect(page.root!.querySelector('[data-part="description"]')).toBeNull();
  });

  it('renders no trend at all when none is set', async () => {
    const page = await make(`<empty-tortilla-statistic value="1"></empty-tortilla-statistic>`);
    expect(
      page
        .root!.querySelector('[data-empty-tortilla-component-name="statistic"]')!
        .getAttribute('data-state'),
    ).toBe('none');
  });

  it('publishes the trend direction as state on both root and trend', async () => {
    const page = await make(
      `<empty-tortilla-statistic value="1" trend="down" trend-value="3%"></empty-tortilla-statistic>`,
    );
    expect(
      page
        .root!.querySelector('[data-empty-tortilla-component-name="statistic"]')!
        .getAttribute('data-state'),
    ).toBe('down');
    expect(page.root!.querySelector('[data-part="trend"]')!.getAttribute('data-state')).toBe(
      'down',
    );
    expect(page.root!.querySelector('[data-part="trend-value"]')!.textContent).toBe('3%');
  });

  it('always speaks the trend direction, since colour and arrow alone say nothing', async () => {
    const page = await make(
      `<empty-tortilla-statistic value="1" trend="up" trend-value="12%"></empty-tortilla-statistic>`,
    );
    expect(page.root!.querySelector('[data-part="trend"]')!.textContent).toContain('Increased by');
  });

  it('uses a direction-appropriate phrase for each trend', async () => {
    for (const [trend, phrase] of [
      ['up', 'Increased by'],
      ['down', 'Decreased by'],
      ['flat', 'No change'],
    ] as const) {
      const page = await make(
        `<empty-tortilla-statistic value="1" trend="${trend}"></empty-tortilla-statistic>`,
      );
      expect(page.root!.querySelector('[data-part="trend"]')!.textContent).toContain(phrase);
    }
  });

  it('lets the spoken phrase be translated', async () => {
    const page = await make(
      `<empty-tortilla-statistic value="1" trend="up" trend-label="En hausse de"></empty-tortilla-statistic>`,
    );
    expect(page.root!.querySelector('[data-part="trend"]')!.textContent).toContain('En hausse de');
  });

  it('hides the trend glyph from assistive tech', async () => {
    const page = await make(
      `<empty-tortilla-statistic value="1" trend="up"><span slot="trend-icon">▲</span></empty-tortilla-statistic>`,
    );
    expect(page.root!.querySelector('[data-part="trend-icon"]')!.getAttribute('aria-hidden')).toBe(
      'true',
    );
  });

  it('passes axe', async () => {
    const page = await make(
      `<empty-tortilla-statistic label="Revenue" value="84,204" value-prefix="$" trend="up" trend-value="12%"></empty-tortilla-statistic>`,
    );
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });

  it('formats a numeric value through Intl with locale and numberFormat; a string is shown as given', async () => {
    const page = await make(
      `<empty-tortilla-statistic label="ARR" locale="de-DE"></empty-tortilla-statistic>`,
    );
    (page.root as any).value = 1284920.5;
    (page.root as any).numberFormat = {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 0,
    };
    await page.waitForChanges();
    expect(page.root!.querySelector('[data-part="figure"]')!.textContent!.replace(/\s/g, ' ')).toBe(
      '1.284.921 €',
    );
    (page.root as any).value = '84,204';
    await page.waitForChanges();
    expect(page.root!.querySelector('[data-part="figure"]')!.textContent).toBe('84,204');
  });

  it('reads numberFormat from a JSON attribute and the locale from the page when unset', async () => {
    const page = await make(
      `<div lang="de-DE"><empty-tortilla-statistic label="Rate" number-format='{"style":"percent"}'></empty-tortilla-statistic></div>`,
    );
    const el = page.body.querySelector('empty-tortilla-statistic') as any;
    el.value = 0.125;
    await page.waitForChanges();
    expect(el.querySelector('[data-part="figure"]')!.textContent!.replace(/\s/g, ' ')).toBe('13 %');
  });
});
