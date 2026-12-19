import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaAutocomplete } from './autocomplete';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaLabel } from '../label/label';
import { EmptyTortillaCombobox } from '../combobox/combobox';
import { EmptyTortillaListbox } from '../listbox/listbox';
import { EmptyTortillaPopover } from '../../overlay/popover/popover';

const COMPONENTS = [
  EmptyTortillaAutocomplete,
  EmptyTortillaCombobox,
  EmptyTortillaLabel,
  EmptyTortillaField,
  EmptyTortillaListbox,
  EmptyTortillaPopover,
];
const CITIES = ['Paris', 'Prague', 'Perth', 'London'];

describe('empty-tortilla-autocomplete', () => {
  describe('rendering', () => {
    it('renders root, input, and listbox parts', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="City"></empty-tortilla-autocomplete>`,
      });
      // Preset convention: the component name sits on the host itself.
      expect(page.root!.getAttribute('data-empty-tortilla-component-name')).toBe('autocomplete');
      expect(page.root!.querySelector('[data-part="input"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="listbox"]')).not.toBeNull();
    });

    it('the input has role="combobox" and aria-autocomplete="list"', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="City"></empty-tortilla-autocomplete>`,
      });
      const input = page.root!.querySelector('input')!;
      expect(input.getAttribute('role')).toBe('combobox');
      expect(input.getAttribute('aria-autocomplete')).toBe('list');
    });

    it('the listbox is hidden by default', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="City"></empty-tortilla-autocomplete>`,
      });
      expect(page.root!.querySelector('[data-part="listbox"]')!.hasAttribute('hidden')).toBe(true);
    });

    it('defaultValue seeds the initial value (uncontrolled)', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="City" default-value="Paris"></empty-tortilla-autocomplete>`,
      });
      expect(page.root!.querySelector('input')!.value).toBe('Paris');
    });
  });

  describe('filtering', () => {
    it('typing filters suggestions and opens the listbox', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="City"></empty-tortilla-autocomplete>`,
      });
      const instance = page.rootInstance as { suggestions: string[] };
      instance.suggestions = CITIES;
      await page.waitForChanges();

      const input = page.root!.querySelector('input')!;
      input.value = 'pr';
      input.dispatchEvent(new InputEvent('input'));
      await page.waitForChanges();

      const options = page.root!.querySelectorAll('[data-part="option"]');
      expect(Array.from(options).map((o) => o.textContent)).toEqual(['Prague']);
      expect(page.root!.querySelector('[data-part="listbox"]')!.hasAttribute('hidden')).toBe(false);
    });

    it('does not filter below minQueryLength', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="City" min-query-length="3"></empty-tortilla-autocomplete>`,
      });
      const instance = page.rootInstance as { suggestions: string[] };
      instance.suggestions = CITIES;
      await page.waitForChanges();

      const input = page.root!.querySelector('input')!;
      input.value = 'pr';
      input.dispatchEvent(new InputEvent('input'));
      await page.waitForChanges();

      expect(page.root!.querySelectorAll('[data-part="option"]')).toHaveLength(0);
    });

    it('maxResults caps the number of shown suggestions', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="City" max-results="1"></empty-tortilla-autocomplete>`,
      });
      const instance = page.rootInstance as { suggestions: string[] };
      instance.suggestions = CITIES;
      await page.waitForChanges();

      const input = page.root!.querySelector('input')!;
      input.value = 'p';
      input.dispatchEvent(new InputEvent('input'));
      await page.waitForChanges();

      expect(page.root!.querySelectorAll('[data-part="option"]')).toHaveLength(1);
    });

    it('emits emptyTortillaAutocompleteInput on every keystroke', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="City"></empty-tortilla-autocomplete>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaAutocompleteInput', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      const input = page.root!.querySelector('input')!;
      input.value = 'par';
      input.dispatchEvent(new InputEvent('input'));
      expect(spy).toHaveBeenCalledWith('par');
    });
  });

  describe('free text — the defining difference from combobox', () => {
    it('blurring with text matching no suggestion commits that text as-is (no revert)', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="City"></empty-tortilla-autocomplete>`,
      });
      const instance = page.rootInstance as { suggestions: string[] };
      instance.suggestions = CITIES;
      await page.waitForChanges();

      const input = page.root!.querySelector('input')!;
      input.value = 'Nowhereville';
      input.dispatchEvent(new InputEvent('input'));
      input.dispatchEvent(new FocusEvent('blur'));
      await page.waitForChanges();

      expect(input.value).toBe('Nowhereville');
    });

    it('emits emptyTortillaAutocompleteChange with the arbitrary text on blur', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="City"></empty-tortilla-autocomplete>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaAutocompleteChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      const input = page.root!.querySelector('input')!;
      input.value = 'Nowhereville';
      input.dispatchEvent(new InputEvent('input'));
      input.dispatchEvent(new FocusEvent('blur'));
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledWith('Nowhereville');
    });
  });

  describe('keyboard navigation', () => {
    it('ArrowDown opens the list and highlights the first suggestion', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="City"></empty-tortilla-autocomplete>`,
      });
      const instance = page.rootInstance as { suggestions: string[] };
      instance.suggestions = CITIES;
      await page.waitForChanges();

      const input = page.root!.querySelector('input')!;
      input.value = 'p';
      input.dispatchEvent(new InputEvent('input'));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true }));
      await page.waitForChanges();

      const first = page.root!.querySelectorAll('[data-part="option"]')[0];
      expect(first.getAttribute('data-state')).toBe('active');
      expect(input.getAttribute('aria-activedescendant')).toBe(first.id);
    });

    it('marks the highlighted suggestion aria-selected, keeping data-state active', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="City"></empty-tortilla-autocomplete>`,
      });
      const instance = page.rootInstance as { suggestions: string[] };
      instance.suggestions = CITIES;
      await page.waitForChanges();

      const input = page.root!.querySelector('input')!;
      input.value = 'p';
      input.dispatchEvent(new InputEvent('input'));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true }));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true }));
      await page.waitForChanges();

      // APG combobox listbox: the option aria-activedescendant names is the selected one.
      const options = Array.from(page.root!.querySelectorAll('[data-part="option"]'));
      const active = options.find((o) => o.id === input.getAttribute('aria-activedescendant'))!;
      expect(active.textContent).toBe('Prague');
      expect(active.getAttribute('aria-selected')).toBe('true');
      expect(active.getAttribute('data-state')).toBe('active');
      expect(options.filter((o) => o.getAttribute('aria-selected') === 'true')).toEqual([active]);
    });

    it('Enter with a highlighted suggestion selects it', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="City"></empty-tortilla-autocomplete>`,
      });
      const instance = page.rootInstance as { suggestions: string[] };
      instance.suggestions = CITIES;
      await page.waitForChanges();

      const input = page.root!.querySelector('input')!;
      input.value = 'pr';
      input.dispatchEvent(new InputEvent('input'));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true }));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
      await page.waitForChanges();

      expect(page.root!.querySelector('input')!.value).toBe('Prague');
      expect(page.root!.querySelector('[data-part="listbox"]')!.hasAttribute('hidden')).toBe(true);
    });

    it('Escape closes the list without changing the value', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="City"></empty-tortilla-autocomplete>`,
      });
      const instance = page.rootInstance as { suggestions: string[] };
      instance.suggestions = CITIES;
      await page.waitForChanges();

      const input = page.root!.querySelector('input')!;
      input.value = 'pr';
      input.dispatchEvent(new InputEvent('input'));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
      await page.waitForChanges();

      expect(page.root!.querySelector('[data-part="listbox"]')!.hasAttribute('hidden')).toBe(true);
      expect(page.root!.querySelector('input')!.value).toBe('pr');
    });
  });

  describe('clicking a suggestion', () => {
    it('sets the value and closes the list', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="City"></empty-tortilla-autocomplete>`,
      });
      const instance = page.rootInstance as { suggestions: string[] };
      instance.suggestions = CITIES;
      await page.waitForChanges();

      const input = page.root!.querySelector('input')!;
      input.value = 'pr';
      input.dispatchEvent(new InputEvent('input'));
      await page.waitForChanges();

      const option = page.root!.querySelector<HTMLLIElement>('[data-part="option"]')!;
      option.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
      option.click();
      await page.waitForChanges();

      expect(page.root!.querySelector('input')!.value).toBe('Prague');
      expect(page.root!.querySelector('[data-part="listbox"]')!.hasAttribute('hidden')).toBe(true);
    });
  });

  describe('disabled / readonly', () => {
    it('disabled input cannot open the list', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="City" disabled></empty-tortilla-autocomplete>`,
      });
      expect(page.root!.querySelector('input')!.disabled).toBe(true);
    });

    it('readonly input cannot open the list on ArrowDown', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="City" readonly></empty-tortilla-autocomplete>`,
      });
      const instance = page.rootInstance as { suggestions: string[] };
      instance.suggestions = CITIES;
      await page.waitForChanges();

      const input = page.root!.querySelector('input')!;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true }));
      await page.waitForChanges();

      expect(page.root!.querySelector('[data-part="listbox"]')!.hasAttribute('hidden')).toBe(true);
    });
  });

  describe('class props', () => {
    it('applies outerClass to the outer element', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="City" outer-class="my-field"></empty-tortilla-autocomplete>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="combobox"]')!
          .classList.contains('my-field'),
      ).toBe(true);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — closed', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="City"></empty-tortilla-autocomplete>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — open with suggestions', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="City"></empty-tortilla-autocomplete>`,
      });
      const instance = page.rootInstance as { suggestions: string[] };
      instance.suggestions = CITIES;
      await page.waitForChanges();
      const input = page.root!.querySelector('input')!;
      input.value = 'p';
      input.dispatchEvent(new InputEvent('input'));
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  describe('loading and highlight', () => {
    it('passes loading through as a busy list with the loading text', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="City" loading loading-text="Fetching…"></empty-tortilla-autocomplete>`,
      });
      await page.waitForChanges();
      expect(page.root!.querySelector('[role="listbox"]')!.getAttribute('aria-busy')).toBe('true');
      expect(page.root!.querySelector('[data-part="loading"]')!.textContent).toBe('Fetching…');
    });

    it('marks the typed text in each suggestion', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="City" highlight-matches></empty-tortilla-autocomplete>`,
      });
      (page.root as HTMLElement & { suggestions: string[] }).suggestions = ['Paris', 'Prague'];
      await page.waitForChanges();
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.value = 'ag';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect(page.root!.querySelector('mark[data-part="match"]')!.textContent).toBe('ag');
    });
  });

  describe('announcements', () => {
    it('selectedAnnouncement reaches the composed combobox', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="Ville" selected-announcement="{label} choisi"></empty-tortilla-autocomplete>`,
      });
      (page.rootInstance as { suggestions: string[] }).suggestions = CITIES;
      await page.waitForChanges();
      const input = page.root!.querySelector('input')!;
      input.value = 'Pa';
      input.dispatchEvent(new InputEvent('input'));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true }));
      await page.waitForChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
      await page.waitForChanges();
      // Written a moment after the list closes (the input is presented again first), whole.
      await new Promise((r) => setTimeout(r, 700));
      const said = () =>
        Array.from(
          page.root!.querySelectorAll('[data-part="announcer"] [data-lane="polite"] > div'),
        ).map((e) => e.textContent);
      expect(said()).toEqual(['Paris choisi']);
    });

    it('resultsLabel and locale reach the combobox: the count is said once typing pauses', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-autocomplete label="Ville" locale="fr-FR" results-label='{"one":"{count} suggestion","other":"{count} suggestions"}'></empty-tortilla-autocomplete>`,
      });
      (page.rootInstance as { suggestions: string[] }).suggestions = CITIES;
      await page.waitForChanges();
      const input = page.root!.querySelector('input')!;
      input.value = 'Pa';
      input.dispatchEvent(new InputEvent('input'));
      await page.waitForChanges();
      const shown = page.root!.querySelectorAll('[role="option"]').length;
      expect(shown).toBeGreaterThan(0);
      await new Promise((r) => setTimeout(r, 700));
      const said = Array.from(
        page.root!.querySelectorAll('[data-part="announcer"] [data-lane="polite"] > div'),
      ).map((e) => e.textContent);
      expect(said).toEqual([`${shown} suggestion${shown === 1 ? '' : 's'}`]);
    });
  });
});

