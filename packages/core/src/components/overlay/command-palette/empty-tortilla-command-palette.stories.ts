import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Overlay/CommandPalette',
  component: 'empty-tortilla-command-palette',
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
**Keyboard shortcuts — two separate concerns:**

**1. Opening the palette: the \`shortcut\` prop**
\`shortcut\` opens the palette from anywhere on the page: Alt+K by default (⌥K on a Mac), any combination you name (\`"mod+shift+k"\`, where \`mod\` is ⌘ on a Mac and Ctrl elsewhere, or \`"/"\`), or none with \`""\`. The host's \`data-shortcut\` attribute holds the readable form for the platform ("⌥K" on a Mac, "Alt+K" elsewhere), for a hint beside the trigger:
\`\`\`html
<empty-tortilla-command-palette shortcut="mod+shift+k">…</empty-tortilla-command-palette>
\`\`\`
On this page the stories drawn inline share one document, so only the stories in their own frame listen for it (the Styled and Keyboard shortcut pairs). Open any story on its own to try it there.

**2. Per-item shortcut labels (display-only)**
Pass a \`<kbd>\` element via \`slot="shortcut"\` on any \`empty-tortilla-command-palette-item\`. This renders the label visually; pressing the shortcut key does **not** activate the item — that logic must be wired by the consumer.
\`\`\`html
<empty-tortilla-command-palette-item value="save" label="Save">
  <kbd slot="shortcut">⌘S</kbd>
</empty-tortilla-command-palette-item>
\`\`\`
        `,
      },
    },
  },
  args: {
    live: 'polite',
    emptyLive: 'polite',
    filterMode: 'contains',
    caseSensitive: false,
    clearSearchLabel: 'Clear search',
    selectedAnnouncement: '{label} selected',
    // The count said once typing pauses; one text, or one per plural form.
    resultsLabel: { one: '{count} result', other: '{count} results' },
    loadingText: 'Loading…',
    diacriticInsensitive: false,
    disableAnimations: false,
    emptyText: 'No results found',
    initialFocus: 'input',
    keepOpen: false,
    label: 'Command palette',
    multiTerm: false,
    placeholder: 'Search commands…',
    shortcut: 'alt+k',
    onEmptyTortillaCommandPaletteOpen: fn(),
    onEmptyTortillaCommandPaletteClose: fn(),
    onEmptyTortillaCommandPaletteSearch: fn(),
    onEmptyTortillaCommandPaletteSelect: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    emptyLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    open: { control: 'boolean' },
    defaultOpen: { control: 'boolean' },
    // Built-in string modes only — Controls can't represent a function value. Stories
    // demonstrating a custom-function filterMode entry set it directly in their own
    // args/render instead, bypassing this control (same pattern as data-table's renderCell).
    // 'none' is deliberately excluded — composing it with real modes isn't meaningful; it's
    // demonstrated via the AsyncLoading/CustomSearch stories, which set it directly in args.
    filterMode: {
      control: 'multi-select',
      options: [
        'exact',
        'startsWith',
        'wholeWord',
        'wordStartsWith',
        'acronym',
        'contains',
        'endsWith',
        'typo',
        'fuzzy',
      ],
    },
    diacriticInsensitive: { control: 'boolean' },
    caseSensitive: { control: 'boolean' },
    multiTerm: { control: 'boolean' },
    minQueryLength: { control: 'number' },
    maxResults: { control: 'number' },
    placeholder: { control: 'text' },
    emptyText: { control: 'text' },
    label: { control: 'text' },
    closeOnEscape: { control: 'boolean' },
    closeOnOverlayClick: { control: 'boolean' },
    loading: { control: 'boolean' },
    disableAnimations: { control: 'boolean' },
    inputValue: { control: 'text' },
    defaultInputValue: { control: 'text' },
    recentValues: { control: 'text' },
    keepOpen: { control: 'boolean' },
    initialFocus: { control: 'select', options: ['input', 'first-item'] },
    shortcut: { control: 'text' },
    overlayClass: { control: 'text' },
    panelClass: { control: 'text' },
    bodyClass: { control: 'text' },
    inputWrapperClass: { control: 'text' },
    inputClass: { control: 'text' },
    listClass: { control: 'text' },
    emptyClass: { control: 'text' },
    loadingClass: { control: 'text' },
    clearSearchLabel: { control: 'text' },
    selectedAnnouncement: { control: 'text' },
    resultsLabel: { control: 'object' },
    // Unset: the page's language (the closest `lang`), for the count's digits.
    locale: { control: 'text' },
    loadingText: { control: 'text' },
    optionClass: { control: 'text' },
    groupClass: { control: 'text' },
    itemLabelClass: { control: 'text' },
    itemDescriptionClass: { control: 'text' },
    itemShortcutClass: { control: 'text' },
    clearButtonClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

// Stories that open on load (or listen for a page-wide shortcut) get their own iframe on the
// docs page, so their overlay, focus trap and scroll lock stay inside it.
const OWN_FRAME = { docs: { story: { inline: false, height: '480px' } } };

/**
 * The palette's `shortcut` for this render. One key press opens one palette, and on the docs
 * page the stories drawn inline share one document: they listen for nothing there. Stories in
 * their own frame (`OWN_FRAME`, which render as a story, not as docs) and every story opened on
 * its own keep the shortcut.
 */
const shortcutFor = (shortcut: string | undefined, viewMode: string) =>
  viewMode === 'docs' ? '' : (shortcut ?? 'alt+k');

/** A shortcut's readable form ("⇧⌘P", "Ctrl+Shift+P", "/") split into its keys. */
const shortcutKeys = (label: string): string[] =>
  /^[⌃⌥⇧⌘]/.test(label) || !label.includes('+')
    ? (label.match(/[⌃⌥⇧⌘]|[^⌃⌥⇧⌘]+$/g) ?? [])
    : label.split('+');

/** A touch screen with no mouse or trackpad: no keyboard to press a shortcut on, as a rule. */
const touchOnly = () =>
  matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;

/** The palettes `showShortcut` already follows. */
const hinted = new WeakSet<Element>();

/**
 * Shows the palette's own shortcut, read from its `data-shortcut`, as one `<kbd>` per key in each
 * `[data-shortcut-keys]` next to it, and hides each `[data-shortcut-hint]` when there is nothing
 * to press: the shortcut is off, or the device is touch-only. It watches the attribute, so the
 * hint appears once the palette has loaded and follows the Controls panel.
 */
const showShortcut = (kbdClass?: string) =>
  ref((el?: Element) => {
    if (!el || hinted.has(el)) return;
    hinted.add(el);
    const draw = () => {
      const label = touchOnly() ? '' : (el.getAttribute('data-shortcut') ?? '');
      const root = el.parentElement ?? el;
      root.querySelectorAll<HTMLElement>('[data-shortcut-keys]').forEach((slot) =>
        slot.replaceChildren(
          ...shortcutKeys(label).map((key) => {
            const kbd = document.createElement('kbd');
            if (kbdClass) kbd.className = kbdClass;
            kbd.textContent = key;
            return kbd;
          }),
        ),
      );
      root
        .querySelectorAll<HTMLElement>('[data-shortcut-hint]')
        .forEach((hint) => (hint.hidden = !label));
    };
    new MutationObserver(draw).observe(el, { attributeFilter: ['data-shortcut'] });
    draw();
  });

// ── Default ────────────────────────────────────────────────────────────────────

/**
 * Bare by design: a trigger button and, once open, a search field over a plain list of commands,
 * with no classes and no stylesheet. Filtering and the keyboard all work.
 */
export const Default: Story = {
  args: {
    label: 'Command palette',
    placeholder: 'Search commands…',
    closeOnEscape: true,
    closeOnOverlayClick: true,
  },
  render: (args, { viewMode }) => html`
    <empty-tortilla-command-palette
      .live=${args.live ?? 'polite'}
      .emptyLive=${args.emptyLive ?? 'polite'}
      .open=${args.open}
      .defaultOpen=${args.defaultOpen}
      .label=${args.label ?? 'Command palette'}
      .placeholder=${args.placeholder ?? 'Search commands…'}
      .emptyText=${args.emptyText}
      .filterMode=${args.filterMode}
      ?diacritic-insensitive=${Boolean(args.diacriticInsensitive)}
      ?case-sensitive=${Boolean(args.caseSensitive)}
      ?multi-term=${Boolean(args.multiTerm)}
      .minQueryLength=${args.minQueryLength}
      .maxResults=${args.maxResults}
      .closeOnEscape=${args.closeOnEscape ?? true}
      .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
      ?loading=${Boolean(args.loading)}
      ?disable-animations=${Boolean(args.disableAnimations)}
      .inputValue=${args.inputValue}
      .defaultInputValue=${args.defaultInputValue}
      .recentValues=${args.recentValues}
      ?keep-open=${Boolean(args.keepOpen)}
      .initialFocus=${args.initialFocus}
      .shortcut=${shortcutFor(args.shortcut, viewMode)}
      .overlayClass=${args.overlayClass}
      .bodyClass=${args.bodyClass}
      .panelClass=${args.panelClass}
      .inputWrapperClass=${args.inputWrapperClass}
      .inputClass=${args.inputClass}
      .listClass=${args.listClass}
      .emptyClass=${args.emptyClass}
      .loadingClass=${args.loadingClass}
      @emptyTortillaCommandPaletteOpen="${args.onEmptyTortillaCommandPaletteOpen}"
      @emptyTortillaCommandPaletteClose="${args.onEmptyTortillaCommandPaletteClose}"
      @emptyTortillaCommandPaletteSearch="${args.onEmptyTortillaCommandPaletteSearch}"
      @emptyTortillaCommandPaletteSelect="${args.onEmptyTortillaCommandPaletteSelect}"
      .clearSearchLabel=${args.clearSearchLabel ?? 'Clear search'}
      .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
      .resultsLabel=${args.resultsLabel ?? { one: '{count} result', other: '{count} results' }}
      .locale=${args.locale}
      .loadingText=${args.loadingText ?? 'Loading…'}
      .optionClass=${args.optionClass}
      .groupClass=${args.groupClass}
      .itemLabelClass=${args.itemLabelClass}
      .itemDescriptionClass=${args.itemDescriptionClass}
      .itemShortcutClass=${args.itemShortcutClass}
      .clearButtonClass=${args.clearButtonClass}
    >
      <button slot="trigger">Open palette</button>
      <empty-tortilla-command-palette-item
        value="new-file"
        label="New File"
        keywords="create,file"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="open-file"
        label="Open File"
        keywords="browse"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="save"
        label="Save"
        keywords="write"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="save-as"
        label="Save As…"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="close"
        label="Close Tab"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="find"
        label="Find in File"
        keywords="search,grep"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="settings"
        label="Open Settings"
        keywords="preferences,config"
      ></empty-tortilla-command-palette-item>
    </empty-tortilla-command-palette>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Open palette'));
    expect(args.onEmptyTortillaCommandPaletteOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="overlay"]')).not.toHaveAttribute('hidden');
    });
    await userEvent.type(canvasElement.querySelector('[data-part="input"]')!, 'fi');
    await waitFor(() => {
      expect(args.onEmptyTortillaCommandPaletteSearch).toHaveBeenCalled();
    });
  }),
};

// ── With empty state ─────────────────────────────────────────────────────────
// Demonstrates composing empty-tortilla-empty-state in the `empty` slot instead
// of the plain-text `emptyText` fallback — the recommended pattern for a richer
// "no results" state (icon + description + a "Clear search" action).

export const WithEmptyState: Story = {
  parameters: OWN_FRAME,
  args: { placeholder: 'Search…', label: 'Command palette', defaultOpen: true },
  render: (args, { viewMode }) => html`
    <empty-tortilla-command-palette
      .live=${args.live ?? 'polite'}
      .emptyLive=${args.emptyLive ?? 'polite'}
      .open=${args.open}
      .defaultOpen=${args.defaultOpen ?? true}
      .label=${args.label ?? 'Command palette'}
      .placeholder=${args.placeholder}
      .emptyText=${args.emptyText}
      .filterMode=${args.filterMode}
      ?diacritic-insensitive=${Boolean(args.diacriticInsensitive)}
      ?case-sensitive=${Boolean(args.caseSensitive)}
      ?multi-term=${Boolean(args.multiTerm)}
      .minQueryLength=${args.minQueryLength}
      .maxResults=${args.maxResults}
      .closeOnEscape=${args.closeOnEscape ?? true}
      .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
      ?loading=${Boolean(args.loading)}
      ?disable-animations=${Boolean(args.disableAnimations)}
      .inputValue=${args.inputValue}
      .defaultInputValue=${args.defaultInputValue}
      .recentValues=${args.recentValues}
      ?keep-open=${Boolean(args.keepOpen)}
      .initialFocus=${args.initialFocus}
      .shortcut=${shortcutFor(args.shortcut, viewMode)}
      .overlayClass=${args.overlayClass}
      .bodyClass=${args.bodyClass}
      .panelClass=${args.panelClass}
      .inputWrapperClass=${args.inputWrapperClass}
      .inputClass=${args.inputClass}
      .listClass=${args.listClass}
      .emptyClass=${args.emptyClass}
      .loadingClass=${args.loadingClass}
      @emptyTortillaCommandPaletteOpen="${args.onEmptyTortillaCommandPaletteOpen}"
      @emptyTortillaCommandPaletteClose="${args.onEmptyTortillaCommandPaletteClose}"
      @emptyTortillaCommandPaletteSearch="${args.onEmptyTortillaCommandPaletteSearch}"
      @emptyTortillaCommandPaletteSelect="${args.onEmptyTortillaCommandPaletteSelect}"
      .clearSearchLabel=${args.clearSearchLabel ?? 'Clear search'}
      .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
      .resultsLabel=${args.resultsLabel ?? { one: '{count} result', other: '{count} results' }}
      .locale=${args.locale}
      .loadingText=${args.loadingText ?? 'Loading…'}
      .optionClass=${args.optionClass}
      .groupClass=${args.groupClass}
      .itemLabelClass=${args.itemLabelClass}
      .itemDescriptionClass=${args.itemDescriptionClass}
      .itemShortcutClass=${args.itemShortcutClass}
      .clearButtonClass=${args.clearButtonClass}
    >
      <empty-tortilla-command-palette-item
        value="new-file"
        label="New File"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="open-file"
        label="Open File"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-empty-state
        slot="empty"
        heading="No matches"
        description="Try a different search term."
      >
        <span slot="icon" aria-hidden="true">🔍</span>
      </empty-tortilla-empty-state>
    </empty-tortilla-command-palette>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const input = canvasElement.querySelector('[data-part="input"]')!;
    await userEvent.type(input, 'xyz-no-match');
    await waitFor(() => {
      expect(
        canvasElement.querySelector('empty-tortilla-empty-state [data-part="title"]'),
      ).toHaveTextContent('No matches');
    });
  }),
};

