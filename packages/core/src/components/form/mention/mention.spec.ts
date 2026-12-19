import { newSpecPage, type SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaMention } from './mention';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaPopover } from '../../overlay/popover/popover';
import { EmptyTortillaLabel } from '../label/label';
import { EmptyTortillaListbox } from '../listbox/listbox';

const PEOPLE = [
  { value: 'ada', label: 'Ada Lovelace', description: 'Mathematician' },
  { value: 'alan', label: 'Alan Turing', description: 'Logician' },
  { value: 'grace', label: 'Grace Hopper', description: 'Rear Admiral' },
];

const make = async (html: string, options: unknown[] = PEOPLE) => {
  const page = await newSpecPage({
    components: [
      EmptyTortillaMention,
      EmptyTortillaLabel,
      EmptyTortillaField,
      EmptyTortillaPopover,
      EmptyTortillaListbox,
    ],
    html,
  });
  page.rootInstance.options = options;
  await page.waitForChanges();
  return page;
};

const field = (page: SpecPage) =>
  page.root!.querySelector<HTMLTextAreaElement>('[data-part="input"]')!;
const listbox = (page: SpecPage) => page.root!.querySelector<HTMLElement>('[data-part="listbox"]')!;
const optionEls = (page: SpecPage) =>
  Array.from(page.root!.querySelectorAll<HTMLElement>('[data-part="option"]'));

/** Types `text` into the field with the caret at `caret` (default: the end). */
const type = async (page: any, text: string, caret?: number) => {
  const el = field(page);
  el.value = text;
  Object.assign(el, { selectionStart: caret ?? text.length, selectionEnd: caret ?? text.length });
  page.rootInstance.handleInput({ target: el } as unknown as InputEvent);
  await page.waitForChanges();
};

/** Presses `key`; returns whether the component swallowed it. */
const press = async (page: any, key: string) => {
  let prevented = false;
  page.rootInstance.handleKeyDown({
    key,
    target: field(page),
    preventDefault: () => (prevented = true),
  } as unknown as KeyboardEvent);
  await page.waitForChanges();
  return prevented;
};

