import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaFigure } from './figure';
import { EmptyTortillaAspectRatio } from '../../layout/aspect-ratio/aspect-ratio';
import { EmptyTortillaSpinner } from '../../feedback/spinner/spinner';
import { EmptyTortillaEmptyState } from '../empty-state/empty-state';

const COMPONENTS = [
  EmptyTortillaFigure,
  EmptyTortillaAspectRatio,
  EmptyTortillaSpinner,
  EmptyTortillaEmptyState,
];

const SVG = `<svg viewBox="0 0 100 50" width="100" height="50"><rect width="10" height="20"></rect></svg>`;

const ROWS = [
  { month: 'January', revenue: 42, growth: 1.4 },
  { month: 'February', revenue: 51, growth: 2.1 },
];

async function makePage(html: string) {
  return newSpecPage({ components: COMPONENTS, html });
}

/** Builds the element property-first — `data`/`tableColumns` are arrays, which only cross as
 * JS properties, and both must be set before connection since render reads them. */
async function makeWithData(props: Record<string, unknown>, inner = SVG) {
  const page = await newSpecPage({ components: COMPONENTS, html: '<div></div>' });
  const el = page.doc.createElement('empty-tortilla-figure') as unknown as HTMLElement &
    Record<string, unknown>;
  Object.assign(el, props);
  el.innerHTML = inner;
  page.root!.appendChild(el);
  await page.waitForChanges();
  return { page, el };
}