// ── Controlled ─────────────────────────────────────────────────────────────────

export const Controlled: Story = {
  args: { placeholder: 'Search…', label: 'Command palette' },
  render: (args, { viewMode }) => {
    const openPalette = (e: Event) => {
      const palette = (e.target as HTMLElement)
        .closest('div')!
        .parentElement!.querySelector('empty-tortilla-command-palette') as any;
      if (palette) palette.open = true;
    };
    const closePalette = (e: Event) => {
      const palette = (e.target as HTMLElement)
        .closest('div')!
        .parentElement!.querySelector('empty-tortilla-command-palette') as any;
      if (palette) palette.open = false;
    };

    return html`
      <div style="display:flex;flex-direction:column;gap:12px;align-items:flex-start;">
        <div style="display:flex;gap:8px;">
          <button @click="${openPalette}">Open palette</button>
          <button @click="${closePalette}">Close palette</button>
        </div>
        <empty-tortilla-command-palette
          .live=${args.live ?? 'polite'}
          .emptyLive=${args.emptyLive ?? 'polite'}
          .open=${args.open}
          .defaultOpen=${args.defaultOpen}
          .label=${args.label ?? 'Command palette'}
          .placeholder=${args.placeholder}
          .emptyText=${args.emptyText}
          .filterMode=${args.filterMode}
          ?diacritic-insensitive=${Boolean(args.diacriticInsensitive)}
          ?case-sensitive=${Boolean(args.caseSensitive)}
          ?multi-term=${Boolean(args.multiTerm)}
          .minQueryLength=${args.minQueryLength}
          .maxResults=${args.maxResults}
          .closeOnEscape=${args.closeOnEscape ?? true}
          .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
          ?loading=${Boolean(args.loading)}
          ?disable-animations=${Boolean(args.disableAnimations)}
          .inputValue=${args.inputValue}
          .defaultInputValue=${args.defaultInputValue}
          .recentValues=${args.recentValues}
          ?keep-open=${Boolean(args.keepOpen)}
          .initialFocus=${args.initialFocus}
          .shortcut=${shortcutFor(args.shortcut, viewMode)}
          .overlayClass=${args.overlayClass}
          .bodyClass=${args.bodyClass}
          .panelClass=${args.panelClass}
          .inputWrapperClass=${args.inputWrapperClass}
          .inputClass=${args.inputClass}
          .listClass=${args.listClass}
          .emptyClass=${args.emptyClass}
          .loadingClass=${args.loadingClass}
          @emptyTortillaCommandPaletteOpen="${args.onEmptyTortillaCommandPaletteOpen}"
          @emptyTortillaCommandPaletteClose="${args.onEmptyTortillaCommandPaletteClose}"
          @emptyTortillaCommandPaletteSearch="${args.onEmptyTortillaCommandPaletteSearch}"
          @emptyTortillaCommandPaletteSelect="${args.onEmptyTortillaCommandPaletteSelect}"
          .clearSearchLabel=${args.clearSearchLabel ?? 'Clear search'}
          .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
          .resultsLabel=${args.resultsLabel ?? { one: '{count} result', other: '{count} results' }}
          .locale=${args.locale}
          .loadingText=${args.loadingText ?? 'Loading…'}
          .optionClass=${args.optionClass}
          .groupClass=${args.groupClass}
          .itemLabelClass=${args.itemLabelClass}
          .itemDescriptionClass=${args.itemDescriptionClass}
          .itemShortcutClass=${args.itemShortcutClass}
          .clearButtonClass=${args.clearButtonClass}
        >
          <empty-tortilla-command-palette-item
            value="a"
            label="Alpha"
          ></empty-tortilla-command-palette-item>
          <empty-tortilla-command-palette-item
            value="b"
            label="Beta"
          ></empty-tortilla-command-palette-item>
          <empty-tortilla-command-palette-item
            value="c"
            label="Gamma"
          ></empty-tortilla-command-palette-item>
        </empty-tortilla-command-palette>
      </div>
    `;
  },
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Open palette'));
    await waitFor(() => {
      expect(args.onEmptyTortillaCommandPaletteOpen).toHaveBeenCalledOnce();
    });
    await userEvent.click(canvas.getByText('Close palette'));
    await waitFor(() => {
      expect(args.onEmptyTortillaCommandPaletteClose).toHaveBeenCalledOnce();
    });
  }),
};

// ── With Groups ────────────────────────────────────────────────────────────────

export const WithGroups: Story = {
  args: { placeholder: 'Search…', label: 'Command palette' },
  render: (args, { viewMode }) => html`
    <empty-tortilla-command-palette
      .live=${args.live ?? 'polite'}
      .emptyLive=${args.emptyLive ?? 'polite'}
      .open=${args.open}
      .defaultOpen=${args.defaultOpen}
      .label=${args.label ?? 'Command palette'}
      .placeholder=${args.placeholder}
      .emptyText=${args.emptyText}
      .filterMode=${args.filterMode}
      ?diacritic-insensitive=${Boolean(args.diacriticInsensitive)}
      ?case-sensitive=${Boolean(args.caseSensitive)}
      ?multi-term=${Boolean(args.multiTerm)}
      .minQueryLength=${args.minQueryLength}
      .maxResults=${args.maxResults}
      .closeOnEscape=${args.closeOnEscape ?? true}
      .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
      ?loading=${Boolean(args.loading)}
      ?disable-animations=${Boolean(args.disableAnimations)}
      .inputValue=${args.inputValue}
      .defaultInputValue=${args.defaultInputValue}
      .recentValues=${args.recentValues}
      ?keep-open=${Boolean(args.keepOpen)}
      .initialFocus=${args.initialFocus}
      .shortcut=${shortcutFor(args.shortcut, viewMode)}
      .overlayClass=${args.overlayClass}
      .bodyClass=${args.bodyClass}
      .panelClass=${args.panelClass}
      .inputWrapperClass=${args.inputWrapperClass}
      .inputClass=${args.inputClass}
      .listClass=${args.listClass}
      .emptyClass=${args.emptyClass}
      .loadingClass=${args.loadingClass}
      @emptyTortillaCommandPaletteOpen="${args.onEmptyTortillaCommandPaletteOpen}"
      @emptyTortillaCommandPaletteClose="${args.onEmptyTortillaCommandPaletteClose}"
      @emptyTortillaCommandPaletteSearch="${args.onEmptyTortillaCommandPaletteSearch}"
      @emptyTortillaCommandPaletteSelect="${args.onEmptyTortillaCommandPaletteSelect}"
      .clearSearchLabel=${args.clearSearchLabel ?? 'Clear search'}
      .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
      .resultsLabel=${args.resultsLabel ?? { one: '{count} result', other: '{count} results' }}
      .locale=${args.locale}
      .loadingText=${args.loadingText ?? 'Loading…'}
      .optionClass=${args.optionClass}
      .groupClass=${args.groupClass}
      .itemLabelClass=${args.itemLabelClass}
      .itemDescriptionClass=${args.itemDescriptionClass}
      .itemShortcutClass=${args.itemShortcutClass}
      .clearButtonClass=${args.clearButtonClass}
    >
      <button slot="trigger">Open palette</button>
      <empty-tortilla-command-palette-item
        value="new-file"
        label="New File"
        group="Files"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="open-file"
        label="Open File"
        group="Files"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="save"
        label="Save"
        group="Files"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="go-line"
        label="Go to Line"
        group="Navigation"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="go-symbol"
        label="Go to Symbol"
        group="Navigation"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="settings"
        label="Open Settings"
        group="Preferences"
      ></empty-tortilla-command-palette-item>
    </empty-tortilla-command-palette>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Open palette'));
    await waitFor(() => {
      expect(args.onEmptyTortillaCommandPaletteOpen).toHaveBeenCalledOnce();
      const groups = canvasElement.querySelectorAll('[data-part="group"]');
      expect(groups.length).toBe(3);
    });
  }),
};

// ── With Keyboard Shortcuts ────────────────────────────────────────────────────

// Every story below this point still binds every non-function prop through
// args (label/placeholder/filterMode/etc.) — only the item lists and the
// imperative search/loading logic that IS each story's point stay fixed,
// since those aren't representable as a single args value.

export const WithShortcuts: Story = {
  args: { placeholder: 'Search…', label: 'Command palette' },
  parameters: {
    docs: {
      description: {
        story:
          'Shortcut labels are **display-only** — rendered via `slot="shortcut"` on each item. Pressing ⌘N/⌘O/etc. does nothing unless the consumer adds a separate `keydown` listener.',
      },
    },
  },
  render: (args, { viewMode }) => html`
    <empty-tortilla-command-palette
      .live=${args.live ?? 'polite'}
      .emptyLive=${args.emptyLive ?? 'polite'}
      .open=${args.open}
      .defaultOpen=${args.defaultOpen}
      .label=${args.label ?? 'Command palette'}
      .placeholder=${args.placeholder}
      .emptyText=${args.emptyText}
      .filterMode=${args.filterMode}
      ?diacritic-insensitive=${Boolean(args.diacriticInsensitive)}
      ?case-sensitive=${Boolean(args.caseSensitive)}
      ?multi-term=${Boolean(args.multiTerm)}
      .minQueryLength=${args.minQueryLength}
      .maxResults=${args.maxResults}
      .closeOnEscape=${args.closeOnEscape ?? true}
      .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
      ?loading=${Boolean(args.loading)}
      ?disable-animations=${Boolean(args.disableAnimations)}
      .inputValue=${args.inputValue}
      .defaultInputValue=${args.defaultInputValue}
      .recentValues=${args.recentValues}
      ?keep-open=${Boolean(args.keepOpen)}
      .initialFocus=${args.initialFocus}
      .shortcut=${shortcutFor(args.shortcut, viewMode)}
      .overlayClass=${args.overlayClass}
      .bodyClass=${args.bodyClass}
      .panelClass=${args.panelClass}
      .inputWrapperClass=${args.inputWrapperClass}
      .inputClass=${args.inputClass}
      .listClass=${args.listClass}
      .emptyClass=${args.emptyClass}
      .loadingClass=${args.loadingClass}
      @emptyTortillaCommandPaletteOpen="${args.onEmptyTortillaCommandPaletteOpen}"
      @emptyTortillaCommandPaletteClose="${args.onEmptyTortillaCommandPaletteClose}"
      @emptyTortillaCommandPaletteSearch="${args.onEmptyTortillaCommandPaletteSearch}"
      @emptyTortillaCommandPaletteSelect="${args.onEmptyTortillaCommandPaletteSelect}"
      .clearSearchLabel=${args.clearSearchLabel ?? 'Clear search'}
      .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
      .resultsLabel=${args.resultsLabel ?? { one: '{count} result', other: '{count} results' }}
      .locale=${args.locale}
      .loadingText=${args.loadingText ?? 'Loading…'}
      .optionClass=${args.optionClass}
      .groupClass=${args.groupClass}
      .itemLabelClass=${args.itemLabelClass}
      .itemDescriptionClass=${args.itemDescriptionClass}
      .itemShortcutClass=${args.itemShortcutClass}
      .clearButtonClass=${args.clearButtonClass}
    >
      <button slot="trigger">Open palette</button>
      <empty-tortilla-command-palette-item value="new-file" label="New File">
        <kbd slot="shortcut">⌘N</kbd>
      </empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item value="open-file" label="Open File">
        <kbd slot="shortcut">⌘O</kbd>
      </empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item value="save" label="Save">
        <kbd slot="shortcut">⌘S</kbd>
      </empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item value="find" label="Find in File">
        <kbd slot="shortcut">⌘F</kbd>
      </empty-tortilla-command-palette-item>
    </empty-tortilla-command-palette>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Open palette'));
    expect(args.onEmptyTortillaCommandPaletteOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="overlay"]')).not.toHaveAttribute('hidden');
    });
  }),
};