describe('empty-tortilla-autocomplete — value model and names (2026-11-21)', () => {
  type AcEl = HTMLElement & { value?: string; suggestions?: string[] };
  const input = (root: HTMLElement) => root.querySelector<HTMLInputElement>('[data-part="input"]')!;

  it('ariaLabel names the input; a host aria-label moves there', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-autocomplete aria-label="City"></empty-tortilla-autocomplete>`,
    });
    expect(page.root!.hasAttribute('aria-label')).toBe(false);
    expect(input(page.root!).getAttribute('aria-label')).toBe('City');
  });

  it('the composed combobox has no form owner: this host is the form control', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-autocomplete label="City" name="city"></empty-tortilla-autocomplete>`,
    });
    const cb = page.root!.querySelector('empty-tortilla-combobox')!;
    expect(cb.getAttribute('form')).toBe('');
    expect((cb as HTMLElement & { name?: string }).name).toBeUndefined();
  });

  it('a prevented commit puts the last committed text back', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-autocomplete label="City" value="Paris"></empty-tortilla-autocomplete>`,
    });
    (page.root as AcEl).suggestions = CITIES;
    await page.waitForChanges();
    page.root!.addEventListener('emptyTortillaAutocompleteChange', (e) => e.preventDefault());
    const el = input(page.root!);
    el.value = 'Lyon';
    el.dispatchEvent(new Event('input', { bubbles: true }));
    await page.waitForChanges();
    expect((page.root as AcEl).value).toBe('Lyon');
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await page.waitForChanges();
    expect((page.root as AcEl).value).toBe('Paris');
    expect(el.value).toBe('Paris');
  });

  it('a form reset returns to the loaded text and fires Change only when it changed', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-autocomplete label="City" value="Paris"></empty-tortilla-autocomplete>`,
    });
    const spy = vi.fn();
    page.root!.addEventListener('emptyTortillaAutocompleteChange', (e) =>
      spy((e as CustomEvent).detail),
    );
    const reset = () => (page.rootInstance as { formResetCallback(): void }).formResetCallback();
    reset();
    expect(spy).not.toHaveBeenCalled();
    (page.root as AcEl).value = 'Rome';
    await page.waitForChanges();
    reset();
    await page.waitForChanges();
    expect((page.root as AcEl).value).toBe('Paris');
    expect(input(page.root!).value).toBe('Paris');
    expect(spy).toHaveBeenCalledWith('Paris');
  });

  it('forwards placement, strategy and zIndex to the combobox', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-autocomplete label="City" strategy="fixed" placement="top-start" z-index="9"></empty-tortilla-autocomplete>`,
    });
    const cb = page.root!.querySelector('empty-tortilla-combobox') as HTMLElement & {
      strategy: string;
      placement: string;
      zIndex: number;
    };
    expect([cb.strategy, cb.placement, cb.zIndex]).toEqual(['fixed', 'top-start', 9]);
  });
});
