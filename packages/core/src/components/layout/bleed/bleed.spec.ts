import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaBleed } from './bleed';

const make = (html: string) => newSpecPage({ components: [EmptyTortillaBleed], html });

describe('empty-tortilla-bleed', () => {
  it('renders a plain wrapper with no margins when nothing is asked for', async () => {
    const page = await make(`<empty-tortilla-bleed>x</empty-tortilla-bleed>`);
    const root = page.root!.querySelector(
      '[data-empty-tortilla-component-name="bleed"]',
    ) as HTMLElement;
    expect(root.getAttribute('data-empty-tortilla-component-name')).toBe('bleed');
    expect(root.style.marginInline).toBe('');
    expect(root.style.marginBlock).toBe('');
  });

  it('negates the inline value into a logical margin', async () => {
    const page = await make(`<empty-tortilla-bleed inline="24px">x</empty-tortilla-bleed>`);
    const root = page.root!.querySelector(
      '[data-empty-tortilla-component-name="bleed"]',
    ) as HTMLElement;
    // margin-inline, not margin-left/right: it mirrors under RTL with no extra work.
    expect(root.style.marginInline).toBe('-24px');
  });

  it('negates the block value independently', async () => {
    const page = await make(`<empty-tortilla-bleed block="1rem">x</empty-tortilla-bleed>`);
    const root = page.root!.querySelector(
      '[data-empty-tortilla-component-name="bleed"]',
    ) as HTMLElement;
    expect(root.style.marginBlock).toBe('-1rem');
    expect(root.style.marginInline).toBe('');
  });

  it('un-negates an already-negative value rather than doubling it', async () => {
    const page = await make(`<empty-tortilla-bleed inline="-8px">x</empty-tortilla-bleed>`);
    const root = page.root!.querySelector(
      '[data-empty-tortilla-component-name="bleed"]',
    ) as HTMLElement;
    expect(root.style.marginInline).toBe('8px');
  });

  it('passes zero through untouched instead of emitting -0', async () => {
    const page = await make(`<empty-tortilla-bleed inline="0">x</empty-tortilla-bleed>`);
    const root = page.root!.querySelector(
      '[data-empty-tortilla-component-name="bleed"]',
    ) as HTMLElement;
    expect(root.style.marginInline).toBe('0');
  });

  it('negates calc(), var() and clamp() as calc(-1 * …), since a prefixed minus is invalid CSS', async () => {
    // `-calc(…)` / `-var(…)` is rejected by the browser (mock-doc does not validate CSS, so the
    // assertion is on the emitted text; bleed.e2e.ts reads the computed margin).
    const cases: [string, string][] = [
      ['calc(1rem + 2px)', 'calc(-1 * calc(1rem + 2px))'],
      ['var(--pad)', 'calc(-1 * var(--pad))'],
      ['clamp(8px, 5vw, 24px)', 'calc(-1 * clamp(8px, 5vw, 24px))'],
      ['-calc(4px)', 'calc(4px)'],
      // A vendor prefix is part of the name, not a minus to strip.
      ['-webkit-calc(4px)', 'calc(-1 * -webkit-calc(4px))'],
      ['24px 1rem', '-24px -1rem'],
    ];
    for (const [input, expected] of cases) {
      const page = await make(`<empty-tortilla-bleed inline="${input}">x</empty-tortilla-bleed>`);
      const root = page.root!.querySelector(
        '[data-empty-tortilla-component-name="bleed"]',
      ) as HTMLElement;
      expect(root.style.marginInline).toBe(expected);
    }
  });

  it('passes axe', async () => {
    const page = await make(`<empty-tortilla-bleed inline="16px">content</empty-tortilla-bleed>`);
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });
});