// ── Async Loading ──────────────────────────────────────────────────────────────

export const AsyncLoading: Story = {
  name: 'Async / Loading',
  args: { label: 'Command palette', placeholder: 'Type to search (async)…', filterMode: 'none' },
  render: (args, { viewMode }) => {
    let paletteEl: any;
    const ALL_ITEMS = [
      { value: 'alpha', label: 'Alpha' },
      { value: 'beta', label: 'Beta' },
      { value: 'gamma', label: 'Gamma' },
      { value: 'delta', label: 'Delta' },
      { value: 'epsilon', label: 'Epsilon' },
    ];

    // Only the latest search lands: typing "al" fires two, and both used to append.
    let searchSeq = 0;
    const handleSearch = (e: CustomEvent<{ value: string }>) => {
      args.onEmptyTortillaCommandPaletteSearch?.(e);
      if (!paletteEl) return;
      const seq = ++searchSeq;
      paletteEl.loading = true;

      // Clear existing items
      paletteEl
        .querySelectorAll('empty-tortilla-command-palette-item')
        .forEach((el: Element) => el.remove());

      setTimeout(() => {
        if (seq !== searchSeq) return;
        const q = e.detail.value.toLowerCase();
        const filtered = q ? ALL_ITEMS.filter((i) => i.label.toLowerCase().includes(q)) : ALL_ITEMS;
        filtered.forEach(({ value, label }) => {
          const item = document.createElement('empty-tortilla-command-palette-item');
          item.setAttribute('value', value);
          item.setAttribute('label', label);
          paletteEl.appendChild(item);
        });
        paletteEl.loading = false;
      }, 400);
    };

    // Seeds the first five items once: a re-render (a control moved) reuses the same element.
    const handleRef = (el: any) => {
      paletteEl = el;
      if (!el || el.querySelector('empty-tortilla-command-palette-item')) return;
      ALL_ITEMS.forEach(({ value, label }) => {
        const item = document.createElement('empty-tortilla-command-palette-item');
        item.setAttribute('value', value);
        item.setAttribute('label', label);
        el.appendChild(item);
      });
    };

    return html`
      <empty-tortilla-command-palette
        .live=${args.live ?? 'polite'}
        .emptyLive=${args.emptyLive ?? 'polite'}
        .open=${args.open}
        .defaultOpen=${args.defaultOpen}
        .label=${args.label ?? 'Command palette'}
        .filterMode=${args.filterMode ?? 'none'}
        ?diacritic-insensitive=${Boolean(args.diacriticInsensitive)}
        ?case-sensitive=${Boolean(args.caseSensitive)}
        ?multi-term=${Boolean(args.multiTerm)}
        .minQueryLength=${args.minQueryLength}
        .maxResults=${args.maxResults}
        .placeholder=${args.placeholder ?? 'Type to search (async)…'}
        .emptyText=${args.emptyText}
        .closeOnEscape=${args.closeOnEscape ?? true}
        .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
        ?loading=${Boolean(args.loading)}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .inputValue=${args.inputValue}
        .defaultInputValue=${args.defaultInputValue}
        .recentValues=${args.recentValues}
        ?keep-open=${Boolean(args.keepOpen)}
        .initialFocus=${args.initialFocus}
        .shortcut=${shortcutFor(args.shortcut, viewMode)}
        .overlayClass=${args.overlayClass}
        .bodyClass=${args.bodyClass}
        .panelClass=${args.panelClass}
        .inputWrapperClass=${args.inputWrapperClass}
        .inputClass=${args.inputClass}
        .listClass=${args.listClass}
        .emptyClass=${args.emptyClass}
        .loadingClass=${args.loadingClass}
        ${'' /* Stencil web components — use native event listeners */}
        @emptyTortillaCommandPaletteOpen="${args.onEmptyTortillaCommandPaletteOpen}"
        @emptyTortillaCommandPaletteClose="${args.onEmptyTortillaCommandPaletteClose}"
        @emptyTortillaCommandPaletteSearch="${handleSearch}"
        @emptyTortillaCommandPaletteSelect="${args.onEmptyTortillaCommandPaletteSelect}"
        ${ref((el) => handleRef(el))}
        .clearSearchLabel=${args.clearSearchLabel ?? 'Clear search'}
        .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
        .resultsLabel=${args.resultsLabel ?? { one: '{count} result', other: '{count} results' }}
        .locale=${args.locale}
        .loadingText=${args.loadingText ?? 'Loading…'}
        .optionClass=${args.optionClass}
        .groupClass=${args.groupClass}
        .itemLabelClass=${args.itemLabelClass}
        .itemDescriptionClass=${args.itemDescriptionClass}
        .itemShortcutClass=${args.itemShortcutClass}
        .clearButtonClass=${args.clearButtonClass}
      >
        <button slot="trigger">Open palette (async)</button>
      </empty-tortilla-command-palette>
    `;
  },
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Open palette (async)'));
    expect(args.onEmptyTortillaCommandPaletteOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="overlay"]')).not.toHaveAttribute('hidden');
    });
    // the ref directive seeded the first five items
    expect(
      canvasElement.querySelectorAll('empty-tortilla-command-palette-item[value]'),
    ).toHaveLength(5);
  }),
};

// ── Custom Search ─────────────────────────────────────────────────────────────
// A composed filterMode array + multiTerm demonstrates the "compose behaviours" the
// built-in modes/functions support: 'contains' covers label + keywords (the built-in
// search fields), and a small custom predicate covers `description` — a field the
// built-in modes deliberately never search (see filterMode's own doc comment).

export const CustomSearch: Story = {
  name: 'Custom Search (function)',
  args: {
    multiTerm: true,
    label: 'Command palette',
    placeholder: 'Try "sav file" or "grep text"…',
  },
  argTypes: {
    filterMode: {
      control: false,
      description: 'A function entry — set by this story itself, not by Controls.',
    },
  },
  parameters: {
    docs: {
      description: {
        story:
          "Composes a built-in mode with a custom predicate in the same `filterMode` array: `['contains', matchesDescription]`. `'contains'` covers `label` + `keywords` (what every built-in mode searches); the custom function additionally matches `description`, a field built-in modes never search. `multiTerm` requires every space-separated word in the query to match. Compare with **Async / Loading**, which uses `filterMode=\"none\"` for genuine async delegation instead.",
      },
    },
  },
  render: (args, { viewMode }) => {
    const matchesDescription = (item: { description?: string }, term: string): boolean =>
      item.description?.toLowerCase().includes(term.toLowerCase()) ?? false;

    return html`
      <empty-tortilla-command-palette
        .live=${args.live ?? 'polite'}
        .emptyLive=${args.emptyLive ?? 'polite'}
        .open=${args.open}
        .defaultOpen=${args.defaultOpen}
        .label=${args.label ?? 'Command palette'}
        .filterMode=${['contains', matchesDescription]}
        ?diacritic-insensitive=${Boolean(args.diacriticInsensitive)}
        ?case-sensitive=${Boolean(args.caseSensitive)}
        .multiTerm=${args.multiTerm ?? true}
        .minQueryLength=${args.minQueryLength}
        .maxResults=${args.maxResults}
        .placeholder=${args.placeholder ?? 'Try "sav file" or "grep text"…'}
        .emptyText=${args.emptyText}
        .closeOnEscape=${args.closeOnEscape ?? true}
        .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
        ?loading=${Boolean(args.loading)}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .inputValue=${args.inputValue}
        .defaultInputValue=${args.defaultInputValue}
        .recentValues=${args.recentValues}
        ?keep-open=${Boolean(args.keepOpen)}
        .initialFocus=${args.initialFocus}
        .shortcut=${shortcutFor(args.shortcut, viewMode)}
        .overlayClass=${args.overlayClass}
        .bodyClass=${args.bodyClass}
        .panelClass=${args.panelClass}
        .inputWrapperClass=${args.inputWrapperClass}
        .inputClass=${args.inputClass}
        .listClass=${args.listClass}
        .emptyClass=${args.emptyClass}
        .loadingClass=${args.loadingClass}
        @emptyTortillaCommandPaletteOpen="${args.onEmptyTortillaCommandPaletteOpen}"
        @emptyTortillaCommandPaletteClose="${args.onEmptyTortillaCommandPaletteClose}"
        @emptyTortillaCommandPaletteSearch="${args.onEmptyTortillaCommandPaletteSearch}"
        @emptyTortillaCommandPaletteSelect="${args.onEmptyTortillaCommandPaletteSelect}"
        .clearSearchLabel=${args.clearSearchLabel ?? 'Clear search'}
        .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
        .resultsLabel=${args.resultsLabel ?? { one: '{count} result', other: '{count} results' }}
        .locale=${args.locale}
        .loadingText=${args.loadingText ?? 'Loading…'}
        .optionClass=${args.optionClass}
        .groupClass=${args.groupClass}
        .itemLabelClass=${args.itemLabelClass}
        .itemDescriptionClass=${args.itemDescriptionClass}
        .itemShortcutClass=${args.itemShortcutClass}
        .clearButtonClass=${args.clearButtonClass}
      >
        <button slot="trigger">Open palette</button>
        <empty-tortilla-command-palette-item
          value="new-file"
          label="New File"
          description="Create a new empty file"
          keywords="create blank"
        ></empty-tortilla-command-palette-item>
        <empty-tortilla-command-palette-item
          value="open-file"
          label="Open File"
          description="Open an existing file from disk"
          keywords="browse load"
        ></empty-tortilla-command-palette-item>
        <empty-tortilla-command-palette-item
          value="save"
          label="Save"
          description="Save the current file"
          keywords="write persist"
        ></empty-tortilla-command-palette-item>
        <empty-tortilla-command-palette-item
          value="save-as"
          label="Save As…"
          description="Save to a new location"
          keywords="copy export"
        ></empty-tortilla-command-palette-item>
        <empty-tortilla-command-palette-item
          value="find"
          label="Find in File"
          description="Search within the current document"
          keywords="grep search text"
        ></empty-tortilla-command-palette-item>
        <empty-tortilla-command-palette-item
          value="replace"
          label="Find and Replace"
          description="Find and replace text in document"
          keywords="swap rename grep"
        ></empty-tortilla-command-palette-item>
        <empty-tortilla-command-palette-item
          value="settings"
          label="Open Settings"
          description="Edit preferences and configuration"
          keywords="prefs config options"
        ></empty-tortilla-command-palette-item>
        <empty-tortilla-command-palette-item
          value="theme"
          label="Change Theme"
          description="Switch the editor color scheme"
          keywords="dark light appearance"
        ></empty-tortilla-command-palette-item>
      </empty-tortilla-command-palette>
    `;
  },
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Open palette'));
    expect(args.onEmptyTortillaCommandPaletteOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="overlay"]')).not.toHaveAttribute('hidden');
    });
    const input = canvasElement.querySelector<HTMLInputElement>('[data-part="input"]')!;
    // 'sav file' — every term ('sav', 'file') must match (multiTerm): "Save" matches via
    // 'contains' on label+keywords for 'sav', and via the description predicate for 'file'.
    await userEvent.type(input, 'sav file');
    await waitFor(() => {
      const labels = Array.from(canvasElement.querySelectorAll('[data-part="item-label"]')).map(
        (el) => el.textContent?.trim(),
      );
      expect(labels).toContain('Save');
      expect(labels).not.toContain('New File');
    });
  }),
};

// ── Fuzzy ──────────────────────────────────────────────────────────────────────
// Ordered-subsequence match: try typing "opst" for "Open Settings".

