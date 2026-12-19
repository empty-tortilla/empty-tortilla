import React, { useState } from 'react';
import {
  EmptyTortillaAccordion,
  EmptyTortillaAccordionItem,
  EmptyTortillaAlert,
  EmptyTortillaAspectRatio,
  EmptyTortillaAvatar,
  EmptyTortillaBadge,
  EmptyTortillaBreadcrumb,
  EmptyTortillaBreadcrumbItem,
  EmptyTortillaButton,
  EmptyTortillaCalendar,
  EmptyTortillaCheckbox,
  EmptyTortillaCheckboxGroup,
  EmptyTortillaCombobox,
  EmptyTortillaComboboxOption,
  EmptyTortillaContextMenu,
  EmptyTortillaAlertDialog,
  EmptyTortillaDatePicker,
  EmptyTortillaDateTimePicker,
  EmptyTortillaDialog,
  EmptyTortillaSheet,
  EmptyTortillaCollapsible,
  EmptyTortillaDropdownMenu,
  EmptyTortillaIcon,
  EmptyTortillaNumberField,
  EmptyTortillaPagination,
  EmptyTortillaPopover,
  EmptyTortillaProgress,
  EmptyTortillaRadio,
  EmptyTortillaRadioGroup,
  EmptyTortillaSelect,
  EmptyTortillaSeparator,
  EmptyTortillaSkeleton,
  EmptyTortillaSlider,
  EmptyTortillaSwitch,
  EmptyTortillaTabPanel,
  EmptyTortillaTabs,
  EmptyTortillaTextField,
  EmptyTortillaTimePicker,
  EmptyTortillaToast,
  EmptyTortillaToastProvider,
  EmptyTortillaToggleGroup,
  EmptyTortillaToggleGroupItem,
  EmptyTortillaTooltip,
  EmptyTortillaTagInput,
  EmptyTortillaCommandPalette,
  EmptyTortillaCommandPaletteItem,
  EmptyTortillaCommandPaletteGroup,
  EmptyTortillaStepper,
  EmptyTortillaStepperItem,
  EmptyTortillaNavigationMenu,
  EmptyTortillaNavigationMenuItem,
  EmptyTortillaScrollArea,
  EmptyTortillaRating,
  EmptyTortillaInputOtp,
  EmptyTortillaMenubar,
  EmptyTortillaMenubarMenu,
  EmptyTortillaMenuItem,
  EmptyTortillaCarousel,
  EmptyTortillaCarouselSlide,
  EmptyTortillaTree,
  EmptyTortillaTreeItem,
  EmptyTortillaFileUpload,
  EmptyTortillaResizableGroup,
  EmptyTortillaResizablePanel,
  EmptyTortillaResizableHandle,
  EmptyTortillaCard,
  EmptyTortillaSpinner,
  EmptyTortillaTextarea,
  EmptyTortillaText,
  EmptyTortillaImage,
  EmptyTortillaLink,
  EmptyTortillaChip,
  EmptyTortillaListbox,
  EmptyTortillaListboxOption,
  EmptyTortillaTimeline,
  EmptyTortillaTimelineItem,
  EmptyTortillaKbd,
  EmptyTortillaLabel,
  EmptyTortillaField,
  EmptyTortillaFieldset,
  EmptyTortillaEmptyState,
  EmptyTortillaAvatarGroup,
  EmptyTortillaButtonGroup,
  EmptyTortillaInputGroup,
  EmptyTortillaPasswordInput,
  EmptyTortillaEditable,
  EmptyTortillaAutocomplete,
  EmptyTortillaCopyButton,
  EmptyTortillaFab,
  EmptyTortillaAffix,
  EmptyTortillaMarquee,
  EmptyTortillaTransfer,
  EmptyTortillaCascader,
  EmptyTortillaFigure,
  EmptyTortillaTour,
  EmptyTortillaStatistic,
  EmptyTortillaMark,
  EmptyTortillaStatus,
  EmptyTortillaMeter,
  EmptyTortillaBleed,
  EmptyTortillaMention,
  EmptyTortillaWatermark,
  EmptyTortillaInputMask,
  EmptyTortillaSpoiler,
  EmptyTortillaBackgroundImage,
  EmptyTortillaDescriptions,
  EmptyTortillaSplitButton,
  EmptyTortillaPopconfirm,
  EmptyTortillaCodeBlock,
  EmptyTortillaActionBar,
  EmptyTortillaTableOfContents,
  EmptyTortillaReorder,
  EmptyTortillaReorderItem,
  EmptyTortillaBlockUi,
  EmptyTortillaInfiniteScroll,
  EmptyTortillaForm,
  EmptyTortillaSignaturePad,
  EmptyTortillaRichText,
  EmptyTortillaSidebar,
  EmptyTortillaToolbar,
  EmptyTortillaScheduler,
  EmptyTortillaPullToRefresh,
  EmptyTortillaSkipNav,
  EmptyTortillaFocusTrap,
  EmptyTortillaTimer,
  EmptyTortillaStopwatch,
  EmptyTortillaRelativeTime,
  EmptyTortillaChatScroller,
  EmptyTortillaChatComposer,
  EmptyTortillaRollingNumber,
  EmptyTortillaKnob,
  EmptyTortillaFloatingPanel,
  EmptyTortillaImageCropper,
  EmptyTortillaMasonry,
  EmptyTortillaOverflowList,
  EmptyTortillaTourStep,
  EmptyTortillaCascaderOption,
} from '@empty-tortilla/react';

