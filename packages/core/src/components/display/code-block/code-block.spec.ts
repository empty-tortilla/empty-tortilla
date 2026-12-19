import { newSpecPage, type SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaCodeBlock } from './code-block';

const make = (html: string) => newSpecPage({ components: [EmptyTortillaCodeBlock], html });
const pre = (page: SpecPage) => page.root!.querySelector<HTMLElement>('[data-part="pre"]')!;

describe('empty-tortilla-code-block', () => {
  it('renders <pre><code>, which is what carries the semantics', async () => {
    const page = await make(
      `<empty-tortilla-code-block code="const x = 1;"></empty-tortilla-code-block>`,
    );
    expect(pre(page).tagName.toLowerCase()).toBe('pre');
    const code = page.root!.querySelector('[data-part="code"]')!;
    expect(code.tagName.toLowerCase()).toBe('code');
    expect(code.textContent).toContain('const x = 1;');
  });

  it('prefers slotted markup over the code prop, for pre-highlighted HTML', async () => {
    const page = await make(
      `<empty-tortilla-code-block code="ignored"><span class="tok">highlighted</span></empty-tortilla-code-block>`,
    );
    // The whole reason there is no highlighting engine here: the consumer brings their own.
    expect(page.root!.querySelector('.tok')).not.toBeNull();
  });

  it('publishes the language both ways highlighters expect', async () => {
    const page = await make(
      `<empty-tortilla-code-block language="ts" code="x"></empty-tortilla-code-block>`,
    );
    expect(
      page
        .root!.querySelector('[data-empty-tortilla-component-name="code-block"]')!
        .getAttribute('data-language'),
    ).toBe('ts');
    expect(page.root!.querySelector('[data-part="code"]')!.className).toContain('language-ts');
  });

  it('adds no language class when none is given', async () => {
    const page = await make(`<empty-tortilla-code-block code="x"></empty-tortilla-code-block>`);
    expect(page.root!.querySelector('[data-part="code"]')!.className).not.toContain('language-');
  });

  describe('keyboard reachability', () => {
    // Whether a block overflows is layout, which mock-doc has none of: the measured region
    // (utils/scroll-region, tabindex + role + name only while it really scrolls) is covered in
    // code-block.e2e.ts. Here: nothing is granted statically.
    it('gives an unwrapped block no tab stop until it is measured to overflow', async () => {
      const page = await make(`<empty-tortilla-code-block code="x"></empty-tortilla-code-block>`);
      expect(pre(page).hasAttribute('tabindex')).toBe(false);
      expect(pre(page).hasAttribute('role')).toBe(false);
      expect(pre(page).hasAttribute('aria-label')).toBe(false);
      // The scroll container itself is still set up, so the measurement can find it.
      expect(pre(page).style.overflow).toBe('auto');
    });

    it('adds no tab stop to a block that cannot scroll', async () => {
      const page = await make(
        `<empty-tortilla-code-block code="x" wrap></empty-tortilla-code-block>`,
      );
      // A tabindex on a block that never overflows is a stop that does nothing.
      expect(pre(page).hasAttribute('tabindex')).toBe(false);
      expect(pre(page).hasAttribute('role')).toBe(false);
    });
  });

  describe('line numbers', () => {
    it('renders one per line', async () => {
      const page = await make(
        `<empty-tortilla-code-block show-line-numbers code="a\nb\nc"></empty-tortilla-code-block>`,
      );
      const nums = page.root!.querySelectorAll('[data-part="line-number"]');
      expect(nums).toHaveLength(3);
      expect(nums[0]!.textContent).toBe('1');
      expect(nums[2]!.textContent).toBe('3');
    });

    it('does not count a trailing newline as an extra line', async () => {
      const page = await make(
        `<empty-tortilla-code-block show-line-numbers code="a\nb\n"></empty-tortilla-code-block>`,
      );
      // A terminating newline would otherwise give every block a phantom number.
      expect(page.root!.querySelectorAll('[data-part="line-number"]')).toHaveLength(2);
    });

    it('can start from another number', async () => {
      const page = await make(
        `<empty-tortilla-code-block show-line-numbers start-line="42" code="a\nb"></empty-tortilla-code-block>`,
      );
      const nums = page.root!.querySelectorAll('[data-part="line-number"]');
      expect(nums[0]!.textContent).toBe('42');
      expect(nums[1]!.textContent).toBe('43');
    });

    it('keeps them out of the accessibility tree and out of a selection', async () => {
      const page = await make(
        `<empty-tortilla-code-block show-line-numbers code="a\nb"></empty-tortilla-code-block>`,
      );
      const gutter = page.root!.querySelector<HTMLElement>('[data-part="line-numbers"]')!;
      // A paste that brings the numbers with it is worse than having no numbers.
      expect(gutter.getAttribute('aria-hidden')).toBe('true');
      expect(gutter.style.userSelect).toBe('none');
    });

    it('pairs every number with its own line, so a wrapped line keeps its number beside it', async () => {
      const page = await make(
        `<empty-tortilla-code-block show-line-numbers wrap code="const a = 1;\nconst b = 2;\nconst c = 3;"></empty-tortilla-code-block>`,
      );
      const code = page.root!.querySelector('[data-part="code"]')!;
      const lines = code.querySelectorAll('[data-part="line"]');
      expect(lines).toHaveLength(3);
      expect(lines[1]!.textContent).toBe('const b = 2;\n');
      // Copying the code copies the code: the per-line spans add no characters.
      expect(code.textContent).toBe('const a = 1;\nconst b = 2;\nconst c = 3;');
      // One grid: the gutter and the code share its rows, one row per line.
      expect(pre(page).style.display).toBe('grid');
      const gutter = page.root!.querySelector<HTMLElement>('[data-part="line-numbers"]')!;
      expect(gutter.style.gridTemplateRows).toBe('subgrid');
      expect((code as HTMLElement).style.gridTemplateRows).toBe('subgrid');
      expect(gutter.style.float).toBe('');
    });

    it('renders no gutter without the prop, or with no code to number', async () => {
      const off = await make(`<empty-tortilla-code-block code="a"></empty-tortilla-code-block>`);
      expect(off.root!.querySelector('[data-part="line-numbers"]')).toBeNull();
      const empty = await make(
        `<empty-tortilla-code-block show-line-numbers></empty-tortilla-code-block>`,
      );
      expect(empty.root!.querySelector('[data-part="line-numbers"]')).toBeNull();
    });
  });

  it('wraps instead of scrolling when asked', async () => {
    const page = await make(
      `<empty-tortilla-code-block wrap code="x"></empty-tortilla-code-block>`,
    );
    expect(pre(page).style.whiteSpace).toBe('pre-wrap');
  });

  it('slots actions over the block', async () => {
    const page = await make(
      `<empty-tortilla-code-block code="x"><button slot="actions" id="copy">Copy</button></empty-tortilla-code-block>`,
    );
    expect(page.root!.querySelector('[data-part="actions"] #copy')).not.toBeNull();
  });

  it('passes axe', async () => {
    const page = await make(
      `<empty-tortilla-code-block language="ts" show-line-numbers max-height="200px" code="const x = 1;\nconst y = 2;"></empty-tortilla-code-block>`,
    );
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });

  it('renders the code left to right on a right-to-left page', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaCodeBlock],
      html: `<div dir="rtl"><empty-tortilla-code-block code="x = 1;"></empty-tortilla-code-block></div>`,
    });
    expect(page.body.querySelector('[data-part="pre"]')!.getAttribute('dir')).toBe('ltr');
  });
});