export const Fuzzy: Story = {
  parameters: OWN_FRAME,
  args: {
    filterMode: 'fuzzy',
    label: 'Command palette',
    placeholder: 'Type "opst" for Open Settings…',
    defaultOpen: true,
  },
  render: (args, { viewMode }) => html`
    <empty-tortilla-command-palette
      .live=${args.live ?? 'polite'}
      .emptyLive=${args.emptyLive ?? 'polite'}
      .open=${args.open}
      .defaultOpen=${args.defaultOpen ?? true}
      .label=${args.label ?? 'Command palette'}
      .placeholder=${args.placeholder ?? 'Type "opst" for Open Settings…'}
      .emptyText=${args.emptyText}
      .filterMode=${args.filterMode ?? 'fuzzy'}
      ?diacritic-insensitive=${Boolean(args.diacriticInsensitive)}
      ?case-sensitive=${Boolean(args.caseSensitive)}
      ?multi-term=${Boolean(args.multiTerm)}
      .minQueryLength=${args.minQueryLength}
      .maxResults=${args.maxResults}
      .closeOnEscape=${args.closeOnEscape ?? true}
      .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
      ?loading=${Boolean(args.loading)}
      ?disable-animations=${Boolean(args.disableAnimations)}
      .inputValue=${args.inputValue}
      .defaultInputValue=${args.defaultInputValue}
      .recentValues=${args.recentValues}
      ?keep-open=${Boolean(args.keepOpen)}
      .initialFocus=${args.initialFocus}
      .shortcut=${shortcutFor(args.shortcut, viewMode)}
      .overlayClass=${args.overlayClass}
      .bodyClass=${args.bodyClass}
      .panelClass=${args.panelClass}
      .inputWrapperClass=${args.inputWrapperClass}
      .inputClass=${args.inputClass}
      .listClass=${args.listClass}
      .emptyClass=${args.emptyClass}
      .loadingClass=${args.loadingClass}
      @emptyTortillaCommandPaletteOpen="${args.onEmptyTortillaCommandPaletteOpen}"
      @emptyTortillaCommandPaletteClose="${args.onEmptyTortillaCommandPaletteClose}"
      @emptyTortillaCommandPaletteSearch="${args.onEmptyTortillaCommandPaletteSearch}"
      @emptyTortillaCommandPaletteSelect="${args.onEmptyTortillaCommandPaletteSelect}"
      .clearSearchLabel=${args.clearSearchLabel ?? 'Clear search'}
      .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
      .resultsLabel=${args.resultsLabel ?? { one: '{count} result', other: '{count} results' }}
      .locale=${args.locale}
      .loadingText=${args.loadingText ?? 'Loading…'}
      .optionClass=${args.optionClass}
      .groupClass=${args.groupClass}
      .itemLabelClass=${args.itemLabelClass}
      .itemDescriptionClass=${args.itemDescriptionClass}
      .itemShortcutClass=${args.itemShortcutClass}
      .clearButtonClass=${args.clearButtonClass}
    >
      <button slot="trigger">Open palette</button>
      <empty-tortilla-command-palette-item
        value="settings"
        label="Open Settings"
        keywords="preferences,config"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="save"
        label="Save"
      ></empty-tortilla-command-palette-item>
    </empty-tortilla-command-palette>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const input = canvasElement.querySelector<HTMLInputElement>('[data-part="input"]')!;
    await userEvent.type(input, 'opst');
    await waitFor(() => {
      const labels = Array.from(canvasElement.querySelectorAll('[data-part="item-label"]')).map(
        (el) => el.textContent?.trim(),
      );
      expect(labels).toContain('Open Settings');
    });
  }),
};

// ── Composed Modes ──────────────────────────────────────────────────────────────
// filterMode accepts an array (OR semantics): different items can match through different
// modes in the same array, ranked together by the shared scoring model.

export const ComposedModes: Story = {
  parameters: OWN_FRAME,
  args: {
    filterMode: ['startsWith', 'acronym', 'fuzzy'],
    label: 'Command palette',
    placeholder: 'Type "os" (acronym) or "vscd" (fuzzy)…',
    defaultOpen: true,
  },
  argTypes: { filterMode: { control: 'object' } },
  render: (args, { viewMode }) => html`
    <empty-tortilla-command-palette
      .live=${args.live ?? 'polite'}
      .emptyLive=${args.emptyLive ?? 'polite'}
      .open=${args.open}
      .defaultOpen=${args.defaultOpen ?? true}
      .label=${args.label ?? 'Command palette'}
      .placeholder=${args.placeholder ?? 'Type "os" (acronym) or "vscd" (fuzzy)…'}
      .emptyText=${args.emptyText}
      .filterMode=${args.filterMode ?? ['startsWith', 'acronym', 'fuzzy']}
      ?diacritic-insensitive=${Boolean(args.diacriticInsensitive)}
      ?case-sensitive=${Boolean(args.caseSensitive)}
      ?multi-term=${Boolean(args.multiTerm)}
      .minQueryLength=${args.minQueryLength}
      .maxResults=${args.maxResults}
      .closeOnEscape=${args.closeOnEscape ?? true}
      .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
      ?loading=${Boolean(args.loading)}
      ?disable-animations=${Boolean(args.disableAnimations)}
      .inputValue=${args.inputValue}
      .defaultInputValue=${args.defaultInputValue}
      .recentValues=${args.recentValues}
      ?keep-open=${Boolean(args.keepOpen)}
      .initialFocus=${args.initialFocus}
      .shortcut=${shortcutFor(args.shortcut, viewMode)}
      .overlayClass=${args.overlayClass}
      .bodyClass=${args.bodyClass}
      .panelClass=${args.panelClass}
      .inputWrapperClass=${args.inputWrapperClass}
      .inputClass=${args.inputClass}
      .listClass=${args.listClass}
      .emptyClass=${args.emptyClass}
      .loadingClass=${args.loadingClass}
      @emptyTortillaCommandPaletteOpen="${args.onEmptyTortillaCommandPaletteOpen}"
      @emptyTortillaCommandPaletteClose="${args.onEmptyTortillaCommandPaletteClose}"
      @emptyTortillaCommandPaletteSearch="${args.onEmptyTortillaCommandPaletteSearch}"
      @emptyTortillaCommandPaletteSelect="${args.onEmptyTortillaCommandPaletteSelect}"
      .clearSearchLabel=${args.clearSearchLabel ?? 'Clear search'}
      .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
      .resultsLabel=${args.resultsLabel ?? { one: '{count} result', other: '{count} results' }}
      .locale=${args.locale}
      .loadingText=${args.loadingText ?? 'Loading…'}
      .optionClass=${args.optionClass}
      .groupClass=${args.groupClass}
      .itemLabelClass=${args.itemLabelClass}
      .itemDescriptionClass=${args.itemDescriptionClass}
      .itemShortcutClass=${args.itemShortcutClass}
      .clearButtonClass=${args.clearButtonClass}
    >
      <button slot="trigger">Open palette</button>
      <empty-tortilla-command-palette-item
        value="settings"
        label="Open Settings"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="vscode"
        label="View Source Code"
      ></empty-tortilla-command-palette-item>
    </empty-tortilla-command-palette>
  `,
};

// ── Mixed Custom Function ─────────────────────────────────────────────────────
// filterMode composes a built-in mode name with a consumer-supplied predicate function
// in the same array — there is no separate "filterFn" prop; a custom function is just
// another entry, freely mixable with built-in mode names.

export const MixedCustomFn: Story = {
  parameters: OWN_FRAME,
  args: {
    label: 'Command palette',
    placeholder: 'Type "s" or "z" (custom fn)…',
    defaultOpen: true,
  },
  argTypes: {
    filterMode: {
      control: false,
      description: 'A function entry — set by this story itself, not by Controls.',
    },
  },
  render: (args, { viewMode }) => {
    const matchesShortcutHint = (item: { value: string }, query: string) =>
      item.value === 'theme' && query.toLowerCase() === 'z';

    return html`
      <empty-tortilla-command-palette
        .live=${args.live ?? 'polite'}
        .emptyLive=${args.emptyLive ?? 'polite'}
        .open=${args.open}
        .defaultOpen=${args.defaultOpen ?? true}
        .label=${args.label ?? 'Command palette'}
        .placeholder=${args.placeholder ?? 'Type "s" or "z" (custom fn)…'}
        .emptyText=${args.emptyText}
        .filterMode=${['startsWith', matchesShortcutHint]}
        ?diacritic-insensitive=${Boolean(args.diacriticInsensitive)}
        ?case-sensitive=${Boolean(args.caseSensitive)}
        ?multi-term=${Boolean(args.multiTerm)}
        .minQueryLength=${args.minQueryLength}
        .maxResults=${args.maxResults}
        .closeOnEscape=${args.closeOnEscape ?? true}
        .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
        ?loading=${Boolean(args.loading)}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .inputValue=${args.inputValue}
        .defaultInputValue=${args.defaultInputValue}
        .recentValues=${args.recentValues}
        ?keep-open=${Boolean(args.keepOpen)}
        .initialFocus=${args.initialFocus}
        .shortcut=${shortcutFor(args.shortcut, viewMode)}
        .overlayClass=${args.overlayClass}
        .bodyClass=${args.bodyClass}
        .panelClass=${args.panelClass}
        .inputWrapperClass=${args.inputWrapperClass}
        .inputClass=${args.inputClass}
        .listClass=${args.listClass}
        .emptyClass=${args.emptyClass}
        .loadingClass=${args.loadingClass}
        @emptyTortillaCommandPaletteOpen="${args.onEmptyTortillaCommandPaletteOpen}"
        @emptyTortillaCommandPaletteClose="${args.onEmptyTortillaCommandPaletteClose}"
        @emptyTortillaCommandPaletteSearch="${args.onEmptyTortillaCommandPaletteSearch}"
        @emptyTortillaCommandPaletteSelect="${args.onEmptyTortillaCommandPaletteSelect}"
        .clearSearchLabel=${args.clearSearchLabel ?? 'Clear search'}
        .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
        .resultsLabel=${args.resultsLabel ?? { one: '{count} result', other: '{count} results' }}
        .locale=${args.locale}
        .loadingText=${args.loadingText ?? 'Loading…'}
        .optionClass=${args.optionClass}
        .groupClass=${args.groupClass}
        .itemLabelClass=${args.itemLabelClass}
        .itemDescriptionClass=${args.itemDescriptionClass}
        .itemShortcutClass=${args.itemShortcutClass}
        .clearButtonClass=${args.clearButtonClass}
      >
        <button slot="trigger">Open palette</button>
        <empty-tortilla-command-palette-item
          value="save"
          label="Save"
        ></empty-tortilla-command-palette-item>
        <empty-tortilla-command-palette-item
          value="theme"
          label="Change Theme"
        ></empty-tortilla-command-palette-item>
      </empty-tortilla-command-palette>
    `;
  },
};

// ── With Recent ────────────────────────────────────────────────────────────────

export const WithRecent: Story = {
  name: 'With Recent Values',
  args: { placeholder: 'Search…', label: 'Command palette', recentValues: 'save,find' },
  render: (args, { viewMode }) => html`
    <empty-tortilla-command-palette
      .live=${args.live ?? 'polite'}
      .emptyLive=${args.emptyLive ?? 'polite'}
      .open=${args.open}
      .defaultOpen=${args.defaultOpen}
      .label=${args.label ?? 'Command palette'}
      .placeholder=${args.placeholder}
      .emptyText=${args.emptyText}
      .filterMode=${args.filterMode}
      ?diacritic-insensitive=${Boolean(args.diacriticInsensitive)}
      ?case-sensitive=${Boolean(args.caseSensitive)}
      ?multi-term=${Boolean(args.multiTerm)}
      .minQueryLength=${args.minQueryLength}
      .maxResults=${args.maxResults}
      .recentValues=${args.recentValues ?? 'save,find'}
      .closeOnEscape=${args.closeOnEscape ?? true}
      .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
      ?loading=${Boolean(args.loading)}
      ?disable-animations=${Boolean(args.disableAnimations)}
      .inputValue=${args.inputValue}
      .defaultInputValue=${args.defaultInputValue}
      ?keep-open=${Boolean(args.keepOpen)}
      .initialFocus=${args.initialFocus}
      .shortcut=${shortcutFor(args.shortcut, viewMode)}
      .overlayClass=${args.overlayClass}
      .bodyClass=${args.bodyClass}
      .panelClass=${args.panelClass}
      .inputWrapperClass=${args.inputWrapperClass}
      .inputClass=${args.inputClass}
      .listClass=${args.listClass}
      .emptyClass=${args.emptyClass}
      .loadingClass=${args.loadingClass}
      @emptyTortillaCommandPaletteOpen="${args.onEmptyTortillaCommandPaletteOpen}"
      @emptyTortillaCommandPaletteClose="${args.onEmptyTortillaCommandPaletteClose}"
      @emptyTortillaCommandPaletteSearch="${args.onEmptyTortillaCommandPaletteSearch}"
      @emptyTortillaCommandPaletteSelect="${args.onEmptyTortillaCommandPaletteSelect}"
      .clearSearchLabel=${args.clearSearchLabel ?? 'Clear search'}
      .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
      .resultsLabel=${args.resultsLabel ?? { one: '{count} result', other: '{count} results' }}
      .locale=${args.locale}
      .loadingText=${args.loadingText ?? 'Loading…'}
      .optionClass=${args.optionClass}
      .groupClass=${args.groupClass}
      .itemLabelClass=${args.itemLabelClass}
      .itemDescriptionClass=${args.itemDescriptionClass}
      .itemShortcutClass=${args.itemShortcutClass}
      .clearButtonClass=${args.clearButtonClass}
    >
      <button slot="trigger">Open palette</button>
      <empty-tortilla-command-palette-item
        value="new-file"
        label="New File"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="open-file"
        label="Open File"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="save"
        label="Save"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="find"
        label="Find in File"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="settings"
        label="Open Settings"
      ></empty-tortilla-command-palette-item>
    </empty-tortilla-command-palette>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Open palette'));
    expect(args.onEmptyTortillaCommandPaletteOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      // Recent items (save, find) should float to the top
      const items = canvasElement.querySelectorAll('[data-part="option"]');
      const firstLabel = items[0]?.querySelector('[data-part="item-label"]')?.textContent;
      // Either save or find should be first
      expect(['Save', 'Find in File']).toContain(firstLabel);
    });
  }),
};