export default function App() {
  const [clicks, setClicks] = useState(0);
  const [text, setText] = useState('');
  const [num, setNum] = useState<number | undefined>();
  const [checked, setChecked] = useState(false);
  const [sw, setSw] = useState(false);
  const [sel, setSel] = useState('a');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [alertDialogOpen, setAlertDialogOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [timelineValue, setTimelineValue] = useState('placed');
  const [editableValue, setEditableValue] = useState('Q3 Roadmap');

  return (
    <div data-testid="smoke-root" style={{ padding: '1rem', display: 'grid', gap: '0.5rem' }}>
      <div data-testid="click-count">{clicks}</div>
      <div data-testid="text-value">{text}</div>
      <div data-testid="num-value">{num ?? ''}</div>
      <div data-testid="checked-value">{String(checked)}</div>
      <div data-testid="switch-value">{String(sw)}</div>
      <div data-testid="select-value">{sel}</div>

      <EmptyTortillaIcon icon="mdi:star" data-testid="ct-icon" ariaLabel="star" />
      <EmptyTortillaBadge label="Badge" data-testid="ct-badge" />
      <EmptyTortillaProgress value={50} data-testid="ct-progress" />
      <EmptyTortillaBreadcrumb data-testid="ct-breadcrumb">
        <EmptyTortillaBreadcrumbItem label="Home" href="/" />
        <EmptyTortillaBreadcrumbItem label="Docs" href="/docs" />
      </EmptyTortillaBreadcrumb>

      <EmptyTortillaAlert label="Alert" data-testid="ct-alert" />
      <EmptyTortillaToastProvider data-testid="ct-toast-provider">
        <EmptyTortillaToast label="Toast" data-testid="ct-toast" />
      </EmptyTortillaToastProvider>

      <EmptyTortillaButton
        label="Button"
        data-testid="ct-button"
        onEmptyTortillaButtonClick={() => setClicks((c) => c + 1)}
      />

      <EmptyTortillaTextField
        label="Text"
        value={text}
        data-testid="ct-text-field"
        onEmptyTortillaTextFieldChange={(e) => setText(e.detail)}
      />
      <EmptyTortillaNumberField
        label="Number"
        value={num}
        data-testid="ct-number-field"
        onEmptyTortillaNumberFieldChange={(e) => setNum(e.detail as number)}
      />
      <EmptyTortillaCheckbox
        label="Checkbox"
        checked={checked}
        data-testid="ct-checkbox"
        onEmptyTortillaCheckboxChange={(e) => setChecked(e.detail)}
      />
      <EmptyTortillaCheckboxGroup label="Checkboxes" data-testid="ct-checkbox-group">
        <EmptyTortillaCheckbox label="One" value="one" />
        <EmptyTortillaCheckbox label="Two" value="two" />
      </EmptyTortillaCheckboxGroup>
      <EmptyTortillaRadioGroup name="fruit" value="a" data-testid="ct-radio-group">
        <EmptyTortillaRadio label="A" value="a" data-testid="ct-radio" />
        <EmptyTortillaRadio label="B" value="b" />
      </EmptyTortillaRadioGroup>
      <EmptyTortillaSelect
        label="Select"
        value={sel}
        data-testid="ct-select"
        onEmptyTortillaSelectChange={(e) => setSel(String(e.detail))}
      >
        <option value="a">A</option>
        <option value="b">B</option>
      </EmptyTortillaSelect>
      <EmptyTortillaSlider label="Slider" value={25} min={0} max={100} data-testid="ct-slider" />
      <EmptyTortillaSwitch
        label="Switch"
        checked={sw}
        data-testid="ct-switch"
        onEmptyTortillaSwitchChange={(e) => setSw(e.detail)}
      />
      <EmptyTortillaCalendar focusedDate="2026-04-15" data-testid="ct-calendar" />
      <EmptyTortillaDatePicker label="Date" data-testid="ct-date-picker" />
      <EmptyTortillaTimePicker label="Time" data-testid="ct-time-picker" />
      <EmptyTortillaDateTimePicker label="DateTime" data-testid="ct-date-time-picker" />
      <EmptyTortillaCombobox label="Combobox" data-testid="ct-combobox">
        <EmptyTortillaComboboxOption value="a" label="A" />
        <EmptyTortillaComboboxOption value="b" label="B" />
      </EmptyTortillaCombobox>

      <EmptyTortillaAccordion data-testid="ct-accordion">
        <EmptyTortillaAccordionItem heading="Heading">
          <p>Content</p>
        </EmptyTortillaAccordionItem>
      </EmptyTortillaAccordion>
      <EmptyTortillaTabs data-testid="ct-tabs" value="one">
        <EmptyTortillaTabPanel value="one" label="One">
          Panel One
        </EmptyTortillaTabPanel>
      </EmptyTortillaTabs>
      <EmptyTortillaPagination page={1} pageCount={5} data-testid="ct-pagination" />

      <EmptyTortillaButton
        label="Open dialog"
        data-testid="open-dialog"
        onEmptyTortillaButtonClick={() => setDialogOpen(true)}
      />
      <EmptyTortillaDialog
        open={dialogOpen}
        heading="Dialog"
        data-testid="ct-dialog"
        onEmptyTortillaDialogClose={() => setDialogOpen(false)}
      >
        <p>Dialog body</p>
      </EmptyTortillaDialog>

      <EmptyTortillaButton
        label="Open alert dialog"
        data-testid="open-alert-dialog"
        onEmptyTortillaButtonClick={() => setAlertDialogOpen(true)}
      />
      <EmptyTortillaAlertDialog
        open={alertDialogOpen}
        heading="Delete item?"
        data-testid="ct-alert-dialog"
        onEmptyTortillaAlertDialogClose={() => setAlertDialogOpen(false)}
      >
        <p>This action cannot be undone.</p>
        <EmptyTortillaButton
          slot="footer"
          label="Cancel"
          data-testid="alert-dialog-cancel"
          onEmptyTortillaButtonClick={() => setAlertDialogOpen(false)}
        />
      </EmptyTortillaAlertDialog>

      <EmptyTortillaButton
        label="Open sheet"
        data-testid="open-sheet"
        onEmptyTortillaButtonClick={() => setSheetOpen(true)}
      />
      <EmptyTortillaSheet
        open={sheetOpen}
        heading="Sheet"
        data-testid="ct-sheet"
        onEmptyTortillaSheetClose={() => setSheetOpen(false)}
      >
        <p>Sheet body</p>
      </EmptyTortillaSheet>

      <EmptyTortillaDropdownMenu data-testid="ct-dropdown-menu" label="Menu">
        <EmptyTortillaMenuItem value="one">One</EmptyTortillaMenuItem>
      </EmptyTortillaDropdownMenu>

      <EmptyTortillaContextMenu data-testid="ct-context-menu">
        <div slot="trigger" data-testid="context-trigger">
          Right-click
        </div>
        <EmptyTortillaMenuItem value="copy">Copy</EmptyTortillaMenuItem>
        <EmptyTortillaSeparator decorative={false} />
        <EmptyTortillaMenuItem value="paste">Paste</EmptyTortillaMenuItem>
      </EmptyTortillaContextMenu>

      <EmptyTortillaPopover data-testid="ct-popover">
        <button slot="trigger" data-testid="popover-trigger">
          Pop
        </button>
        <div slot="content">Popover content</div>
      </EmptyTortillaPopover>

      <EmptyTortillaTooltip label="Tip" data-testid="ct-tooltip">
        <button>Hover</button>
      </EmptyTortillaTooltip>

      <EmptyTortillaToggleGroup ariaLabel="Text alignment" data-testid="ct-toggle-group">
        <EmptyTortillaToggleGroupItem value="left" label="Left" />
        <EmptyTortillaToggleGroupItem value="center" label="Center" />
        <EmptyTortillaToggleGroupItem value="right" label="Right" />
      </EmptyTortillaToggleGroup>
      <EmptyTortillaTagInput label="Skills" placeholder="Add a tag…" data-testid="ct-tag-input" />
      <EmptyTortillaCommandPalette
        open={paletteOpen}
        data-testid="ct-command-palette"
        onEmptyTortillaCommandPaletteOpen={() => setPaletteOpen(true)}
        onEmptyTortillaCommandPaletteClose={() => setPaletteOpen(false)}
      >
        <button slot="trigger" data-testid="palette-trigger">
          Open palette
        </button>
        <EmptyTortillaCommandPaletteGroup label="Actions">
          <EmptyTortillaCommandPaletteItem value="new" label="New file" />
          <EmptyTortillaCommandPaletteItem value="open" label="Open file" />
        </EmptyTortillaCommandPaletteGroup>
        <EmptyTortillaCommandPaletteItem value="settings" label="Settings" />
      </EmptyTortillaCommandPalette>
      <EmptyTortillaStepper ariaLabel="Checkout" data-testid="ct-stepper">
        <EmptyTortillaStepperItem value="cart" label="Cart" />
        <EmptyTortillaStepperItem value="shipping" label="Shipping" />
        <EmptyTortillaStepperItem value="payment" label="Payment" />
      </EmptyTortillaStepper>
      <EmptyTortillaNavigationMenu ariaLabel="Main navigation" data-testid="ct-navigation-menu">
        <EmptyTortillaNavigationMenuItem value="products">
          <span slot="trigger">Products</span>
          <div slot="content">
            <a href="#cameras">Cameras</a>
          </div>
        </EmptyTortillaNavigationMenuItem>
        <EmptyTortillaNavigationMenuItem value="docs">
          <span slot="trigger">Docs</span>
          <div slot="content">
            <a href="#api">API</a>
          </div>
        </EmptyTortillaNavigationMenuItem>
      </EmptyTortillaNavigationMenu>
      <EmptyTortillaScrollArea data-testid="ct-scroll-area">
        <div style={{ height: 60 }}>Scrollable content</div>
      </EmptyTortillaScrollArea>
      <EmptyTortillaRating aria-label="Rating" default-value={3} data-testid="ct-rating" />
      <EmptyTortillaInputOtp aria-label="Code" default-value="12" data-testid="ct-input-otp" />
      <EmptyTortillaMenubar aria-label="App menu" data-testid="ct-menubar">
        <EmptyTortillaMenubarMenu value="file" trigger-text="File">
          <EmptyTortillaMenuItem value="new">New</EmptyTortillaMenuItem>
          <EmptyTortillaMenuItem value="open">Open</EmptyTortillaMenuItem>
          <EmptyTortillaMenuItem value="save" disabled>
            Save
          </EmptyTortillaMenuItem>
        </EmptyTortillaMenubarMenu>
        <EmptyTortillaMenubarMenu value="edit" trigger-text="Edit">
          <EmptyTortillaMenuItem value="undo">Undo</EmptyTortillaMenuItem>
          <EmptyTortillaMenuItem value="redo">Redo</EmptyTortillaMenuItem>
        </EmptyTortillaMenubarMenu>
      </EmptyTortillaMenubar>
      <EmptyTortillaAvatar name="Ada Lovelace" data-testid="ct-avatar" />
      <EmptyTortillaSkeleton variant="text" width="120px" data-testid="ct-skeleton" />
      <EmptyTortillaSeparator data-testid="ct-separator" />
      <EmptyTortillaCollapsible triggerText="Toggle" data-testid="ct-collapsible">
        <p>Collapsible content</p>
      </EmptyTortillaCollapsible>
      <div style={{ width: '160px' }}>
        <EmptyTortillaAspectRatio ratio="16 / 9" data-testid="ct-aspect-ratio">
          <div style={{ position: 'absolute', inset: 0, background: '#e5e7eb' }} />
        </EmptyTortillaAspectRatio>
      </div>
      <EmptyTortillaCarousel aria-label="Smoke test carousel" data-testid="ct-carousel">
        <EmptyTortillaCarouselSlide>Slide 1</EmptyTortillaCarouselSlide>
        <EmptyTortillaCarouselSlide>Slide 2</EmptyTortillaCarouselSlide>
        <EmptyTortillaCarouselSlide>Slide 3</EmptyTortillaCarouselSlide>
      </EmptyTortillaCarousel>
      <EmptyTortillaTree data-testid="ct-tree" defaultExpanded="src">
        <EmptyTortillaTreeItem value="src" label="src">
          <EmptyTortillaTreeItem value="app" label="App.tsx" />
          <EmptyTortillaTreeItem value="index" label="index.ts" />
        </EmptyTortillaTreeItem>
        <EmptyTortillaTreeItem value="readme" label="README.md" />
      </EmptyTortillaTree>
      <EmptyTortillaFileUpload data-testid="ct-file-upload" label="Upload files" multiple>
        Drop files here or click to browse
      </EmptyTortillaFileUpload>
      <div style={{ width: '400px', height: '120px' }}>
        <EmptyTortillaResizableGroup data-testid="ct-resizable-group">
          <EmptyTortillaResizablePanel
            default-size={40}
            style={{
              background: '#f3f4f6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            Panel A
          </EmptyTortillaResizablePanel>
          <EmptyTortillaResizableHandle
            style={{ width: '4px', background: '#d1d5db', cursor: 'col-resize' }}
          />
          <EmptyTortillaResizablePanel
            style={{
              background: '#e5e7eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            Panel B
          </EmptyTortillaResizablePanel>
        </EmptyTortillaResizableGroup>
      </div>
      <EmptyTortillaCard data-testid="ct-card">
        <span slot="header">Card title</span>
        Card body content
        <span slot="footer">Card footer</span>
      </EmptyTortillaCard>
      <EmptyTortillaSpinner size="20px" data-testid="ct-spinner" />
      <EmptyTortillaTextarea label="Bio" data-testid="ct-textarea" />
      <EmptyTortillaText variant="h2" label="Typography" data-testid="ct-text" />
      <EmptyTortillaImage
        src="data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'%3E%3Crect width='40' height='40' fill='%236366f1'/%3E%3C/svg%3E"
        alt="Swatch"
        data-testid="ct-image"
      />
      <EmptyTortillaLink href="https://example.com" label="Example link" data-testid="ct-link" />
      <EmptyTortillaChip label="Design" removable data-testid="ct-chip" />
      <EmptyTortillaListbox aria-label="Fruit" data-testid="ct-listbox">
        <EmptyTortillaListboxOption value="apple" label="Apple" />
        <EmptyTortillaListboxOption value="banana" label="Banana" />
      </EmptyTortillaListbox>
      <EmptyTortillaTimeline
        aria-label="History"
        data-testid="ct-timeline"
        onEmptyTortillaTimelineChange={(e) => setTimelineValue(e.detail.value)}
      >
        <EmptyTortillaTimelineItem
          value="placed"
          label="Order placed"
          selected={timelineValue === 'placed'}
        />
        <EmptyTortillaTimelineItem
          value="shipped"
          label="Shipped"
          selected={timelineValue === 'shipped'}
        />
      </EmptyTortillaTimeline>
      <EmptyTortillaKbd label="⌘K" data-testid="ct-kbd" />
      <EmptyTortillaLabel label="Email" for="ct-label-input" data-testid="ct-label" />
      <input id="ct-label-input" type="text" />
      <EmptyTortillaField label="Field" data-testid="ct-field">
        <input type="text" />
      </EmptyTortillaField>
      <EmptyTortillaFieldset label="Address" data-testid="ct-fieldset">
        <label>
          Street <input type="text" name="street" />
        </label>
      </EmptyTortillaFieldset>
      <EmptyTortillaEmptyState heading="No results" data-testid="ct-empty-state">
        <button slot="actions">Retry</button>
      </EmptyTortillaEmptyState>
      <EmptyTortillaAvatarGroup max={2} data-testid="ct-avatar-group">
        <EmptyTortillaAvatar name="Ada Lovelace" />
        <EmptyTortillaAvatar name="Grace Hopper" />
        <EmptyTortillaAvatar name="Katherine Johnson" />
      </EmptyTortillaAvatarGroup>
      <EmptyTortillaButtonGroup aria-label="Text alignment" data-testid="ct-button-group">
        <EmptyTortillaButton label="Left" />
        <EmptyTortillaButton label="Right" />
      </EmptyTortillaButtonGroup>
      <EmptyTortillaInputGroup data-testid="ct-input-group">
        <span slot="start">$</span>
        <input type="text" aria-label="Amount" />
      </EmptyTortillaInputGroup>
      <EmptyTortillaPasswordInput label="Password" data-testid="ct-password-input" />
      <EmptyTortillaEditable
        aria-label="Document title"
        value={editableValue}
        onEmptyTortillaEditableChange={(e) => setEditableValue(e.detail)}
        data-testid="ct-editable"
      />
      <div data-testid="editable-value">{editableValue}</div>
      <EmptyTortillaAutocomplete
        label="City"
        suggestions={['Paris', 'Prague', 'Perth']}
        data-testid="ct-autocomplete"
      />
      <EmptyTortillaCopyButton value="empty-tortilla" label="Copy" data-testid="ct-copy-button" />
      <EmptyTortillaFab label="Add" data-testid="ct-fab" />
      <EmptyTortillaAffix offset={0} data-testid="ct-affix">
        <div>Affixed content</div>
      </EmptyTortillaAffix>
      <EmptyTortillaMarquee data-testid="ct-marquee">
        <span>Scrolling smoke-test content</span>
      </EmptyTortillaMarquee>
      <EmptyTortillaTransfer
        sourceLabel="Available"
        targetLabel="Selected"
        data-testid="ct-transfer"
      >
        <EmptyTortillaListboxOption value="alice" label="Alice" />
        <EmptyTortillaListboxOption value="bob" label="Bob" />
      </EmptyTortillaTransfer>
      <EmptyTortillaCascader label="Location" data-testid="ct-cascader">
        <EmptyTortillaCascaderOption value="ny" label="New York">
          <EmptyTortillaCascaderOption value="nyc" label="New York City" />
        </EmptyTortillaCascaderOption>
        <EmptyTortillaCascaderOption value="ca" label="California" />
      </EmptyTortillaCascader>
      <EmptyTortillaFigure heading="Revenue" ratio="16 / 9" data-testid="ct-figure">
        <div
          dangerouslySetInnerHTML={{
            __html:
              '<svg viewBox="0 0 100 50" width="100%" height="50" aria-hidden="true"><rect x="10" y="10" width="20" height="40"></rect></svg>',
          }}
        />
      </EmptyTortillaFigure>
      <span id="tour-anchor">Tour anchor</span>
      <EmptyTortillaTour data-testid="ct-tour">
        <EmptyTortillaTourStep target="#tour-anchor" heading="Here" description="This bit." />
      </EmptyTortillaTour>
      <EmptyTortillaStatistic label="Revenue" value="42" data-testid="ct-statistic" />
      <EmptyTortillaMark data-testid="ct-mark">hit</EmptyTortillaMark>
      <EmptyTortillaStatus status="online" label="Online" data-testid="ct-status" />
      <EmptyTortillaMeter label="Disk" value={42} data-testid="ct-meter" />
      <EmptyTortillaBleed inline="8px" data-testid="ct-bleed">
        <span>bleed</span>
      </EmptyTortillaBleed>
      <EmptyTortillaMention
        label="Comment"
        options={[{ value: 'ada', label: 'Ada' }]}
        data-testid="ct-mention"
      />
      <EmptyTortillaWatermark text="DRAFT" data-testid="ct-watermark">
        <span>watermarked</span>
      </EmptyTortillaWatermark>
      <EmptyTortillaInputMask label="Phone" mask="(999) 999" data-testid="ct-input-mask" />
      <EmptyTortillaSpoiler data-testid="ct-spoiler">
        <span>secret</span>
      </EmptyTortillaSpoiler>
      <EmptyTortillaBackgroundImage minHeight="24px" data-testid="ct-background-image">
        <span>bg</span>
      </EmptyTortillaBackgroundImage>
      <EmptyTortillaDescriptions
        items={[{ term: 'Plan', description: 'Pro' }]}
        data-testid="ct-descriptions"
      />
      <EmptyTortillaSplitButton label="Save" data-testid="ct-split-button" />
      <EmptyTortillaPopconfirm heading="Sure?" data-testid="ct-popconfirm">
        <button slot="trigger">Delete</button>
      </EmptyTortillaPopconfirm>
      <EmptyTortillaCodeBlock code="const x = 1;" data-testid="ct-code-block" />
      <EmptyTortillaActionBar count={2} data-testid="ct-action-bar" />
      <EmptyTortillaTableOfContents
        items={[{ id: 'a', text: 'A', level: 2 }]}
        data-testid="ct-table-of-contents"
      />
      <EmptyTortillaReorder ariaLabel="Order" data-testid="ct-reorder">
        <EmptyTortillaReorderItem value="a" label="A" />
        <EmptyTortillaReorderItem value="b" label="B" />
      </EmptyTortillaReorder>
      <EmptyTortillaBlockUi blocked data-testid="ct-block-ui">
        <p>Blocked</p>
      </EmptyTortillaBlockUi>
      <EmptyTortillaInfiniteScroll manual data-testid="ct-infinite-scroll">
        <ul>
          <li>One</li>
        </ul>
      </EmptyTortillaInfiniteScroll>
      <EmptyTortillaForm data-testid="ct-form">
        <input name="a" aria-label="A" />
      </EmptyTortillaForm>
      <EmptyTortillaSignaturePad label="Sign" data-testid="ct-signature-pad" />
      <EmptyTortillaRichText label="Body" data-testid="ct-rich-text">
        <button slot="toolbar" data-command="bold" aria-label="Bold">
          B
        </button>
      </EmptyTortillaRichText>
      <EmptyTortillaSidebar ariaLabel="Nav" data-testid="ct-sidebar">
        <a href="#">Home</a>
      </EmptyTortillaSidebar>
      <EmptyTortillaToolbar label="Tools" data-testid="ct-toolbar">
        <button>A</button>
      </EmptyTortillaToolbar>
      <EmptyTortillaScheduler label="Calendar" data-testid="ct-scheduler" />
      <EmptyTortillaPullToRefresh data-testid="ct-pull-to-refresh">
        <ul>
          <li>Fresh item</li>
        </ul>
      </EmptyTortillaPullToRefresh>
      <EmptyTortillaSkipNav target="[data-testid=smoke-root]" data-testid="ct-skip-nav" />
      <EmptyTortillaFocusTrap data-testid="ct-focus-trap">
        <button type="button">Inside the trap</button>
      </EmptyTortillaFocusTrap>
      <EmptyTortillaTimer duration={90000} label="Countdown" data-testid="ct-timer" />
      <EmptyTortillaStopwatch label="Lap" data-testid="ct-stopwatch" />
      <EmptyTortillaRelativeTime
        datetime="2026-09-27T09:00:00Z"
        tick={false}
        data-testid="ct-relative-time"
      />
      <EmptyTortillaChatScroller label="Thread" data-testid="ct-chat-scroller">
        <p>Hello</p>
      </EmptyTortillaChatScroller>
      <EmptyTortillaChatComposer
        label="Message"
        placeholder="Write a message"
        data-testid="ct-chat-composer"
      />
      <EmptyTortillaRollingNumber value={1234} data-testid="ct-rolling-number" />
      <EmptyTortillaKnob label="Volume" value={40} data-testid="ct-knob" />
      <EmptyTortillaFloatingPanel heading="Inspector" data-testid="ct-floating-panel">
        <p>Body</p>
      </EmptyTortillaFloatingPanel>
      <EmptyTortillaImageCropper
        src="data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='600'%3E%3Crect width='800' height='600' fill='%2399ccff'/%3E%3C/svg%3E"
        alt="Sample"
        imageWidth={800}
        imageHeight={600}
        data-testid="ct-image-cropper"
      />
      <EmptyTortillaMasonry data-testid="ct-masonry">
        <article>One</article>
        <article>Two</article>
      </EmptyTortillaMasonry>
      <EmptyTortillaOverflowList data-testid="ct-overflow-list">
        <button type="button">Alpha</button>
        <button type="button">Beta</button>
      </EmptyTortillaOverflowList>
    </div>
  );
}
