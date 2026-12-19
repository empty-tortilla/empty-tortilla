import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaAlertDialog } from './alert-dialog';
import { EmptyTortillaDialog } from '../dialog/dialog';
import { EmptyTortillaFocusTrap } from '../../interactive/focus-trap/focus-trap';

describe('empty-tortilla-alert-dialog', () => {
  describe('rendering', () => {
    it('renders an inner empty-tortilla-dialog', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlertDialog, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-alert-dialog heading="Delete item?"><p>Body</p></empty-tortilla-alert-dialog>`,
      });
      expect(page.root!.querySelector('empty-tortilla-dialog')).not.toBeNull();
    });

    it('panel has role="alertdialog"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlertDialog, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-alert-dialog heading="Delete item?"><p>Body</p></empty-tortilla-alert-dialog>`,
      });
      expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('role')).toBe(
        'alertdialog',
      );
    });

    it('defaults to no header close button', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlertDialog, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-alert-dialog heading="Delete item?"><p>Body</p></empty-tortilla-alert-dialog>`,
      });
      expect(page.root!.querySelector('[data-part="close-button"]')).toBeNull();
    });

    it('hideCloseButton=false shows the header close button', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlertDialog, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-alert-dialog heading="Delete item?" hide-close-button="false"><p>Body</p></empty-tortilla-alert-dialog>`,
      });
      expect(page.root!.querySelector('[data-part="close-button"]')).not.toBeNull();
    });

    it('defaultOpen opens the dialog on load', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlertDialog, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-alert-dialog heading="Delete item?" default-open><p>Body</p></empty-tortilla-alert-dialog>`,
      });
      expect(page.root!.querySelector('[data-part="overlay"]')!.getAttribute('data-state')).toBe(
        'open',
      );
    });

    it('forwards heading/description/class props to the inner dialog', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlertDialog, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `
          <empty-tortilla-alert-dialog
            heading="Delete item?"
            description="This cannot be undone."
            panel-class="my-panel"
            footer-class="my-footer"
          >
            <p>Body</p>
          </empty-tortilla-alert-dialog>
        `,
      });
      expect(page.root!.querySelector('[data-part="title"]')!.textContent).toContain(
        'Delete item?',
      );
      expect(page.root!.querySelector('[data-part="description"]')!.textContent).toContain(
        'This cannot be undone.',
      );
      expect(page.root!.querySelector('[data-part="panel"]')!.classList.contains('my-panel')).toBe(
        true,
      );
      expect(
        page.root!.querySelector('[data-part="footer"]')!.classList.contains('my-footer'),
      ).toBe(true);
    });

    it('forwards bodyClass to the inner dialog body', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlertDialog, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-alert-dialog heading="Delete item?" body-class="my-body"><p id="b">Body</p></empty-tortilla-alert-dialog>`,
      });
      const body = page.root!.querySelector('[data-part="body"]')!;
      expect(body.classList.contains('my-body')).toBe(true);
      expect(body.querySelector('#b')).not.toBeNull();
    });

    it('forwards slotted trigger/footer content to the inner dialog', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlertDialog, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `
          <empty-tortilla-alert-dialog heading="Delete item?">
            <button slot="trigger">Delete</button>
            <p>Are you sure?</p>
            <div slot="footer">
              <button id="cancel-btn">Cancel</button>
              <button id="confirm-btn">Confirm</button>
            </div>
          </empty-tortilla-alert-dialog>
        `,
      });
      const dialogEl = page.root!.querySelector('empty-tortilla-dialog')!;
      expect(dialogEl.querySelector('#cancel-btn')).not.toBeNull();
      expect(dialogEl.querySelector('#confirm-btn')).not.toBeNull();
      expect(dialogEl.querySelector('[slot="trigger"]')).not.toBeNull();
    });
  });

  describe('non-dismissable defaults', () => {
    it('closeOnOverlayClick defaults to false', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlertDialog, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-alert-dialog heading="Delete item?" default-open><p>Body</p></empty-tortilla-alert-dialog>`,
      });
      const overlay = page.root!.querySelector('[data-part="overlay"]')!;
      (overlay as HTMLElement).click();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="overlay"]')!.getAttribute('data-state')).toBe(
        'open',
      );
    });

    it('closeOnEscape defaults to false', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlertDialog, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-alert-dialog heading="Delete item?" default-open><p>Body</p></empty-tortilla-alert-dialog>`,
      });
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="overlay"]')!.getAttribute('data-state')).toBe(
        'open',
      );
    });

    it('explicit closeOnOverlayClick=true opts back into backdrop dismissal', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlertDialog, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-alert-dialog heading="Delete item?" default-open close-on-overlay-click><p>Body</p></empty-tortilla-alert-dialog>`,
      });
      const overlay = page.root!.querySelector('[data-part="overlay"]')!;
      (overlay as HTMLElement).click();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="overlay"]')!.getAttribute('data-state')).toBe(
        'closed',
      );
    });
  });

  describe('open / close', () => {
    it('show() opens the dialog', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlertDialog, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-alert-dialog heading="Delete item?"><p>Body</p></empty-tortilla-alert-dialog>`,
      });
      await (page.rootInstance as EmptyTortillaAlertDialog).show();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="overlay"]')!.getAttribute('data-state')).toBe(
        'open',
      );
    });

    it('hide() closes the dialog', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlertDialog, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-alert-dialog heading="Delete item?" default-open><p>Body</p></empty-tortilla-alert-dialog>`,
      });
      await (page.rootInstance as EmptyTortillaAlertDialog).hide();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="overlay"]')!.getAttribute('data-state')).toBe(
        'closed',
      );
    });

    it('emits emptyTortillaAlertDialogOpen when opening', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlertDialog, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-alert-dialog heading="Delete item?"><p>Body</p></empty-tortilla-alert-dialog>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaAlertDialogOpen', spy);
      await (page.rootInstance as EmptyTortillaAlertDialog).show();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('emits emptyTortillaAlertDialogClose when closing', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlertDialog, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-alert-dialog heading="Delete item?" default-open><p>Body</p></empty-tortilla-alert-dialog>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaAlertDialogClose', spy);
      await (page.rootInstance as EmptyTortillaAlertDialog).hide();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('controlled open prop opens and closes the dialog', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlertDialog, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-alert-dialog heading="Delete item?"><p>Body</p></empty-tortilla-alert-dialog>`,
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

    it('closing the inner dialog (e.g. via a footer button) syncs the open prop back', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlertDialog, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `<empty-tortilla-alert-dialog heading="Delete item?" default-open><p>Body</p></empty-tortilla-alert-dialog>`,
      });
      const dialogEl = page.root!.querySelector('empty-tortilla-dialog')! as HTMLElement & {
        hide: () => Promise<void>;
      };
      await dialogEl.hide();
      await page.waitForChanges();
      expect((page.rootInstance as EmptyTortillaAlertDialog).open).toBe(false);
      expect(page.root!.querySelector('[data-part="overlay"]')!.getAttribute('data-state')).toBe(
        'closed',
      );
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — closed', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlertDialog, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `
          <empty-tortilla-alert-dialog heading="Delete item?">
            <p>This action cannot be undone.</p>
          </empty-tortilla-alert-dialog>
        `,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — open with footer actions', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlertDialog, EmptyTortillaDialog, EmptyTortillaFocusTrap],
        html: `
          <empty-tortilla-alert-dialog heading="Delete item?" default-open>
            <p>This action cannot be undone.</p>
            <div slot="footer">
              <button>Cancel</button>
              <button>Delete</button>
            </div>
          </empty-tortilla-alert-dialog>
        `,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
