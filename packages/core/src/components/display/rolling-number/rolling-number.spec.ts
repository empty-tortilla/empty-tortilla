import { newSpecPage, SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaRollingNumber } from './rolling-number';

async function mount(attrs = ''): Promise<SpecPage> {
  return newSpecPage({
    components: [EmptyTortillaRollingNumber],
    html: `<empty-tortilla-rolling-number ${attrs}></empty-tortilla-rolling-number>`,
  });
}

const outer = (page: SpecPage) =>
  page.root!.querySelector<HTMLElement>('[data-empty-tortilla-component-name="rolling-number"]')!;
const digits = (page: SpecPage) =>
  Array.from(page.root!.querySelectorAll<HTMLElement>('[data-part="digit"]'));
const chars = (page: SpecPage) =>
  Array.from(page.root!.querySelectorAll<HTMLElement>('[data-part="char"]')).map(
    (c) => c.textContent,
  );
const spoken = (page: SpecPage) => page.root!.querySelector('[data-part="value"]')!.textContent;

describe('empty-tortilla-rolling-number', () => {
  it('splits the formatted value into digit columns and static characters', async () => {
    const page = await mount('value="1234"');
    expect(digits(page).map((d) => d.getAttribute('data-digit'))).toEqual(['1', '2', '3', '4']);
    expect(chars(page)).toEqual([',']);
    expect(spoken(page)).toBe('1,234');
    expect(outer(page).getAttribute('data-state')).toBe('idle');
  });

  it('each column holds a 0–9 strip translated to its figure, hidden from assistive tech', async () => {
    const page = await mount('value="7"');
    const col = digits(page)[0];
    expect(col.getAttribute('aria-hidden')).toBe('true');
    const strip = col.querySelector<HTMLElement>('[data-part="strip"]')!;
    expect(strip.children).toHaveLength(10);
    expect(strip.children[9].textContent).toBe('9');
    expect(strip.style.transform).toBe('translateY(-70%)');
  });

  it('the strip takes no pointer events: it is decoration, taller than its clipped column', async () => {
    const page = await mount('value="1234"');
    for (const strip of page.root!.querySelectorAll<HTMLElement>('[data-part="strip"]'))
      expect(strip.style.pointerEvents).toBe('none');
  });

  it('formats through Intl with locale and numberFormat', async () => {
    const page = await mount('value="1234.5" locale="de-DE"');
    expect(spoken(page)).toBe('1.234,5');
    (page.root as any).numberFormat = { style: 'currency', currency: 'EUR' };
    await page.waitForChanges();
    expect(spoken(page)!.replace(/\s/g, ' ')).toBe('1.234,50 €');
    expect(digits(page)).toHaveLength(6);
  });

  it('reads numberFormat from a JSON attribute and the locale from the page when unset', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaRollingNumber],
      html: `<div lang="de-DE"><empty-tortilla-rolling-number value="1234.5" number-format='{"style":"currency","currency":"EUR"}'></empty-tortilla-rolling-number></div>`,
    });
    const el = page.body.querySelector('empty-tortilla-rolling-number')!;
    expect(el.querySelector('[data-part="value"]')!.textContent!.replace(/\s/g, ' ')).toBe(
      '1.234,50 €',
    );
  });

  it('a value change re-renders the columns and moves the strips', async () => {
    const page = await mount('value="19" disable-animations');
    (page.root as any).value = 20;
    await page.waitForChanges();
    expect(digits(page).map((d) => d.getAttribute('data-digit'))).toEqual(['2', '0']);
    const strips = digits(page).map(
      (d) => d.querySelector<HTMLElement>('[data-part="strip"]')!.style.transform,
    );
    expect(strips).toEqual(['translateY(-20%)', 'translateY(0%)']);
    expect(spoken(page)).toBe('20');
    (page.root as any).value = 105;
    await page.waitForChanges();
    expect(digits(page)).toHaveLength(3);
    expect(spoken(page)).toBe('105');
  });

  it('applies class props', async () => {
    const page = await mount(
      'value="12" outer-class="o" digit-class="d" strip-class="s" char-class="c"',
    );
    (page.root as any).numberFormat = { style: 'percent' };
    await page.waitForChanges();
    expect(outer(page).classList.contains('o')).toBe(true);
    expect(digits(page)[0].classList.contains('d')).toBe(true);
    expect(digits(page)[0].querySelector('[data-part="strip"]')!.classList.contains('s')).toBe(
      true,
    );
    expect(page.root!.querySelector('[data-part="char"]')!.classList.contains('c')).toBe(true);
    expect(spoken(page)).toBe('1,200%');
  });

  it('passes axe', async () => {
    const page = await mount('value="1234"');
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });
});
