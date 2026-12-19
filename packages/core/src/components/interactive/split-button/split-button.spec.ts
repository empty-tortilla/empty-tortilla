import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaSplitButton } from './split-button';
import { EmptyTortillaButtonGroup } from '../button-group/button-group';
import { EmptyTortillaButton } from '../button/button';

const COMPONENTS = [EmptyTortillaSplitButton, EmptyTortillaButtonGroup, EmptyTortillaButton];
const make = (html: string) => newSpecPage({ components: COMPONENTS, html });

describe('empty-tortilla-split-button', () => {
  it('composes a button group around the action and the menu', async () => {
    const page = await make(
      `<empty-tortilla-split-button label="Save"></empty-tortilla-split-button>`,
    );
    expect(page.root!.querySelector('empty-tortilla-button-group')).not.toBeNull();
    expect(page.root!.querySelector('[data-part="action"] empty-tortilla-button')).not.toBeNull();
    expect(
      page.root!.querySelector('[data-part="menu"] empty-tortilla-dropdown-menu'),
    ).not.toBeNull();
  });

  it('leaves the group unnamed by default: the two buttons name themselves', async () => {
    const page = await make(
      `<empty-tortilla-split-button label="Save"></empty-tortilla-split-button>`,
    );
    const group = page.root!.querySelector('empty-tortilla-button-group')!;
    // Named "Save", the group was read as "Save grouping, Save button".
    expect((group as any).ariaLabel ?? null).toBeNull();
    expect(group.querySelector('[role="group"]')!.hasAttribute('aria-label')).toBe(false);
  });

  it('lets the group name be set independently of the button text', async () => {
    const page = await make(
      `<empty-tortilla-split-button label="Save" group-label="Save actions"></empty-tortilla-split-button>`,
    );
    const group = page.root!.querySelector('empty-tortilla-button-group')!;
    expect(group.getAttribute('arialabel') ?? (group as any).ariaLabel).toBe('Save actions');
  });

  it('the label slot names the primary button, never the group', async () => {
    const page = await make(
      `<empty-tortilla-split-button label="Fallback"><span slot="label">Merge now</span></empty-tortilla-split-button>`,
    );
    const group = page.root!.querySelector('empty-tortilla-button-group')!;
    // The slotted label names the button, never the group.
    expect((group as any).ariaLabel ?? null).toBeNull();
    expect(page.root!.querySelector('[data-part="action"] button')!.textContent).toContain(
      'Merge now',
    );
  });

  it('gives the menu trigger a name distinct from the primary', async () => {
    const page = await make(
      `<empty-tortilla-split-button label="Save" menu-label="More save options"></empty-tortilla-split-button>`,
    );
    const menu = page.root!.querySelector('empty-tortilla-dropdown-menu')!;
    // Labelled the same as the primary it would announce as a second "Save"; labelled by its
    // glyph alone it would announce as just "button".
    expect(menu.getAttribute('triggerarialabel') ?? (menu as any).triggerAriaLabel).toBe(
      'More save options',
    );
  });

  it('defaults the menu name rather than leaving the trigger unnamed', async () => {
    const page = await make(
      `<empty-tortilla-split-button label="Save"></empty-tortilla-split-button>`,
    );
    const menu = page.root!.querySelector('empty-tortilla-dropdown-menu')!;
    expect(menu.getAttribute('triggerarialabel') ?? (menu as any).triggerAriaLabel).toBe(
      'More options',
    );
  });

  it('forwards disabled to both halves', async () => {
    const page = await make(
      `<empty-tortilla-split-button label="Save" disabled></empty-tortilla-split-button>`,
    );
    const button = page.root!.querySelector('empty-tortilla-button')!;
    const menu = page.root!.querySelector('empty-tortilla-dropdown-menu')!;
    expect(button.hasAttribute('disabled') || (button as any).disabled).toBeTruthy();
    expect(menu.hasAttribute('disabled') || (menu as any).disabled).toBeTruthy();
  });

  it('re-emits the primary click once, not twice', async () => {
    const page = await make(
      `<empty-tortilla-split-button label="Save"></empty-tortilla-split-button>`,
    );
    const seen: unknown[] = [];
    const leaked = vi.fn();
    page.root!.addEventListener('emptyTortillaSplitButtonClick', (e: Event) =>
      seen.push((e as CustomEvent).detail),
    );
    page.root!.addEventListener('emptyTortillaButtonClick', leaked);
    page
      .root!.querySelector('empty-tortilla-button')!
      .dispatchEvent(new CustomEvent('emptyTortillaButtonClick', { bubbles: true, detail: null }));
    await page.waitForChanges();
    // The composed button's own event is stopped at the child, so a consumer listening on the
    // host receives exactly one: the split button's.
    expect(seen).toHaveLength(1);
    expect(leaked).not.toHaveBeenCalled();
  });

  it('re-emits a menu selection with the same detail shape as dropdown-menu', async () => {
    const page = await make(
      `<empty-tortilla-split-button label="Save"></empty-tortilla-split-button>`,
    );
    const seen: unknown[] = [];
    page.root!.addEventListener('emptyTortillaSplitButtonSelect', (e: Event) =>
      seen.push((e as CustomEvent).detail),
    );
    page.root!.querySelector('empty-tortilla-dropdown-menu')!.dispatchEvent(
      new CustomEvent('emptyTortillaDropdownMenuSelect', {
        bubbles: true,
        detail: { value: 'as' },
      }),
    );
    await page.waitForChanges();
    // Reshaping a child's payload would make the two impossible to handle with one function.
    expect(seen).toEqual([{ value: 'as' }]);
  });

  it('forwards the placement and the button type', async () => {
    const page = await make(
      `<empty-tortilla-split-button label="Save" placement="top-start" type="submit"></empty-tortilla-split-button>`,
    );
    const menu = page.root!.querySelector('empty-tortilla-dropdown-menu')!;
    expect(menu.getAttribute('placement') ?? (menu as any).placement).toBe('top-start');
    const button = page.root!.querySelector('empty-tortilla-button')!;
    expect(button.getAttribute('type') ?? (button as any).type).toBe('submit');
  });

  it('forwards strategy and zIndex to the menu panel', async () => {
    const page = await make(
      `<empty-tortilla-split-button label="Save" strategy="fixed" z-index="40"></empty-tortilla-split-button>`,
    );
    const menu = page.root!.querySelector('empty-tortilla-dropdown-menu')!;
    expect(menu.getAttribute('strategy') ?? (menu as any).strategy).toBe('fixed');
    expect(String(menu.getAttribute('zindex') ?? (menu as any).zIndex)).toBe('40');
  });

  it('passes axe', async () => {
    const page = await make(
      `<empty-tortilla-split-button label="Save"></empty-tortilla-split-button>`,
    );
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });
});
