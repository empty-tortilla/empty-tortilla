import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaDialog } from './dialog';
import { EmptyTortillaFocusTrap } from '../../interactive/focus-trap/focus-trap';

describe('empty-tortilla-dialog', () => {
  describe('rendering', () => {
    it('renders overlay and panel', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-dialog heading="My Dialog"><p>Body</p></empty-tortilla-dialog>`,
      });
      expect(page.root!.querySelector('[data-part="overlay"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="panel"]')).not.toBeNull();
    });

    it('overlay is hidden by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-dialog heading="My Dialog"><p>Body</p></empty-tortilla-dialog>`,
      });
      expect(page.root!.querySelector('[data-part="overlay"]')!.hasAttribute('hidden')).toBe(true);
    });

    it('panel has role="dialog" by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-dialog heading="My Dialog"><p>Body</p></empty-tortilla-dialog>`,
      });
      expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('role')).toBe('dialog');
    });

    it('panel has role="alertdialog" when variant="alertdialog"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-dialog heading="Confirm" variant="alertdialog"><p>Body</p></empty-tortilla-dialog>`,
      });
      expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('role')).toBe(
        'alertdialog',
      );
    });

    it('panel has aria-modal="true" when open', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-dialog heading="My Dialog" open><p>Body</p></empty-tortilla-dialog>`,
      });
      expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('aria-modal')).toBe(
        'true',
      );
    });

    it('title prop renders in h2 and aria-labelledby links to it', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-dialog heading="My Dialog"><p>Body</p></empty-tortilla-dialog>`,
      });
      const title = page.root!.querySelector('[data-part="title"]')!;
      const panel = page.root!.querySelector('[data-part="panel"]')!;
      expect(title.textContent).toContain('My Dialog');
      expect(panel.getAttribute('aria-labelledby')).toBe(title.id);
    });

    it('renders close button with aria-label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-dialog heading="My Dialog"><p>Body</p></empty-tortilla-dialog>`,
      });
      const closeBtn = page.root!.querySelector('[data-part="close-button"]')!;
      expect(closeBtn).not.toBeNull();
      expect(closeBtn.getAttribute('aria-label')).toBe('Close dialog');
    });

    it('hideCloseButton omits the close button', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-dialog heading="My Dialog" hide-close-button><p>Body</p></empty-tortilla-dialog>`,
      });
      expect(page.root!.querySelector('[data-part="close-button"]')).toBeNull();
    });

    it('defaultOpen opens the dialog on load', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-dialog heading="My Dialog" default-open><p>Body</p></empty-tortilla-dialog>`,
      });
      const overlay = page.root!.querySelector('[data-part="overlay"]')!;
      expect(overlay.getAttribute('data-state')).toBe('open');
      expect(overlay.hasAttribute('hidden')).toBe(false);
    });

    it('applies class props to parts', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `
          <empty-tortilla-dialog
            heading="Test"
            overlay-class="my-overlay"
            panel-class="my-panel"
            title-class="my-title"
            close-button-class="my-close"
          >
            <p>Body</p>
          </empty-tortilla-dialog>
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

  describe('body part', () => {
    it('is no part and draws no box while bodyClass is unset: the panel lays out the content', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-dialog heading="Test"><p id="b">Body</p></empty-tortilla-dialog>`,
      });
      // No `[data-part="body"]` rule can reach it, so nothing inherits from it.
      expect(page.root!.querySelector('[data-part="body"]')).toBeNull();
      const wrapper = page.root!.querySelector('#b')!.parentElement!;
      expect(wrapper.hasAttribute('data-part')).toBe(false);
      expect(wrapper.hasAttribute('class')).toBe(false);
      expect(wrapper.style.display).toBe('contents');
    });

    it('bodyClass wraps the default slot content in the body part, with no inline style', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-dialog heading="Test" body-class="flex flex-col"><p id="b">Body</p></empty-tortilla-dialog>`,
      });
      const body = page.root!.querySelector<HTMLElement>('[data-part="body"]')!;
      expect(body.className).toBe('flex flex-col');
      expect(body.getAttribute('style')).toBeNull();
      expect(body.querySelector('#b')).not.toBeNull();
      expect(body.closest('[data-part="panel"]')).not.toBeNull();
      // The header and footer stay outside it.
      expect(body.querySelector('[data-part="header"]')).toBeNull();
      expect(body.querySelector('[data-part="footer"]')).toBeNull();
    });
  });

  describe('open / close', () => {
    it('show() opens the dialog', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-dialog heading="My Dialog"><p>Body</p></empty-tortilla-dialog>`,
      });
      await (page.rootInstance as EmptyTortillaDialog).show();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="overlay"]')!.getAttribute('data-state')).toBe(
        'open',
      );
    });

    it('hide() closes the dialog', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-dialog heading="My Dialog" default-open><p>Body</p></empty-tortilla-dialog>`,
      });
      await (page.rootInstance as EmptyTortillaDialog).hide();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="overlay"]')!.getAttribute('data-state')).toBe(
        'closed',
      );
    });

    it('clicking close button closes the dialog', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-dialog heading="My Dialog" default-open><p>Body</p></empty-tortilla-dialog>`,
      });
      const closeBtn = page.root!.querySelector<HTMLButtonElement>('[data-part="close-button"]')!;
      closeBtn.click();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="overlay"]')!.hasAttribute('hidden')).toBe(true);
    });

    it('emits emptyTortillaDialogOpen when opening', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-dialog heading="My Dialog"><p>Body</p></empty-tortilla-dialog>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaDialogOpen', spy);
      await (page.rootInstance as EmptyTortillaDialog).show();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('emits emptyTortillaDialogClose when closing', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-dialog heading="My Dialog" default-open><p>Body</p></empty-tortilla-dialog>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaDialogClose', spy);
      await (page.rootInstance as EmptyTortillaDialog).hide();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('controlled open prop opens and closes the dialog', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-dialog heading="My Dialog"><p>Body</p></empty-tortilla-dialog>`,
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

  describe('non-modal (modal=false)', () => {
    const html = `<empty-tortilla-dialog heading="Results" open modal="false"><button>Inside</button></empty-tortilla-dialog>`;

    it('drops aria-modal, the trap and the scroll lock, and marks the parts', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html,
      });
      const panel = page.root!.querySelector<HTMLElement>('[data-part="panel"]')!;
      const overlay = page.root!.querySelector<HTMLElement>('[data-part="overlay"]')!;
      expect(panel.hasAttribute('aria-modal')).toBe(false);
      expect(panel.getAttribute('data-modal')).toBe('false');
      expect(overlay.getAttribute('data-modal')).toBe('false');
      expect(overlay.style.pointerEvents).toBe('none');
      const trap = page.root!.querySelector('empty-tortilla-focus-trap') as HTMLElement & {
        active: boolean;
        lockScroll: boolean;
      };
      expect(trap.active).toBe(false);
      expect(trap.lockScroll).toBe(false);
    });

    it('the composed trap draws no box: the parts and the body content lay out in the panel', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-dialog heading="Edit" description="More" open><p id="body">Body</p><button slot="footer">Save</button><button slot="footer">Cancel</button></empty-tortilla-dialog>`,
      });
      const panel = page.root!.querySelector<HTMLElement>('[data-part="panel"]')!;
      // The panel's one child is the composed trap, with `contents`: the element
      // and its wrapper are display: contents, so the panel's layout reaches the parts.
      expect(panel.children).toHaveLength(1);
      const trap = panel.children[0] as HTMLElement & { contents: boolean };
      expect(trap.tagName.toLowerCase()).toBe('empty-tortilla-focus-trap');
      expect(trap.contents).toBe(true);
      expect(trap.style.display).toBe('contents');
      const wrapper = trap.querySelector<HTMLElement>(
        '[data-empty-tortilla-component-name="focus-trap"]',
      )!;
      expect(wrapper.style.display).toBe('contents');
      const kids = Array.from(wrapper.children).map((el) => el.getAttribute('data-part'));
      expect(kids).toEqual(['header', 'description', null, 'footer']);
      // The default slot content sits in the dialog's body wrapper, which (no bodyClass) is no
      // part and draws no box either.
      const bodyWrapper = wrapper.children[2] as HTMLElement;
      expect(bodyWrapper.style.display).toBe('contents');
      expect(Array.from(bodyWrapper.children).map((el) => el.id)).toEqual(['body']);
      // Every slot="footer" element is the footer part's own child, for footerClass to lay out.
      const footer = panel.querySelector('[data-part="footer"]')!;
      expect(Array.from(footer.children).map((el) => el.textContent)).toEqual(['Save', 'Cancel']);
    });

    it('header-start content renders in the header before the title, and alone makes a header', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog],
        html: `<empty-tortilla-dialog label="Tools" hide-close-button open><button slot="header-start" id="grip">Grip</button><p>Body</p></empty-tortilla-dialog>`,
      });
      const header = page.root!.querySelector<HTMLElement>('[data-part="header"]')!;
      expect(header).not.toBeNull();
      expect(header.querySelector('#grip')).not.toBeNull();
      const titled = await newSpecPage({
        components: [EmptyTortillaDialog],
        html: `<empty-tortilla-dialog heading="Tools" open><button slot="header-start" id="grip">Grip</button></empty-tortilla-dialog>`,
      });
      const h = titled.root!.querySelector<HTMLElement>('[data-part="header"]')!;
      const order = Array.from(h.querySelectorAll('#grip, [data-part="title"]')).map(
        (el) => el.getAttribute('data-part') ?? el.id,
      );
      expect(order).toEqual(['grip', 'title']);
    });

    it('Escape inside the panel still closes it', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaDialogClose', spy);
      page
        .root!.querySelector('[data-part="panel"]')!
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await new Promise((r) => setTimeout(r, 0));
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('an Escape something inside already handled does not close it', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaDialogClose', spy);
      const inside = page.root!.querySelector('button:not([data-part])')!;
      inside.addEventListener('keydown', (e) => e.preventDefault());
      inside.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
      await new Promise((r) => setTimeout(r, 0));
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
    });

    it('a backdrop click does not close it', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaDialogClose', spy);
      page.root!.querySelector<HTMLElement>('[data-part="overlay"]')!.click();
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
    });

    it('passes axe audit — non-modal open', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — closed', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `
          <empty-tortilla-dialog heading="My Dialog">
            <p>Dialog body content.</p>
          </empty-tortilla-dialog>
        `,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — open', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `
          <empty-tortilla-dialog heading="My Dialog">
            <p>Dialog body content.</p>
          </empty-tortilla-dialog>
        `,
      });
      await (page.rootInstance as EmptyTortillaDialog).show();
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — alertdialog variant', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `
          <empty-tortilla-dialog heading="Confirm action" variant="alertdialog">
            <p>Are you sure you want to delete this item?</p>
            <div slot="footer">
              <button>Cancel</button>
              <button>Confirm</button>
            </div>
          </empty-tortilla-dialog>
        `,
      });
      await (page.rootInstance as EmptyTortillaDialog).show();
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
