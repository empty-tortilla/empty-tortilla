import { newSpecPage, type SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaPopconfirm } from './popconfirm';

const make = (html: string) => newSpecPage({ components: [EmptyTortillaPopconfirm], html });

const BASE = `<empty-tortilla-popconfirm heading="Delete this row?" description="This cannot be undone.">
  <button slot="trigger">Delete</button>
</empty-tortilla-popconfirm>`;

const panel = (page: SpecPage) => page.root!.querySelector('[data-part="prompt"]')!;
const btn = (page: SpecPage, part: string) =>
  page.root!.querySelector<HTMLButtonElement>(`[data-part="${part}-button"]`)!;

describe('empty-tortilla-popconfirm', () => {
  describe('semantics', () => {
    it('uses role="alertdialog", not dialog', async () => {
      const page = await make(BASE);
      // This asks for a decision before proceeding; a screen reader announces an alertdialog's
      // description on open, which is the whole point of the prompt.
      expect(panel(page).getAttribute('role')).toBe('alertdialog');
    });

    it('names itself from the heading and describes itself from the description', async () => {
      const page = await make(BASE);
      const p = panel(page);
      const heading = page.root!.querySelector('[data-part="heading"]')!;
      const description = page.root!.querySelector('[data-part="description"]')!;
      expect(p.getAttribute('aria-labelledby')).toBe(heading.id);
      expect(p.getAttribute('aria-describedby')).toBe(description.id);
    });

    it('omits aria-describedby when there is nothing to describe', async () => {
      const page = await make(
        `<empty-tortilla-popconfirm heading="Delete?"><button slot="trigger">x</button></empty-tortilla-popconfirm>`,
      );
      // Pointing at an element that was never rendered would leave a dangling reference.
      expect(panel(page).hasAttribute('aria-describedby')).toBe(false);
      expect(page.root!.querySelector('[data-part="description"]')).toBeNull();
    });

    it('is not modal — it sits beside the trigger, it does not blank the page', async () => {
      const page = await make(BASE);
      expect(panel(page).getAttribute('aria-modal')).toBe('false');
    });
  });

  describe('confirm and cancel', () => {
    it('emits confirm and closes', async () => {
      const page = await make(BASE);
      page.rootInstance.open = true;
      await page.waitForChanges();
      const seen: string[] = [];
      page.root!.addEventListener('emptyTortillaPopconfirmConfirm', () => seen.push('confirm'));
      btn(page, 'confirm').click();
      await page.waitForChanges();
      expect(seen).toEqual(['confirm']);
      expect(page.rootInstance.open).toBe(false);
    });

    it('emits cancel with reason "cancel" from the button', async () => {
      const page = await make(BASE);
      page.rootInstance.open = true;
      await page.waitForChanges();
      const seen: unknown[] = [];
      page.root!.addEventListener('emptyTortillaPopconfirmCancel', (e: Event) =>
        seen.push((e as CustomEvent).detail),
      );
      btn(page, 'cancel').click();
      await page.waitForChanges();
      expect(seen).toEqual([{ reason: 'cancel' }]);
      expect(page.rootInstance.open).toBe(false);
    });

    it('emits cancel with reason "dismiss" when the popover closes itself', async () => {
      const page = await make(BASE);
      page.rootInstance.open = true;
      await page.waitForChanges();
      const seen: unknown[] = [];
      page.root!.addEventListener('emptyTortillaPopconfirmCancel', (e: Event) =>
        seen.push((e as CustomEvent).detail),
      );
      // An outside click or Escape is a real outcome: the consumer has to be able to tell an
      // abandoned prompt from one that was never answered.
      page.rootInstance.handleDismiss(new Event('emptyTortillaPopoverClose'));
      await page.waitForChanges();
      expect(seen).toEqual([{ reason: 'dismiss' }]);
    });

    it('does not emit dismiss when it is already closed', async () => {
      const page = await make(BASE);
      const seen: unknown[] = [];
      page.root!.addEventListener('emptyTortillaPopconfirmCancel', () => seen.push('x'));
      page.rootInstance.handleDismiss(new Event('emptyTortillaPopoverClose'));
      await page.waitForChanges();
      expect(seen).toEqual([]);
    });

    it('announces every open/close transition once', async () => {
      const page = await make(BASE);
      const seen: boolean[] = [];
      page.root!.addEventListener('emptyTortillaPopconfirmOpen', () => seen.push(true));
      page.root!.addEventListener('emptyTortillaPopconfirmClose', () => seen.push(false));
      page.rootInstance.open = true;
      await page.waitForChanges();
      page.rootInstance.open = false;
      await page.waitForChanges();
      expect(seen).toEqual([true, false]);
    });
  });

  describe('pending', () => {
    it('stays open with both buttons disabled until resolved', async () => {
      const page = await make(
        `<empty-tortilla-popconfirm heading="Delete?" pending-on-confirm><button slot="trigger">x</button></empty-tortilla-popconfirm>`,
      );
      page.rootInstance.open = true;
      await page.waitForChanges();
      btn(page, 'confirm').click();
      await page.waitForChanges();

      expect(page.rootInstance.open).toBe(true);
      // A second click must not fire the action twice while the first is still in flight.
      // aria-disabled, not `disabled`: a disabled button drops the keyboard user's focus.
      expect(btn(page, 'confirm').getAttribute('aria-disabled')).toBe('true');
      expect(btn(page, 'cancel').getAttribute('aria-disabled')).toBe('true');
      expect(btn(page, 'confirm').hasAttribute('disabled')).toBe(false);
      expect(panel(page).getAttribute('aria-busy')).toBe('true');

      await page.rootInstance.resolve();
      await page.waitForChanges();
      expect(page.rootInstance.open).toBe(false);
    });

    it('emits confirm only once however many times it is clicked', async () => {
      const page = await make(
        `<empty-tortilla-popconfirm heading="Delete?" pending-on-confirm><button slot="trigger">x</button></empty-tortilla-popconfirm>`,
      );
      page.rootInstance.open = true;
      await page.waitForChanges();
      let count = 0;
      page.root!.addEventListener('emptyTortillaPopconfirmConfirm', () => count++);
      btn(page, 'confirm').click();
      await page.waitForChanges();
      page.rootInstance.handleConfirm();
      page.rootInstance.handleCancel();
      await page.waitForChanges();
      expect(count).toBe(1);
    });

    it('closes immediately when pending is not asked for', async () => {
      const page = await make(BASE);
      page.rootInstance.open = true;
      await page.waitForChanges();
      btn(page, 'confirm').click();
      await page.waitForChanges();
      expect(page.rootInstance.open).toBe(false);
    });
  });

  describe('labels and slots', () => {
    it('uses the default button text, and lets it be replaced', async () => {
      const dflt = await make(BASE);
      expect(btn(dflt, 'confirm').textContent).toBe('Confirm');
      expect(btn(dflt, 'cancel').textContent).toBe('Cancel');

      const custom = await make(
        `<empty-tortilla-popconfirm heading="x" confirm-label="Supprimer" cancel-label="Annuler"><button slot="trigger">x</button></empty-tortilla-popconfirm>`,
      );
      expect(btn(custom, 'confirm').textContent).toBe('Supprimer');
      expect(btn(custom, 'cancel').textContent).toBe('Annuler');
    });

    it('renders a slotted description without the prop, and is described by it', async () => {
      const page = await make(
        `<empty-tortilla-popconfirm heading="Delete?">
           <button slot="trigger">x</button>
           <span slot="description" id="rich">This <b>cannot</b> be undone</span>
         </empty-tortilla-popconfirm>`,
      );
      const description = page.root!.querySelector('[data-part="description"]')!;
      expect(description).not.toBeNull();
      expect(description.querySelector('#rich')).not.toBeNull();
      expect(panel(page).getAttribute('aria-describedby')).toBe(description.id);
    });

    it('the prompt can hold focus (tabindex -1) when no action can', async () => {
      const page = await make(BASE);
      expect(panel(page).getAttribute('tabindex')).toBe('-1');
    });

    it('drops both built-in buttons when actions are slotted', async () => {
      const page = await make(
        `<empty-tortilla-popconfirm heading="x">
           <button slot="trigger">x</button>
           <div slot="actions"><button id="mine">Yes</button></div>
         </empty-tortilla-popconfirm>`,
      );
      expect(page.root!.querySelector('[data-part="confirm-button"]')).toBeNull();
      expect(page.root!.querySelector('[data-part="cancel-button"]')).toBeNull();
      expect(page.root!.querySelector('#mine')).not.toBeNull();
    });
  });

  it('passes axe', async () => {
    const page = await make(BASE);
    page.rootInstance.open = true;
    await page.waitForChanges();
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });
});
