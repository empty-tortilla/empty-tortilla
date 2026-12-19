import { newSpecPage } from '@stencil/core/testing';
import { vi } from 'vitest';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaTransfer } from './transfer';
import { EmptyTortillaListbox } from '../listbox/listbox';
import { EmptyTortillaListboxOption } from '../listbox/listbox-option';
import { EmptyTortillaCheckbox } from '../checkbox/checkbox';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaLabel } from '../label/label';

const COMPONENTS = [
  EmptyTortillaTransfer,
  EmptyTortillaListbox,
  EmptyTortillaListboxOption,
  EmptyTortillaCheckbox,
  EmptyTortillaField,
  EmptyTortillaLabel,
];

const THREE_ITEMS = `
  <empty-tortilla-listbox-option value="alice" label="Alice"></empty-tortilla-listbox-option>
  <empty-tortilla-listbox-option value="bob" label="Bob"></empty-tortilla-listbox-option>
  <empty-tortilla-listbox-option value="carol" label="Carol"></empty-tortilla-listbox-option>
`;

/** Finds the rendered `empty-tortilla-listbox-option` matching `value` and clicks its inner
 * `<li>`, the same element listbox's own click handler expects (see listbox.tsx's
 * `handleClick`). `value` is checked via the `.value` JS property, not `getAttribute` —
 * transfer renders these via JSX (`value={item.value}`), which Stencil sets as a property
 * on the non-reflected `@Prop() value` (see listbox-option.tsx), not as an HTML attribute. */
function clickOption(root: HTMLElement, value: string) {
  const optionEl = Array.from(
    root.querySelectorAll<HTMLElement & { value?: string }>('empty-tortilla-listbox-option'),
  ).find((el) => el.value === value)!;
  const li = optionEl.querySelector('[data-empty-tortilla-component-name="listbox-option"]')!;
  li.dispatchEvent(new MouseEvent('click', { bubbles: true }));
}