describe('empty-tortilla-figure', () => {
  // ── Rendering ───────────────────────────────────────────────────────────

  describe('rendering', () => {
    it('renders a <figure> root carrying the library conventions', async () => {
      const page = await makePage(`<empty-tortilla-figure>${SVG}</empty-tortilla-figure>`);
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="figure"]')!;
      expect(root.tagName.toLowerCase()).toBe('figure');
      expect(root.getAttribute('data-empty-tortilla-component-name')).toBe('figure');
      expect(root.getAttribute('data-state')).toBe('loaded');
    });

    it('resets the UA <figure> margin', async () => {
      const page = await makePage(`<empty-tortilla-figure>${SVG}</empty-tortilla-figure>`);
      const root = page.root!.querySelector(
        '[data-empty-tortilla-component-name="figure"]',
      ) as HTMLElement;
      expect(root.style.margin).toBe('0');
    });

    it('renders the graphic through the default slot', async () => {
      const page = await makePage(`<empty-tortilla-figure>${SVG}</empty-tortilla-figure>`);
      expect(page.root!.querySelector('[data-part="content"] svg')).not.toBeNull();
    });

    it('omits the header entirely when there is no title or description', async () => {
      const page = await makePage(`<empty-tortilla-figure>${SVG}</empty-tortilla-figure>`);
      expect(page.root!.querySelector('[data-part="header"]')).toBeNull();
      expect(page.root!.querySelector('[data-part="title"]')).toBeNull();
      expect(page.root!.querySelector('[data-part="description"]')).toBeNull();
    });

    it('renders title, description and caption from props', async () => {
      const page = await makePage(
        `<empty-tortilla-figure heading="Revenue" description="In thousands" caption="Source: finance">${SVG}</empty-tortilla-figure>`,
      );
      expect(page.root!.querySelector('[data-part="title"]')!.textContent).toContain('Revenue');
      expect(page.root!.querySelector('[data-part="description"]')!.textContent).toContain(
        'In thousands',
      );
      const caption = page.root!.querySelector('[data-part="caption"]')!;
      expect(caption.tagName.toLowerCase()).toBe('figcaption');
      expect(caption.textContent).toContain('Source: finance');
    });

    it('renders the legend part only when the legend slot has content', async () => {
      const without = await makePage(`<empty-tortilla-figure>${SVG}</empty-tortilla-figure>`);
      expect(without.root!.querySelector('[data-part="legend"]')).toBeNull();

      const withLegend = await makePage(
        `<empty-tortilla-figure>${SVG}<div slot="legend">Legend</div></empty-tortilla-figure>`,
      );
      expect(withLegend.root!.querySelector('[data-part="legend"]')).not.toBeNull();
    });
  });

  // ── Accessible name / description wiring ────────────────────────────────

  describe('accessibility wiring', () => {
    it('marks the plot as an image named by the heading', async () => {
      const page = await makePage(
        `<empty-tortilla-figure heading="Revenue">${SVG}</empty-tortilla-figure>`,
      );
      const plot = page.root!.querySelector('[data-part="content"]')!;
      expect(plot.getAttribute('role')).toBe('img');
      // Named by the visible title, not a copy of its text.
      const title = page.root!.querySelector('[data-part="title"]')!;
      expect(plot.getAttribute('aria-labelledby')).toBe(title.id);
      expect(plot.hasAttribute('aria-label')).toBe(false);
    });

    it('is named by a title given only through the title slot', async () => {
      const page = await makePage(
        `<empty-tortilla-figure><h3 slot="title">Signups by week</h3>${SVG}</empty-tortilla-figure>`,
      );
      const plot = page.root!.querySelector('[data-part="content"]')!;
      const title = page.root!.querySelector('[data-part="title"]')!;
      expect(plot.getAttribute('aria-labelledby')).toBe(title.id);
      expect(plot.hasAttribute('aria-label')).toBe(false);
    });

    it('carries no role or name while loading or empty: the status is plain content', async () => {
      for (const flag of ['loading', 'empty']) {
        const page = await makePage(
          `<empty-tortilla-figure heading="Revenue" description="d" ${flag}>${SVG}</empty-tortilla-figure>`,
        );
        const plot = page.root!.querySelector('[data-part="content"]')!;
        expect(plot.hasAttribute('role')).toBe(false);
        expect(plot.hasAttribute('aria-label')).toBe(false);
        expect(plot.hasAttribute('aria-labelledby')).toBe(false);
        expect(plot.hasAttribute('aria-describedby')).toBe(false);
      }
    });

    it('prefers ariaLabel over heading for the graphic name', async () => {
      const page = await makePage(
        `<empty-tortilla-figure heading="Q3" aria-label="Revenue by month, Q3 2026">${SVG}</empty-tortilla-figure>`,
      );
      expect(page.root!.querySelector('[data-part="content"]')!.getAttribute('aria-label')).toBe(
        'Revenue by month, Q3 2026',
      );
      expect(
        page.root!.querySelector('[data-part="content"]')!.hasAttribute('aria-labelledby'),
      ).toBe(false);
    });

    it('leaves the plot unnamed rather than naming it with nothing', async () => {
      const page = await makePage(`<empty-tortilla-figure>${SVG}</empty-tortilla-figure>`);
      // An unnamed role="img" is bad, but an img labelled with an empty string is worse —
      // it announces as an image with no name at all rather than being skipped.
      expect(page.root!.querySelector('[data-part="content"]')!.hasAttribute('aria-label')).toBe(
        false,
      );
    });

    it('drops the aria-label along with the role, since a roleless div cannot be named', async () => {
      const page = await makePage(
        `<empty-tortilla-figure content-role="" heading="Revenue">${SVG}</empty-tortilla-figure>`,
      );
      const plot = page.root!.querySelector('[data-part="content"]')!;
      expect(plot.hasAttribute('role')).toBe(false);
      // aria-label on a generic div is aria-prohibited-attr — opting out of the role has to
      // opt out of the name with it, or the escape hatch trades one violation for another.
      expect(plot.hasAttribute('aria-label')).toBe(false);
    });

    it('falls back to role="img" even when the prop default is clobbered', async () => {
      // A non-mutable @Prop()'s class-field default does not survive
      // newSpecPage()'s first pass, and losing this one silently produced a bare div carrying
      // aria-label — an axe violation, not just a missing nicety.
      const { el } = await makeWithData({ heading: 'Revenue' });
      expect(el.querySelector('[data-part="content"]')!.getAttribute('role')).toBe('img');
    });

    it('honours a contentRole override, and drops the role entirely for an empty one', async () => {
      const group = await makePage(
        `<empty-tortilla-figure content-role="group" heading="R">${SVG}</empty-tortilla-figure>`,
      );
      expect(group.root!.querySelector('[data-part="content"]')!.getAttribute('role')).toBe(
        'group',
      );

      const none = await makePage(
        `<empty-tortilla-figure content-role="" heading="R">${SVG}</empty-tortilla-figure>`,
      );
      expect(none.root!.querySelector('[data-part="content"]')!.hasAttribute('role')).toBe(false);
    });

    it('points aria-describedby at the description', async () => {
      const page = await makePage(
        `<empty-tortilla-figure heading="R" description="In thousands">${SVG}</empty-tortilla-figure>`,
      );
      const plot = page.root!.querySelector('[data-part="content"]')!;
      const desc = page.root!.querySelector('[data-part="description"]')!;
      expect(plot.getAttribute('aria-describedby')).toBe(desc.getAttribute('id'));
    });

    it('points aria-describedby at both the description and the data table', async () => {
      const { el } = await makeWithData({
        heading: 'R',
        description: 'In thousands',
        tableData: ROWS,
      });
      const plot = el.querySelector('[data-part="content"]')!;
      const ids = (plot.getAttribute('aria-describedby') ?? '').split(' ');
      expect(ids).toHaveLength(2);
      expect(ids[0]).toBe(el.querySelector('[data-part="description"]')!.getAttribute('id'));
      expect(ids[1]).toBe(el.querySelector('[data-part="table"]')!.getAttribute('id'));
    });

    it('omits aria-describedby rather than emitting an empty one', async () => {
      const page = await makePage(
        `<empty-tortilla-figure heading="R">${SVG}</empty-tortilla-figure>`,
      );
      expect(
        page.root!.querySelector('[data-part="content"]')!.hasAttribute('aria-describedby'),
      ).toBe(false);
    });
  });

  // ── Loading / empty ─────────────────────────────────────────────────────

  describe('states', () => {
    it('replaces the graphic with a spinner while loading, without marking the plot busy', async () => {
      const page = await makePage(`<empty-tortilla-figure loading>${SVG}</empty-tortilla-figure>`);
      const plot = page.root!.querySelector('[data-part="content"]')!;
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="figure"]')!
          .getAttribute('data-state'),
      ).toBe('loading');
      expect(plot.hasAttribute('aria-busy')).toBe(false);
      expect(plot.querySelector('empty-tortilla-spinner')).not.toBeNull();
      expect(plot.querySelector('svg')).toBeNull();
    });

    it('forwards loadingLabel to the composed spinner', async () => {
      const page = await makePage(
        `<empty-tortilla-figure loading loading-label="Crunching numbers">${SVG}</empty-tortilla-figure>`,
      );
      const spinner = page.root!.querySelector('empty-tortilla-spinner') as HTMLElement & {
        loadingLabel?: string;
      };
      expect(spinner.loadingLabel).toBe('Crunching numbers');
    });

    it('lets a loading slot replace the built-in spinner', async () => {
      const page = await makePage(
        `<empty-tortilla-figure loading><div slot="loading">Custom</div>${SVG}</empty-tortilla-figure>`,
      );
      expect(page.root!.querySelector('empty-tortilla-spinner')).toBeNull();
      expect(page.root!.querySelector('[data-part="content"]')!.textContent).toContain('Custom');
    });

    it('replaces the graphic with an empty state when empty', async () => {
      const page = await makePage(
        `<empty-tortilla-figure empty empty-heading="Nothing yet" empty-description="Pick a range">${SVG}</empty-tortilla-figure>`,
      );
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="figure"]')!
          .getAttribute('data-state'),
      ).toBe('empty');
      const emptyState = page.root!.querySelector('empty-tortilla-empty-state')!;
      expect(emptyState.textContent).toContain('Nothing yet');
      expect(emptyState.textContent).toContain('Pick a range');
      expect(page.root!.querySelector('[data-part="content"] svg')).toBeNull();
    });

    it('lets an empty slot replace the built-in empty state', async () => {
      const page = await makePage(
        `<empty-tortilla-figure empty><div slot="empty">Nothing here</div>${SVG}</empty-tortilla-figure>`,
      );
      expect(page.root!.querySelector('empty-tortilla-empty-state')).toBeNull();
      expect(page.root!.querySelector('[data-part="content"]')!.textContent).toContain(
        'Nothing here',
      );
    });

    it('lets loading win over empty — a figure cannot be both', async () => {
      const page = await makePage(
        `<empty-tortilla-figure loading empty>${SVG}</empty-tortilla-figure>`,
      );
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="figure"]')!
          .getAttribute('data-state'),
      ).toBe('loading');
      expect(page.root!.querySelector('empty-tortilla-spinner')).not.toBeNull();
      expect(page.root!.querySelector('empty-tortilla-empty-state')).toBeNull();
    });
  });

  // ── Ratio ───────────────────────────────────────────────────────────────

  describe('ratio', () => {
    it('does not introduce a wrapper when no ratio is set', async () => {
      const page = await makePage(`<empty-tortilla-figure>${SVG}</empty-tortilla-figure>`);
      expect(page.root!.querySelector('empty-tortilla-aspect-ratio')).toBeNull();
    });

    it('composes empty-tortilla-aspect-ratio when a ratio is set', async () => {
      const page = await makePage(
        `<empty-tortilla-figure ratio="16 / 9">${SVG}</empty-tortilla-figure>`,
      );
      const box = page.root!.querySelector('empty-tortilla-aspect-ratio')!;
      expect(box).not.toBeNull();
      expect(box.querySelector('svg')).not.toBeNull();
      expect(
        (box.querySelector('[data-empty-tortilla-component-name="aspect-ratio"]') as HTMLElement)
          .style.aspectRatio,
      ).toBe('16 / 9');
    });

    it('accepts a numeric ratio', async () => {
      const { el } = await makeWithData({ ratio: 1.5 });
      expect(
        (
          el.querySelector(
            'empty-tortilla-aspect-ratio [data-empty-tortilla-component-name="aspect-ratio"]',
          ) as HTMLElement
        ).style.aspectRatio,
      ).toBe('1.5');
    });
  });

  // ── Tabular alternative ─────────────────────────────────────────────────

  describe('data table', () => {
    it('is absent when no data is given', async () => {
      const page = await makePage(`<empty-tortilla-figure>${SVG}</empty-tortilla-figure>`);
      expect(page.root!.querySelector('[data-part="table"]')).toBeNull();
    });

    it('derives its columns from the first row when none are declared', async () => {
      const { el } = await makeWithData({ tableData: ROWS });
      const heads = Array.from(el.querySelectorAll('thead th')).map((th) => th.textContent);
      expect(heads).toEqual(['month', 'revenue', 'growth']);
    });

    it('uses declared columns and their labels, in the declared order', async () => {
      const { el } = await makeWithData({
        tableData: ROWS,
        tableColumns: [
          { key: 'month', label: 'Month' },
          { key: 'revenue', label: 'Revenue ($k)' },
        ],
      });
      const heads = Array.from(el.querySelectorAll('thead th')).map((th) => th.textContent);
      expect(heads).toEqual(['Month', 'Revenue ($k)']);
      // The undeclared "growth" key is dropped, not silently appended.
      expect(el.querySelectorAll('tbody tr')[0]!.children).toHaveLength(2);
    });

    it('makes the first cell of each row a row header', async () => {
      const { el } = await makeWithData({ tableData: ROWS });
      const firstRow = el.querySelectorAll('tbody tr')[0]!;
      const rowHeader = firstRow.children[0]!;
      expect(rowHeader.tagName.toLowerCase()).toBe('th');
      expect(rowHeader.getAttribute('scope')).toBe('row');
      expect(rowHeader.textContent).toBe('January');
      expect(firstRow.children[1]!.tagName.toLowerCase()).toBe('td');
    });

    it('marks column headers with scope="col"', async () => {
      const { el } = await makeWithData({ tableData: ROWS });
      const cols = Array.from(el.querySelectorAll('thead th'));
      expect(cols.every((th) => th.getAttribute('scope') === 'col')).toBe(true);
    });

    it('renders every row', async () => {
      const { el } = await makeWithData({ tableData: ROWS });
      expect(el.querySelectorAll('tbody tr')).toHaveLength(2);
      expect(el.querySelectorAll('tbody tr')[1]!.textContent).toContain('February');
    });

    it('renders null and undefined cells as empty, not as the words', async () => {
      const { el } = await makeWithData({
        tableData: [{ month: 'March', revenue: null, growth: undefined }],
        tableColumns: [{ key: 'month' }, { key: 'revenue' }, { key: 'growth' }],
      });
      const cells = Array.from(el.querySelectorAll('tbody tr')[0]!.children).map(
        (c) => c.textContent,
      );
      expect(cells).toEqual(['March', '', '']);
    });

    it('captions the table with the heading, then a generic fallback', async () => {
      const fromHeading = await makeWithData({ tableData: ROWS, heading: 'Revenue' });
      expect(fromHeading.el.querySelector('caption')!.textContent).toBe('Revenue');

      const fallback = await makeWithData({ tableData: ROWS });
      expect(fallback.el.querySelector('caption')!.textContent).toBe('Data');

      const explicit = await makeWithData({
        tableData: ROWS,
        heading: 'Revenue',
        tableCaption: 'Monthly revenue, in thousands',
      });
      expect(explicit.el.querySelector('caption')!.textContent).toBe(
        'Monthly revenue, in thousands',
      );
    });

    it('is visually hidden by default but still in the DOM for assistive tech', async () => {
      const { el } = await makeWithData({ tableData: ROWS });
      const wrapper = el.querySelector('[data-part="table"]') as HTMLElement;
      // Clip-rect, not display:none/visibility:hidden — those would take it out of the
      // accessibility tree too, which defeats the entire point of generating it.
      expect(wrapper.style.position).toBe('absolute');
      expect(wrapper.style.clip).toBe('rect(0, 0, 0, 0)');
      expect(wrapper.style.display).not.toBe('none');
      expect(wrapper.style.visibility).not.toBe('hidden');
      expect(wrapper.querySelector('table')).not.toBeNull();
    });

    it('drops the hiding styles when tableVisible is set', async () => {
      const { el } = await makeWithData({ tableData: ROWS, tableVisible: true });
      const wrapper = el.querySelector('[data-part="table"]') as HTMLElement;
      expect(wrapper.style.position).toBe('');
      expect(wrapper.style.clip).toBe('');
    });

    it('ignores an empty data array', async () => {
      const { el } = await makeWithData({ tableData: [] });
      expect(el.querySelector('[data-part="table"]')).toBeNull();
      expect(el.querySelector('[data-part="content"]')!.hasAttribute('aria-describedby')).toBe(
        false,
      );
    });
  });

  // ── Axe ─────────────────────────────────────────────────────────────────

  describe('accessibility audits', () => {
    it('passes axe — plain', async () => {
      const page = await makePage(
        `<empty-tortilla-figure heading="Revenue" description="In thousands">${SVG}</empty-tortilla-figure>`,
      );
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('passes axe — with the generated data table', async () => {
      const { el } = await makeWithData({ heading: 'Revenue', tableData: ROWS });
      expect(await axe(`<main>${el.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('passes axe — with the data table visible', async () => {
      const { el } = await makeWithData({
        heading: 'Revenue',
        tableData: ROWS,
        tableVisible: true,
      });
      expect(await axe(`<main>${el.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('passes axe — loading', async () => {
      const page = await makePage(
        `<empty-tortilla-figure heading="Revenue" loading>${SVG}</empty-tortilla-figure>`,
      );
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('passes axe — empty', async () => {
      const page = await makePage(
        `<empty-tortilla-figure heading="Revenue" empty>${SVG}</empty-tortilla-figure>`,
      );
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });
});
