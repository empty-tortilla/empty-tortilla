import { newSpecPage } from '@stencil/core/testing';
import { vi } from 'vitest';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaAvatarGroup } from './avatar-group';
import { EmptyTortillaAvatar } from '../avatar/avatar';
import { EmptyTortillaImage } from '../image/image';
import { EmptyTortillaDialog } from '../../overlay/dialog/dialog';
import { EmptyTortillaFocusTrap } from '../../interactive/focus-trap/focus-trap';
import { EmptyTortillaPopover } from '../../overlay/popover/popover';

const COMPONENTS = [EmptyTortillaAvatarGroup, EmptyTortillaAvatar, EmptyTortillaImage];
// The popover/dialog overflow actions compose those components, so they have to
// be registered on the spec page too.
const OVERLAY_COMPONENTS = [
  ...COMPONENTS,
  EmptyTortillaDialog,
  EmptyTortillaFocusTrap,
  EmptyTortillaPopover,
];

const THREE_AVATARS = `
  <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
  <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
  <empty-tortilla-avatar name="Katherine Johnson"></empty-tortilla-avatar>`;

const hiddenItems = (root: HTMLElement) =>
  Array.from(root.querySelectorAll('empty-tortilla-avatar')).filter(
    (a) => a.hasAttribute('hidden') && !a.closest('[data-part="overflow"]'),
  );