// ── Tailwind Styled ────────────────────────────────────────────────────────────

/**
 * The trigger shows the palette's own shortcut, one key per chip ("Alt K" under the test
 * runner's Chromium on Linux); pressing it opens the palette, and so does a click.
 */
const shortcutHintPlay = async ({
  args,
  canvasElement,
}: {
  args: Record<string, any>;
  canvasElement: HTMLElement;
}) => {
  const palette = canvasElement.querySelector('empty-tortilla-command-palette')!;
  const keys = () =>
    [...canvasElement.querySelectorAll('[data-shortcut-keys] kbd')].map((k) => k.textContent);
  await waitFor(() => expect(palette).toHaveAttribute('data-shortcut'));
  const expected = shortcutKeys(palette.getAttribute('data-shortcut')!);
  expect(expected).toHaveLength(2);
  await waitFor(() => expect(keys()).toEqual(expected));
  // Alt+K, the default: ⌥K on a Mac, the same key.
  await userEvent.keyboard('{Alt>}k{/Alt}');
  await waitFor(() => expect(args.onEmptyTortillaCommandPaletteOpen).toHaveBeenCalledOnce());
  const overlay = canvasElement.querySelector('[data-part="overlay"]')!;
  await waitFor(() => expect(overlay).not.toHaveAttribute('hidden'));
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(overlay).toHaveAttribute('hidden'));
  await userEvent.click(canvasElement.querySelector<HTMLElement>('[slot="trigger"]')!);
  await waitFor(() => expect(args.onEmptyTortillaCommandPaletteOpen).toHaveBeenCalledTimes(2));
};

/** The look of one key in the shortcut hint, Tailwind side. */
const KBD_TW = 'rounded-sm border border-line-strong bg-subtle px-1.5 font-sans text-xs text-fg';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  // Its own frame on the docs page: it listens for the shortcut its trigger shows.
  parameters: { ...OWN_FRAME, tailwind: true },
  args: {
    label: 'Command palette',
    placeholder: 'Type a command or search…',
    overlayClass: 'fixed inset-0 z-50 flex items-start justify-center bg-overlay px-4 pt-[10vh]',
    panelClass:
      'flex w-[560px] max-w-full flex-col rounded-xl border border-line bg-surface shadow-lg',
    inputWrapperClass:
      'flex items-center gap-2 rounded-t-xl border-b border-line px-4 py-3 focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ring [&_[data-part=clear-button]]:inline-flex [&_[data-part=clear-button]]:size-6 [&_[data-part=clear-button]]:shrink-0 [&_[data-part=clear-button]]:cursor-pointer [&_[data-part=clear-button]]:items-center [&_[data-part=clear-button]]:justify-center [&_[data-part=clear-button]]:rounded-md [&_[data-part=clear-button]]:text-sm [&_[data-part=clear-button]]:leading-none [&_[data-part=clear-button]]:text-fg-subtle [&_[data-part=clear-button]:hover]:bg-muted [&_[data-part=clear-button]:hover]:text-fg',
    inputClass:
      'min-w-0 flex-1 bg-transparent text-base text-fg outline-hidden placeholder:text-fg-subtle',
    listClass:
      'max-h-[min(20rem,60vh)] overflow-y-auto p-1 [&_[data-part=option]]:flex [&_[data-part=option]]:cursor-pointer [&_[data-part=option]]:flex-wrap [&_[data-part=option]]:items-center [&_[data-part=option]]:gap-x-3 [&_[data-part=option]]:rounded-md [&_[data-part=option]]:px-2.5 [&_[data-part=option]]:py-1.5 [&_[data-part=option]]:text-sm [&_[data-part=option]]:text-fg [&_[data-part=option][data-state~=active]]:bg-muted [&_[data-part=option][data-state=disabled]]:cursor-not-allowed [&_[data-part=option][data-state=disabled]]:text-fg-disabled [&_[data-part=item-label]]:min-w-0 [&_[data-part=item-label]]:flex-1 [&_[data-part=item-description]]:order-last [&_[data-part=item-description]]:basis-full [&_[data-part=item-description]]:text-xs [&_[data-part=item-description]]:text-fg-muted [&_[data-part=group-label]]:px-2.5 [&_[data-part=group-label]]:pt-2 [&_[data-part=group-label]]:pb-1 [&_[data-part=group-label]]:text-xs [&_[data-part=group-label]]:font-semibold [&_[data-part=group-label]]:uppercase [&_[data-part=group-label]]:tracking-wide [&_[data-part=group-label]]:text-fg-subtle [&_[data-part=group-label]]:block [&_[data-part=group]]:list-none [&_[data-part=group-options]]:m-0 [&_[data-part=group-options]]:list-none [&_[data-part=group-options]]:p-0',
    emptyClass: 'px-4 py-8 text-center text-sm text-fg-subtle',
  },
  render: (args, { viewMode }) => html`
    <empty-tortilla-command-palette
      .live=${args.live ?? 'polite'}
      .emptyLive=${args.emptyLive ?? 'polite'}
      .open=${args.open}
      .defaultOpen=${args.defaultOpen}
      .label=${args.label ?? 'Command palette'}
      .placeholder=${args.placeholder}
      .emptyText=${args.emptyText}
      .filterMode=${args.filterMode}
      ?diacritic-insensitive=${Boolean(args.diacriticInsensitive)}
      ?case-sensitive=${Boolean(args.caseSensitive)}
      ?multi-term=${Boolean(args.multiTerm)}
      .minQueryLength=${args.minQueryLength}
      .maxResults=${args.maxResults}
      .closeOnEscape=${args.closeOnEscape ?? true}
      .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
      ?loading=${Boolean(args.loading)}
      ?disable-animations=${Boolean(args.disableAnimations)}
      .inputValue=${args.inputValue}
      .defaultInputValue=${args.defaultInputValue}
      .recentValues=${args.recentValues}
      ?keep-open=${Boolean(args.keepOpen)}
      .initialFocus=${args.initialFocus}
      .shortcut=${shortcutFor(args.shortcut, viewMode)}
      ${showShortcut(KBD_TW)}
      .overlayClass=${args.overlayClass ??
      'fixed inset-0 z-50 flex items-start justify-center bg-overlay px-4 pt-[10vh]'}
      .bodyClass=${args.bodyClass}
      .panelClass=${args.panelClass ??
      'flex w-[560px] max-w-full flex-col rounded-xl border border-line bg-surface shadow-lg'}
      .inputWrapperClass=${args.inputWrapperClass ??
      'flex items-center gap-2 rounded-t-xl border-b border-line px-4 py-3 focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ring [&_[data-part=clear-button]]:inline-flex [&_[data-part=clear-button]]:size-6 [&_[data-part=clear-button]]:shrink-0 [&_[data-part=clear-button]]:cursor-pointer [&_[data-part=clear-button]]:items-center [&_[data-part=clear-button]]:justify-center [&_[data-part=clear-button]]:rounded-md [&_[data-part=clear-button]]:text-sm [&_[data-part=clear-button]]:leading-none [&_[data-part=clear-button]]:text-fg-subtle [&_[data-part=clear-button]:hover]:bg-muted [&_[data-part=clear-button]:hover]:text-fg'}
      .inputClass=${args.inputClass ??
      'min-w-0 flex-1 bg-transparent text-base text-fg outline-hidden placeholder:text-fg-subtle'}
      .listClass=${args.listClass ??
      'max-h-[min(20rem,60vh)] overflow-y-auto p-1 [&_[data-part=option]]:flex [&_[data-part=option]]:cursor-pointer [&_[data-part=option]]:flex-wrap [&_[data-part=option]]:items-center [&_[data-part=option]]:gap-x-3 [&_[data-part=option]]:rounded-md [&_[data-part=option]]:px-2.5 [&_[data-part=option]]:py-1.5 [&_[data-part=option]]:text-sm [&_[data-part=option]]:text-fg [&_[data-part=option][data-state~=active]]:bg-muted [&_[data-part=option][data-state=disabled]]:cursor-not-allowed [&_[data-part=option][data-state=disabled]]:text-fg-disabled [&_[data-part=item-label]]:min-w-0 [&_[data-part=item-label]]:flex-1 [&_[data-part=item-description]]:order-last [&_[data-part=item-description]]:basis-full [&_[data-part=item-description]]:text-xs [&_[data-part=item-description]]:text-fg-muted [&_[data-part=group-label]]:px-2.5 [&_[data-part=group-label]]:pt-2 [&_[data-part=group-label]]:pb-1 [&_[data-part=group-label]]:text-xs [&_[data-part=group-label]]:font-semibold [&_[data-part=group-label]]:uppercase [&_[data-part=group-label]]:tracking-wide [&_[data-part=group-label]]:text-fg-subtle [&_[data-part=group-label]]:block [&_[data-part=group]]:list-none [&_[data-part=group-options]]:m-0 [&_[data-part=group-options]]:list-none [&_[data-part=group-options]]:p-0'}
      .emptyClass=${args.emptyClass ?? 'px-4 py-8 text-center text-sm text-fg-subtle'}
      .loadingClass=${args.loadingClass}
      @emptyTortillaCommandPaletteOpen="${args.onEmptyTortillaCommandPaletteOpen}"
      @emptyTortillaCommandPaletteClose="${args.onEmptyTortillaCommandPaletteClose}"
      @emptyTortillaCommandPaletteSelect="${args.onEmptyTortillaCommandPaletteSelect}"
      .clearSearchLabel=${args.clearSearchLabel ?? 'Clear search'}
      .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
      .resultsLabel=${args.resultsLabel ?? { one: '{count} result', other: '{count} results' }}
      .locale=${args.locale}
      .loadingText=${args.loadingText ?? 'Loading…'}
      .optionClass=${args.optionClass}
      .groupClass=${args.groupClass}
      .itemLabelClass=${args.itemLabelClass}
      .itemDescriptionClass=${args.itemDescriptionClass}
      .itemShortcutClass=${args.itemShortcutClass}
      .clearButtonClass=${args.clearButtonClass}
    >
      <button
        slot="trigger"
        class="inline-flex h-9 items-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg-muted hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Search commands…
        <!-- The palette's own shortcut, one key each: "⌥ K" on a Mac, "Alt K" elsewhere, none
             on a touch-only device. -->
        <span data-shortcut-hint data-shortcut-keys class="inline-flex gap-1"></span>
      </button>
      <empty-tortilla-command-palette-item
        value="new-file"
        label="New File"
        description="Create a new file in the workspace"
        group="Files"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="open-file"
        label="Open File"
        description="Browse and open an existing file"
        group="Files"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="go-line"
        label="Go to Line"
        group="Navigation"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="settings"
        label="Open Settings"
        group="Preferences"
      ></empty-tortilla-command-palette-item>
    </empty-tortilla-command-palette>
  `,
  play: inTestRunner(shortcutHintPlay),
};