describe('empty-tortilla-mention', () => {
  describe('trigger detection', () => {
    it('starts closed, before anything has been typed', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      expect(listbox(page).hasAttribute('hidden')).toBe(true);
      expect(field(page).hasAttribute('aria-activedescendant')).toBe(false);
    });

    it('opens the list on a trigger at the start of the text', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, '@');
      expect(listbox(page).hasAttribute('hidden')).toBe(false);
      expect(optionEls(page)).toHaveLength(3);
    });

    it('opens the list on a trigger after whitespace', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, 'hello @');
      expect(listbox(page).hasAttribute('hidden')).toBe(false);
    });

    it('does not open inside an email address', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, 'ada@example.com');
      // The single most common way this pattern misbehaves.
      expect(listbox(page).hasAttribute('hidden')).toBe(true);
    });

    it('does not open mid-word', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, 'foo@bar');
      expect(listbox(page).hasAttribute('hidden')).toBe(true);
    });

    it('closes once a space is typed after the query', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, '@ada');
      expect(listbox(page).hasAttribute('hidden')).toBe(false);
      await type(page, '@ada ');
      expect(listbox(page).hasAttribute('hidden')).toBe(true);
    });

    it('keeps the query across spaces when allowSpaces is set', async () => {
      const page = await make(`<empty-tortilla-mention allow-spaces></empty-tortilla-mention>`);
      await type(page, '@Ada Lov');
      expect(listbox(page).hasAttribute('hidden')).toBe(false);
      expect(page.rootInstance.query).toBe('Ada Lov');
      expect(optionEls(page)).toHaveLength(1);
    });

    it('never lets a query span a newline, even with allowSpaces', async () => {
      const page = await make(`<empty-tortilla-mention allow-spaces></empty-tortilla-mention>`);
      await type(page, '@ada\nsecond line');
      expect(listbox(page).hasAttribute('hidden')).toBe(true);
    });

    it('uses the trigger nearest the caret, not the first in the text', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, '@ada and @gr');
      expect(page.rootInstance.query).toBe('gr');
      expect(optionEls(page)).toHaveLength(1);
    });

    it('accepts custom trigger characters', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      page.rootInstance.triggers = ['#'];
      await page.waitForChanges();
      await type(page, '@ada');
      expect(listbox(page).hasAttribute('hidden')).toBe(true);
      await type(page, '#ada');
      expect(listbox(page).hasAttribute('hidden')).toBe(false);
    });

    it('re-evaluates when the caret moves back out of a query', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, '@ada');
      expect(listbox(page).hasAttribute('hidden')).toBe(false);
      // Caret moved to the very start; arrow keys fire no input event, so the component has to
      // re-check for itself or the list would keep filtering on a query it has left.
      Object.assign(field(page), { selectionStart: 0, selectionEnd: 0 });
      await press(page, 'ArrowLeft');
      await new Promise((r) => queueMicrotask(() => r(null)));
      await page.waitForChanges();
      expect(listbox(page).hasAttribute('hidden')).toBe(true);
    });
  });

  describe('filtering', () => {
    it('filters on value, label and description', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, '@Admiral');
      expect(optionEls(page)).toHaveLength(1);
      expect(optionEls(page)[0]!.textContent).toContain('Grace Hopper');
    });

    it('can be told to ignore the description', async () => {
      const page = await make(
        `<empty-tortilla-mention search-description="false"></empty-tortilla-mention>`,
      );
      await type(page, '@Admiral');
      expect(optionEls(page)).toHaveLength(0);
    });

    it('caps results with maxResults', async () => {
      const page = await make(`<empty-tortilla-mention max-results="2"></empty-tortilla-mention>`);
      await type(page, '@a');
      expect(optionEls(page).length).toBeLessThanOrEqual(2);
    });

    it('shows options untouched under manualFilter, for async loading', async () => {
      const page = await make(`<empty-tortilla-mention manual-filter></empty-tortilla-mention>`);
      await type(page, '@zzzzz');
      // The consumer is fetching these itself; filtering them again locally would hide the
      // very results they just supplied.
      expect(optionEls(page)).toHaveLength(3);
    });

    it('closes when nothing matches and there is nothing to say', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, '@zzzzz');
      expect(listbox(page).hasAttribute('hidden')).toBe(true);
    });

    it('stays open with an empty message when one is given', async () => {
      const page = await make(
        `<empty-tortilla-mention empty-text="No matches"></empty-tortilla-mention>`,
      );
      await type(page, '@zzzzz');
      expect(listbox(page).hasAttribute('hidden')).toBe(false);
      expect(page.root!.querySelector('[data-part="empty"]')!.textContent).toBe('No matches');
    });

    it('renders the empty part only while nothing matches', async () => {
      const page = await make(
        `<empty-tortilla-mention empty-text="No matches"></empty-tortilla-mention>`,
      );
      await type(page, '@ada');
      expect(optionEls(page)).toHaveLength(1);
      // A stylesheet or a test keyed on the part must not find the message beside live options.
      expect(page.root!.querySelector('[data-part="empty"]')).toBeNull();
    });
  });

  describe('keyboard', () => {
    it('activates the first option when the list opens', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, '@');
      expect(optionEls(page)[0]!.getAttribute('data-state')).toBe('active');
      expect(field(page).getAttribute('aria-activedescendant')).toBe(optionEls(page)[0]!.id);
    });

    it('moves down and wraps', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, '@');
      await press(page, 'ArrowDown');
      expect(optionEls(page)[1]!.getAttribute('data-state')).toBe('active');
      await press(page, 'ArrowDown');
      await press(page, 'ArrowDown');
      expect(optionEls(page)[0]!.getAttribute('data-state')).toBe('active');
    });

    it('moves up and wraps', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, '@');
      await press(page, 'ArrowUp');
      expect(optionEls(page)[2]!.getAttribute('data-state')).toBe('active');
    });

    it('skips disabled options in both directions', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`, [
        { value: 'a' },
        { value: 'b', disabled: true },
        { value: 'c' },
      ]);
      await type(page, '@');
      await press(page, 'ArrowDown');
      expect(optionEls(page)[2]!.getAttribute('data-state')).toBe('active');
      await press(page, 'ArrowUp');
      expect(optionEls(page)[0]!.getAttribute('data-state')).toBe('active');
    });

    it('jumps to the ends with Home and End', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, '@');
      await press(page, 'End');
      expect(optionEls(page)[2]!.getAttribute('data-state')).toBe('active');
      await press(page, 'Home');
      expect(optionEls(page)[0]!.getAttribute('data-state')).toBe('active');
    });

    it('closes on Escape without touching the typed text', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, 'hi @ad');
      expect(await press(page, 'Escape')).toBe(true);
      expect(listbox(page).hasAttribute('hidden')).toBe(true);
      // Escape is never destructive here.
      expect(page.rootInstance.value).toBe('hi @ad');
    });

    it('leaves Enter and Tab alone when the list is closed', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, 'just prose');
      // Otherwise Enter could not insert a newline and Tab could not leave the field.
      expect(await press(page, 'Enter')).toBe(false);
      expect(await press(page, 'Tab')).toBe(false);
    });

    it('leaves Enter alone when every option is disabled', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`, [
        { value: 'a', disabled: true },
      ]);
      await type(page, '@');
      expect(await press(page, 'Enter')).toBe(false);
      expect(page.rootInstance.value).toBe('@');
    });
  });

  describe('insertion', () => {
    it('replaces the trigger and query, keeping the surrounding prose', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, 'thanks @ad');
      await press(page, 'Enter');
      expect(page.rootInstance.value).toBe('thanks @ada ');
    });

    it('inserts into the middle of the text without eating what follows', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, 'hi @ad, welcome', 6);
      await press(page, 'Enter');
      expect(page.rootInstance.value).toBe('hi @ada , welcome');
    });

    it('can be told not to append a space', async () => {
      const page = await make(
        `<empty-tortilla-mention insert-space="false"></empty-tortilla-mention>`,
      );
      await type(page, '@ad');
      await press(page, 'Enter');
      expect(page.rootInstance.value).toBe('@ada');
    });

    it('puts the caret after the mention, not at the end of the field', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      const seen: number[] = [];
      await type(page, 'hi @ad, welcome', 6);
      page.rootInstance.fieldEl.setSelectionRange = (start: number) => seen.push(start);
      await press(page, 'Enter');
      // "hi @ada " is 8 characters — the reader carries on typing where they were.
      expect(seen[seen.length - 1]).toBe(8);
    });

    it('inserts on Tab as well as Enter', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, '@gr');
      expect(await press(page, 'Tab')).toBe(true);
      expect(page.rootInstance.value).toBe('@grace ');
    });

    it('a pointer move onto an option makes it active; rows sliding under the pointer do not', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, '@');
      // What a list scrolling under a resting pointer produces: boundary events, no move.
      optionEls(page)[2]!.dispatchEvent(new Event('mouseenter'));
      await page.waitForChanges();
      expect(optionEls(page)[0]!.getAttribute('data-state')).toBe('active');
      optionEls(page)[2]!.dispatchEvent(new Event('pointermove', { bubbles: true }));
      await page.waitForChanges();
      expect(optionEls(page)[2]!.getAttribute('data-state')).toBe('active');
      expect(field(page).getAttribute('aria-activedescendant')).toBe(optionEls(page)[2]!.id);
    });

    it('a press only keeps focus in the field; the click inserts', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, '@al');
      const option = optionEls(page)[0]!;
      const press = new Event('mousedown', { bubbles: true, cancelable: true });
      option.dispatchEvent(press);
      await page.waitForChanges();
      // Cancelled, so the field never blurs — and nothing is chosen on the way down.
      expect(press.defaultPrevented).toBe(true);
      expect(page.rootInstance.value).toBe('@al');
      option.dispatchEvent(new Event('click', { bubbles: true }));
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('@alan ');
    });

    it('closes the list after inserting', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, '@ad');
      await press(page, 'Enter');
      expect(listbox(page).hasAttribute('hidden')).toBe(true);
    });

    it('supports several mentions in one field', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, '@ad');
      await press(page, 'Enter');
      await type(page, '@ada and @gr');
      await press(page, 'Enter');
      expect(page.rootInstance.value).toBe('@ada and @grace ');
    });
  });

  describe('events', () => {
    it('emits the whole field text on input', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      const seen: string[] = [];
      page.root!.addEventListener('emptyTortillaMentionInput', (e: Event) =>
        seen.push((e as CustomEvent<string>).detail),
      );
      await type(page, 'hi @a');
      expect(seen).toEqual(['hi @a']);
    });

    it('emits search once per distinct query', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      const seen: any[] = [];
      page.root!.addEventListener('emptyTortillaMentionSearch', (e: Event) =>
        seen.push((e as CustomEvent).detail),
      );
      await type(page, '@a');
      await type(page, '@ad');
      expect(seen).toEqual([
        { trigger: '@', query: 'a' },
        { trigger: '@', query: 'ad' },
      ]);
      // Re-running the same query — a caret nudge, a re-render — must not refetch.
      page.rootInstance.syncFromField(field(page));
      await page.waitForChanges();
      expect(seen).toHaveLength(2);
    });

    it('emits the inserted mention with its option and the new text', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      const seen: any[] = [];
      page.root!.addEventListener('emptyTortillaMention', (e: Event) =>
        seen.push((e as CustomEvent).detail),
      );
      await type(page, 'hi @ad');
      await press(page, 'Enter');
      expect(seen).toHaveLength(1);
      expect(seen[0].trigger).toBe('@');
      expect(seen[0].option.value).toBe('ada');
      expect(seen[0].value).toBe('hi @ada ');
    });

    it('commits and closes on blur', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      const seen: string[] = [];
      page.root!.addEventListener('emptyTortillaMentionChange', (e: Event) =>
        seen.push((e as CustomEvent<string>).detail),
      );
      await type(page, '@ad');
      page.rootInstance.handleBlur(new Event('blur') as FocusEvent);
      await page.waitForChanges();
      expect(seen).toEqual(['@ad']);
      expect(listbox(page).hasAttribute('hidden')).toBe(true);
    });
  });

  describe('field shape and state', () => {
    it('renders a textarea by default and an input when asked', async () => {
      const area = await make(`<empty-tortilla-mention rows="5"></empty-tortilla-mention>`);
      expect(field(area).tagName.toLowerCase()).toBe('textarea');
      expect(field(area).getAttribute('rows')).toBe('5');

      const single = await make(
        `<empty-tortilla-mention multiline="false"></empty-tortilla-mention>`,
      );
      expect(field(single).tagName.toLowerCase()).toBe('input');
    });

    it('never opens while disabled or read-only', async () => {
      const disabled = await make(`<empty-tortilla-mention disabled></empty-tortilla-mention>`);
      await type(disabled, '@');
      expect(listbox(disabled).hasAttribute('hidden')).toBe(true);

      const readonly = await make(`<empty-tortilla-mention readonly></empty-tortilla-mention>`);
      await type(readonly, '@');
      expect(listbox(readonly).hasAttribute('hidden')).toBe(true);
    });

    it('closes when an ancestor fieldset disables it mid-query', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, '@ad');
      page.rootInstance.formDisabledCallback(true);
      await page.waitForChanges();
      expect(listbox(page).hasAttribute('hidden')).toBe(true);
      expect(field(page).hasAttribute('disabled')).toBe(true);
    });

    it('restores the initial value on form reset', async () => {
      const page = await make(
        `<empty-tortilla-mention default-value="hi"></empty-tortilla-mention>`,
      );
      await type(page, 'hi @ad');
      page.rootInstance.formResetCallback();
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('hi');
    });
  });

  describe('value model', () => {
    it('a same-value write from an Input listener puts the field back', async () => {
      const page = await make(`<empty-tortilla-mention value="kept"></empty-tortilla-mention>`);
      field(page).value = 'kept!';
      page.root!.addEventListener('emptyTortillaMentionInput', () => {
        (page.root as any).value = 'kept';
      });
      page.rootInstance.handleInput({ target: field(page) } as unknown as InputEvent);
      await page.waitForChanges();
      expect(field(page).value).toBe('kept');
    });

    it('a prevented Change restores the text committed before', async () => {
      const page = await make(`<empty-tortilla-mention value="first"></empty-tortilla-mention>`);
      page.root!.addEventListener('emptyTortillaMentionChange', (e) => e.preventDefault());
      page.rootInstance.handleFocus(new Event('focus') as FocusEvent);
      await type(page, 'second');
      page.rootInstance.handleBlur(new Event('blur') as FocusEvent);
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('first');
      expect(field(page).value).toBe('first');
    });

    it('blur without a change fires no Change', async () => {
      const page = await make(`<empty-tortilla-mention value="same"></empty-tortilla-mention>`);
      const seen: string[] = [];
      page.root!.addEventListener('emptyTortillaMentionChange', (e: any) => seen.push(e.detail));
      page.rootInstance.handleFocus(new Event('focus') as FocusEvent);
      page.rootInstance.handleBlur(new Event('blur') as FocusEvent);
      expect(seen).toEqual([]);
    });

    it('reset fires Change only when the text changed', async () => {
      const page = await make(`<empty-tortilla-mention value="loaded"></empty-tortilla-mention>`);
      const seen: string[] = [];
      page.root!.addEventListener('emptyTortillaMentionChange', (e: any) => seen.push(e.detail));
      page.rootInstance.formResetCallback();
      expect(seen).toEqual([]);
      await type(page, 'typed');
      page.rootInstance.formResetCallback();
      await page.waitForChanges();
      expect(seen).toEqual(['loaded']);
      expect(field(page).value).toBe('loaded');
    });

    it('a restored state puts the text back, with no event', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      const seen: string[] = [];
      page.root!.addEventListener('emptyTortillaMentionChange', (e: any) => seen.push(e.detail));
      page.rootInstance.formStateRestoreCallback(JSON.stringify(['restored']));
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('restored');
      expect(seen).toEqual([]);
    });

    it('the field carries no name; a host aria-label moves to it', async () => {
      const page = await make(
        `<empty-tortilla-mention name="c" aria-label="Comment"></empty-tortilla-mention>`,
      );
      expect(field(page).hasAttribute('name')).toBe(false);
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
      expect(field(page).getAttribute('aria-label')).toBe('Comment');
    });

    it('triggers and options take an HTML attribute', async () => {
      // The JSON string is what an `options` attribute hands the prop.
      const page = await make(
        `<empty-tortilla-mention triggers="@,#"></empty-tortilla-mention>`,
        '[{"value":"ops","label":"Ops"}]' as unknown as unknown[],
      );
      await type(page, 'hi #o');
      expect(listbox(page).hasAttribute('hidden')).toBe(false);
      expect(optionEls(page).map((o) => o.textContent)).toEqual(['Ops']);
    });

    it('the status uses the plural form for the count', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, '@ada');
      expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe(
        '1 result available',
      );
    });

    it('new options keep the active option on the same entity', async () => {
      const page = await make(`<empty-tortilla-mention manual-filter></empty-tortilla-mention>`);
      await type(page, '@');
      await press(page, 'ArrowDown');
      expect(page.rootInstance.activeIndex).toBe(1);
      page.rootInstance.options = [PEOPLE[1], PEOPLE[0]];
      await page.waitForChanges();
      expect(page.rootInstance.activeIndex).toBe(0);
    });
  });

  describe('accessibility', () => {
    it('describes the popup relationship on the field', async () => {
      const page = await make(`<empty-tortilla-mention label="Comment"></empty-tortilla-mention>`);
      const el = field(page);
      expect(el.getAttribute('aria-autocomplete')).toBe('list');
      expect(el.getAttribute('aria-controls')).toBe(
        listbox(page).querySelector('[role="listbox"]')!.id,
      );
      // Not role="combobox": this is prose that happens to contain mentions.
      expect(el.hasAttribute('role')).toBe(false);
      // …and therefore no aria-expanded either: the field's role is textbox, which does not
      // support it. axe rejects it under aria-allowed-attr.
      expect(el.hasAttribute('aria-expanded')).toBe(false);
    });

    it('points at the active option rather than moving focus to it', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, '@');
      await press(page, 'ArrowDown');
      const active = optionEls(page)[1]!;
      expect(field(page).getAttribute('aria-activedescendant')).toBe(active.id);
      expect(active.getAttribute('data-state')).toBe('active');
      // APG combobox listbox: the option aria-activedescendant names carries
      // aria-selected="true" (the composed listbox's activeIsSelected) — and only that one;
      // data-state stays `active`, since a mention list has no selection of its own.
      expect(active.getAttribute('aria-selected')).toBe('true');
      expect(optionEls(page).filter((o) => o.getAttribute('aria-selected') === 'true')).toEqual([
        active,
      ]);
      await press(page, 'ArrowUp');
      expect(optionEls(page)[0]!.getAttribute('aria-selected')).toBe('true');
      expect(active.getAttribute('aria-selected')).toBe('false');
      // Options are never in the tab order — the caret has to stay in the text. They can take
      // focus (a touch screen reader reaches and activates them), and the listbox hands it back.
      expect(active.getAttribute('tabindex')).toBe('-1');
    });

    it('ariaLabel names the field and its suggestion listbox when there is no visible label', async () => {
      const page = await make(
        `<empty-tortilla-mention aria-label="Comment"></empty-tortilla-mention>`,
      );
      await type(page, '@');
      const list = listbox(page).querySelector('[role="listbox"]')!;
      expect(field(page).getAttribute('aria-label')).toBe('Comment');
      expect(list.getAttribute('aria-label')).toBe('Comment');
      expect(list.hasAttribute('aria-labelledby')).toBe(false);
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('a visible label wins over ariaLabel for both the field and the listbox', async () => {
      const page = await make(
        `<empty-tortilla-mention label="Comment" aria-label="Ignored"></empty-tortilla-mention>`,
      );
      await type(page, '@');
      const list = listbox(page).querySelector('[role="listbox"]')!;
      expect(field(page).hasAttribute('aria-label')).toBe(false);
      expect(list.getAttribute('aria-labelledby')).toBe(`${field(page).id}-label`);
      expect(list.hasAttribute('aria-label')).toBe(false);
    });

    it('announces how many options are available, since aria-expanded is unavailable', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      const status = () => page.root!.querySelector('[data-part="status"]')!;
      expect(status().getAttribute('role')).toBe('status');
      expect(status().getAttribute('aria-live')).toBe('polite');
      expect(status().textContent).toBe('');
      await type(page, '@a');
      expect(status().textContent).toBe('3 results available');
    });

    it("announces the option count in the locale's digits", async () => {
      const page = await make(`<empty-tortilla-mention locale="ar-EG"></empty-tortilla-mention>`);
      await type(page, '@a');
      expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe(
        `${(3).toLocaleString('ar-EG')} results available`,
      );
    });

    it('announces the empty message when nothing matches', async () => {
      const page = await make(
        `<empty-tortilla-mention empty-text="No people found"></empty-tortilla-mention>`,
      );
      await type(page, '@zzzzz');
      expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe('No people found');
    });

    it('lets the announcement wording be replaced', async () => {
      const page = await make(
        `<empty-tortilla-mention status-template="{count} personnes"></empty-tortilla-mention>`,
      );
      await type(page, '@a');
      expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe('3 personnes');
    });

    it('projects rich content into an option row', async () => {
      const page = await make(
        `<empty-tortilla-mention>
           <span slot="ada" id="rich">Ada, with an avatar</span>
         </empty-tortilla-mention>`,
        [{ value: 'ada', label: 'Ada Lovelace', slot: 'ada' }],
      );
      await type(page, '@');
      const rich = page.root!.querySelector('#rich')!;
      // Moved into the <li>, so the listbox still owns its options directly — a child
      // component's tag between them would break the role.
      expect(rich.closest('[data-part="option"]')).not.toBeNull();
      expect(rich.closest('[data-part="option"]')!.getAttribute('role')).toBe('option');
    });

    it('names a projected option from its label', async () => {
      const page = await make(
        `<empty-tortilla-mention><span slot="ada">…</span></empty-tortilla-mention>`,
        [{ value: 'ada', label: 'Ada Lovelace', slot: 'ada' }],
      );
      await type(page, '@');
      // Arbitrary markup does not reliably produce a usable accessible name: the label is the
      // row's text for assistive technology, the projected markup is hidden from it.
      const row = optionEls(page)[0]!;
      expect(row.children[0]!.textContent).toBe('Ada Lovelace');
      expect(row.children[1]!.textContent).toContain('…');
    });

    it('leaves an unprojected option without a redundant aria-label', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, '@');
      // Its label part is the accessible name (by reference, so the text stays the page's);
      // an aria-label copy would drift from it under a page translation.
      expect(optionEls(page)[0]!.hasAttribute('aria-label')).toBe(false);
    });

    it('names each option by its label part and describes it by its description part', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, '@');
      const byId = (id: string | null) => page.root!.querySelector(`[id="${id}"]`);
      const rows = optionEls(page);
      expect(rows.length).toBe(3);
      rows.forEach((row, i) => {
        const label = byId(row.getAttribute('aria-labelledby'))!;
        expect(label.getAttribute('data-part')).toBe('option-label');
        expect(label.textContent).toBe(['Ada Lovelace', 'Alan Turing', 'Grace Hopper'][i]);
        expect(byId(row.getAttribute('aria-describedby'))!.textContent).toBe(
          ['Mathematician', 'Logician', 'Rear Admiral'][i],
        );
      });
      // Filtering re-indexes the rows: the parts' ids follow, never doubled.
      await type(page, '@g');
      const ids = Array.from(page.root!.querySelectorAll('[id]')).map((el) => el.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const row of optionEls(page))
        expect(byId(row.getAttribute('aria-labelledby'))!.closest('[role="option"]')).toBe(row);
    });

    it('still inserts the value when a projected option is chosen', async () => {
      const page = await make(
        `<empty-tortilla-mention><span slot="ada">Ada</span></empty-tortilla-mention>`,
        [{ value: 'ada', label: 'Ada Lovelace', slot: 'ada' }],
      );
      await type(page, '@a');
      await press(page, 'Enter');
      expect(page.rootInstance.value).toBe('@ada ');
    });

    it('filters projected options on label, not on the projected markup', async () => {
      const page = await make(
        `<empty-tortilla-mention><span slot="g">Grace</span></empty-tortilla-mention>`,
        [
          { value: 'ada', label: 'Ada Lovelace' },
          { value: 'grace', label: 'Grace Hopper', slot: 'g' },
        ],
      );
      await type(page, '@hop');
      expect(optionEls(page)).toHaveLength(1);
      const row = optionEls(page)[0]!;
      // The name is the label (visually hidden text); the projected markup is aria-hidden.
      expect(row.children[0]!.textContent).toBe('Grace Hopper');
      expect(row.children[1]!.textContent).toBe('Grace');
    });

    it('passes axe with projected options', async () => {
      const page = await make(
        `<empty-tortilla-mention label="Comment">
           <span slot="ada">Ada Lovelace</span>
         </empty-tortilla-mention>`,
        [{ value: 'ada', label: 'Ada Lovelace', slot: 'ada' }],
      );
      await type(page, '@');
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('marks disabled options for assistive tech', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`, [
        { value: 'a', disabled: true },
        { value: 'b' },
      ]);
      await type(page, '@');
      expect(optionEls(page)[0]!.getAttribute('aria-disabled')).toBe('true');
      expect(optionEls(page)[1]!.hasAttribute('aria-disabled')).toBe(false);
    });

    it('links label, helper and error to the field', async () => {
      const page = await make(
        `<empty-tortilla-mention label="Comment" helper-text="Type @ to mention" error-text="Required" invalid></empty-tortilla-mention>`,
      );
      const el = field(page);
      const described = el.getAttribute('aria-describedby')!;
      expect(described).toContain(`${el.id}-helper`);
      expect(described).toContain(`${el.id}-error`);
      expect(page.root!.querySelector('label')!.getAttribute('for')).toBe(el.id);
    });

    it('falls back to anchoring the popover to the field where the caret cannot be measured', async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      await type(page, '@');
      const list = listbox(page);
      // mock-doc resolves no layout, so the mirror measurement is unavailable. The popup must
      // still land somewhere sensible: the composed popover anchors to the input wrapper.
      expect(list.getAttribute('data-anchor')).toBe('field');
      const popover = page.root!.querySelector('empty-tortilla-popover') as HTMLElement & {
        anchor?: unknown;
        placement?: string;
        strategy?: string;
      };
      expect(popover.anchor).toBe(page.root!.querySelector('[data-part="input-wrapper"]'));
      // `bottom-start` is a logical placement: floating-ui puts it at the field's inline
      // start, which is the right edge under RTL — no hand-placed `left: 0` to get wrong.
      expect(popover.placement).toBe('bottom-start');
      expect(popover.strategy).toBe('fixed');
    });

    it("stops the composed popover's own open event, not one from a popover inside the list", async () => {
      const page = await make(`<empty-tortilla-mention></empty-tortilla-mention>`);
      const heard: EventTarget[] = [];
      page.root!.addEventListener('emptyTortillaPopoverOpen', (e) => heard.push(e.target!));
      const popover = page.root!.querySelector('empty-tortilla-popover')!;
      popover.dispatchEvent(new CustomEvent('emptyTortillaPopoverOpen', { bubbles: true }));
      expect(heard).toEqual([]);
      const nested = page.doc.createElement('div');
      popover.querySelector('[data-part="listbox"]')!.appendChild(nested);
      nested.dispatchEvent(new CustomEvent('emptyTortillaPopoverOpen', { bubbles: true }));
      expect(heard).toEqual([nested]);
    });

    it('passes axe closed', async () => {
      const page = await make(
        `<empty-tortilla-mention label="Comment" helper-text="Type @ to mention"></empty-tortilla-mention>`,
      );
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('passes axe with the list open', async () => {
      const page = await make(`<empty-tortilla-mention label="Comment"></empty-tortilla-mention>`);
      await type(page, '@a');
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });
});