describe('empty-tortilla-avatar-group', () => {
  describe('rendering', () => {
    it('renders its outer element', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group>
          <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
          <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
        </empty-tortilla-avatar-group>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="avatar-group"]'),
      ).not.toBeNull();
    });

    it('does not render an overflow part when max is unset', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group>
          <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
          <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
        </empty-tortilla-avatar-group>`,
      });
      expect(page.root!.querySelector('[data-part="overflow"]')).toBeNull();
      const avatars = page.root!.querySelectorAll('empty-tortilla-avatar');
      avatars.forEach((a) => expect(a.hasAttribute('hidden')).toBe(false));
    });

    it('does not render an overflow part when item count is within max', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="5">
          <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
          <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
        </empty-tortilla-avatar-group>`,
      });
      expect(page.root!.querySelector('[data-part="overflow"]')).toBeNull();
    });

    it('hides items beyond max and renders a +N overflow indicator', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="2">
          <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
          <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
          <empty-tortilla-avatar name="Katherine Johnson"></empty-tortilla-avatar>
          <empty-tortilla-avatar name="Margaret Hamilton"></empty-tortilla-avatar>
        </empty-tortilla-avatar-group>`,
      });
      const avatars = Array.from(page.root!.querySelectorAll('empty-tortilla-avatar'));
      // 4 real avatars + the overflow indicator's own inner avatar = 5.
      expect(avatars).toHaveLength(5);
      expect(avatars[0].hasAttribute('hidden')).toBe(false);
      expect(avatars[1].hasAttribute('hidden')).toBe(false);
      expect(avatars[2].hasAttribute('hidden')).toBe(true);
      expect(avatars[3].hasAttribute('hidden')).toBe(true);

      const overflow = page.root!.querySelector('[data-part="overflow"]');
      expect(overflow).not.toBeNull();
      expect(overflow!.textContent).toContain('+2');
    });

    it('renders the overflow indicator as a real focusable, labeled button', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1">
          <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
          <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
          <empty-tortilla-avatar name="Katherine Johnson"></empty-tortilla-avatar>
        </empty-tortilla-avatar-group>`,
      });
      const overflow = page.root!.querySelector('[data-part="overflow"]')!;
      expect(overflow.tagName).toBe('BUTTON');
      expect(overflow.getAttribute('type')).toBe('button');
      expect(overflow.getAttribute('aria-label')).toBe('+2 more');
    });

    it('emits emptyTortillaAvatarGroupOverflowClick with the current count when clicked', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1">
          <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
          <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
          <empty-tortilla-avatar name="Katherine Johnson"></empty-tortilla-avatar>
        </empty-tortilla-avatar-group>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaAvatarGroupOverflowClick', spy);
      page.root!.querySelector('[data-part="overflow"]')!.dispatchEvent(new MouseEvent('click'));
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toEqual({ count: 2 });
    });

    it('renders custom overflow slot content instead of the +N fallback', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1">
          <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
          <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
          <span slot="overflow">More…</span>
        </empty-tortilla-avatar-group>`,
      });
      const overflow = page.root!.querySelector('[data-part="overflow"]')!;
      expect(overflow.textContent).toContain('More…');
    });

    it('applies outerClass, overflowClass, overflowAvatarClass', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group
          max="1"
          outer-class="root-x"
          overflow-class="overflow-x"
          overflow-avatar-class="overflow-avatar-x"
        >
          <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
          <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
        </empty-tortilla-avatar-group>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="avatar-group"]')!.className,
      ).toBe('root-x');
      expect(page.root!.querySelector('[data-part="overflow"]')!.className).toBe('overflow-x');
      const overflowAvatarRoot = page.root!.querySelector(
        '[data-part="overflow"] [data-empty-tortilla-component-name="avatar"]',
      )!;
      expect(overflowAvatarRoot.className).toBe('overflow-avatar-x');
    });
  });

  describe('overflowAction', () => {
    it('defaults to "none": clicking reveals nothing and claims no expand semantics', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1">${THREE_AVATARS}</empty-tortilla-avatar-group>`,
      });
      const overflow = page.root!.querySelector('[data-part="overflow"]')!;
      expect(overflow.hasAttribute('aria-expanded')).toBe(false);
      overflow.dispatchEvent(new MouseEvent('click'));
      await page.waitForChanges();
      expect(hiddenItems(page.root!)).toHaveLength(2);
    });

    it('"expand": clicking un-hides the overflowed items and re-collapses on a second click', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="expand">${THREE_AVATARS}</empty-tortilla-avatar-group>`,
      });
      const overflow = page.root!.querySelector('[data-part="overflow"]')!;
      expect(overflow.getAttribute('aria-expanded')).toBe('false');
      expect(hiddenItems(page.root!)).toHaveLength(2);

      overflow.dispatchEvent(new MouseEvent('click'));
      await page.waitForChanges();
      expect(hiddenItems(page.root!)).toHaveLength(0);
      // The count still measures the group against `max`, so the indicator stays
      // rendered — now as the collapse control.
      expect(overflow.getAttribute('aria-expanded')).toBe('true');
      expect(overflow.getAttribute('aria-label')).toBe('Show fewer');
      expect(overflow.textContent).toContain('Show fewer');
      expect((page.root as HTMLElement).hasAttribute('open')).toBe(true);

      overflow.dispatchEvent(new MouseEvent('click'));
      await page.waitForChanges();
      expect(hiddenItems(page.root!)).toHaveLength(2);
      expect(overflow.getAttribute('aria-label')).toBe('+2 more');
      expect(overflow.textContent).toContain('+2');
    });

    it('"expand": inline display:none is cleared on expand and restored on collapse', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="expand">${THREE_AVATARS}</empty-tortilla-avatar-group>`,
      });
      const items = Array.from(page.root!.querySelectorAll('empty-tortilla-avatar')).filter(
        (a) => !a.closest('[data-part="overflow"]'),
      ) as HTMLElement[];
      expect(items[2].style.display).toBe('none');

      page.root!.querySelector('[data-part="overflow"]')!.dispatchEvent(new MouseEvent('click'));
      await page.waitForChanges();
      expect(items[2].style.display).toBe('');

      page.root!.querySelector('[data-part="overflow"]')!.dispatchEvent(new MouseEvent('click'));
      await page.waitForChanges();
      expect(items[2].style.display).toBe('none');
    });

    it('"expand": emits emptyTortillaAvatarGroupOpenChange on open and close', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="expand">${THREE_AVATARS}</empty-tortilla-avatar-group>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaAvatarGroupOpenChange', spy);
      const overflow = page.root!.querySelector('[data-part="overflow"]')!;

      overflow.dispatchEvent(new MouseEvent('click'));
      await page.waitForChanges();
      overflow.dispatchEvent(new MouseEvent('click'));
      await page.waitForChanges();

      expect(spy).toHaveBeenCalledTimes(2);
      expect(spy.mock.calls[0][0].detail).toBe(true);
      expect(spy.mock.calls[1][0].detail).toBe(false);
    });

    it('fires no OpenChange at load or for a write to open, show() or hide()', async () => {
      const spy = vi.fn();
      const page = await newSpecPage({ components: COMPONENTS, html: `` });
      page.doc.addEventListener('emptyTortillaAvatarGroupOpenChange', spy);
      page.body.innerHTML = `<empty-tortilla-avatar-group max="1" overflow-action="expand" default-open>${THREE_AVATARS}</empty-tortilla-avatar-group>`;
      await page.waitForChanges();
      const group = page.body.querySelector('empty-tortilla-avatar-group') as HTMLElement & {
        open?: boolean;
        show(): Promise<void>;
        hide(): Promise<void>;
      };
      expect(group.open).toBe(true);
      expect(hiddenItems(group)).toHaveLength(0);
      await group.hide();
      await page.waitForChanges();
      expect(group.open).toBe(false);
      expect(hiddenItems(group)).toHaveLength(2);
      await group.show();
      group.open = false;
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
    });

    it('forwards strategy, zIndex and offset to the overflow popover', async () => {
      const page = await newSpecPage({
        components: [...COMPONENTS, EmptyTortillaPopover],
        html: `<empty-tortilla-avatar-group max="1" overflow-action="popover" strategy="fixed" z-index="40" offset="12">${THREE_AVATARS}</empty-tortilla-avatar-group>`,
      });
      const popover = page.root!.querySelector('empty-tortilla-popover') as HTMLElement & {
        strategy?: string;
        zIndex?: number;
        offset?: number;
      };
      expect(popover.strategy).toBe('fixed');
      expect(popover.zIndex).toBe(40);
      expect(popover.offset).toBe(12);
    });

    it('"expand": still emits emptyTortillaAvatarGroupOverflowClick alongside the built-in toggle', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="expand">${THREE_AVATARS}</empty-tortilla-avatar-group>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaAvatarGroupOverflowClick', spy);
      page.root!.querySelector('[data-part="overflow"]')!.dispatchEvent(new MouseEvent('click'));
      await page.waitForChanges();
      expect(spy.mock.calls[0][0].detail).toEqual({ count: 2 });
    });

    it('"expand": setting the open prop expands without a click', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="expand">${THREE_AVATARS}</empty-tortilla-avatar-group>`,
      });
      (page.root as HTMLEmptyTortillaAvatarGroupElement).open = true;
      await page.waitForChanges();
      expect(hiddenItems(page.root!)).toHaveLength(0);
    });

    it('"expand": renders both indicator faces and toggles them with hidden', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="expand">${THREE_AVATARS}</empty-tortilla-avatar-group>`,
      });
      const count = () => page.root!.querySelector('[data-part="overflow-count"]')!;
      const collapse = () => page.root!.querySelector('[data-part="overflow-collapse"]')!;
      expect(count().hasAttribute('hidden')).toBe(false);
      expect(collapse().hasAttribute('hidden')).toBe(true);

      page.root!.querySelector('[data-part="overflow"]')!.dispatchEvent(new MouseEvent('click'));
      await page.waitForChanges();
      expect(count().hasAttribute('hidden')).toBe(true);
      expect(collapse().hasAttribute('hidden')).toBe(false);
    });

    it('does not render the two-face markup for the other actions', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1">${THREE_AVATARS}</empty-tortilla-avatar-group>`,
      });
      expect(page.root!.querySelector('[data-part="overflow-collapse"]')).toBeNull();
      expect(page.root!.querySelector('[data-part="overflow"]')!.textContent).toContain('+2');
    });

    it('"expand": renders the collapse slot instead of collapseLabel while expanded', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="expand" open>
          ${THREE_AVATARS}
          <span slot="collapse">&minus;</span>
        </empty-tortilla-avatar-group>`,
      });
      const overflow = page.root!.querySelector('[data-part="overflow"]')!;
      // Visible content comes from the slot; the accessible name stays wordy.
      expect(overflow.textContent).toContain('\u2212');
      expect(overflow.getAttribute('aria-label')).toBe('Show fewer');
    });

    it('"expand": collapseLabel overrides the collapsed-state label', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="expand" open collapse-label="Hide extras">${THREE_AVATARS}</empty-tortilla-avatar-group>`,
      });
      expect(page.root!.querySelector('[data-part="overflow"]')!.getAttribute('aria-label')).toBe(
        'Hide extras',
      );
    });

    it('re-hides expanded items when overflowAction switches away from "expand"', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="expand" open>${THREE_AVATARS}</empty-tortilla-avatar-group>`,
      });
      expect(hiddenItems(page.root!)).toHaveLength(0);
      (page.root as HTMLEmptyTortillaAvatarGroupElement).overflowAction = 'none';
      await page.waitForChanges();
      expect(hiddenItems(page.root!)).toHaveLength(2);
    });

    it('"dialog": wraps the indicator in a dialog and lists the hidden names', async () => {
      const page = await newSpecPage({
        components: OVERLAY_COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="dialog">${THREE_AVATARS}</empty-tortilla-avatar-group>`,
      });
      const dialog = page.root!.querySelector('empty-tortilla-dialog')!;
      expect(dialog).not.toBeNull();
      const overflow = page.root!.querySelector('[data-part="overflow"]')!;
      expect(dialog.contains(overflow)).toBe(true);
      expect(overflow.getAttribute('slot')).toBe('trigger');
      // Items stay hidden in the group — the panel is the reveal, not the row.
      expect(hiddenItems(page.root!)).toHaveLength(2);

      const names = Array.from(dialog.querySelectorAll('[data-part="overflow-item"]')).map((li) =>
        li.textContent!.trim(),
      );
      expect(names).toEqual(['Grace Hopper', 'Katherine Johnson']);
      expect(dialog.querySelector('[data-part="title"]')!.textContent).toContain('2 more');
    });

    it('"dialog": only the composed dialog\'s own close closes it, not one bubbling from inside', async () => {
      const page = await newSpecPage({
        components: OVERLAY_COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="dialog" open>${THREE_AVATARS}<div slot="overflow-content"><span id="inner">x</span></div></empty-tortilla-avatar-group>`,
      });
      const group = page.root as HTMLElement & { open?: boolean };
      expect(group.open).toBe(true);
      const leaked: string[] = [];
      group.addEventListener('emptyTortillaDialogClose', () => leaked.push('close'));
      page
        .root!.querySelector('#inner')!
        .dispatchEvent(new CustomEvent('emptyTortillaDialogClose', { bubbles: true }));
      await page.waitForChanges();
      expect(group.open).toBe(true);
      // A nested dialog's close keeps bubbling: it is not the group's to swallow.
      expect(leaked).toEqual(['close']);
      const dialog = page.root!.querySelector('empty-tortilla-dialog')!;
      dialog.dispatchEvent(new CustomEvent('emptyTortillaDialogClose', { bubbles: true }));
      await page.waitForChanges();
      expect(group.open).toBe(false);
      // The dialog's own close still bubbles out of the group, as it always has.
      expect(leaked.length).toBeGreaterThan(1);
    });

    it('lists names set as properties, not the rendered initials', async () => {
      const page = await newSpecPage({
        components: OVERLAY_COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="dialog"></empty-tortilla-avatar-group>`,
      });
      for (const name of ['Ada Lovelace', 'Grace Hopper', 'Alan Turing']) {
        const a = page.doc.createElement('empty-tortilla-avatar') as HTMLElement & {
          name?: string;
        };
        a.name = name;
        page.root!.appendChild(a);
      }
      await page.waitForChanges();
      (page.root as any).open = true;
      await page.waitForChanges();
      const names = Array.from(page.root!.querySelectorAll('[data-part="overflow-item"]')).map(
        (li) => li.textContent!.trim(),
      );
      expect(names).toEqual(['Grace Hopper', 'Alan Turing']);
    });

    it('"dialog": renders a fallback list even for a single unnamed hidden avatar', async () => {
      const page = await newSpecPage({
        components: OVERLAY_COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="dialog">
          <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
          <empty-tortilla-avatar></empty-tortilla-avatar>
        </empty-tortilla-avatar-group>`,
      });
      expect(page.root!.querySelectorAll('[data-part="overflow-item"]')).toHaveLength(1);
    });

    it('"dialog": overflowHeading overrides the default panel heading', async () => {
      const page = await newSpecPage({
        components: OVERLAY_COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="dialog" overflow-heading="Everyone on this task">${THREE_AVATARS}</empty-tortilla-avatar-group>`,
      });
      expect(page.root!.querySelector('[data-part="title"]')!.textContent).toContain(
        'Everyone on this task',
      );
    });

    it('does not count avatars inside overflow-content as group items', async () => {
      const page = await newSpecPage({
        components: OVERLAY_COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="dialog">
          ${THREE_AVATARS}
          <ul slot="overflow-content">
            <li><empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar></li>
            <li><empty-tortilla-avatar name="Katherine Johnson"></empty-tortilla-avatar></li>
          </ul>
        </empty-tortilla-avatar-group>`,
      });
      // 3 real items, 1 shown → "+2", not "+4"; and the panel's own avatars are
      // never hidden, whatever their position in the subtree.
      expect(page.root!.querySelector('[data-part="overflow"]')!.textContent).toContain('+2');
      const panelAvatars = Array.from(
        page.root!.querySelectorAll('[slot="overflow-content"] empty-tortilla-avatar'),
      );
      expect(panelAvatars).toHaveLength(2);
      panelAvatars.forEach((a) => expect(a.hasAttribute('hidden')).toBe(false));
    });

    it('does not count overflow-content avatars while the action is "expand"', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="expand">
          ${THREE_AVATARS}
          <ul slot="overflow-content">
            <li><empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar></li>
          </ul>
        </empty-tortilla-avatar-group>`,
      });
      expect(page.root!.querySelector('[data-part="overflow-count"]')!.textContent).toBe('+2');
    });

    it("writes the overflow count in the locale's digits", async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="expand" locale="ar-EG">
          ${THREE_AVATARS}
          <ul slot="overflow-content">
            <li><empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar></li>
          </ul>
        </empty-tortilla-avatar-group>`,
      });
      const two = (2).toLocaleString('ar-EG');
      expect(page.root!.querySelector('[data-part="overflow-count"]')!.textContent).toBe(`+${two}`);
      expect(page.root!.querySelector('[data-part="overflow"]')!.getAttribute('aria-label')).toBe(
        `+${two} more`,
      );
    });

    it('"dialog": overflow-content slot replaces the fallback name list', async () => {
      const page = await newSpecPage({
        components: OVERLAY_COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="dialog">
          ${THREE_AVATARS}
          <div slot="overflow-content">Custom member list</div>
        </empty-tortilla-avatar-group>`,
      });
      const dialog = page.root!.querySelector('empty-tortilla-dialog')!;
      expect(dialog.querySelector('[data-part="overflow-list"]')).toBeNull();
      expect(dialog.textContent).toContain('Custom member list');
    });

    it('"popover": wraps the indicator in a popover trigger and labels the panel', async () => {
      const page = await newSpecPage({
        components: OVERLAY_COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="popover">${THREE_AVATARS}</empty-tortilla-avatar-group>`,
      });
      const popover = page.root!.querySelector('empty-tortilla-popover')!;
      expect(popover).not.toBeNull();
      const overflow = page.root!.querySelector('[data-part="overflow"]')!;
      expect(overflow.getAttribute('slot')).toBe('trigger');
      const panel = popover.querySelector('[data-part="panel"]')!;
      expect(panel.getAttribute('aria-label')).toBe('2 more');
      expect(panel.textContent).toContain('Grace Hopper');
    });

    it('"popover": mirrors the panel open state back onto the group', async () => {
      const page = await newSpecPage({
        components: OVERLAY_COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="popover">${THREE_AVATARS}</empty-tortilla-avatar-group>`,
      });
      const group = page.root as HTMLEmptyTortillaAvatarGroupElement;
      const popover = page.root!.querySelector(
        'empty-tortilla-popover',
      )! as HTMLEmptyTortillaPopoverElement;
      await popover.show();
      await page.waitForChanges();
      expect(group.open).toBe(true);
      await popover.hide();
      await page.waitForChanges();
      expect(group.open).toBe(false);
    });

    it('keeps the hidden-name list in sync when items change', async () => {
      const page = await newSpecPage({
        components: OVERLAY_COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="dialog">${THREE_AVATARS}</empty-tortilla-avatar-group>`,
      });
      const added = page.doc.createElement('empty-tortilla-avatar');
      added.setAttribute('name', 'Margaret Hamilton');
      page
        .root!.querySelector('[data-empty-tortilla-component-name="avatar-group"]')!
        .appendChild(added);
      await page.waitForChanges();
      // The MutationObserver watches host children; drive the resync directly here
      // since JSDOM delivers mutation records asynchronously.
      (page.rootInstance as unknown as { syncItems(): void }).syncItems();
      await page.waitForChanges();
      const names = Array.from(page.root!.querySelectorAll('[data-part="overflow-item"]')).map(
        (li) => li.textContent!.trim(),
      );
      expect(names).toEqual(['Grace Hopper', 'Katherine Johnson', 'Margaret Hamilton']);
    });
  });

  describe('clickable wrappers', () => {
    it('hides the wrapper element, not just the avatar, so nothing focusable is left behind', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1">
          <button class="w1"><empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar></button>
          <button class="w2"><empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar></button>
        </empty-tortilla-avatar-group>`,
      });
      const w1 = page.root!.querySelector('.w1') as HTMLElement;
      const w2 = page.root!.querySelector('.w2') as HTMLElement;
      expect(w1.hasAttribute('hidden')).toBe(false);
      expect(w2.hasAttribute('hidden')).toBe(true);
      expect(w2.style.display).toBe('none');
      // The avatar inside is left untouched — the wrapper carries the hiding.
      expect(w2.querySelector('empty-tortilla-avatar')!.hasAttribute('hidden')).toBe(false);
    });

    it('expanding un-hides the wrappers again', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="expand">
          <button class="w1"><empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar></button>
          <button class="w2"><empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar></button>
        </empty-tortilla-avatar-group>`,
      });
      page.root!.querySelector('[data-part="overflow"]')!.dispatchEvent(new MouseEvent('click'));
      await page.waitForChanges();
      const w2 = page.root!.querySelector('.w2') as HTMLElement;
      expect(w2.hasAttribute('hidden')).toBe(false);
      expect(w2.style.display).toBe('');
    });

    it('falls back to hiding the avatar when one wrapper holds several of them', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1">
          <div class="all">
            <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
            <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
          </div>
        </empty-tortilla-avatar-group>`,
      });
      expect((page.root!.querySelector('.all') as HTMLElement).hasAttribute('hidden')).toBe(false);
      expect(hiddenItems(page.root!)).toHaveLength(1);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="2">
          <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
          <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
          <empty-tortilla-avatar name="Katherine Johnson"></empty-tortilla-avatar>
        </empty-tortilla-avatar-group>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit while expanded', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar-group max="1" overflow-action="expand" open>${THREE_AVATARS}</empty-tortilla-avatar-group>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