// ── CSS Styled ─────────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design.
  parameters: { ...OWN_FRAME, tailwind: false },
  // Shut on load, as its Tailwind twin: the trigger shows the shortcut that opens it.
  args: { label: 'Command palette', placeholder: 'Type a command or search…' },
  render: (args, { viewMode }) => html`
    <style>
      .cp-demo {
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .cp-demo *,
      .cp-demo *::before,
      .cp-demo *::after {
        box-sizing: border-box;
      }
      .cp-demo [slot='trigger'] {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .cp-demo [slot='trigger']:hover {
        background: var(--demo-muted);
      }
      .cp-demo [slot='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .cp-demo .cp-keys {
        display: inline-flex;
        gap: 4px;
      }
      .cp-demo .cp-keys[hidden] {
        display: none;
      }
      .cp-demo kbd {
        padding: 0 6px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-sm);
        background: var(--demo-subtle);
        color: var(--demo-fg);
        font-family: inherit;
        font-size: 12px;
        line-height: 16px;
      }
      .cp-demo [data-part='overlay']:not([hidden]) {
        position: fixed;
        inset: 0;
        z-index: 50;
        display: flex;
        align-items: flex-start;
        justify-content: center;
        padding: 10vh 16px 0;
        background: var(--demo-overlay);
      }
      .cp-demo [data-part='panel'] {
        display: flex;
        flex-direction: column;
        inline-size: 560px;
        max-inline-size: 100%;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-lg);
      }
      .cp-demo [data-part='input-wrapper'] {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px 16px;
        border-block-end: 1px solid var(--demo-line);
        border-start-start-radius: var(--demo-radius-xl);
        border-start-end-radius: var(--demo-radius-xl);
      }
      .cp-demo [data-part='input-wrapper']:focus-within {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .cp-demo [data-part='input'] {
        flex: 1;
        min-inline-size: 0;
        margin: 0;
        padding: 0;
        border: none;
        outline: 2px solid transparent;
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 16px;
        line-height: 24px;
      }
      .cp-demo [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
        opacity: 1;
      }
      .cp-demo [data-part='clear-button'] {
        display: inline-flex;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        inline-size: 24px;
        block-size: 24px;
        margin: 0;
        padding: 0;
        border: none;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-subtle);
        font: inherit;
        font-size: 14px;
        line-height: 1;
        cursor: pointer;
      }
      .cp-demo [data-part='clear-button']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .cp-demo [data-part='list'] [role='listbox'] {
        max-block-size: min(20rem, 60vh);
        margin: 0;
        padding: 4px;
        overflow-y: auto;
        list-style: none;
      }
      .cp-demo [data-part='option'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        column-gap: 12px;
        padding: 6px 10px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .cp-demo [data-part='option'][data-state~='active'] {
        background: var(--demo-muted);
      }
      .cp-demo [data-part='option'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .cp-demo [data-part='item-label'] {
        flex: 1;
        min-inline-size: 0;
      }
      .cp-demo [data-part='item-description'] {
        order: 1;
        flex-basis: 100%;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-muted);
      }
      .cp-demo [data-part='group'],
      .cp-demo [data-part='group-options'] {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .cp-demo [data-part='group-label'] {
        display: block;
        padding: 8px 10px 4px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        color: var(--demo-fg-subtle);
        text-transform: uppercase;
        letter-spacing: 0.025em;
        list-style: none;
      }
      .cp-demo [data-part='empty'] {
        padding: 32px 16px;
        text-align: center;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-subtle);
      }
      @media (prefers-reduced-motion: reduce) {
        .cp-demo [data-part='overlay'],
        .cp-demo [data-part='panel'] {
          transition: none !important;
          animation: none !important;
        }
      }
    </style>
    <div class="cp-demo">
      <empty-tortilla-command-palette
        .live=${args.live ?? 'polite'}
        .emptyLive=${args.emptyLive ?? 'polite'}
        .open=${args.open}
        .defaultOpen=${args.defaultOpen}
        .label=${args.label ?? 'Command palette'}
        .placeholder=${args.placeholder ?? 'Type a command or search…'}
        .emptyText=${args.emptyText}
        .filterMode=${args.filterMode}
        ?diacritic-insensitive=${Boolean(args.diacriticInsensitive)}
        ?case-sensitive=${Boolean(args.caseSensitive)}
        ?multi-term=${Boolean(args.multiTerm)}
        .minQueryLength=${args.minQueryLength}
        .maxResults=${args.maxResults}
        .closeOnEscape=${args.closeOnEscape ?? true}
        .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
        ?loading=${Boolean(args.loading)}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .inputValue=${args.inputValue}
        .defaultInputValue=${args.defaultInputValue}
        .recentValues=${args.recentValues}
        ?keep-open=${Boolean(args.keepOpen)}
        .initialFocus=${args.initialFocus}
        .shortcut=${shortcutFor(args.shortcut, viewMode)}
        ${showShortcut()}
        .overlayClass=${args.overlayClass}
        .bodyClass=${args.bodyClass}
        .panelClass=${args.panelClass}
        .inputWrapperClass=${args.inputWrapperClass}
        .inputClass=${args.inputClass}
        .listClass=${args.listClass}
        .emptyClass=${args.emptyClass}
        .loadingClass=${args.loadingClass}
        @emptyTortillaCommandPaletteOpen="${args.onEmptyTortillaCommandPaletteOpen}"
        @emptyTortillaCommandPaletteClose="${args.onEmptyTortillaCommandPaletteClose}"
        @emptyTortillaCommandPaletteSearch="${args.onEmptyTortillaCommandPaletteSearch}"
        @emptyTortillaCommandPaletteSelect="${args.onEmptyTortillaCommandPaletteSelect}"
        .clearSearchLabel=${args.clearSearchLabel ?? 'Clear search'}
        .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
        .resultsLabel=${args.resultsLabel ?? { one: '{count} result', other: '{count} results' }}
        .locale=${args.locale}
        .loadingText=${args.loadingText ?? 'Loading…'}
        .optionClass=${args.optionClass}
        .groupClass=${args.groupClass}
        .itemLabelClass=${args.itemLabelClass}
        .itemDescriptionClass=${args.itemDescriptionClass}
        .itemShortcutClass=${args.itemShortcutClass}
        .clearButtonClass=${args.clearButtonClass}
      >
        <button slot="trigger">
          Search commands…
          <!-- The palette's own shortcut, one key each: "⌥ K" on a Mac, "Alt K" elsewhere,
               none on a touch-only device. -->
          <span data-shortcut-hint data-shortcut-keys class="cp-keys"></span>
        </button>
        <empty-tortilla-command-palette-item
          value="new-file"
          label="New File"
          description="Create a new file in the workspace"
          group="Files"
        ></empty-tortilla-command-palette-item>
        <empty-tortilla-command-palette-item
          value="open-file"
          label="Open File"
          description="Browse and open an existing file"
          group="Files"
        ></empty-tortilla-command-palette-item>
        <empty-tortilla-command-palette-item
          value="go-line"
          label="Go to Line"
          group="Navigation"
        ></empty-tortilla-command-palette-item>
        <empty-tortilla-command-palette-item
          value="settings"
          label="Open Settings"
          group="Preferences"
        ></empty-tortilla-command-palette-item>
      </empty-tortilla-command-palette>
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    await shortcutHintPlay({ args, canvasElement });
    const overlay = canvasElement.querySelector('[data-part="overlay"]')!;
    await waitFor(() => expect(overlay).not.toHaveAttribute('hidden'));
    const panel = canvasElement.querySelector<HTMLElement>('[data-part="panel"]')!;
    // The panel paints the theme's surface colour, whichever theme is on.
    const swatch = document.createElement('div');
    swatch.style.background = 'var(--demo-surface)';
    panel.append(swatch);
    const surface = getComputedStyle(swatch).backgroundColor;
    swatch.remove();
    // An opaque colour (no alpha channel), not an unset transparent background.
    expect(surface).toMatch(/^rgb\(/);
    expect(getComputedStyle(panel).backgroundColor).toBe(surface);
    // Typing narrows the list — the thing the panel exists to do.
    const input = canvasElement.querySelector<HTMLInputElement>('[data-part="input"]')!;
    await userEvent.type(input, 'set');
    await waitFor(() => {
      const labels = [...canvasElement.querySelectorAll('[data-part="item-label"]')].map(
        (el) => el.textContent,
      );
      expect(labels).toContain('Open Settings');
      expect(labels).not.toContain('Go to Line');
    });
  }),
};

// ── Shared look of the extra styled pairs ─────────────────────────────────────
// The same panel, field and rows as the Styled pair above, so every palette in this file
// reads as one design; each pair below adds only what its variation brings.

const CP_TW = {
  overlay: 'fixed inset-0 z-50 flex items-start justify-center bg-overlay px-4 pt-[10vh]',
  panel: 'flex w-[560px] max-w-full flex-col rounded-xl border border-line bg-surface shadow-lg',
  inputWrapper:
    'flex items-center gap-2 rounded-t-xl border-b border-line px-4 py-3 focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ring [&_[data-part=clear-button]]:inline-flex [&_[data-part=clear-button]]:size-6 [&_[data-part=clear-button]]:shrink-0 [&_[data-part=clear-button]]:cursor-pointer [&_[data-part=clear-button]]:items-center [&_[data-part=clear-button]]:justify-center [&_[data-part=clear-button]]:rounded-md [&_[data-part=clear-button]]:text-sm [&_[data-part=clear-button]]:leading-none [&_[data-part=clear-button]]:text-fg-subtle [&_[data-part=clear-button]:hover]:bg-muted [&_[data-part=clear-button]:hover]:text-fg',
  input:
    'min-w-0 flex-1 bg-transparent text-base text-fg outline-hidden placeholder:text-fg-subtle',
  list: 'max-h-[min(20rem,60vh)] overflow-y-auto p-1 [&_[data-part=option]]:flex [&_[data-part=option]]:cursor-pointer [&_[data-part=option]]:flex-wrap [&_[data-part=option]]:items-center [&_[data-part=option]]:gap-x-3 [&_[data-part=option]]:rounded-md [&_[data-part=option]]:px-2.5 [&_[data-part=option]]:py-1.5 [&_[data-part=option]]:text-sm [&_[data-part=option]]:text-fg [&_[data-part=option][data-state~=active]]:bg-muted [&_[data-part=option][data-state=disabled]]:cursor-not-allowed [&_[data-part=option][data-state=disabled]]:text-fg-disabled [&_[data-part=item-label]]:min-w-0 [&_[data-part=item-label]]:flex-1 [&_[data-part=item-description]]:order-last [&_[data-part=item-description]]:basis-full [&_[data-part=item-description]]:text-xs [&_[data-part=item-description]]:text-fg-muted [&_[data-part=item-shortcut]]:flex [&_[data-part=item-shortcut]]:shrink-0 [&_[data-part=group-label]]:px-2.5 [&_[data-part=group-label]]:pt-2 [&_[data-part=group-label]]:pb-1 [&_[data-part=group-label]]:text-xs [&_[data-part=group-label]]:font-semibold [&_[data-part=group-label]]:uppercase [&_[data-part=group-label]]:tracking-wide [&_[data-part=group-label]]:text-fg-subtle [&_[data-part=group-label]]:block [&_[data-part=group]]:list-none [&_[data-part=group-options]]:m-0 [&_[data-part=group-options]]:list-none [&_[data-part=group-options]]:p-0',
  empty: 'px-4 py-8 text-center text-sm text-fg-subtle',
  loading: 'flex items-center justify-center gap-2 px-4 py-8 text-sm text-fg-subtle',
};

// ── Async search (Tailwind / CSS pair) ────────────────────────────────────────
// A different interaction model: the palette does no filtering of its own
// (`filterMode="none"`); every keystroke goes to a search the consumer runs, the results
// replace the items, and `loading` shows the loading part meanwhile. Here the "server" is a
// timer over a short directory; a stale answer (the user kept typing) is dropped.

const PEOPLE = [
  { value: 'ada', label: 'Ada Lovelace', description: 'Engineering · London' },
  { value: 'grace', label: 'Grace Hopper', description: 'Platform · New York' },
  { value: 'alan', label: 'Alan Turing', description: 'Research · Manchester' },
  { value: 'katherine', label: 'Katherine Johnson', description: 'Data science · Hampton' },
  { value: 'margaret', label: 'Margaret Hamilton', description: 'Reliability · Boston' },
];

/** Stands in for a server search: the matching people, 600 ms later. */
const searchPeople = (e: CustomEvent<{ value: string }>) => {
  const palette = e.currentTarget as HTMLElement & { loading: boolean };
  const request = String(Number(palette.dataset.request ?? 0) + 1);
  palette.dataset.request = request;
  palette.loading = true;
  setTimeout(() => {
    if (palette.dataset.request !== request) return;
    const query = e.detail.value.trim().toLowerCase();
    palette.querySelectorAll('empty-tortilla-command-palette-item').forEach((el) => el.remove());
    PEOPLE.filter((p) => `${p.label} ${p.description}`.toLowerCase().includes(query)).forEach(
      (p) => {
        const item = document.createElement('empty-tortilla-command-palette-item');
        item.setAttribute('value', p.value);
        item.setAttribute('label', p.label);
        item.setAttribute('description', p.description);
        palette.append(item);
      },
    );
    palette.loading = false;
  }, 600);
};

export const TailwindAsync: Story = {
  name: 'Tailwind — Async search',
  parameters: { tailwind: true },
  args: {
    label: 'Find a teammate',
    placeholder: 'Search by name or team…',
    emptyText: 'No one matches that search',
    filterMode: 'none',
    overlayClass: CP_TW.overlay,
    panelClass: CP_TW.panel,
    inputWrapperClass: CP_TW.inputWrapper,
    inputClass: CP_TW.input,
    listClass: CP_TW.list,
    emptyClass: CP_TW.empty,
    loadingClass: CP_TW.loading,
  },
  render: (args, { viewMode }) => html`
    <empty-tortilla-command-palette
      .live=${args.live ?? 'polite'}
      .emptyLive=${args.emptyLive ?? 'polite'}
      .open=${args.open}
      .defaultOpen=${args.defaultOpen}
      .label=${args.label ?? 'Find a teammate'}
      .placeholder=${args.placeholder ?? 'Search by name or team…'}
      .emptyText=${args.emptyText}
      .filterMode=${args.filterMode ?? 'none'}
      ?diacritic-insensitive=${Boolean(args.diacriticInsensitive)}
      ?case-sensitive=${Boolean(args.caseSensitive)}
      ?multi-term=${Boolean(args.multiTerm)}
      .minQueryLength=${args.minQueryLength}
      .maxResults=${args.maxResults}
      .closeOnEscape=${args.closeOnEscape ?? true}
      .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
      ?loading=${Boolean(args.loading)}
      ?disable-animations=${Boolean(args.disableAnimations)}
      .inputValue=${args.inputValue}
      .defaultInputValue=${args.defaultInputValue}
      .recentValues=${args.recentValues}
      ?keep-open=${Boolean(args.keepOpen)}
      .initialFocus=${args.initialFocus}
      .shortcut=${shortcutFor(args.shortcut, viewMode)}
      .overlayClass=${args.overlayClass ?? CP_TW.overlay}
      .bodyClass=${args.bodyClass}
      .panelClass=${args.panelClass ?? CP_TW.panel}
      .inputWrapperClass=${args.inputWrapperClass ?? CP_TW.inputWrapper}
      .inputClass=${args.inputClass ?? CP_TW.input}
      .listClass=${args.listClass ?? CP_TW.list}
      .emptyClass=${args.emptyClass ?? CP_TW.empty}
      .loadingClass=${args.loadingClass ?? CP_TW.loading}
      @emptyTortillaCommandPaletteOpen="${args.onEmptyTortillaCommandPaletteOpen}"
      @emptyTortillaCommandPaletteClose="${args.onEmptyTortillaCommandPaletteClose}"
      @emptyTortillaCommandPaletteSearch=${(e: CustomEvent<{ value: string }>) => {
        args.onEmptyTortillaCommandPaletteSearch(e);
        searchPeople(e);
      }}
      @emptyTortillaCommandPaletteSelect="${args.onEmptyTortillaCommandPaletteSelect}"
      .clearSearchLabel=${args.clearSearchLabel ?? 'Clear search'}
      .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
      .resultsLabel=${args.resultsLabel ?? { one: '{count} result', other: '{count} results' }}
      .locale=${args.locale}
      .loadingText=${args.loadingText ?? 'Loading…'}
      .optionClass=${args.optionClass}
      .groupClass=${args.groupClass}
      .itemLabelClass=${args.itemLabelClass}
      .itemDescriptionClass=${args.itemDescriptionClass}
      .itemShortcutClass=${args.itemShortcutClass}
      .clearButtonClass=${args.clearButtonClass}
    >
      <button
        slot="trigger"
        class="inline-flex h-9 items-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg-muted hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <empty-tortilla-icon
          icon="lucide:users"
          outer-class="block size-4 text-fg-subtle"
        ></empty-tortilla-icon>
        Find a teammate…
      </button>
      <span slot="loading" class="inline-flex items-center gap-2">
        <empty-tortilla-icon
          icon="lucide:loader-circle"
          outer-class="block size-4 text-accent-fg motion-safe:animate-spin"
        ></empty-tortilla-icon>
        Searching the directory…
      </span>
      ${PEOPLE.map(
        (p) => html`
          <empty-tortilla-command-palette-item
            value=${p.value}
            label=${p.label}
            description=${p.description}
          ></empty-tortilla-command-palette-item>
        `,
      )}
    </empty-tortilla-command-palette>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    await userEvent.click(canvasElement.querySelector<HTMLElement>('[slot="trigger"]')!);
    await waitFor(() => expect(args.onEmptyTortillaCommandPaletteOpen).toHaveBeenCalledOnce());
    const input = canvasElement.querySelector<HTMLInputElement>('[data-part="input"]')!;
    // Typed once the open palette has put focus in its search, as a user would.
    await waitFor(() => expect(input).toHaveFocus());
    await userEvent.type(input, 'hop');
    // The loading part shows while the search runs, then the one match replaces the list.
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-part="loading"]')).not.toHaveAttribute('hidden'),
    );
    await waitFor(
      () => {
        const labels = [...canvasElement.querySelectorAll('[data-part="item-label"]')].map(
          (el) => el.textContent,
        );
        expect(labels).toEqual(['Grace Hopper']);
      },
      { timeout: 3000 },
    );
  }),
};

