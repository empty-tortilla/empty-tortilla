import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaMark } from './mark';

const make = (html: string) => newSpecPage({ components: [EmptyTortillaMark], html });

describe('empty-tortilla-mark', () => {
  it('renders a native <mark>, which is what carries the semantics', async () => {
    const page = await make(`<empty-tortilla-mark>hit</empty-tortilla-mark>`);
    const root = page.root!.querySelector('[data-empty-tortilla-component-name="mark"]')!;
    expect(root.tagName.toLowerCase()).toBe('mark');
    expect(root.getAttribute('data-empty-tortilla-component-name')).toBe('mark');
  });

  it('renders slotted content and the text prop fallback', async () => {
    const slotted = await make(`<empty-tortilla-mark>slotted</empty-tortilla-mark>`);
    expect(slotted.root!.textContent).toContain('slotted');
    const prop = await make(`<empty-tortilla-mark text="from prop"></empty-tortilla-mark>`);
    expect(prop.root!.textContent).toContain('from prop');
  });

  it('adds no announcement text by default', async () => {
    const page = await make(`<empty-tortilla-mark>hit</empty-tortilla-mark>`);
    expect(page.root!.textContent).not.toContain('highlight start');
  });

  it('announces the boundaries when asked, visually hidden', async () => {
    const page = await make(`<empty-tortilla-mark announce>hit</empty-tortilla-mark>`);
    const spans = Array.from(page.root!.querySelectorAll<HTMLElement>('mark > span'));
    expect(spans).toHaveLength(2);
    expect(spans[0]!.textContent).toContain('highlight start');
    expect(spans[1]!.textContent).toContain('highlight end');
    // Clip-rect, not display:none — the whole point is that it stays in the a11y tree.
    for (const span of spans) {
      expect(span.style.clip).toBe('rect(0, 0, 0, 0)');
      expect(span.style.display).not.toBe('none');
    }
    // A space between each hidden text and the word, kept by `white-space: pre`.
    expect(spans[0]!.textContent).toBe('highlight start ');
    expect(spans[1]!.textContent).toBe(' highlight end');
    for (const span of spans) expect(span.style.whiteSpace).toBe('pre');
  });

  it('with announce the mark is presentational, so a reader does not add its own "highlighted"', async () => {
    const on = await make(`<empty-tortilla-mark announce>hit</empty-tortilla-mark>`);
    expect(on.root!.querySelector('mark')!.getAttribute('role')).toBe('presentation');
    const off = await make(`<empty-tortilla-mark>hit</empty-tortilla-mark>`);
    expect(off.root!.querySelector('mark')!.hasAttribute('role')).toBe(false);
  });

  it('accepts custom announcement wording', async () => {
    const page = await make(
      `<empty-tortilla-mark announce announce-start="début" announce-end="fin">x</empty-tortilla-mark>`,
    );
    expect(page.root!.textContent).toContain('début');
    expect(page.root!.textContent).toContain('fin');
  });

  it('passes axe', async () => {
    const page = await make(`<empty-tortilla-mark announce>hit</empty-tortilla-mark>`);
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });
});
