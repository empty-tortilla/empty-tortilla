import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaDescriptions } from './descriptions';

const make = (html: string) => newSpecPage({ components: [EmptyTortillaDescriptions], html });

const withItems = async (html: string, items: unknown[]) => {
  const page = await make(html);
  page.rootInstance.items = items;
  await page.waitForChanges();
  return page;
};

describe('empty-tortilla-descriptions', () => {
  it('renders a real <dl>, which is the whole reason the component exists', async () => {
    const page = await make(`<empty-tortilla-descriptions></empty-tortilla-descriptions>`);
    const root = page.root!.querySelector('[data-empty-tortilla-component-name="descriptions"]')!;
    expect(root.tagName.toLowerCase()).toBe('dl');
  });

  it('renders each item as a <div>-grouped <dt>/<dd> pair', async () => {
    const page = await withItems(`<empty-tortilla-descriptions></empty-tortilla-descriptions>`, [
      { term: 'Plan', description: 'Pro' },
      { term: 'Seats', description: '12' },
    ]);
    const groups = page.root!.querySelectorAll('dl > [data-part="item"]');
    expect(groups).toHaveLength(2);
    expect(groups[0]!.tagName.toLowerCase()).toBe('div');
    expect(groups[0]!.querySelector('dt')!.textContent).toBe('Plan');
    expect(groups[0]!.querySelector('dd')!.textContent).toBe('Pro');
    expect(groups[1]!.querySelector('dt')!.textContent).toBe('Seats');
  });

  it('puts nothing but <div> groups directly inside the <dl>', async () => {
    // The <dl> content model allows only dt/dd/div/script/template. This is the constraint
    // that ruled out a per-item child component, so it gets an explicit test.
    const page = await withItems(`<empty-tortilla-descriptions></empty-tortilla-descriptions>`, [
      { term: 'A', description: 'B' },
    ]);
    const dl = page.root!.querySelector('dl')!;
    for (const child of Array.from(dl.children)) {
      expect(['div', 'dt', 'dd']).toContain(child.tagName.toLowerCase());
    }
  });

  it('projects rich content into the <dd> through a named slot', async () => {
    const page = await withItems(
      `<empty-tortilla-descriptions>
         <span slot="status" id="rich">Online</span>
       </empty-tortilla-descriptions>`,
      [{ term: 'Status', slot: 'status' }],
    );
    // The point of the projection design: the slotted element is *moved into* the <dd>,
    // where flow content is valid — not left between the <dl> and its pair. Assert on where
    // the element actually landed; Stencil's light-DOM slot polyfill leaves no <slot> behind.
    const rich = page.root!.querySelector('#rich')!;
    expect(rich.parentElement!.tagName.toLowerCase()).toBe('dd');
    expect(rich.parentElement!.getAttribute('data-part')).toBe('description');
  });

  it('projects a rich term through termSlot', async () => {
    const page = await withItems(
      `<empty-tortilla-descriptions><b slot="k">Plan</b></empty-tortilla-descriptions>`,
      [{ term: 'Plan', termSlot: 'k', description: 'Pro' }],
    );
    const b = page.root!.querySelector('b')!;
    expect(b.parentElement!.tagName.toLowerCase()).toBe('dt');
    // the string description still renders alongside the projected term
    expect(page.root!.querySelector('dd')!.textContent!.trim()).toBe('Pro');
  });

  it('falls back to the string fields when no slot is named', async () => {
    const page = await withItems(`<empty-tortilla-descriptions></empty-tortilla-descriptions>`, [
      { term: 'Plan', description: 'Pro' },
    ]);
    expect(page.root!.querySelector('dt')!.textContent).toBe('Plan');
    expect(page.root!.querySelector('dd')!.textContent).toBe('Pro');
  });

  it('renders an empty <dd> rather than "undefined" when a description is omitted', async () => {
    const page = await withItems(`<empty-tortilla-descriptions></empty-tortilla-descriptions>`, [
      { term: 'Plan' },
    ]);
    expect(page.root!.querySelector('dd')!.textContent).toBe('');
  });

  it('sets no inline styles at all under the default layout', async () => {
    const page = await make(`<empty-tortilla-descriptions></empty-tortilla-descriptions>`);
    const dl = page.root!.querySelector('dl')! as HTMLElement;
    // "Headless" has to mean something: with layout="none" the component contributes nothing
    // the consumer then has to override.
    expect(dl.getAttribute('style')).toBeNull();
  });

  it('applies a grid only when layout="grid" is opted into', async () => {
    const page = await make(
      `<empty-tortilla-descriptions layout="grid" columns="3" gap="1rem"></empty-tortilla-descriptions>`,
    );
    const dl = page.root!.querySelector('dl')! as HTMLElement;
    expect(dl.style.display).toBe('grid');
    expect(dl.style.gridTemplateColumns).toBe('repeat(3, minmax(0, 1fr))');
    expect(dl.style.gap).toBe('1rem');
  });

  it('never emits fewer than one grid track, whatever columns says', async () => {
    const page = await make(
      `<empty-tortilla-descriptions layout="grid" columns="0"></empty-tortilla-descriptions>`,
    );
    const dl = page.root!.querySelector('dl')! as HTMLElement;
    expect(dl.style.gridTemplateColumns).toBe('repeat(1, minmax(0, 1fr))');
  });

  it('publishes orientation on the dl and nowhere else', async () => {
    const page = await withItems(
      `<empty-tortilla-descriptions orientation="horizontal"></empty-tortilla-descriptions>`,
      [{ term: 'A', description: 'B' }],
    );
    const dl = page.root!.querySelector('dl')!;
    expect(dl.getAttribute('data-orientation')).toBe('horizontal');
    expect(dl.querySelector('[data-part="item"]')!.hasAttribute('data-orientation')).toBe(false);
  });

  it('defaults to vertical orientation', async () => {
    const page = await make(`<empty-tortilla-descriptions></empty-tortilla-descriptions>`);
    expect(page.root!.querySelector('dl')!.getAttribute('data-orientation')).toBe('vertical');
  });

  it('forwards class props to the parts they name', async () => {
    const page = await withItems(
      `<empty-tortilla-descriptions outer-class="dl" item-class="pair" term-class="k" description-class="v"></empty-tortilla-descriptions>`,
      [{ term: 'A', description: 'B' }],
    );
    expect(page.root!.querySelector('dl')!.className).toContain('dl');
    expect(page.root!.querySelector('[data-part="item"]')!.className).toContain('pair');
    expect(page.root!.querySelector('[data-part="term"]')!.className).toContain('k');
    expect(page.root!.querySelector('[data-part="description"]')!.className).toContain('v');
  });

  it('renders no pairs, and no stray markup, with no items', async () => {
    const page = await make(`<empty-tortilla-descriptions></empty-tortilla-descriptions>`);
    expect(page.root!.querySelectorAll('[data-part="item"]')).toHaveLength(0);
    expect(page.root!.querySelector('dl')!.children).toHaveLength(0);
  });

  it('passes axe', async () => {
    const page = await withItems(`<empty-tortilla-descriptions></empty-tortilla-descriptions>`, [
      { term: 'Plan', description: 'Pro' },
      { term: 'Seats', description: '12' },
    ]);
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });

  it('passes axe with projected rich content, which is the case that failed with a child component', async () => {
    const page = await withItems(
      `<empty-tortilla-descriptions><span slot="s">Online</span></empty-tortilla-descriptions>`,
      [{ term: 'Status', slot: 's' }],
    );
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });
});