export const CSSAsync: Story = {
  name: 'CSS — Async search',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: {
    label: 'Find a teammate',
    placeholder: 'Search by name or team…',
    emptyText: 'No one matches that search',
    filterMode: 'none',
  },
  render: (args, { viewMode }) => html`
    <style>
      .cp-async-demo {
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .cp-async-demo *,
      .cp-async-demo *::before,
      .cp-async-demo *::after {
        box-sizing: border-box;
      }
      .cp-async-demo [slot='trigger'] {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .cp-async-demo [slot='trigger']:hover {
        background: var(--demo-muted);
      }
      .cp-async-demo [slot='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .cp-async-demo [slot='trigger'] empty-tortilla-icon {
        display: inline-flex;
        inline-size: 16px;
        block-size: 16px;
        color: var(--demo-fg-subtle);
      }
      /* The glyph fills its 16px box (it is 1em, the text size, on its own), so it sits on
         the row's centre line and a spinner turns about its own centre. */
      .cp-async-demo empty-tortilla-icon svg {
        display: block;
        inline-size: 16px;
        block-size: 16px;
      }
      .cp-async-demo [data-part='overlay']:not([hidden]) {
        position: fixed;
        inset: 0;
        z-index: 50;
        display: flex;
        align-items: flex-start;
        justify-content: center;
        padding: 10vh 16px 0;
        background: var(--demo-overlay);
      }
      .cp-async-demo [data-part='panel'] {
        display: flex;
        flex-direction: column;
        inline-size: 560px;
        max-inline-size: 100%;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-lg);
      }
      .cp-async-demo [data-part='input-wrapper'] {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px 16px;
        border-block-end: 1px solid var(--demo-line);
        border-start-start-radius: var(--demo-radius-xl);
        border-start-end-radius: var(--demo-radius-xl);
      }
      .cp-async-demo [data-part='input-wrapper']:focus-within {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .cp-async-demo [data-part='input'] {
        flex: 1;
        min-inline-size: 0;
        margin: 0;
        padding: 0;
        border: none;
        outline: 2px solid transparent;
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 16px;
        line-height: 24px;
      }
      .cp-async-demo [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
        opacity: 1;
      }
      .cp-async-demo [data-part='clear-button'] {
        display: inline-flex;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        inline-size: 24px;
        block-size: 24px;
        margin: 0;
        padding: 0;
        border: none;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-subtle);
        font: inherit;
        font-size: 14px;
        line-height: 1;
        cursor: pointer;
      }
      .cp-async-demo [data-part='clear-button']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .cp-async-demo [data-part='list'] [role='listbox'] {
        max-block-size: min(20rem, 60vh);
        margin: 0;
        padding: 4px;
        overflow-y: auto;
        list-style: none;
      }
      .cp-async-demo [data-part='option'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        column-gap: 12px;
        padding: 6px 10px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .cp-async-demo [data-part='option'][data-state~='active'] {
        background: var(--demo-muted);
      }
      .cp-async-demo [data-part='item-label'] {
        flex: 1;
        min-inline-size: 0;
      }
      .cp-async-demo [data-part='item-description'] {
        order: 1;
        flex-basis: 100%;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-muted);
      }
      .cp-async-demo [data-part='empty'] {
        padding: 32px 16px;
        text-align: center;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-subtle);
      }
      .cp-async-demo [data-part='loading']:not([hidden]) {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 32px 16px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-subtle);
      }
      .cp-async-demo .spinner {
        display: inline-flex;
        inline-size: 16px;
        block-size: 16px;
        color: var(--demo-accent-fg);
      }
      .cp-async-demo [slot='loading'] {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      @keyframes cp-async-spin {
        to {
          transform: rotate(360deg);
        }
      }
      @media (prefers-reduced-motion: no-preference) {
        .cp-async-demo .spinner {
          animation: cp-async-spin 1s linear infinite;
        }
      }
    </style>
    <div class="cp-async-demo">
      <empty-tortilla-command-palette
        .live=${args.live ?? 'polite'}
        .emptyLive=${args.emptyLive ?? 'polite'}
        .open=${args.open}
        .defaultOpen=${args.defaultOpen}
        .label=${args.label ?? 'Find a teammate'}
        .placeholder=${args.placeholder ?? 'Search by name or team…'}
        .emptyText=${args.emptyText}
        .filterMode=${args.filterMode ?? 'none'}
        ?diacritic-insensitive=${Boolean(args.diacriticInsensitive)}
        ?case-sensitive=${Boolean(args.caseSensitive)}
        ?multi-term=${Boolean(args.multiTerm)}
        .minQueryLength=${args.minQueryLength}
        .maxResults=${args.maxResults}
        .closeOnEscape=${args.closeOnEscape ?? true}
        .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
        ?loading=${Boolean(args.loading)}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .inputValue=${args.inputValue}
        .defaultInputValue=${args.defaultInputValue}
        .recentValues=${args.recentValues}
        ?keep-open=${Boolean(args.keepOpen)}
        .initialFocus=${args.initialFocus}
        .shortcut=${shortcutFor(args.shortcut, viewMode)}
        .overlayClass=${args.overlayClass}
        .bodyClass=${args.bodyClass}
        .panelClass=${args.panelClass}
        .inputWrapperClass=${args.inputWrapperClass}
        .inputClass=${args.inputClass}
        .listClass=${args.listClass}
        .emptyClass=${args.emptyClass}
        .loadingClass=${args.loadingClass}
        @emptyTortillaCommandPaletteOpen="${args.onEmptyTortillaCommandPaletteOpen}"
        @emptyTortillaCommandPaletteClose="${args.onEmptyTortillaCommandPaletteClose}"
        @emptyTortillaCommandPaletteSearch=${(e: CustomEvent<{ value: string }>) => {
          args.onEmptyTortillaCommandPaletteSearch(e);
          searchPeople(e);
        }}
        @emptyTortillaCommandPaletteSelect="${args.onEmptyTortillaCommandPaletteSelect}"
        .clearSearchLabel=${args.clearSearchLabel ?? 'Clear search'}
        .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
        .resultsLabel=${args.resultsLabel ?? { one: '{count} result', other: '{count} results' }}
        .locale=${args.locale}
        .loadingText=${args.loadingText ?? 'Loading…'}
        .optionClass=${args.optionClass}
        .groupClass=${args.groupClass}
        .itemLabelClass=${args.itemLabelClass}
        .itemDescriptionClass=${args.itemDescriptionClass}
        .itemShortcutClass=${args.itemShortcutClass}
        .clearButtonClass=${args.clearButtonClass}
      >
        <button slot="trigger">
          <empty-tortilla-icon icon="lucide:users"></empty-tortilla-icon>
          Find a teammate…
        </button>
        <span slot="loading">
          <empty-tortilla-icon class="spinner" icon="lucide:loader-circle"></empty-tortilla-icon>
          Searching the directory…
        </span>
        ${PEOPLE.map(
          (p) => html`
            <empty-tortilla-command-palette-item
              value=${p.value}
              label=${p.label}
              description=${p.description}
            ></empty-tortilla-command-palette-item>
          `,
        )}
      </empty-tortilla-command-palette>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    await userEvent.click(canvasElement.querySelector<HTMLElement>('[slot="trigger"]')!);
    const input = canvasElement.querySelector<HTMLInputElement>('[data-part="input"]')!;
    // Typed once the open palette has put focus in its search, as a user would.
    await waitFor(() => expect(input).toHaveFocus());
    await userEvent.type(input, 'zzz');
    // No match: the empty part replaces the list once the search answers.
    await waitFor(
      () =>
        expect(canvasElement.querySelector('[data-part="empty"]')).not.toHaveAttribute('hidden'),
      { timeout: 3000 },
    );
    expect(canvasElement.querySelector('[data-part="empty"]')).toHaveTextContent(
      'No one matches that search',
    );
  }),
};

// ── Keyboard shortcut, no trigger (Tailwind / CSS pair) ───────────────────────
// The palette most apps ship: no trigger slot at all, opened from anywhere by its `shortcut`
// (Alt+K by default, ⌥K on a Mac). On close, focus goes back to whatever had it when the shortcut
// was pressed. The hint reads the palette's own `data-shortcut`, so it names the keys of this
// platform and follows the Controls panel. The rows carry each command's own shortcut in the
// item's `shortcut` slot (display only).

const SHORTCUT_COMMANDS = [
  { value: 'new-doc', label: 'New document', keys: '⌘N' },
  { value: 'open-recent', label: 'Open recent', keys: '⌘O' },
  { value: 'share', label: 'Share document', keys: '⌘S' },
  { value: 'toggle-sidebar', label: 'Toggle sidebar', keys: '⌘B' },
  { value: 'settings', label: 'Settings', keys: '⌘,' },
];

export const TailwindShortcut: Story = {
  name: 'Tailwind — Keyboard shortcut, no trigger',
  parameters: { ...OWN_FRAME, tailwind: true },
  args: {
    label: 'Command palette',
    placeholder: 'Type a command…',
    overlayClass: CP_TW.overlay,
    panelClass: CP_TW.panel,
    inputWrapperClass: CP_TW.inputWrapper,
    inputClass: CP_TW.input,
    listClass: CP_TW.list,
    emptyClass: CP_TW.empty,
  },
  render: (args, { viewMode }) => html`
    <div>
      <p data-shortcut-hint class="m-0 text-sm text-fg-muted">
        Press <span data-shortcut-keys class="inline-flex gap-1 align-text-top"></span> anywhere on
        the page to open the command palette.
      </p>
      <empty-tortilla-command-palette
        .live=${args.live ?? 'polite'}
        .emptyLive=${args.emptyLive ?? 'polite'}
        .open=${args.open}
        .defaultOpen=${args.defaultOpen}
        .label=${args.label ?? 'Command palette'}
        .placeholder=${args.placeholder ?? 'Type a command…'}
        .emptyText=${args.emptyText}
        .filterMode=${args.filterMode}
        ?diacritic-insensitive=${Boolean(args.diacriticInsensitive)}
        ?case-sensitive=${Boolean(args.caseSensitive)}
        ?multi-term=${Boolean(args.multiTerm)}
        .minQueryLength=${args.minQueryLength}
        .maxResults=${args.maxResults}
        .closeOnEscape=${args.closeOnEscape ?? true}
        .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
        ?loading=${Boolean(args.loading)}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .inputValue=${args.inputValue}
        .defaultInputValue=${args.defaultInputValue}
        .recentValues=${args.recentValues}
        ?keep-open=${Boolean(args.keepOpen)}
        .initialFocus=${args.initialFocus}
        .shortcut=${shortcutFor(args.shortcut, viewMode)}
        ${showShortcut(KBD_TW)}
        .overlayClass=${args.overlayClass ?? CP_TW.overlay}
        .bodyClass=${args.bodyClass}
        .panelClass=${args.panelClass ?? CP_TW.panel}
        .inputWrapperClass=${args.inputWrapperClass ?? CP_TW.inputWrapper}
        .inputClass=${args.inputClass ?? CP_TW.input}
        .listClass=${args.listClass ?? CP_TW.list}
        .emptyClass=${args.emptyClass ?? CP_TW.empty}
        .loadingClass=${args.loadingClass}
        @emptyTortillaCommandPaletteOpen="${args.onEmptyTortillaCommandPaletteOpen}"
        @emptyTortillaCommandPaletteClose="${args.onEmptyTortillaCommandPaletteClose}"
        @emptyTortillaCommandPaletteSearch="${args.onEmptyTortillaCommandPaletteSearch}"
        @emptyTortillaCommandPaletteSelect="${args.onEmptyTortillaCommandPaletteSelect}"
        .clearSearchLabel=${args.clearSearchLabel ?? 'Clear search'}
        .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
        .resultsLabel=${args.resultsLabel ?? { one: '{count} result', other: '{count} results' }}
        .locale=${args.locale}
        .loadingText=${args.loadingText ?? 'Loading…'}
        .optionClass=${args.optionClass}
        .groupClass=${args.groupClass}
        .itemLabelClass=${args.itemLabelClass}
        .itemDescriptionClass=${args.itemDescriptionClass}
        .itemShortcutClass=${args.itemShortcutClass}
        .clearButtonClass=${args.clearButtonClass}
      >
        ${SHORTCUT_COMMANDS.map(
          (c) => html`
            <empty-tortilla-command-palette-item value=${c.value} label=${c.label}>
              <kbd
                slot="shortcut"
                class="rounded-sm border border-line-strong bg-subtle px-1.5 font-sans text-xs text-fg"
                >${c.keys}</kbd
              >
            </empty-tortilla-command-palette-item>
          `,
        )}
      </empty-tortilla-command-palette>
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    await waitFor(() =>
      expect(canvasElement.querySelectorAll('[data-shortcut-keys] kbd')).toHaveLength(2),
    );
    await userEvent.keyboard('{Alt>}k{/Alt}');
    await waitFor(() => expect(args.onEmptyTortillaCommandPaletteOpen).toHaveBeenCalledOnce());
    // Each row shows its command's own shortcut.
    await waitFor(() =>
      expect(canvasElement.querySelectorAll('[data-part="item-shortcut"] kbd')).toHaveLength(5),
    );
    // Shown, not just copied: the copy carries no `hidden` from the carrier item.
    expect(canvasElement.querySelector('[data-part="item-shortcut"] kbd')).toBeVisible();
  }),
};