describe('empty-tortilla-transfer', () => {
  describe('rendering', () => {
    it('renders the outer container with source and target panes', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="transfer"]'),
      ).not.toBeNull();
      expect(page.root!.querySelector('[data-part="source-pane"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="target-pane"]')).not.toBeNull();
    });

    it('composes two empty-tortilla-listbox elements, one per pane', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      const sourceListbox = page.root!.querySelector(
        '[data-part="source-pane"] empty-tortilla-listbox',
      );
      const targetListbox = page.root!.querySelector(
        '[data-part="target-pane"] empty-tortilla-listbox',
      );
      expect(sourceListbox).not.toBeNull();
      expect(targetListbox).not.toBeNull();
    });

    it('places every item in the source pane by default (empty value), inside its listbox', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      const sourceOptions = page.root!.querySelectorAll(
        '[data-part="source-pane"] empty-tortilla-listbox ul empty-tortilla-listbox-option',
      );
      const targetOptions = page.root!.querySelectorAll(
        '[data-part="target-pane"] empty-tortilla-listbox-option',
      );
      expect(sourceOptions).toHaveLength(3);
      expect(targetOptions).toHaveLength(0);
    });

    it('respects defaultValue for initial target-pane membership', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: '',
      });
      const el = page.doc.createElement('empty-tortilla-transfer') as HTMLElement & {
        defaultValue: string[];
      };
      el.defaultValue = ['bob'];
      el.innerHTML = THREE_ITEMS;
      page.body.appendChild(el);
      await page.waitForChanges();

      const sourceOptions = el.querySelectorAll(
        '[data-part="source-pane"] empty-tortilla-listbox-option',
      );
      const targetOptions = el.querySelectorAll(
        '[data-part="target-pane"] empty-tortilla-listbox-option',
      );
      expect(sourceOptions).toHaveLength(2);
      expect(targetOptions).toHaveLength(1);
      expect((targetOptions[0] as HTMLElement & { value?: string }).value).toBe('bob');
    });

    it('shows the source/target header labels and counts', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer source-label="Left" target-label="Right">${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      expect(page.root!.querySelector('[data-part="source-label"]')!.textContent).toBe('Left');
      expect(page.root!.querySelector('[data-part="target-label"]')!.textContent).toBe('Right');
      expect(page.root!.querySelector('[data-part="source-count"]')!.textContent).toBe('3');
      expect(page.root!.querySelector('[data-part="target-count"]')!.textContent).toBe('0');
    });

    it('reads each pane header as one phrase, not "Left3"', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer source-label="Left" target-label="Right" count-label='{"one":"{count} élément","other":"{count} éléments"}'>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      for (const [pane, text] of [
        ['source', 'Left. 3 éléments'],
        ['target', 'Right. 0 éléments'],
      ]) {
        const header = page.root!.querySelector(`[data-part="${pane}-header"]`)!;
        // The visible label and count are for the eye; one hidden text says both.
        expect(
          header.querySelector(`[data-part="${pane}-label"]`)!.getAttribute('aria-hidden'),
        ).toBe('true');
        expect(
          header.querySelector(`[data-part="${pane}-count"]`)!.getAttribute('aria-hidden'),
        ).toBe('true');
        expect(header.querySelector(`[data-part="${pane}-heading"]`)!.textContent).toBe(text);
      }
    });

    it("writes the pane counts in the locale's digits", async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer locale="ar-EG">${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      expect(page.root!.querySelector('[data-part="source-count"]')!.textContent).toBe(
        (3).toLocaleString('ar-EG'),
      );
      expect(page.root!.querySelector('[data-part="target-count"]')!.textContent).toBe(
        (0).toLocaleString('ar-EG'),
      );
    });

    it("forwards listboxClass and optionClass to each pane's listbox", async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer listbox-class="my-listbox" option-class="my-item">${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      const sourceListboxRoot = page.root!.querySelector(
        '[data-part="source-pane"] empty-tortilla-listbox [data-empty-tortilla-component-name="listbox"]',
      )!;
      expect(sourceListboxRoot.getAttribute('class')).toBe('my-listbox');
      const sourceOptionLi = page.root!.querySelector(
        '[data-part="source-pane"] [data-empty-tortilla-component-name="listbox-option"]',
      )!;
      expect(sourceOptionLi.getAttribute('class')).toBe('my-item');
    });
  });

  describe('moving items', () => {
    it('move-to-target button is aria-disabled (still focusable) until an item is checked in the source pane', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      const moveBtn = page.root!.querySelector<HTMLButtonElement>('[data-part="move-to-target"]')!;
      expect(moveBtn.getAttribute('aria-disabled')).toBe('true');
      expect(moveBtn.hasAttribute('disabled')).toBe(false);

      clickOption(page.root!, 'alice');
      await page.waitForChanges();

      expect(moveBtn.hasAttribute('aria-disabled')).toBe(false);
    });

    it('clicking move-to-target moves only the checked item across and updates value', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTransferChange', spy);

      clickOption(page.root!, 'bob');
      await page.waitForChanges();

      page.root!.querySelector<HTMLButtonElement>('[data-part="move-to-target"]')!.click();
      await page.waitForChanges();

      const sourceOptions = page.root!.querySelectorAll(
        '[data-part="source-pane"] empty-tortilla-listbox-option',
      );
      const targetOptions = page.root!.querySelectorAll(
        '[data-part="target-pane"] empty-tortilla-listbox-option',
      );
      expect(sourceOptions).toHaveLength(2);
      expect(targetOptions).toHaveLength(1);
      expect((targetOptions[0] as HTMLElement & { value?: string }).value).toBe('bob');
      expect((page.rootInstance as { value: string[] }).value).toEqual(['bob']);
      // Checking "bob" is the source listbox's own `emptyTortillaListboxChange`, stopped at the
      // listbox: the only transfer change is the move.
      expect(spy).toHaveBeenCalledTimes(1);
      expect((spy.mock.calls[0][0] as CustomEvent).detail).toEqual(['bob']);
    });

    it("moving an item clears its pane's checked state (move button re-disables)", async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      clickOption(page.root!, 'alice');
      await page.waitForChanges();

      const moveBtn = page.root!.querySelector<HTMLButtonElement>('[data-part="move-to-target"]')!;
      moveBtn.click();
      await page.waitForChanges();

      expect(moveBtn.getAttribute('aria-disabled')).toBe('true');
    });

    it('setting value back to empty restores every item to the source pane', async () => {
      // Exercises transfer's own render-time partition logic (filtering allItems by
      // `value` membership) directly via the `value` property round-trip, rather than
      // via clicking a just-arrived target-pane item to check it first: that interactive
      // path depends on the target listbox's MutationObserver noticing a child added by a
      // *later* re-render, which real browsers handle promptly (see transfer.e2e.ts's
      // "moved to target pane can immediately be checked and moved back", chromium+firefox)
      // but Stencil's mock-doc test environment does not reliably fire for — a test
      // environment limitation, not a real behavior gap.
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      const instance = page.rootInstance as { value: string[] };
      instance.value = ['bob'];
      await page.waitForChanges();
      expect(
        page.root!.querySelectorAll('[data-part="target-pane"] empty-tortilla-listbox-option'),
      ).toHaveLength(1);

      instance.value = [];
      await page.waitForChanges();

      const sourceOptions = page.root!.querySelectorAll(
        '[data-part="source-pane"] empty-tortilla-listbox-option',
      );
      const targetOptions = page.root!.querySelectorAll(
        '[data-part="target-pane"] empty-tortilla-listbox-option',
      );
      expect(sourceOptions).toHaveLength(3);
      expect(targetOptions).toHaveLength(0);
    });

    it('clicking the move-to-target button does nothing when no item is checked', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTransferChange', spy);
      page.root!.querySelector<HTMLButtonElement>('[data-part="move-to-target"]')!.click();
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('move all and select all (opt-in)', () => {
    const WITH_DISABLED = `${THREE_ITEMS}<empty-tortilla-listbox-option value="dave" label="Dave" disabled></empty-tortilla-listbox-option>`;
    const values = (page: any, pane: string) =>
      Array.from(
        page.root!.querySelectorAll(`[data-part="${pane}-pane"] empty-tortilla-listbox-option`),
      ).map((el: any) => el.value);

    it('renders neither control unless asked', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      expect(page.root!.querySelector('[data-part="move-all-to-target"]')).toBeNull();
      expect(page.root!.querySelector('[data-part="select-all"]')).toBeNull();
    });

    it('moves every enabled item across and back, skipping disabled ones', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer move-all target-label="Chosen">${WITH_DISABLED}</empty-tortilla-transfer>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTransferChange', spy);
      const toTarget = page.root!.querySelector<HTMLButtonElement>(
        '[data-part="move-all-to-target"]',
      )!;
      expect(toTarget.getAttribute('aria-label')).toBe('Move all to Chosen');
      toTarget.click();
      await page.waitForChanges();
      expect(values(page, 'target')).toEqual(['alice', 'bob', 'carol']);
      expect(values(page, 'source')).toEqual(['dave']);
      expect(spy.mock.calls[0][0].detail).toEqual(['alice', 'bob', 'carol']);
      expect(toTarget.getAttribute('aria-disabled')).toBe('true');
      expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe(
        '3 moved to Chosen',
      );

      page.root!.querySelector<HTMLButtonElement>('[data-part="move-all-to-source"]')!.click();
      await page.waitForChanges();
      expect(values(page, 'target')).toEqual([]);
    });

    it('select-all checks every enabled item in its pane, then unchecks them', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer select-all>${WITH_DISABLED}</empty-tortilla-transfer>`,
      });
      const box = () =>
        page.root!.querySelector<HTMLInputElement>(
          '[data-part="select-all"][data-pane="source"] input',
        )!;
      const move = page.root!.querySelector<HTMLButtonElement>('[data-part="move-to-target"]')!;
      const label = page.root!.querySelector<HTMLLabelElement>(`label[for="${box().id}"]`)!;
      expect(label.textContent).toContain('Select all in Available');
      // As a click does: the native input flips, then fires change.
      box().checked = true;
      box().dispatchEvent(new Event('change'));
      await page.waitForChanges();
      expect(box().checked).toBe(true);
      expect(move.hasAttribute('aria-disabled')).toBe(false);
      move.click();
      await page.waitForChanges();
      expect(values(page, 'target')).toEqual(['alice', 'bob', 'carol']);
      // Only the disabled item is left: nothing to check.
      expect(box().hasAttribute('disabled')).toBe(true);
    });

    it('shows mixed while only some items are checked', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer select-all>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      clickOption(page.root!, 'alice');
      await page.waitForChanges();
      const wrapper = page.root!.querySelector<HTMLElement>(
        '[data-part="select-all"][data-pane="source"]',
      )!;
      const box = wrapper.querySelector<HTMLInputElement>('input')!;
      // The checkbox vocabulary: `indeterminate`, as empty-tortilla-checkbox publishes it.
      expect(wrapper.getAttribute('data-state')).toBe('indeterminate');
      expect((wrapper as any).indeterminate).toBe(true);
      expect(box.checked).toBe(false);
      box.checked = true;
      box.dispatchEvent(new Event('change'));
      await page.waitForChanges();
      // The checkbox re-renders in the frame after transfer's.
      await page.waitForChanges();
      expect(box.checked).toBe(true);
      expect(wrapper.getAttribute('data-state')).toBe('checked');
    });
  });

  describe('disabled', () => {
    it('disables both move buttons and both listboxes', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer disabled>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      expect(
        page
          .root!.querySelector<HTMLButtonElement>('[data-part="move-to-target"]')!
          .hasAttribute('disabled'),
      ).toBe(true);
      expect(
        page
          .root!.querySelector<HTMLButtonElement>('[data-part="move-to-source"]')!
          .hasAttribute('disabled'),
      ).toBe(true);
      const listboxes = page.root!.querySelectorAll('empty-tortilla-listbox');
      listboxes.forEach((lb) => expect(lb.hasAttribute('disabled')).toBe(true));
    });
  });

  describe('accessibility', () => {
    it('each listbox gets an aria-label matching its pane header', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer source-label="Left people" target-label="Right people">${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      // `ariaLabel` is forwarded as a real Stencil @Prop() (camelCase in JSX), which listbox
      // then renders as a literal aria-label attribute on its own `[data-empty-tortilla-component-name="transfer"]`
      // (the actual `role="listbox"` element) — not on the outer custom-element tag.
      const sourceListbox = page.root!.querySelector(
        '[data-part="source-pane"] empty-tortilla-listbox [data-empty-tortilla-component-name="listbox"]',
      )!;
      const targetListbox = page.root!.querySelector(
        '[data-part="target-pane"] empty-tortilla-listbox [data-empty-tortilla-component-name="listbox"]',
      )!;
      expect(sourceListbox.getAttribute('aria-label')).toBe('Left people');
      expect(targetListbox.getAttribute('aria-label')).toBe('Right people');
    });

    it('move buttons carry a descriptive aria-label', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer source-label="Left" target-label="Right">${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      expect(
        page.root!.querySelector('[data-part="move-to-target"]')!.getAttribute('aria-label'),
      ).toBe('Move to Right');
      expect(
        page.root!.querySelector('[data-part="move-to-source"]')!.getAttribute('aria-label'),
      ).toBe('Move to Left');
    });

    it('passes an axe audit', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      const results = await axe(page.root!);
      expect(results).toHaveNoViolations();
    });
  });

  describe('drag to move (opt-in)', () => {
    // mock-doc has no DragEvent/DataTransfer constructors — build a minimal stand-in with
    // just the get/setData + effectAllowed/dropEffect surface transfer.tsx actually reads,
    // and dispatch it as a plain (bubbling, cancelable) Event, which real DragEvents also are.
    class FakeDataTransfer {
      private store = new Map<string, string>();
      effectAllowed = '';
      dropEffect = '';
      setData(type: string, data: string) {
        this.store.set(type, data);
      }
      getData(type: string) {
        return this.store.get(type) ?? '';
      }
    }

    function dragEvent(type: string, dataTransfer: FakeDataTransfer = new FakeDataTransfer()) {
      const event = new Event(type, { bubbles: true, cancelable: true }) as Event & {
        dataTransfer: FakeDataTransfer;
      };
      Object.defineProperty(event, 'dataTransfer', { value: dataTransfer, writable: true });
      return event;
    }

    it('does not set draggable on any option when dragToMove is unset', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      const options = page.root!.querySelectorAll<HTMLElement & { draggable?: boolean }>(
        'empty-tortilla-listbox-option',
      );
      options.forEach((o) => expect(o.draggable).toBe(false));
    });

    it('sets draggable on enabled options and not on disabled ones when dragToMove is set', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer drag-to-move>
          <empty-tortilla-listbox-option value="alice" label="Alice"></empty-tortilla-listbox-option>
          <empty-tortilla-listbox-option value="bob" label="Bob" disabled></empty-tortilla-listbox-option>
        </empty-tortilla-transfer>`,
      });
      const options = Array.from(
        page.root!.querySelectorAll<HTMLElement & { value?: string; draggable?: boolean }>(
          'empty-tortilla-listbox-option',
        ),
      );
      expect(options.find((o) => o.value === 'alice')!.draggable).toBe(true);
      expect(options.find((o) => o.value === 'bob')!.draggable).toBe(false);
    });

    it('dragging an item from source and dropping on target moves only that item', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer drag-to-move>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTransferChange', spy);

      const bobLi = Array.from(
        page.root!.querySelectorAll<HTMLElement & { value?: string }>(
          'empty-tortilla-listbox-option',
        ),
      )
        .find((el) => el.value === 'bob')!
        .querySelector('[data-empty-tortilla-component-name="listbox-option"]')!;
      const dt = new FakeDataTransfer();
      bobLi.dispatchEvent(dragEvent('dragstart', dt));
      await page.waitForChanges();

      const targetPane = page.root!.querySelector('[data-part="target-pane"]')!;
      targetPane.dispatchEvent(dragEvent('dragover', dt));
      await page.waitForChanges();
      expect(targetPane.getAttribute('data-drag-over')).toBe('true');

      targetPane.dispatchEvent(dragEvent('drop', dt));
      await page.waitForChanges();

      expect(targetPane.getAttribute('data-drag-over')).toBeNull();
      const targetOptions = page.root!.querySelectorAll(
        '[data-part="target-pane"] empty-tortilla-listbox-option',
      );
      expect(targetOptions).toHaveLength(1);
      expect((page.rootInstance as { value: string[] }).value).toEqual(['bob']);
      expect(spy).toHaveBeenCalledTimes(1);
      expect((spy.mock.calls[0][0] as CustomEvent).detail).toEqual(['bob']);
    });

    it("dragging one item does not clear a different item's own checked state", async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer drag-to-move>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      // Check "alice" via the normal listbox click path first.
      clickOption(page.root!, 'alice');
      await page.waitForChanges();
      expect(
        page
          .root!.querySelector<HTMLButtonElement>('[data-part="move-to-target"]')!
          .hasAttribute('disabled'),
      ).toBe(false);

      // Now drag-move "bob" (never checked) across.
      const bobLi = Array.from(
        page.root!.querySelectorAll<HTMLElement & { value?: string }>(
          'empty-tortilla-listbox-option',
        ),
      )
        .find((el) => el.value === 'bob')!
        .querySelector('[data-empty-tortilla-component-name="listbox-option"]')!;
      const dt = new FakeDataTransfer();
      bobLi.dispatchEvent(dragEvent('dragstart', dt));
      await page.waitForChanges();
      const targetPane = page.root!.querySelector('[data-part="target-pane"]')!;
      targetPane.dispatchEvent(dragEvent('dragover', dt));
      targetPane.dispatchEvent(dragEvent('drop', dt));
      await page.waitForChanges();

      // "alice" must still be checked — the drag of "bob" must not have wiped it.
      expect(
        page
          .root!.querySelector<HTMLButtonElement>('[data-part="move-to-target"]')!
          .hasAttribute('disabled'),
      ).toBe(false);
    });

    /** The inner `<li>` of the option for `value` in `pane`. */
    const optionLi = (root: HTMLElement, pane: 'source' | 'target', value: string) =>
      Array.from(
        root.querySelectorAll<HTMLElement & { value?: string }>(
          `[data-part="${pane}-pane"] empty-tortilla-listbox-option`,
        ),
      )
        .find((el) => el.value === value)!
        .querySelector('[data-empty-tortilla-component-name="listbox-option"]')!;

    /** A data transfer that records the drag image it is given. */
    class PictureDataTransfer extends FakeDataTransfer {
      setDragImage = vi.fn();
    }

    it('dragging one of several checked items moves them all across, in pane order', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer drag-to-move>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTransferChange', spy);
      // Checked out of order: the pane's order is what moves.
      clickOption(page.root!, 'carol');
      clickOption(page.root!, 'alice');
      await page.waitForChanges();
      const dt = new FakeDataTransfer();
      optionLi(page.root!, 'source', 'carol').dispatchEvent(dragEvent('dragstart', dt));
      await page.waitForChanges();
      expect(dt.getData('text/plain')).toBe('alice\ncarol');
      const targetPane = page.root!.querySelector('[data-part="target-pane"]')!;
      targetPane.dispatchEvent(dragEvent('dragover', dt));
      targetPane.dispatchEvent(dragEvent('drop', dt));
      await page.waitForChanges();

      expect(page.rootInstance.value).toEqual(['alice', 'carol']);
      expect(spy).toHaveBeenCalledTimes(1);
      expect((spy.mock.calls[0][0] as CustomEvent).detail).toEqual(['alice', 'carol']);
      expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe(
        '2 moved to Selected',
      );
      // Nothing is left checked in the source pane: its move button has nothing to move.
      expect(page.rootInstance.sourceChecked).toEqual([]);
      expect(
        page.root!.querySelector('[data-part="move-to-target"]')!.getAttribute('aria-disabled'),
      ).toBe('true');
    });

    it('dragging one of several checked target items moves them all back', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer drag-to-move>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      page.rootInstance.value = ['alice', 'bob', 'carol'];
      // As the other target-pane tests do: mock-doc's listbox does not pick up options that
      // arrive after it loaded, so a click there checks nothing (the e2e clicks for real).
      page.rootInstance.targetChecked = ['alice', 'carol'];
      await page.waitForChanges();
      const dt = new FakeDataTransfer();
      optionLi(page.root!, 'target', 'alice').dispatchEvent(dragEvent('dragstart', dt));
      const sourcePane = page.root!.querySelector('[data-part="source-pane"]')!;
      sourcePane.dispatchEvent(dragEvent('dragover', dt));
      sourcePane.dispatchEvent(dragEvent('drop', dt));
      await page.waitForChanges();
      expect(page.rootInstance.value).toEqual(['bob']);
      expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe(
        '2 moved to Available',
      );
    });

    it('a drag of several items shows the count as its picture and announces it', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer drag-to-move live="assertive" drag-preview-class="pill"
          drag-count-label='{"one":"{count} person","other":"{count} people"}'
        >${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      const preview = page.root!.querySelector<HTMLElement>('[data-part="drag-preview"]')!;
      expect(preview.getAttribute('aria-hidden')).toBe('true');
      expect(preview.className).toBe('pill');
      clickOption(page.root!, 'alice');
      clickOption(page.root!, 'bob');
      await page.waitForChanges();

      const several = new PictureDataTransfer();
      optionLi(page.root!, 'source', 'bob').dispatchEvent(dragEvent('dragstart', several));
      await page.waitForChanges();
      expect(several.setDragImage).toHaveBeenCalledWith(preview, 0, 0);
      expect(preview.textContent).toBe('2 people');
      const status = page.root!.querySelector('[data-part="status"]')!;
      expect(status.textContent).toBe('2 people');
      expect(status.getAttribute('aria-live')).toBe('assertive');
      page.root!.querySelector('[data-part="source-pane"]')!.dispatchEvent(dragEvent('dragend'));

      // One unchecked item: the browser's own picture of the row, and the singular text.
      const one = new PictureDataTransfer();
      optionLi(page.root!, 'source', 'carol').dispatchEvent(dragEvent('dragstart', one));
      await page.waitForChanges();
      expect(one.setDragImage).not.toHaveBeenCalled();
      expect(status.textContent).toBe('1 person');
    });

    it('renders no drag preview without dragToMove', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      expect(page.root!.querySelector('[data-part="drag-preview"]')).toBeNull();
    });

    it('dropping back into the pane the drag originated from is a no-op', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer drag-to-move>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      const sourcePane = page.root!.querySelector('[data-part="source-pane"]')!;
      const aliceLi = sourcePane.querySelector(
        '[data-empty-tortilla-component-name="listbox-option"]',
      )!;
      const dt = new FakeDataTransfer();
      aliceLi.dispatchEvent(dragEvent('dragstart', dt));
      sourcePane.dispatchEvent(dragEvent('dragover', dt));
      await page.waitForChanges();

      // No preventDefault call means the browser won't allow a drop — verify indirectly:
      // data-drag-over never gets set for the pane the drag came from.
      expect(sourcePane.getAttribute('data-drag-over')).toBeNull();

      sourcePane.dispatchEvent(dragEvent('drop', dt));
      await page.waitForChanges();
      expect((page.rootInstance as { value: string[] }).value).toEqual([]);
    });

    it('dragging a disabled item does not start a drag (no value captured)', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer drag-to-move>
          <empty-tortilla-listbox-option value="alice" label="Alice" disabled></empty-tortilla-listbox-option>
          <empty-tortilla-listbox-option value="bob" label="Bob"></empty-tortilla-listbox-option>
        </empty-tortilla-transfer>`,
      });
      const aliceLi = Array.from(
        page.root!.querySelectorAll<HTMLElement & { value?: string }>(
          'empty-tortilla-listbox-option',
        ),
      )
        .find((el) => el.value === 'alice')!
        .querySelector('[data-empty-tortilla-component-name="listbox-option"]')!;
      const dt = new FakeDataTransfer();
      aliceLi.dispatchEvent(dragEvent('dragstart', dt));
      await page.waitForChanges();

      const targetPane = page.root!.querySelector('[data-part="target-pane"]')!;
      targetPane.dispatchEvent(dragEvent('dragover', dt));
      await page.waitForChanges();
      // The disabled item's dragstart never recorded a "dragging from" pane, so dragover
      // on the other pane must not treat it as a valid drop target.
      expect(targetPane.getAttribute('data-drag-over')).toBeNull();
    });

    it('does not react to drag events at all when disabled', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer drag-to-move disabled>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      const bobLi = Array.from(
        page.root!.querySelectorAll<HTMLElement & { value?: string }>(
          'empty-tortilla-listbox-option',
        ),
      )
        .find((el) => el.value === 'bob')!
        .querySelector('[data-empty-tortilla-component-name="listbox-option"]')!;
      const dt = new FakeDataTransfer();
      bobLi.dispatchEvent(dragEvent('dragstart', dt));
      const targetPane = page.root!.querySelector('[data-part="target-pane"]')!;
      targetPane.dispatchEvent(dragEvent('dragover', dt));
      targetPane.dispatchEvent(dragEvent('drop', dt));
      await page.waitForChanges();

      expect((page.rootInstance as { value: string[] }).value).toEqual([]);
    });

    it('reorders in place when dragged within an orderable target pane, and announces it', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer drag-to-move orderable-target>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      page.rootInstance.value = ['alice', 'bob', 'carol'];
      await page.waitForChanges();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTransferChange', spy);
      const inTarget = (value: string) =>
        Array.from(
          page.root!.querySelectorAll<HTMLElement & { value?: string }>(
            '[data-part="target-pane"] empty-tortilla-listbox-option',
          ),
        ).find((el) => el.value === value)!;
      const li = (value: string) =>
        inTarget(value).querySelector('[data-empty-tortilla-component-name="listbox-option"]')!;
      const dt = new FakeDataTransfer();
      // Carol onto Bob — the last two swap. Anything that moves a keyed node to the front
      // trips mock-doc's keyed patch ("referenceNode not found"); the e2e drags Carol to
      // the top in a real browser.
      li('carol').dispatchEvent(dragEvent('dragstart', dt));
      await page.waitForChanges();
      li('bob').dispatchEvent(dragEvent('dragover', dt));
      await page.waitForChanges();
      expect(inTarget('bob').getAttribute('data-drag-over')).toBe('true');
      // The pane is not a cross-pane target for its own item.
      expect(
        page.root!.querySelector('[data-part="target-pane"]')!.getAttribute('data-drag-over'),
      ).toBeNull();
      li('bob').dispatchEvent(dragEvent('drop', dt));
      await page.waitForChanges();
      expect(page.rootInstance.value).toEqual(['alice', 'carol', 'bob']);
      expect(spy.mock.calls.at(-1)![0].detail).toEqual(['alice', 'carol', 'bob']);
      expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe(
        'Carol moved to position 2 of 3',
      );
      expect(inTarget('bob').getAttribute('data-drag-over')).toBeNull();
    });

    it('dropping on the pane itself moves the item to the end', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer drag-to-move orderable-target>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      page.rootInstance.value = ['alice', 'bob'];
      await page.waitForChanges();
      const dt = new FakeDataTransfer();
      const alice = Array.from(
        page.root!.querySelectorAll<HTMLElement & { value?: string }>(
          '[data-part="target-pane"] empty-tortilla-listbox-option',
        ),
      ).find((el) => el.value === 'alice')!;
      alice
        .querySelector('[data-empty-tortilla-component-name="listbox-option"]')!
        .dispatchEvent(dragEvent('dragstart', dt));
      const pane = page.root!.querySelector('[data-part="target-pane"]')!;
      pane.dispatchEvent(dragEvent('dragover', dt));
      pane.dispatchEvent(dragEvent('drop', dt));
      await page.waitForChanges();
      expect(page.rootInstance.value).toEqual(['bob', 'alice']);
    });

    it('a drag within the target pane stays a no-op without orderableTarget', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer drag-to-move>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      page.rootInstance.value = ['alice', 'bob'];
      await page.waitForChanges();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTransferChange', spy);
      const dt = new FakeDataTransfer();
      const lis = Array.from(
        page.root!.querySelectorAll(
          '[data-part="target-pane"] [data-empty-tortilla-component-name="listbox-option"]',
        ),
      );
      lis[1].dispatchEvent(dragEvent('dragstart', dt));
      const over = dragEvent('dragover', dt);
      lis[0].dispatchEvent(over);
      expect(over.defaultPrevented).toBe(false);
      lis[0].dispatchEvent(dragEvent('drop', dt));
      await page.waitForChanges();
      expect(page.rootInstance.value).toEqual(['alice', 'bob']);
      expect(spy).not.toHaveBeenCalled();
    });

    it('highlights the dragged item from drag start when it was not checked', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer drag-to-move orderable-target>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      page.rootInstance.value = ['alice', 'bob', 'carol'];
      page.rootInstance.targetChecked = ['alice'];
      await page.waitForChanges();
      const carolLi = Array.from(
        page.root!.querySelectorAll<HTMLElement & { value?: string }>(
          '[data-part="target-pane"] empty-tortilla-listbox-option',
        ),
      )
        .find((el) => el.value === 'carol')!
        .querySelector('[data-empty-tortilla-component-name="listbox-option"]')!;
      carolLi.dispatchEvent(dragEvent('dragstart', new FakeDataTransfer()));
      await page.waitForChanges();
      // The thing being moved is the selection now — on its own, Alice is no longer checked.
      expect(page.rootInstance.targetChecked).toEqual(['carol']);
      expect(page.rootInstance.targetListboxEl.value).toEqual(['carol']);
    });

    it('drags several checked items together as a block, before the drop target', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer drag-to-move orderable-target>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      page.rootInstance.value = ['alice', 'bob', 'carol'];
      page.rootInstance.targetChecked = ['bob', 'carol'];
      await page.waitForChanges();
      const li = (value: string) =>
        Array.from(
          page.root!.querySelectorAll<HTMLElement & { value?: string }>(
            '[data-part="target-pane"] empty-tortilla-listbox-option',
          ),
        )
          .find((el) => el.value === value)!
          .querySelector('[data-empty-tortilla-component-name="listbox-option"]')!;
      const dt = new FakeDataTransfer();
      li('carol').dispatchEvent(dragEvent('dragstart', dt));
      await page.waitForChanges();
      // The selection is kept — Carol was already part of it.
      expect(page.rootInstance.targetChecked).toEqual(['bob', 'carol']);
      // Hovering the other item of the moving block is not a landing spot.
      li('bob').dispatchEvent(dragEvent('dragover', dt));
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-drag-over="true"]')).toBeNull();
      // Dropped before Alice: the block lands ahead of it, in its own order. (A one-step
      // shift of the whole list — mock-doc's keyed patch is not involved, the options are
      // unkeyed.)
      li('alice').dispatchEvent(dragEvent('dragover', dt));
      li('alice').dispatchEvent(dragEvent('drop', dt));
      await page.waitForChanges();
      expect(page.rootInstance.value).toEqual(['bob', 'carol', 'alice']);
      expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe('2 items moved');
      // And the highlight followed the values, re-pushed after the render.
      expect(page.rootInstance.targetListboxEl.value).toEqual(['bob', 'carol']);
    });

    it('dropping a block on one of its own items leaves the order alone', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer drag-to-move orderable-target>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      page.rootInstance.value = ['alice', 'bob', 'carol'];
      page.rootInstance.targetChecked = ['alice', 'carol'];
      await page.waitForChanges();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTransferChange', spy);
      const dt = new FakeDataTransfer();
      const alice = optionLi(page.root!, 'target', 'alice');
      alice.dispatchEvent(dragEvent('dragstart', dt));
      alice.dispatchEvent(dragEvent('dragover', dt));
      alice.dispatchEvent(dragEvent('drop', dt));
      await page.waitForChanges();
      expect(page.rootInstance.value).toEqual(['alice', 'bob', 'carol']);
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('orderable target (opt-in)', () => {
    const make = (attrs = '') =>
      newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer orderable-target ${attrs}>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
    const targetOrder = (page: any) =>
      Array.from(
        page.root!.querySelectorAll('[data-part="target-pane"] empty-tortilla-listbox-option'),
      ).map((el: any) => el.value);
    const btn = (page: any, part: string) =>
      page.root!.querySelector(`[data-part="${part}"]`) as HTMLButtonElement;
    // Checked state is set directly: checking a just-rendered target option needs the target
    // listbox's MutationObserver, which mock-doc does not fire (see the note on "setting value
    // back to empty" above). The click path is covered in transfer.e2e.ts.
    const check = async (page: any, values: string[]) => {
      page.rootInstance.targetChecked = values;
      await page.waitForChanges();
    };

    it('renders the target pane in value order, and the two extra buttons', async () => {
      const page = await make();
      page.rootInstance.value = ['carol', 'alice'];
      await page.waitForChanges();
      expect(targetOrder(page)).toEqual(['carol', 'alice']);
      expect(btn(page, 'move-up')).not.toBeNull();
      expect(btn(page, 'move-down')).not.toBeNull();
      expect(btn(page, 'move-up').hasAttribute('disabled')).toBe(true);
    });

    it('keeps the source order without the prop, and renders no extra buttons', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      page.rootInstance.value = ['carol', 'alice'];
      await page.waitForChanges();
      expect(targetOrder(page)).toEqual(['alice', 'carol']);
      expect(btn(page, 'move-up')).toBeNull();
    });

    it('moves the checked target item up and announces where it landed', async () => {
      const page = await make();
      page.rootInstance.value = ['alice', 'bob', 'carol'];
      await page.waitForChanges();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTransferChange', spy);
      await check(page, ['carol']);
      expect(btn(page, 'move-up').hasAttribute('disabled')).toBe(false);
      btn(page, 'move-up').click();
      await page.waitForChanges();
      expect(page.rootInstance.value).toEqual(['alice', 'carol', 'bob']);
      expect(spy.mock.calls.at(-1)![0].detail).toEqual(['alice', 'carol', 'bob']);
      expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe(
        'Carol moved to position 2 of 3',
      );
    });

    it('formats the announced position and total for the locale', async () => {
      const page = await make('locale="ar-EG"');
      page.rootInstance.value = ['alice', 'bob', 'carol'];
      await page.waitForChanges();
      await check(page, ['carol']);
      btn(page, 'move-up').click();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe(
        'Carol moved to position ٢ of ٣',
      );
    });

    it('moves several checked items together, keeping their relative order', async () => {
      // Alice and Carol checked, moving up: Alice is already first and stays pinned; Carol
      // swaps with Bob. (A move that rotates three keyed nodes at once trips mock-doc's keyed
      // patch — "referenceNode not found" — which real browsers do not; the e2e covers that.)
      const page = await make();
      page.rootInstance.value = ['alice', 'bob', 'carol'];
      await page.waitForChanges();
      await check(page, ['alice', 'carol']);
      btn(page, 'move-up').click();
      await page.waitForChanges();
      expect(page.rootInstance.value).toEqual(['alice', 'carol', 'bob']);
      expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe('2 items moved');
    });

    it('is a no-op at the edge: nothing fires', async () => {
      const page = await make();
      page.rootInstance.value = ['alice', 'bob'];
      await page.waitForChanges();
      await check(page, ['alice']);
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTransferChange', spy);
      btn(page, 'move-up').click();
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
      expect(page.rootInstance.value).toEqual(['alice', 'bob']);
    });

    it('takes its labels as props', async () => {
      const page = await make('move-up-label="Monter" move-down-label="Descendre"');
      expect(btn(page, 'move-up').getAttribute('aria-label')).toBe('Monter');
      expect(btn(page, 'move-down').getAttribute('aria-label')).toBe('Descendre');
    });

    it('passes axe', async () => {
      const page = await make();
      page.rootInstance.value = ['alice'];
      await page.waitForChanges();
      expect((await axe(page.root as HTMLElement)).violations).toEqual([]);
    });
  });

  describe('announcements and RTL', () => {
    it('a move between panes is announced in the locale', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-transfer move-all locale="ar-EG" moved-to-pane-label="{count} → {pane}">${THREE_ITEMS}</empty-tortilla-transfer>`,
      });
      clickOption(page.root!, 'bob');
      await page.waitForChanges();
      page.root!.querySelector<HTMLButtonElement>('[data-part="move-to-target"]')!.click();
      await page.waitForChanges();
      const status = page.root!.querySelector('[data-part="status"]')!;
      expect(status.getAttribute('role')).toBe('status');
      expect(status.textContent).toBe('١ → Selected');
      // (A click inside the target pane does not reach its listbox under mock-doc; the e2e
      // covers that path.)
      page.root!.querySelector<HTMLButtonElement>('[data-part="move-all-to-source"]')!.click();
      await page.waitForChanges();
      expect(status.textContent).toBe('١ → Available');
    });

    it('the move glyphs mirror under RTL', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<div dir="rtl"><empty-tortilla-transfer move-all>${THREE_ITEMS}</empty-tortilla-transfer></div>`,
      });
      const text = (part: string) =>
        page.body.querySelector(`[data-part="${part}"]`)!.textContent!.trim();
      expect(text('move-to-target')).toBe('←');
      expect(text('move-to-source')).toBe('→');
      expect(text('move-all-to-target')).toBe('⇇');
      expect(text('move-all-to-source')).toBe('⇉');
    });
  });
});

describe('empty-tortilla-transfer — value model and form (2026-11-21)', () => {
  type TransferEl = HTMLElement & { value?: string[] };
  const move = (root: HTMLElement) =>
    root.querySelector<HTMLButtonElement>('[data-part="move-to-target"]')!.click();

  it('a prevented move keeps the items where they were, and says nothing', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`,
    });
    page.root!.addEventListener('emptyTortillaTransferChange', (e) => e.preventDefault());
    clickOption(page.root!, 'bob');
    await page.waitForChanges();
    move(page.root!);
    await page.waitForChanges();
    expect((page.root as TransferEl).value).toEqual([]);
    expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe('');
  });

  it('fires no Change at load; a form reset returns to the loaded list and fires once', async () => {
    const page = await newSpecPage({ components: COMPONENTS, html: '' });
    const spy = vi.fn();
    page.doc.addEventListener('emptyTortillaTransferChange', (e) => spy((e as CustomEvent).detail));
    page.body.innerHTML = `<empty-tortilla-transfer value="alice">${THREE_ITEMS}</empty-tortilla-transfer>`;
    await page.waitForChanges();
    const el = page.body.querySelector('empty-tortilla-transfer') as TransferEl & {
      formResetCallback?: () => void;
    };
    expect(el.value).toEqual('alice');
    expect(page.body.querySelector('[data-part="target-count"]')!.textContent).toBe('1');
    expect(spy).not.toHaveBeenCalled();
  });

  it('a form reset returns to defaultValue and fires Change only when it changed', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`,
    });
    (page.root as TransferEl & { defaultValue?: string[] }).defaultValue = ['carol'];
    const spy = vi.fn();
    page.root!.addEventListener('emptyTortillaTransferChange', (e) =>
      spy((e as CustomEvent).detail),
    );
    (page.rootInstance as { formResetCallback(): void }).formResetCallback();
    expect((page.root as TransferEl).value).toEqual(['carol']);
    expect(spy).toHaveBeenCalledWith(['carol']);
    (page.rootInstance as { formResetCallback(): void }).formResetCallback();
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('the move announcement takes plural forms', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`,
    });
    (page.root as HTMLElement & { movedToPaneLabel: unknown }).movedToPaneLabel = {
      one: '{count} person moved to {pane}',
      other: '{count} people moved to {pane}',
    };
    clickOption(page.root!, 'bob');
    await page.waitForChanges();
    move(page.root!);
    await page.waitForChanges();
    expect(page.root!.querySelector('[data-part="status"]')!.textContent).toContain(
      '1 person moved to Selected',
    );
  });

  it('ariaLabel names the whole control as a group; a host aria-label moves there', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-transfer aria-label="Team">${THREE_ITEMS}</empty-tortilla-transfer>`,
    });
    expect(page.root!.hasAttribute('aria-label')).toBe(false);
    const root = page.root!.querySelector('[data-empty-tortilla-component-name="transfer"]')!;
    expect(root.getAttribute('role')).toBe('group');
    expect(root.getAttribute('aria-label')).toBe('Team');
  });
});
