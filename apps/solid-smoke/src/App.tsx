import { createSignal } from 'solid-js';

export default function App() {
  const [clicks, setClicks] = createSignal(0);
  const [text, setText] = createSignal('');
  const [checked, setChecked] = createSignal(false);
  const [sw, setSw] = createSignal(false);
  const [sel, setSel] = createSignal('a');
  const [dialogOpen, setDialogOpen] = createSignal(false);
  const [alertDialogOpen, setAlertDialogOpen] = createSignal(false);
  const [sheetOpen, setSheetOpen] = createSignal(false);
  const [paletteOpen, setPaletteOpen] = createSignal(false);
  const [timelineValue, setTimelineValue] = createSignal('placed');
  const [editableValue, setEditableValue] = createSignal('Q3 Roadmap');

  return (
    <div data-testid="smoke-root" style={{ padding: '1rem', display: 'grid', gap: '0.5rem' }}>
      <div data-testid="click-count">{clicks()}</div>
      <div data-testid="text-value">{text()}</div>
      <div data-testid="checked-value">{String(checked())}</div>
      <div data-testid="switch-value">{String(sw())}</div>
      <div data-testid="select-value">{sel()}</div>

      <empty-tortilla-icon icon="mdi:star" data-testid="ct-icon" aria-label="star" />
      <empty-tortilla-badge label="Badge" data-testid="ct-badge" />
      <empty-tortilla-progress value="50" data-testid="ct-progress" />
      <empty-tortilla-breadcrumb data-testid="ct-breadcrumb">
        <empty-tortilla-breadcrumb-item label="Home" href="/" />
        <empty-tortilla-breadcrumb-item label="Docs" href="/docs" />
      </empty-tortilla-breadcrumb>

      <empty-tortilla-alert label="Alert" data-testid="ct-alert" />
      <empty-tortilla-toast-provider data-testid="ct-toast-provider">
        <empty-tortilla-toast label="Toast" data-testid="ct-toast" />
      </empty-tortilla-toast-provider>

      <empty-tortilla-button
        label="Button"
        data-testid="ct-button"
        on:emptyTortillaButtonClick={() => setClicks((c) => c + 1)}
      />

      <empty-tortilla-text-field
        label="Text"
        value={text()}
        data-testid="ct-text-field"
        on:emptyTortillaTextFieldChange={(e: CustomEvent<string>) => setText(e.detail)}
      />
      <empty-tortilla-number-field label="Number" data-testid="ct-number-field" />
      <empty-tortilla-checkbox
        label="Checkbox"
        checked={checked()}
        data-testid="ct-checkbox"
        on:emptyTortillaCheckboxChange={(e: CustomEvent<boolean>) => setChecked(e.detail)}
      />
      <empty-tortilla-checkbox-group label="Checkboxes" data-testid="ct-checkbox-group">
        <empty-tortilla-checkbox label="One" value="one" />
        <empty-tortilla-checkbox label="Two" value="two" />
      </empty-tortilla-checkbox-group>
      <empty-tortilla-radio-group name="fruit" value="a" data-testid="ct-radio-group">
        <empty-tortilla-radio label="A" value="a" data-testid="ct-radio" />
        <empty-tortilla-radio label="B" value="b" />
      </empty-tortilla-radio-group>
      <empty-tortilla-select
        label="Select"
        value={sel()}
        data-testid="ct-select"
        on:emptyTortillaSelectChange={(e: CustomEvent<string>) => setSel(e.detail)}
      >
        <option value="a">A</option>
        <option value="b">B</option>
      </empty-tortilla-select>
      <empty-tortilla-slider label="Slider" value="25" min="0" max="100" data-testid="ct-slider" />
      <empty-tortilla-switch
        label="Switch"
        checked={sw()}
        data-testid="ct-switch"
        on:emptyTortillaSwitchChange={(e: CustomEvent<boolean>) => setSw(e.detail)}
      />
      <empty-tortilla-calendar focused-date="2026-04-15" data-testid="ct-calendar" />
      <empty-tortilla-date-picker label="Date" data-testid="ct-date-picker" />
      <empty-tortilla-time-picker label="Time" data-testid="ct-time-picker" />
      <empty-tortilla-date-time-picker label="DateTime" data-testid="ct-date-time-picker" />
      <empty-tortilla-combobox label="Combobox" data-testid="ct-combobox">
        <empty-tortilla-combobox-option value="a" label="A" />
        <empty-tortilla-combobox-option value="b" label="B" />
      </empty-tortilla-combobox>

      <empty-tortilla-accordion data-testid="ct-accordion">
        <empty-tortilla-accordion-item heading="Heading">
          <p>Content</p>
        </empty-tortilla-accordion-item>
      </empty-tortilla-accordion>
      <empty-tortilla-tabs value="one" data-testid="ct-tabs">
        <empty-tortilla-tab-panel value="one" label="One">
          Panel One
        </empty-tortilla-tab-panel>
      </empty-tortilla-tabs>
      <empty-tortilla-pagination page="1" page-count="5" data-testid="ct-pagination" />

      <empty-tortilla-button
        label="Open dialog"
        data-testid="open-dialog"
        on:emptyTortillaButtonClick={() => setDialogOpen(true)}
      />
      <empty-tortilla-dialog
        open={dialogOpen()}
        heading="Dialog"
        data-testid="ct-dialog"
        on:emptyTortillaDialogClose={() => setDialogOpen(false)}
      >
        <p>Dialog body</p>
      </empty-tortilla-dialog>

      <empty-tortilla-button
        label="Open alert dialog"
        data-testid="open-alert-dialog"
        on:emptyTortillaButtonClick={() => setAlertDialogOpen(true)}
      />
      <empty-tortilla-alert-dialog
        open={alertDialogOpen()}
        heading="Delete item?"
        data-testid="ct-alert-dialog"
        on:emptyTortillaAlertDialogClose={() => setAlertDialogOpen(false)}
      >
        <p>This action cannot be undone.</p>
        <empty-tortilla-button
          slot="footer"
          label="Cancel"
          data-testid="alert-dialog-cancel"
          on:emptyTortillaButtonClick={() => setAlertDialogOpen(false)}
        />
      </empty-tortilla-alert-dialog>

      <empty-tortilla-button
        label="Open sheet"
        data-testid="open-sheet"
        on:emptyTortillaButtonClick={() => setSheetOpen(true)}
      />
      <empty-tortilla-sheet
        open={sheetOpen()}
        heading="Sheet"
        data-testid="ct-sheet"
        on:emptyTortillaSheetClose={() => setSheetOpen(false)}
      >
        <p>Sheet body</p>
      </empty-tortilla-sheet>

      <empty-tortilla-dropdown-menu data-testid="ct-dropdown-menu" label="Menu">
        <empty-tortilla-menu-item value="one">One</empty-tortilla-menu-item>
      </empty-tortilla-dropdown-menu>

      <empty-tortilla-context-menu data-testid="ct-context-menu">
        <div slot="trigger" data-testid="context-trigger">
          Right-click
        </div>
        <empty-tortilla-menu-item value="copy">Copy</empty-tortilla-menu-item>
        <empty-tortilla-separator decorative={false} />
        <empty-tortilla-menu-item value="paste">Paste</empty-tortilla-menu-item>
      </empty-tortilla-context-menu>

      <empty-tortilla-popover data-testid="ct-popover">
        <button slot="trigger" data-testid="popover-trigger">
          Pop
        </button>
        <div slot="content">Popover content</div>
      </empty-tortilla-popover>

      <empty-tortilla-tooltip label="Tip" data-testid="ct-tooltip">
        <button>Hover</button>
      </empty-tortilla-tooltip>

      <empty-tortilla-toggle-group aria-label="Text alignment" data-testid="ct-toggle-group">
        <empty-tortilla-toggle-group-item value="left" label="Left" />
        <empty-tortilla-toggle-group-item value="center" label="Center" />
        <empty-tortilla-toggle-group-item value="right" label="Right" />
      </empty-tortilla-toggle-group>
      <empty-tortilla-tag-input
        label="Skills"
        placeholder="Add a tag…"
        data-testid="ct-tag-input"
      />
      <empty-tortilla-command-palette
        open={paletteOpen()}
        data-testid="ct-command-palette"
        on:emptyTortillaCommandPaletteOpen={() => setPaletteOpen(true)}
        on:emptyTortillaCommandPaletteClose={() => setPaletteOpen(false)}
      >
        <button slot="trigger" data-testid="palette-trigger">
          Open palette
        </button>
        <empty-tortilla-command-palette-group label="Actions">
          <empty-tortilla-command-palette-item value="new" label="New file" />
          <empty-tortilla-command-palette-item value="open" label="Open file" />
        </empty-tortilla-command-palette-group>
        <empty-tortilla-command-palette-item value="settings" label="Settings" />
      </empty-tortilla-command-palette>
      <empty-tortilla-stepper aria-label="Checkout" data-testid="ct-stepper">
        <empty-tortilla-stepper-item value="cart" label="Cart" />
        <empty-tortilla-stepper-item value="shipping" label="Shipping" />
        <empty-tortilla-stepper-item value="payment" label="Payment" />
      </empty-tortilla-stepper>
      <empty-tortilla-navigation-menu aria-label="Main navigation" data-testid="ct-navigation-menu">
        <empty-tortilla-navigation-menu-item value="products">
          <span slot="trigger">Products</span>
          <div slot="content">
            <a href="#cameras">Cameras</a>
          </div>
        </empty-tortilla-navigation-menu-item>
        <empty-tortilla-navigation-menu-item value="docs">
          <span slot="trigger">Docs</span>
          <div slot="content">
            <a href="#api">API</a>
          </div>
        </empty-tortilla-navigation-menu-item>
      </empty-tortilla-navigation-menu>
      <empty-tortilla-scroll-area data-testid="ct-scroll-area">
        <div style={{ height: '60px' }}>Scrollable content</div>
      </empty-tortilla-scroll-area>
      <empty-tortilla-rating aria-label="Rating" default-value="3" data-testid="ct-rating" />
      <empty-tortilla-input-otp aria-label="Code" default-value="12" data-testid="ct-input-otp" />
      <empty-tortilla-menubar aria-label="App menu" data-testid="ct-menubar">
        <empty-tortilla-menubar-menu value="file" trigger-text="File">
          <empty-tortilla-menu-item value="new">New</empty-tortilla-menu-item>
          <empty-tortilla-menu-item value="open">Open</empty-tortilla-menu-item>
          <empty-tortilla-menu-item value="save" disabled>
            Save
          </empty-tortilla-menu-item>
        </empty-tortilla-menubar-menu>
        <empty-tortilla-menubar-menu value="edit" trigger-text="Edit">
          <empty-tortilla-menu-item value="undo">Undo</empty-tortilla-menu-item>
          <empty-tortilla-menu-item value="redo">Redo</empty-tortilla-menu-item>
        </empty-tortilla-menubar-menu>
      </empty-tortilla-menubar>
      <empty-tortilla-avatar name="Ada Lovelace" data-testid="ct-avatar" />
      <empty-tortilla-skeleton variant="text" width="120px" data-testid="ct-skeleton" />
      <empty-tortilla-separator data-testid="ct-separator" />
      <empty-tortilla-collapsible trigger-text="Toggle" data-testid="ct-collapsible">
        <p>Collapsible content</p>
      </empty-tortilla-collapsible>
      <div style={{ width: '160px' }}>
        <empty-tortilla-aspect-ratio ratio="16 / 9" data-testid="ct-aspect-ratio">
          <div style={{ position: 'absolute', inset: 0, background: '#e5e7eb' }} />
        </empty-tortilla-aspect-ratio>
      </div>
      <empty-tortilla-carousel aria-label="Smoke test carousel" data-testid="ct-carousel">
        <empty-tortilla-carousel-slide>Slide 1</empty-tortilla-carousel-slide>
        <empty-tortilla-carousel-slide>Slide 2</empty-tortilla-carousel-slide>
        <empty-tortilla-carousel-slide>Slide 3</empty-tortilla-carousel-slide>
      </empty-tortilla-carousel>
      <empty-tortilla-tree data-testid="ct-tree" default-expanded="src">
        <empty-tortilla-tree-item value="src" label="src">
          <empty-tortilla-tree-item value="app" label="App.tsx"></empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="index" label="index.ts"></empty-tortilla-tree-item>
        </empty-tortilla-tree-item>
        <empty-tortilla-tree-item value="readme" label="README.md"></empty-tortilla-tree-item>
      </empty-tortilla-tree>
      <empty-tortilla-file-upload data-testid="ct-file-upload" label="Upload files" multiple>
        Drop files here or click to browse
      </empty-tortilla-file-upload>
      <div style={{ width: '400px', height: '120px' }}>
        <empty-tortilla-resizable-group data-testid="ct-resizable-group">
          <empty-tortilla-resizable-panel
            default-size="40"
            style={{
              background: '#f3f4f6',
              display: 'flex',
              'align-items': 'center',
              'justify-content': 'center',
            }}
          >
            Panel A
          </empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle
            style={{ width: '4px', background: '#d1d5db', cursor: 'col-resize' }}
          ></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel
            style={{
              background: '#e5e7eb',
              display: 'flex',
              'align-items': 'center',
              'justify-content': 'center',
            }}
          >
            Panel B
          </empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      </div>
      <empty-tortilla-card data-testid="ct-card">
        <span slot="header">Card title</span>
        Card body content
        <span slot="footer">Card footer</span>
      </empty-tortilla-card>
      <empty-tortilla-spinner size="20px" data-testid="ct-spinner" />
      <empty-tortilla-textarea label="Bio" data-testid="ct-textarea" />
      <empty-tortilla-text variant="h2" label="Typography" data-testid="ct-text" />
      <empty-tortilla-image
        src="data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'%3E%3Crect width='40' height='40' fill='%236366f1'/%3E%3C/svg%3E"
        alt="Swatch"
        data-testid="ct-image"
      />
      <empty-tortilla-link href="https://example.com" label="Example link" data-testid="ct-link" />
      <empty-tortilla-chip label="Design" removable data-testid="ct-chip" />
      <empty-tortilla-listbox aria-label="Fruit" data-testid="ct-listbox">
        <empty-tortilla-listbox-option value="apple" label="Apple" />
        <empty-tortilla-listbox-option value="banana" label="Banana" />
      </empty-tortilla-listbox>
      <empty-tortilla-timeline
        aria-label="History"
        data-testid="ct-timeline"
        on:emptyTortillaTimelineChange={(e: CustomEvent<{ value: string; label: string }>) =>
          setTimelineValue(e.detail.value)
        }
      >
        <empty-tortilla-timeline-item
          value="placed"
          label="Order placed"
          selected={timelineValue() === 'placed'}
        />
        <empty-tortilla-timeline-item
          value="shipped"
          label="Shipped"
          selected={timelineValue() === 'shipped'}
        />
      </empty-tortilla-timeline>
      <empty-tortilla-kbd label="⌘K" data-testid="ct-kbd" />
      <empty-tortilla-label label="Email" for="ct-label-input" data-testid="ct-label" />
      <input id="ct-label-input" type="text" />
      <empty-tortilla-field label="Field" data-testid="ct-field">
        <input type="text" />
      </empty-tortilla-field>
      <empty-tortilla-fieldset label="Address" data-testid="ct-fieldset">
        <label>
          Street <input type="text" name="street" />
        </label>
      </empty-tortilla-fieldset>
      <empty-tortilla-empty-state heading="No results" data-testid="ct-empty-state">
        <button slot="actions">Retry</button>
      </empty-tortilla-empty-state>
      <empty-tortilla-avatar-group max={2} data-testid="ct-avatar-group">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Katherine Johnson"></empty-tortilla-avatar>
      </empty-tortilla-avatar-group>
      <empty-tortilla-button-group aria-label="Text alignment" data-testid="ct-button-group">
        <empty-tortilla-button label="Left"></empty-tortilla-button>
        <empty-tortilla-button label="Right"></empty-tortilla-button>
      </empty-tortilla-button-group>
      <empty-tortilla-input-group data-testid="ct-input-group">
        <span slot="start">$</span>
        <input type="text" aria-label="Amount" />
      </empty-tortilla-input-group>
      <empty-tortilla-password-input label="Password" data-testid="ct-password-input" />
      <empty-tortilla-editable
        aria-label="Document title"
        value={editableValue()}
        on:emptyTortillaEditableChange={(e: CustomEvent<string>) => setEditableValue(e.detail)}
        data-testid="ct-editable"
      />
      <div data-testid="editable-value">{editableValue()}</div>
      <empty-tortilla-autocomplete
        label="City"
        suggestions={['Paris', 'Prague', 'Perth']}
        data-testid="ct-autocomplete"
      />
      <empty-tortilla-copy-button
        value="empty-tortilla"
        label="Copy"
        data-testid="ct-copy-button"
      />
      <empty-tortilla-fab label="Add" data-testid="ct-fab" />
      <empty-tortilla-affix offset={0} data-testid="ct-affix">
        <div>Affixed content</div>
      </empty-tortilla-affix>
      <empty-tortilla-marquee data-testid="ct-marquee">
        <span>Scrolling smoke-test content</span>
      </empty-tortilla-marquee>
      <empty-tortilla-transfer
        source-label="Available"
        target-label="Selected"
        data-testid="ct-transfer"
      >
        <empty-tortilla-listbox-option value="alice" label="Alice" />
        <empty-tortilla-listbox-option value="bob" label="Bob" />
      </empty-tortilla-transfer>
      <empty-tortilla-cascader label="Location" data-testid="ct-cascader">
        <empty-tortilla-cascader-option value="ny" label="New York">
          <empty-tortilla-cascader-option value="nyc" label="New York City" />
        </empty-tortilla-cascader-option>
        <empty-tortilla-cascader-option value="ca" label="California" />
      </empty-tortilla-cascader>
      <empty-tortilla-figure heading="Revenue" ratio="16 / 9" data-testid="ct-figure">
        <svg viewBox="0 0 100 50" width="100%" height="50" aria-hidden="true">
          <rect x="10" y="10" width="20" height="40"></rect>
        </svg>
      </empty-tortilla-figure>
      <span id="tour-anchor">Tour anchor</span>
      <empty-tortilla-tour data-testid="ct-tour">
        <empty-tortilla-tour-step target="#tour-anchor" heading="Here" description="This bit." />
      </empty-tortilla-tour>
      <empty-tortilla-statistic label="Revenue" value="42" data-testid="ct-statistic" />
      <empty-tortilla-mark data-testid="ct-mark">hit</empty-tortilla-mark>
      <empty-tortilla-status status="online" label="Online" data-testid="ct-status" />
      <empty-tortilla-meter label="Disk" value="42" data-testid="ct-meter" />
      <empty-tortilla-bleed inline="8px" data-testid="ct-bleed">
        <span>bleed</span>
      </empty-tortilla-bleed>
      <empty-tortilla-mention label="Comment" data-testid="ct-mention" />
      <empty-tortilla-watermark text="DRAFT" data-testid="ct-watermark">
        <span>watermarked</span>
      </empty-tortilla-watermark>
      <empty-tortilla-input-mask label="Phone" mask="(999) 999" data-testid="ct-input-mask" />
      <empty-tortilla-spoiler data-testid="ct-spoiler">
        <span>secret</span>
      </empty-tortilla-spoiler>
      <empty-tortilla-background-image min-height="24px" data-testid="ct-background-image">
        <span>bg</span>
      </empty-tortilla-background-image>
      <empty-tortilla-descriptions data-testid="ct-descriptions" />
      <empty-tortilla-split-button label="Save" data-testid="ct-split-button" />
      <empty-tortilla-popconfirm heading="Sure?" data-testid="ct-popconfirm">
        <button slot="trigger">Delete</button>
      </empty-tortilla-popconfirm>
      <empty-tortilla-code-block code="const x = 1;" data-testid="ct-code-block" />
      <empty-tortilla-action-bar count="2" data-testid="ct-action-bar" />
      <empty-tortilla-table-of-contents data-testid="ct-table-of-contents" />
      <empty-tortilla-reorder aria-label="Order" data-testid="ct-reorder">
        <empty-tortilla-reorder-item value="a" label="A" />
        <empty-tortilla-reorder-item value="b" label="B" />
      </empty-tortilla-reorder>
      <empty-tortilla-block-ui blocked data-testid="ct-block-ui">
        <p>Blocked</p>
      </empty-tortilla-block-ui>
      <empty-tortilla-infinite-scroll manual data-testid="ct-infinite-scroll">
        <ul>
          <li>One</li>
        </ul>
      </empty-tortilla-infinite-scroll>
      <empty-tortilla-form data-testid="ct-form">
        <input name="a" aria-label="A" />
      </empty-tortilla-form>
      <empty-tortilla-signature-pad
        label="Sign"
        data-testid="ct-signature-pad"
      ></empty-tortilla-signature-pad>
      <empty-tortilla-rich-text label="Body" data-testid="ct-rich-text">
        <button slot="toolbar" data-command="bold" aria-label="Bold">
          B
        </button>
      </empty-tortilla-rich-text>
      <empty-tortilla-sidebar aria-label="Nav" data-testid="ct-sidebar">
        <a href="#">Home</a>
      </empty-tortilla-sidebar>
      <empty-tortilla-toolbar label="Tools" data-testid="ct-toolbar">
        <button>A</button>
      </empty-tortilla-toolbar>
      <empty-tortilla-scheduler
        label="Calendar"
        data-testid="ct-scheduler"
      ></empty-tortilla-scheduler>
      <empty-tortilla-pull-to-refresh data-testid="ct-pull-to-refresh">
        <ul>
          <li>Fresh item</li>
        </ul>
      </empty-tortilla-pull-to-refresh>
      <empty-tortilla-skip-nav
        target="[data-testid=smoke-root]"
        data-testid="ct-skip-nav"
      ></empty-tortilla-skip-nav>
      <empty-tortilla-focus-trap data-testid="ct-focus-trap">
        <button type="button">Inside the trap</button>
      </empty-tortilla-focus-trap>
      <empty-tortilla-timer
        duration="90000"
        label="Countdown"
        data-testid="ct-timer"
      ></empty-tortilla-timer>
      <empty-tortilla-stopwatch label="Lap" data-testid="ct-stopwatch"></empty-tortilla-stopwatch>
      <empty-tortilla-relative-time
        datetime="2026-09-27T09:00:00Z"
        tick="false"
        data-testid="ct-relative-time"
      ></empty-tortilla-relative-time>
      <empty-tortilla-chat-scroller label="Thread" data-testid="ct-chat-scroller">
        <p>Hello</p>
      </empty-tortilla-chat-scroller>
      <empty-tortilla-chat-composer
        label="Message"
        placeholder="Write a message"
        data-testid="ct-chat-composer"
      ></empty-tortilla-chat-composer>
      <empty-tortilla-rolling-number
        value="1234"
        data-testid="ct-rolling-number"
      ></empty-tortilla-rolling-number>
      <empty-tortilla-knob label="Volume" value="40" data-testid="ct-knob"></empty-tortilla-knob>
      <empty-tortilla-floating-panel heading="Inspector" data-testid="ct-floating-panel">
        <p>Body</p>
      </empty-tortilla-floating-panel>
      <empty-tortilla-image-cropper
        src="data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='600'%3E%3Crect width='800' height='600' fill='%2399ccff'/%3E%3C/svg%3E"
        alt="Sample"
        image-width="800"
        image-height="600"
        data-testid="ct-image-cropper"
      ></empty-tortilla-image-cropper>
      <empty-tortilla-masonry data-testid="ct-masonry">
        <article>One</article>
        <article>Two</article>
      </empty-tortilla-masonry>
      <empty-tortilla-overflow-list data-testid="ct-overflow-list">
        <button type="button">Alpha</button>
        <button type="button">Beta</button>
      </empty-tortilla-overflow-list>
    </div>
  );
}
