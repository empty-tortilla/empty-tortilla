import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaSheet } from './sheet';
import { EmptyTortillaDialog } from '../dialog/dialog';
import { EmptyTortillaFocusTrap } from '../../interactive/focus-trap/focus-trap';

describe('empty-tortilla-sheet', () => {
  describe('rendering', () => {
    it('renders overlay and panel', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSheet, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-sheet heading="Settings"><p>Body</p></empty-tortilla-sheet>`,
      });
      expect(page.root!.querySelector('[data-part="overlay"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="panel"]')).not.toBeNull();
    });

    it('overlay is hidden by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSheet, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-sheet heading="Settings"><p>Body</p></empty-tortilla-sheet>`,
      });
      expect(page.root!.querySelector('[data-part="overlay"]')!.hasAttribute('hidden')).toBe(true);
    });

    it('panel has role="dialog"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSheet, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-sheet heading="Settings"><p>Body</p></empty-tortilla-sheet>`,
      });
      expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('role')).toBe('dialog');
    });

    it('panel has data-side="right" by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSheet, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-sheet heading="Settings"><p>Body</p></empty-tortilla-sheet>`,
      });
      expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('data-side')).toBe(
        'right',
      );
    });

    it('panel reflects the side prop via data-side', async () => {
      for (const side of ['top', 'right', 'bottom', 'left'] as const) {
        const page = await newSpecPage({
          components: [EmptyTortillaSheet, EmptyTortillaDialog, EmptyTortillaFocusTrap],
          html: `<empty-tortilla-sheet heading="S" side="${side}"><p>Body</p></empty-tortilla-sheet>`,
        });
        expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('data-side')).toBe(
          side,
        );
      }
    });

    it('panel has aria-modal="true" when open', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSheet, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-sheet heading="Settings" open><p>Body</p></empty-tortilla-sheet>`,
      });
      expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('aria-modal')).toBe(
        'true',
      );
    });

    it('heading renders in h2 and aria-labelledby links to it', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSheet, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-sheet heading="My Sheet"><p>Body</p></empty-tortilla-sheet>`,
      });
      const title = page.root!.querySelector('[data-part="title"]')!;
      const panel = page.root!.querySelector('[data-part="panel"]')!;
      expect(title.textContent).toContain('My Sheet');
      expect(panel.getAttribute('aria-labelledby')).toBe(title.id);
    });

    it('renders close button with aria-label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSheet, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-sheet heading="Settings"><p>Body</p></empty-tortilla-sheet>`,
      });
      const closeBtn = page.root!.querySelector('[data-part="close-button"]')!;
      expect(closeBtn).not.toBeNull();
      expect(closeBtn.getAttribute('aria-label')).toBe('Close sheet');
    });

    it('defaultOpen opens the sheet on load', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSheet, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-sheet heading="Settings" default-open><p>Body</p></empty-tortilla-sheet>`,
      });
      const overlay = page.root!.querySelector('[data-part="overlay"]')!;
      expect(overlay.getAttribute('data-state')).toBe('open');
      expect(overlay.hasAttribute('hidden')).toBe(false);
    });

    it('applies class props to parts', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSheet, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `
          <empty-tortilla-sheet
            heading="Test"
            overlay-class="my-overlay"
            panel-class="my-panel"
            title-class="my-title"
            close-button-class="my-close"
          >
            <p>Body</p>
          </empty-tortilla-sheet>
        `,
      });
      expect(
        page.root!.querySelector('[data-part="overlay"]')!.classList.contains('my-overlay'),
      ).toBe(true);
      expect(page.root!.querySelector('[data-part="panel"]')!.classList.contains('my-panel')).toBe(
        true,
      );
      expect(page.root!.querySelector('[data-part="title"]')!.classList.contains('my-title')).toBe(
        true,
      );
      expect(
        page.root!.querySelector('[data-part="close-button"]')!.classList.contains('my-close'),
      ).toBe(true);
    });
  });

  describe('open / close', () => {
    it('show() opens the sheet', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSheet, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-sheet heading="Settings"><p>Body</p></empty-tortilla-sheet>`,
      });
      await (page.rootInstance as EmptyTortillaSheet).show();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="overlay"]')!.getAttribute('data-state')).toBe(
        'open',
      );
    });

    it('hide() closes the sheet', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSheet, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-sheet heading="Settings" default-open disable-animations><p>Body</p></empty-tortilla-sheet>`,
      });
      await (page.rootInstance as EmptyTortillaSheet).hide();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="overlay"]')!.getAttribute('data-state')).toBe(
        'closed',
      );
    });

    it('clicking close button closes the sheet', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSheet, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-sheet heading="Settings" default-open disable-animations><p>Body</p></empty-tortilla-sheet>`,
      });
      const closeBtn = page.root!.querySelector<HTMLButtonElement>('[data-part="close-button"]')!;
      closeBtn.click();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="overlay"]')!.hasAttribute('hidden')).toBe(true);
    });

    it('emits emptyTortillaSheetOpen when opening', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSheet, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-sheet heading="Settings"><p>Body</p></empty-tortilla-sheet>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaSheetOpen', spy);
      await (page.rootInstance as EmptyTortillaSheet).show();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('emits emptyTortillaSheetClose when closing', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSheet, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-sheet heading="Settings" default-open disable-animations><p>Body</p></empty-tortilla-sheet>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaSheetClose', spy);
      await (page.rootInstance as EmptyTortillaSheet).hide();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('controlled open prop opens and closes the sheet', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSheet, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-sheet heading="Settings" disable-animations><p>Body</p></empty-tortilla-sheet>`,
      });
      const instance = page.rootInstance as any;
      instance.open = true;
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="overlay"]')!.getAttribute('data-state')).toBe(
        'open',
      );
      instance.open = false;
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="overlay"]')!.getAttribute('data-state')).toBe(
        'closed',
      );
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — closed', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSheet, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `
          <empty-tortilla-sheet heading="Settings">
            <p>Sheet body content.</p>
          </empty-tortilla-sheet>
        `,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — open', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSheet, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `
          <empty-tortilla-sheet heading="Settings">
            <p>Sheet body content.</p>
            <div slot="footer"><button>Save</button></div>
          </empty-tortilla-sheet>
        `,
      });
      await (page.rootInstance as EmptyTortillaSheet).show();
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — side="left"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSheet, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `
          <empty-tortilla-sheet heading="Navigation" side="left">
            <p>Nav content.</p>
          </empty-tortilla-sheet>
        `,
      });
      await (page.rootInstance as EmptyTortillaSheet).show();
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
  describe('non-modal', () => {
    it('modal=false reaches the composed dialog: no aria-modal, no trap', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSheet, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-sheet heading="Results" open modal="false"><p>Body</p></empty-tortilla-sheet>`,
      });
      const panel = page.root!.querySelector('[data-part="panel"]')!;
      expect(panel.hasAttribute('aria-modal')).toBe(false);
      expect(panel.getAttribute('data-modal')).toBe('false');
      const trap = page.root!.querySelector('empty-tortilla-focus-trap') as HTMLElement & {
        active: boolean;
      };
      expect(trap.active).toBe(false);
    });

    it('stays modal by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSheet, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-sheet heading="Results" open><p>Body</p></empty-tortilla-sheet>`,
      });
      expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('aria-modal')).toBe(
        'true',
      );
    });
  });

  describe('swipe and snap points', () => {
    const components = [EmptyTortillaSheet, EmptyTortillaDialog, EmptyTortillaFocusTrap];

    async function openSheet(attrs: string, props: Partial<EmptyTortillaSheet> = {}) {
      const page = await newSpecPage({
        components,
        html: `<empty-tortilla-sheet heading="Places" ${attrs}><p>Body</p></empty-tortilla-sheet>`,
      });
      Object.assign(page.root!, props);
      await page.waitForChanges();
      await (page.root as HTMLElement & { show(): Promise<void> }).show();
      await page.waitForChanges();
      return page;
    }

    /** mock-doc has no PointerEvent: a plain event carrying the fields the sheet reads. */
    function pointer(type: string, x: number, y: number, timeStamp: number) {
      const e = new Event(type, { bubbles: true, cancelable: true });
      Object.assign(e, { pointerId: 1, button: 0, clientX: x, clientY: y });
      Object.defineProperty(e, 'timeStamp', { value: timeStamp });
      return e;
    }

    function swipe(page: Awaited<ReturnType<typeof openSheet>>, from: number[], to: number[]) {
      // Moves go where a browser sends them: to the element under the pointer (bubbling to
      // the document, where a pending press is watched) and, once captured, to the panel.
      const body = page.root!.querySelector('p')!;
      body.dispatchEvent(pointer('pointerdown', from[0], from[1], 0));
      body.dispatchEvent(pointer('pointermove', (from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 400));
      body.dispatchEvent(pointer('pointermove', to[0], to[1], 800));
      body.dispatchEvent(pointer('pointerup', to[0], to[1], 900));
    }

    it('renders no handle without snapPoints', async () => {
      const page = await openSheet('side="bottom"');
      expect(page.root!.querySelector('[data-part="handle"]')).toBeNull();
    });

    it('renders a labelled handle and sizes the panel to the active snap point', async () => {
      const page = await openSheet('side="bottom"', { snapPoints: [0.3, 0.6, 0.9] });
      const handle = page.root!.querySelector('[data-part="handle"]')!;
      expect(handle.getAttribute('aria-label')).toBe('Resize sheet, size 1 of 3');
      const panel = page.root!.querySelector<HTMLElement>('[data-part="panel"]')!;
      expect(panel.getAttribute('data-snap-point')).toBe('0');
      expect(panel.style.height).toBe('30dvh');
    });

    it('sizes a side sheet by width', async () => {
      const page = await openSheet('side="right"', { snapPoints: [0.5, 1], activeSnapPoint: 1 });
      const panel = page.root!.querySelector<HTMLElement>('[data-part="panel"]')!;
      expect(panel.style.width).toBe('100dvw');
    });

    it('fills the handle label in the locale', async () => {
      const page = await openSheet('side="bottom"', {
        snapPoints: [0.3, 0.6, 0.9],
        locale: 'ar-EG',
        handleLabel: '{position}/{total}',
      });
      expect(page.root!.querySelector('[data-part="handle"]')!.getAttribute('aria-label')).toBe(
        `${(1).toLocaleString('ar-EG')}/${(3).toLocaleString('ar-EG')}`,
      );
    });

    it('grows with the arrow away from the edge, shrinks toward it, Home/End jump', async () => {
      const page = await openSheet('side="bottom"', { snapPoints: [0.3, 0.6, 0.9] });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaSheetSnapChange', (e) =>
        spy((e as CustomEvent).detail),
      );
      const handle = page.root!.querySelector('[data-part="handle"]')!;
      const key = async (k: string) => {
        handle.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
        await page.waitForChanges();
      };
      await key('ArrowUp');
      expect(spy).toHaveBeenLastCalledWith(1);
      await key('End');
      expect(spy).toHaveBeenLastCalledWith(2);
      await key('ArrowUp');
      expect(spy).toHaveBeenCalledTimes(2);
      await key('ArrowDown');
      expect(spy).toHaveBeenLastCalledWith(1);
      await key('Home');
      expect(spy).toHaveBeenLastCalledWith(0);
      expect(handle.getAttribute('aria-label')).toBe('Resize sheet, size 1 of 3');
    });

    it('maps the arrows to the side: ArrowLeft grows a right sheet', async () => {
      const page = await openSheet('side="right"', { snapPoints: [0.3, 0.6] });
      const handle = page.root!.querySelector('[data-part="handle"]')!;
      handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      await page.waitForChanges();
      expect((page.root as HTMLElement & { activeSnapPoint: number }).activeSnapPoint).toBe(1);
    });

    it('cycles the snap points on a handle click, wrapping', async () => {
      const page = await openSheet('side="bottom"', { snapPoints: [0.3, 0.6] });
      const handle = page.root!.querySelector<HTMLButtonElement>('[data-part="handle"]')!;
      handle.click();
      await page.waitForChanges();
      expect((page.root as HTMLElement & { activeSnapPoint: number }).activeSnapPoint).toBe(1);
      handle.click();
      await page.waitForChanges();
      expect((page.root as HTMLElement & { activeSnapPoint: number }).activeSnapPoint).toBe(0);
    });

    it('snapTo() clamps to the snap points', async () => {
      const page = await openSheet('side="bottom"', { snapPoints: [0.3, 0.6] });
      await (page.root as HTMLElement & { snapTo(i: number): Promise<void> }).snapTo(9);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('data-snap-point')).toBe(
        '1',
      );
    });

    it('lets the header and handle opt out of panning along the axis', async () => {
      const page = await openSheet('side="bottom" swipe-to-dismiss', { snapPoints: [0.5] });
      expect(page.root!.querySelector<HTMLElement>('[data-part="header"]')!.style.touchAction).toBe(
        'pan-x',
      );
      expect(page.root!.querySelector<HTMLElement>('[data-part="handle"]')!.style.touchAction).toBe(
        'pan-x',
      );
    });

    it('closes on a swipe toward its edge', async () => {
      const page = await openSheet('side="bottom" swipe-to-dismiss');
      swipe(page, [100, 100], [100, 400]);
      await page.waitForChanges();
      expect((page.root as HTMLElement & { open: boolean }).open).toBe(false);
    });

    it('stays open on a swipe away from its edge, a tap, or without swipeToDismiss', async () => {
      const page = await openSheet('side="bottom" swipe-to-dismiss');
      swipe(page, [100, 400], [100, 100]);
      swipe(page, [100, 100], [102, 102]);
      await page.waitForChanges();
      expect((page.root as HTMLElement & { open: boolean }).open).toBe(true);

      const plain = await openSheet('side="bottom"');
      swipe(plain, [100, 100], [100, 400]);
      await plain.waitForChanges();
      expect((plain.root as HTMLElement & { open: boolean }).open).toBe(true);
    });

    it('does not start a swipe from a form control', async () => {
      const page = await newSpecPage({
        components,
        html: `<empty-tortilla-sheet heading="P" side="bottom" swipe-to-dismiss><input /></empty-tortilla-sheet>`,
      });
      await (page.root as HTMLElement & { show(): Promise<void> }).show();
      await page.waitForChanges();
      const input = page.root!.querySelector('input')!;
      input.dispatchEvent(pointer('pointerdown', 100, 100, 0));
      input.dispatchEvent(pointer('pointermove', 100, 400, 400));
      input.dispatchEvent(pointer('pointerup', 100, 400, 500));
      await page.waitForChanges();
      expect((page.root as HTMLElement & { open: boolean }).open).toBe(true);
    });

    it('passes axe with the handle', async () => {
      const page = await openSheet('side="bottom"', { snapPoints: [0.3, 0.6] });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