export const CSSShortcut: Story = {
  name: 'CSS — Keyboard shortcut, no trigger',
  // No Tailwind at all: these rules are the whole design.
  parameters: { ...OWN_FRAME, tailwind: false },
  args: { label: 'Command palette', placeholder: 'Type a command…' },
  render: (args, { viewMode }) => html`
    <style>
      .cp-key-demo {
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .cp-key-demo *,
      .cp-key-demo *::before,
      .cp-key-demo *::after {
        box-sizing: border-box;
      }
      .cp-key-demo .hint {
        margin: 0;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .cp-key-demo .hint[hidden] {
        display: none;
      }
      /* Top of the keys on the top of the text, so the chips sit on its centre line. */
      .cp-key-demo .keys {
        display: inline-flex;
        gap: 4px;
        vertical-align: text-top;
      }
      .cp-key-demo kbd {
        padding: 0 6px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-sm);
        background: var(--demo-subtle);
        color: var(--demo-fg);
        font-family: inherit;
        font-size: 12px;
        line-height: 16px;
      }
      .cp-key-demo [data-part='overlay']:not([hidden]) {
        position: fixed;
        inset: 0;
        z-index: 50;
        display: flex;
        align-items: flex-start;
        justify-content: center;
        padding: 10vh 16px 0;
        background: var(--demo-overlay);
      }
      .cp-key-demo [data-part='panel'] {
        display: flex;
        flex-direction: column;
        inline-size: 560px;
        max-inline-size: 100%;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-lg);
      }
      .cp-key-demo [data-part='input-wrapper'] {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px 16px;
        border-block-end: 1px solid var(--demo-line);
        border-start-start-radius: var(--demo-radius-xl);
        border-start-end-radius: var(--demo-radius-xl);
      }
      .cp-key-demo [data-part='input-wrapper']:focus-within {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .cp-key-demo [data-part='input'] {
        flex: 1;
        min-inline-size: 0;
        margin: 0;
        padding: 0;
        border: none;
        outline: 2px solid transparent;
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 16px;
        line-height: 24px;
      }
      .cp-key-demo [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
        opacity: 1;
      }
      .cp-key-demo [data-part='clear-button'] {
        display: inline-flex;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        inline-size: 24px;
        block-size: 24px;
        margin: 0;
        padding: 0;
        border: none;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-subtle);
        font: inherit;
        font-size: 14px;
        line-height: 1;
        cursor: pointer;
      }
      .cp-key-demo [data-part='clear-button']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .cp-key-demo [data-part='list'] [role='listbox'] {
        max-block-size: min(20rem, 60vh);
        margin: 0;
        padding: 4px;
        overflow-y: auto;
        list-style: none;
      }
      .cp-key-demo [data-part='option'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        column-gap: 12px;
        padding: 6px 10px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .cp-key-demo [data-part='option'][data-state~='active'] {
        background: var(--demo-muted);
      }
      .cp-key-demo [data-part='item-label'] {
        flex: 1;
        min-inline-size: 0;
      }
      .cp-key-demo [data-part='item-shortcut'] {
        display: flex;
        flex-shrink: 0;
      }
      .cp-key-demo [data-part='empty'] {
        padding: 32px 16px;
        text-align: center;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-subtle);
      }
    </style>
    <div class="cp-key-demo">
      <p data-shortcut-hint class="hint">
        Press <span data-shortcut-keys class="keys"></span> anywhere on the page to open the command
        palette.
      </p>
      <empty-tortilla-command-palette
        .live=${args.live ?? 'polite'}
        .emptyLive=${args.emptyLive ?? 'polite'}
        .open=${args.open}
        .defaultOpen=${args.defaultOpen}
        .label=${args.label ?? 'Command palette'}
        .placeholder=${args.placeholder ?? 'Type a command…'}
        .emptyText=${args.emptyText}
        .filterMode=${args.filterMode}
        ?diacritic-insensitive=${Boolean(args.diacriticInsensitive)}
        ?case-sensitive=${Boolean(args.caseSensitive)}
        ?multi-term=${Boolean(args.multiTerm)}
        .minQueryLength=${args.minQueryLength}
        .maxResults=${args.maxResults}
        .closeOnEscape=${args.closeOnEscape ?? true}
        .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
        ?loading=${Boolean(args.loading)}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .inputValue=${args.inputValue}
        .defaultInputValue=${args.defaultInputValue}
        .recentValues=${args.recentValues}
        ?keep-open=${Boolean(args.keepOpen)}
        .initialFocus=${args.initialFocus}
        .shortcut=${shortcutFor(args.shortcut, viewMode)}
        ${showShortcut()}
        .overlayClass=${args.overlayClass}
        .bodyClass=${args.bodyClass}
        .panelClass=${args.panelClass}
        .inputWrapperClass=${args.inputWrapperClass}
        .inputClass=${args.inputClass}
        .listClass=${args.listClass}
        .emptyClass=${args.emptyClass}
        .loadingClass=${args.loadingClass}
        @emptyTortillaCommandPaletteOpen="${args.onEmptyTortillaCommandPaletteOpen}"
        @emptyTortillaCommandPaletteClose="${args.onEmptyTortillaCommandPaletteClose}"
        @emptyTortillaCommandPaletteSearch="${args.onEmptyTortillaCommandPaletteSearch}"
        @emptyTortillaCommandPaletteSelect="${args.onEmptyTortillaCommandPaletteSelect}"
        .clearSearchLabel=${args.clearSearchLabel ?? 'Clear search'}
        .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
        .resultsLabel=${args.resultsLabel ?? { one: '{count} result', other: '{count} results' }}
        .locale=${args.locale}
        .loadingText=${args.loadingText ?? 'Loading…'}
        .optionClass=${args.optionClass}
        .groupClass=${args.groupClass}
        .itemLabelClass=${args.itemLabelClass}
        .itemDescriptionClass=${args.itemDescriptionClass}
        .itemShortcutClass=${args.itemShortcutClass}
        .clearButtonClass=${args.clearButtonClass}
      >
        ${SHORTCUT_COMMANDS.map(
          (c) => html`
            <empty-tortilla-command-palette-item value=${c.value} label=${c.label}>
              <kbd slot="shortcut">${c.keys}</kbd>
            </empty-tortilla-command-palette-item>
          `,
        )}
      </empty-tortilla-command-palette>
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    await waitFor(() =>
      expect(canvasElement.querySelectorAll('[data-shortcut-keys] kbd')).toHaveLength(2),
    );
    await userEvent.keyboard('{Alt>}k{/Alt}');
    await waitFor(() => expect(args.onEmptyTortillaCommandPaletteOpen).toHaveBeenCalledOnce());
    const overlay = canvasElement.querySelector('[data-part="overlay"]')!;
    await waitFor(() => expect(overlay).not.toHaveAttribute('hidden'));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(args.onEmptyTortillaCommandPaletteClose).toHaveBeenCalledOnce());
  }),
};
