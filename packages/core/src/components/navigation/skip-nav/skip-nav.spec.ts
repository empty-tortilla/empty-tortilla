import { vi } from 'vitest';
import { newSpecPage, SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaSkipNav } from './skip-nav';
import { EmptyTortillaLink } from '../../display/link/link';

async function mount(
  attrs = '',
  after = '<main id="content"><h1>Page</h1></main>',
): Promise<SpecPage> {
  return newSpecPage({
    components: [EmptyTortillaSkipNav, EmptyTortillaLink],
    html: `<empty-tortilla-skip-nav ${attrs}></empty-tortilla-skip-nav>${after}`,
  });
}

const outer = (page: SpecPage) =>
  page.body.querySelector<HTMLElement>('[data-empty-tortilla-component-name="skip-nav"]')!;
const anchor = (page: SpecPage) =>
  page.body.querySelector<HTMLAnchorElement>('[data-part="link"] a')!;

describe('empty-tortilla-skip-nav', () => {
  it('renders a link to the main landmark, off-screen until focused', async () => {
    const page = await mount();
    expect(anchor(page).getAttribute('href')).toBe('#content');
    expect(anchor(page).textContent).toContain('Skip to content');
    expect(outer(page).getAttribute('data-state')).toBe('hidden');
    expect(outer(page).style.position).toBe('absolute');
    expect(outer(page).style.clip).toBe('rect(0, 0, 0, 0)');
  });

  it('gives a target without an id one, from the selector in `target`', async () => {
    const page = await mount('target="section.body"', '<section class="body">Text</section>');
    const target = page.body.querySelector('section.body')!;
    expect(target.id).toMatch(/^empty-tortilla-skip-target-/);
    expect(anchor(page).getAttribute('href')).toBe(`#${target.id}`);
  });

  it('becomes visible while focused and hides again after', async () => {
    const page = await mount();
    outer(page).dispatchEvent(new Event('focusin', { bubbles: true }));
    await page.waitForChanges();
    expect(outer(page).getAttribute('data-state')).toBe('visible');
    expect(outer(page).getAttribute('style')).toBeFalsy();
    outer(page).dispatchEvent(new Event('focusout', { bubbles: true }));
    await page.waitForChanges();
    expect(outer(page).getAttribute('data-state')).toBe('hidden');
  });

  it('hideUntilFocus=false keeps the link visible at rest', async () => {
    const page = await mount('hide-until-focus="false"');
    expect(outer(page).getAttribute('data-state')).toBe('visible');
    expect(outer(page).getAttribute('style')).toBeFalsy();
  });

  it('activating focuses the target, making it focusable first, and reports it', async () => {
    const page = await mount();
    const target = page.body.querySelector<HTMLElement>('#content')!;
    const focus = vi.fn();
    target.focus = focus;
    const spy = vi.fn();
    page.body
      .querySelector('empty-tortilla-skip-nav')!
      .addEventListener('emptyTortillaSkipNavSkip', spy);
    anchor(page).click();
    await page.waitForChanges();
    expect(target.getAttribute('tabindex')).toBe('-1');
    expect(target.getAttribute('data-skip-target')).toBe('true');
    expect(focus).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0].detail).toBe(target);
  });

  it('leaves an already focusable target alone', async () => {
    const page = await mount('', '<main id="content" tabindex="0">Page</main>');
    const target = page.body.querySelector<HTMLElement>('#content')!;
    target.focus = vi.fn();
    anchor(page).click();
    await page.waitForChanges();
    expect(target.getAttribute('tabindex')).toBe('0');
    expect(target.hasAttribute('data-skip-target')).toBe(false);
  });

  it('uses the label prop and the slot', async () => {
    const page = await mount('label="Jump to the article"');
    expect(anchor(page).textContent).toContain('Jump to the article');
    const slotted = await newSpecPage({
      components: [EmptyTortillaSkipNav, EmptyTortillaLink],
      html: `<empty-tortilla-skip-nav>Aller au contenu</empty-tortilla-skip-nav><main>x</main>`,
    });
    expect(slotted.body.querySelector('[data-part="link"]')!.textContent).toContain(
      'Aller au contenu',
    );
  });

  it('applies class props', async () => {
    const page = await mount('outer-class="sk" link-class="lk"');
    expect(outer(page).classList.contains('sk')).toBe(true);
    expect(anchor(page).classList.contains('lk')).toBe(true);
  });

  it('passes axe while hidden', async () => {
    // A plain target here: the axe harness supplies the page's own <main>.
    const page = await mount('target="#content"', '<div id="content"><h1>Page</h1></div>');
    expect(await axe(`<main>${page.body.innerHTML}</main>`)).toHaveNoViolations();
  });

  it('passes axe while visible', async () => {
    const page = await mount('target="#content"', '<div id="content"><h1>Page</h1></div>');
    outer(page).dispatchEvent(new Event('focusin', { bubbles: true }));
    await page.waitForChanges();
    expect(outer(page).getAttribute('data-state')).toBe('visible');
    expect(anchor(page).textContent).toContain('Skip to content');
    expect(await axe(`<main>${page.body.innerHTML}</main>`)).toHaveNoViolations();
  });
});
