import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Overlay/Dialog',
  component: 'empty-tortilla-dialog',
  tags: ['autodocs'],
  args: {
    disableAnimations: false,
    modal: true,
    heading: 'Dialog title',
    hideCloseButton: false,
    onEmptyTortillaDialogOpen: fn(),
    onEmptyTortillaDialogClose: fn(),
  },
  argTypes: {
    open: { control: 'boolean' },
    defaultOpen: { control: 'boolean' },
    variant: { control: 'select', options: ['dialog', 'alertdialog'] },
    heading: { control: 'text' },
    description: { control: 'text' },
    closeLabel: { control: 'text' },
    closeOnOverlayClick: { control: 'boolean' },
    closeOnEscape: { control: 'boolean' },
    modal: { control: 'boolean' },
    hideCloseButton: { control: 'boolean' },
    disableAnimations: { control: 'boolean' },
    overlayClass: { control: 'text' },
    panelClass: { control: 'text' },
    headerClass: { control: 'text' },
    titleClass: { control: 'text' },
    descriptionClass: { control: 'text' },
    closeButtonClass: { control: 'text' },
    footerClass: { control: 'text' },
    bodyClass: { control: 'text' },
    side: {
      control: 'inline-radio',
      options: ['top', 'right', 'bottom', 'left', 'start', 'end'],
    },
    initialFocus: { control: 'text' },
    label: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderDialog = (args: Record<string, any>, slot: ReturnType<typeof html>) => html`
  <empty-tortilla-dialog
    .open=${args.open}
    .defaultOpen=${args.defaultOpen}
    .variant=${args.variant}
    .heading=${args.heading ?? 'Dialog title'}
    .description=${args.description}
    .closeLabel=${args.closeLabel}
    .initialFocus=${args.initialFocus}
    .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
    .closeOnEscape=${args.closeOnEscape ?? true}
    .modal=${args.modal ?? true}
    ?hide-close-button=${Boolean(args.hideCloseButton)}
    ?disable-animations=${Boolean(args.disableAnimations)}
    .overlayClass=${args.overlayClass}
    .panelClass=${args.panelClass}
    .headerClass=${args.headerClass}
    .titleClass=${args.titleClass}
    .descriptionClass=${args.descriptionClass}
    .closeButtonClass=${args.closeButtonClass}
    .footerClass=${args.footerClass}
    .bodyClass=${args.bodyClass}
    @emptyTortillaDialogOpen="${args.onEmptyTortillaDialogOpen}"
    @emptyTortillaDialogClose="${args.onEmptyTortillaDialogClose}"
    .side=${args.side}
    .label=${args.label}
  >
    ${slot}
  </empty-tortilla-dialog>
`;

/** Closes the dialog a footer button sits in, through the component's own `hide()` method. */
const closeDialog = (e: Event) =>
  (e.currentTarget as HTMLElement)
    .closest<HTMLElement & { hide(): Promise<void> }>('empty-tortilla-dialog')!
    .hide();

// ── Default (unstyled) ─────────────────────────────────────────────────────

/**
 * Bare by design: a trigger button and, once open, a heading, the body and a close button, with no
 * classes and no stylesheet. Focus moves in and is trapped; Escape and the overlay close it.
 */
export const Default: Story = {
  args: {
    heading: 'Dialog title',
    closeOnOverlayClick: true,
    closeOnEscape: true,
    modal: true,
  },
  render: (args) =>
    renderDialog(
      args,
      html`
        <button slot="trigger">Open dialog</button>
        <p>This is the dialog body content.</p>
      `,
    ),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Open dialog'));
    expect(args.onEmptyTortillaDialogOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="overlay"]')).not.toHaveAttribute('hidden');
    });
  }),
};

// ── Alert Dialog ───────────────────────────────────────────────────────────

export const AlertDialog: Story = {
  args: { heading: 'Delete item?', variant: 'alertdialog' },
  render: (args) =>
    renderDialog(
      args,
      html`
        <button slot="trigger">Delete</button>
        <p>This action cannot be undone. All data will be permanently removed.</p>
        <div slot="footer" style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px;">
          <button type="button" @click=${closeDialog}>Cancel</button>
          <button type="button" @click=${closeDialog}>Delete</button>
        </div>
      `,
    ),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvasElement.querySelector<HTMLElement>('[slot="trigger"]')!;
    await userEvent.click(trigger);
    expect(args.onEmptyTortillaDialogOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(
        canvas.getByText('This action cannot be undone. All data will be permanently removed.'),
      ).toBeVisible();
    });
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(args.onEmptyTortillaDialogClose).toHaveBeenCalledOnce());
  }),
};

// ── Controlled ─────────────────────────────────────────────────────────────

export const Controlled: Story = {
  // `open` is deliberately left unbound here — this story's whole point is
  // toggling it imperatively via the buttons below, not via a static arg.
  args: { heading: 'Controlled Dialog' },
  render: (args) => {
    const openDialog = (e: Event) => {
      const dialog = (e.target as HTMLElement)
        .closest('div')!
        .parentElement!.querySelector('empty-tortilla-dialog') as any;
      if (dialog) dialog.open = true;
    };
    const closeDialog = (e: Event) => {
      const dialog = (e.target as HTMLElement)
        .closest('div')!
        .parentElement!.querySelector('empty-tortilla-dialog') as any;
      if (dialog) dialog.open = false;
    };
    return html`
      <div style="display:flex;flex-direction:column;gap:8px;align-items:flex-start;">
        <div style="display:flex;gap:8px;">
          <button @click="${openDialog}">Open via prop</button>
          <button @click="${closeDialog}">Close via prop</button>
        </div>
        ${renderDialog(args, html`<p>This dialog is controlled externally via the open prop.</p>`)}
      </div>
    `;
  },
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Open via prop'));
    await waitFor(() => {
      expect(args.onEmptyTortillaDialogOpen).toHaveBeenCalledOnce();
    });
    await userEvent.click(canvas.getByText('Close via prop'));
    await waitFor(() => {
      expect(args.onEmptyTortillaDialogClose).toHaveBeenCalledOnce();
    });
  }),
};

// ── Tailwind Styled ────────────────────────────────────────────────────────

// The styled stories' buttons: 36 px high with 12 px of inline padding, and a 1 px border on
// every kind (transparent on a filled one), so a row of them shares one height. Each footer
// action carries `slot="footer"` itself, so the footer part lays the row out with its gap.
const TW_BUTTON =
  'inline-flex h-9 cursor-pointer items-center justify-center rounded-md border px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const TW_SECONDARY = `${TW_BUTTON} border-line-strong bg-surface text-fg hover:bg-muted`;
const TW_PRIMARY = `${TW_BUTTON} border-transparent bg-accent text-on-accent hover:bg-accent-hover`;
const TW_DANGER = `${TW_BUTTON} border-transparent bg-danger text-on-danger hover:bg-danger-hover`;
/** The header's square close button, its ✕ centred. */
const TW_CLOSE =
  'grid size-8 cursor-pointer place-items-center rounded-md text-fg-subtle hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

/** The same buttons and close button for the `CSS — …` twins, scoped under the demo's root. */
const cssButtons = (root: string) => `
  .${root} .css-btn {
    appearance: none;
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 36px;
    margin: 0;
    padding: 0 12px;
    border: 1px solid transparent;
    border-radius: var(--demo-radius);
    font: inherit;
    font-size: 14px;
    font-weight: 500;
    line-height: 20px;
    cursor: pointer;
  }
  .${root} .css-btn-secondary {
    border-color: var(--demo-line-strong);
    background: var(--demo-surface);
    color: var(--demo-fg);
  }
  .${root} .css-btn-secondary:hover {
    background: var(--demo-muted);
  }
  .${root} .css-btn-primary {
    background: var(--demo-accent);
    color: var(--demo-on-accent);
  }
  .${root} .css-btn-primary:hover {
    background: var(--demo-accent-hover);
  }
  .${root} .css-btn-danger {
    background: var(--demo-danger);
    color: var(--demo-on-danger);
  }
  .${root} .css-btn-danger:hover {
    background: var(--demo-danger-hover);
  }
  .${root} [data-part='close-button'] {
    appearance: none;
    box-sizing: border-box;
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: var(--demo-radius);
    background: transparent;
    color: var(--demo-fg-subtle);
    font: inherit;
    font-size: 16px;
    line-height: 24px;
    cursor: pointer;
  }
  .${root} [data-part='close-button']:hover {
    background: var(--demo-muted);
    color: var(--demo-fg);
  }
  .${root} .css-btn:focus-visible,
  .${root} [data-part='close-button']:focus-visible {
    outline: 2px solid var(--demo-ring);
    outline-offset: 2px;
  }
`;

/** The Styled twins' one field; `id` differs so both stories can share a docs page. */
const profileField = (id: string, input: string, label: string) => html`
  <div>
    <label for=${id} class=${label}>Name</label>
    <input id=${id} type="text" autocomplete="name" value="Jane Doe" class=${input} />
  </div>
`;

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    heading: 'Edit Profile',
    overlayClass: 'fixed inset-0 z-50 flex items-center justify-center bg-overlay',
    panelClass: 'mx-4 w-full max-w-md rounded-xl border border-line bg-surface p-6 shadow-lg',
    headerClass: 'mb-4 flex items-center justify-between gap-4',
    titleClass: 'm-0 text-lg font-semibold text-fg',
    closeButtonClass: TW_CLOSE,
    footerClass: 'mt-6 flex flex-wrap justify-end gap-2',
  },
  render: (args) =>
    renderDialog(
      args,
      html`
        <button slot="trigger" type="button" class=${TW_PRIMARY}>Edit profile</button>
        ${profileField(
          'dialog-profile-name',
          'block h-9 w-full rounded-md border border-line-strong bg-surface px-3 text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
          'mb-1.5 block text-sm font-medium text-fg',
        )}
        <button slot="footer" type="button" class=${TW_SECONDARY} @click=${closeDialog}>
          Cancel
        </button>
        <button slot="footer" type="button" class=${TW_PRIMARY} @click=${closeDialog}>
          Save changes
        </button>
      `,
    ),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Edit profile'));
    expect(args.onEmptyTortillaDialogOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="overlay"]')).not.toHaveAttribute('hidden');
    });
  }),
};

// ── CSS Styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  args: {
    heading: 'Edit Profile',
    closeOnOverlayClick: true,
    closeOnEscape: true,
    modal: true,
  },

  name: 'CSS — Styled',
  parameters: { tailwind: false },

  render: (args) => html`
    <style>
      .css-dialog-demo {
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .css-dialog-demo *,
      .css-dialog-demo *::before,
      .css-dialog-demo *::after {
        box-sizing: border-box;
      }
      .css-dialog-demo [data-part='overlay'] {
        position: fixed;
        inset: 0;
        background: var(--demo-overlay);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 50;
      }
      .css-dialog-demo [data-part='overlay'][hidden] {
        display: none;
      }
      .css-dialog-demo [data-part='panel'] {
        width: 100%;
        max-width: 28rem;
        margin: 0 16px;
        padding: 24px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-lg);
      }
      .css-dialog-demo [data-part='header'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 16px;
      }
      .css-dialog-demo [data-part='title'] {
        margin: 0;
        font-size: 18px;
        font-weight: 600;
        line-height: 28px;
        color: var(--demo-fg);
      }
      .css-dialog-demo label {
        display: block;
        margin-bottom: 6px;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .css-dialog-demo input {
        display: block;
        width: 100%;
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
      }
      .css-dialog-demo input::placeholder {
        color: var(--demo-fg-subtle);
      }
      .css-dialog-demo input:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-dialog-demo [data-part='footer'] {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 24px;
      }
      ${cssButtons('css-dialog-demo')}
    </style>
    <div class="css-dialog-demo">
      ${renderDialog(
        args,
        html`
          <button slot="trigger" type="button" class="css-btn css-btn-primary">Edit profile</button>
          ${profileField('dialog-profile-name-css', '', '')}
          <button
            slot="footer"
            type="button"
            class="css-btn css-btn-secondary"
            @click=${closeDialog}
          >
            Cancel
          </button>
          <button slot="footer" type="button" class="css-btn css-btn-primary" @click=${closeDialog}>
            Save changes
          </button>
        `,
      )}
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Edit profile'));
    expect(args.onEmptyTortillaDialogOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvas.getByLabelText('Name')).toBeVisible();
    });
  }),
};

// ── Lightbox (a dialog around a carousel) ─────────────────────────────────────

/** Three 1200×800 "photos" drawn as SVG: no network, a real natural size. */
const lightboxPhoto = (i: number) => {
  // demo-theme-raw-start: the photos' own colours — image content, identical in both themes
  const palette = [
    ['#0f766e', '#99f6e4', 'Tide pools'],
    ['#7c2d12', '#fdba74', 'Canyon at dusk'],
    ['#1e3a8a', '#bfdbfe', 'North ridge'],
  ][i]!;
  return {
    caption: palette[2],
    src:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">
          <rect width="1200" height="800" fill="${palette[0]}"/>
          <circle cx="${300 + i * 300}" cy="300" r="160" fill="${palette[1]}" opacity=".9"/>
          <path d="M0 560 Q 300 480 600 560 T 1200 560 V 800 H 0 Z" fill="#000" opacity=".25"/>
        </svg>`,
      ),
  };
  // demo-theme-raw-end
};
const LIGHTBOX_PHOTOS = [0, 1, 2].map(lightboxPhoto);

/**
 * A thumbnail strip is the trigger; the clicked thumbnail's index is handed to the carousel
 * inside the dialog once it is open. The dialog has no heading: `label` names it, and the
 * carousel's own controls do the rest.
 */
const openLightboxAt = (e: Event) => {
  const thumb = (e.target as HTMLElement).closest<HTMLElement>('[data-index]');
  if (!thumb) return;
  const index = Number(thumb.dataset.index);
  const root = (e.currentTarget as HTMLElement).closest('empty-tortilla-dialog')!;
  requestAnimationFrame(() => {
    (root.querySelector('empty-tortilla-carousel') as any)?.goToSlide(index);
  });
};

type CarouselHost = HTMLElement & {
  previous: () => Promise<void>;
  next: () => Promise<void>;
  goToSlide: (i: number) => Promise<void>;
};

/**
 * Keyboard, all in the story: once open, focus lands on the carousel viewport (the trap yields
 * to focus already inside the panel), so the carousel's own arrows, Home and End work at once;
 * the same keys pressed anywhere else in the dialog — on the close button, say — are forwarded
 * to the carousel, so the gallery never needs a click to become navigable.
 */
const focusLightboxCarousel = (e: Event) => {
  const root = e.currentTarget as HTMLElement;
  requestAnimationFrame(() => {
    root.querySelector<HTMLElement>('[data-part="viewport"]')?.focus();
  });
};
const forwardLightboxKeys = (e: KeyboardEvent) => {
  const root = e.currentTarget as HTMLElement;
  if (root.querySelector('[data-part="overlay"]')?.hasAttribute('hidden')) return;
  const target = e.target as HTMLElement;
  // The carousel viewport and its indicators already handle these keys themselves.
  if (target.closest('[data-part="viewport"], [data-part="indicators"], .lb-thumbs')) return;
  const carousel = root.querySelector('empty-tortilla-carousel') as CarouselHost | null;
  if (!carousel) return;
  const count = carousel.querySelectorAll('empty-tortilla-carousel-slide').length;
  const actions: Record<string, () => Promise<void>> = {
    ArrowLeft: () => carousel.previous(),
    ArrowRight: () => carousel.next(),
    Home: () => carousel.goToSlide(0),
    End: () => carousel.goToSlide(count - 1),
  };
  const action = actions[e.key];
  if (!action) return;
  e.preventDefault();
  void action();
};

/** The thumbnail strip roves: arrows move between thumbnails, Home/End to the ends, wrapping. */
const roveThumbs = (e: KeyboardEvent) => {
  const strip = e.currentTarget as HTMLElement;
  const thumbs = Array.from(strip.querySelectorAll<HTMLButtonElement>('[data-index]'));
  const i = thumbs.indexOf(e.target as HTMLButtonElement);
  if (i < 0) return;
  const last = thumbs.length - 1;
  const to: Record<string, number> = {
    ArrowRight: i === last ? 0 : i + 1,
    ArrowLeft: i === 0 ? last : i - 1,
    Home: 0,
    End: last,
  };
  const next = to[e.key];
  if (next === undefined) return;
  e.preventDefault();
  thumbs[next].focus();
};

const lightboxPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const slides = canvasElement.querySelectorAll<HTMLElement>('empty-tortilla-carousel-slide');
  const visible = (i: number) =>
    waitFor(() => expect(slides[i].getAttribute('aria-hidden')).toBe('false'));
  // The thumbnail strip roves.
  const first = canvas.getByRole('button', { name: 'Open Tide pools' });
  first.focus();
  await userEvent.keyboard('{ArrowRight}');
  expect(canvas.getByRole('button', { name: 'Open Canyon at dusk' })).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="overlay"]')).not.toHaveAttribute('hidden'),
  );
  await visible(1);
  expect(canvasElement.querySelector('[data-part="panel"]')).toHaveAttribute(
    'aria-label',
    'Image gallery',
  );
  // Focus went to the carousel viewport: its own keys drive the slides.
  await waitFor(() => expect(canvasElement.querySelector('[data-part="viewport"]')).toHaveFocus());
  await userEvent.keyboard('{ArrowRight}');
  await visible(2);
  await userEvent.keyboard('{Home}');
  await visible(0);
  // From the close button the keys are forwarded.
  (canvasElement.querySelector('[data-part="close-button"]') as HTMLElement).focus();
  await userEvent.keyboard('{End}');
  await visible(2);
  await userEvent.keyboard('{Escape}');
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="overlay"]')).toHaveAttribute('hidden'),
  );
};

const lightboxSlides = (imgClass: string, capClass: string) => html`
  ${LIGHTBOX_PHOTOS.map(
    (p) => html`
      <empty-tortilla-carousel-slide>
        <figure class="lb-figure">
          <img src=${p.src} alt=${p.caption} class=${imgClass} draggable="false" />
          <figcaption class=${capClass}>${p.caption}</figcaption>
        </figure>
      </empty-tortilla-carousel-slide>
    `,
  )}
`;

/**
 * Chevron icons in the carousel's arrow buttons, in place of its default ‹ and › glyphs: a block
 * icon centres exactly in the round button, where a text glyph sits on its baseline, low. They
 * mirror in a right-to-left page, as the glyphs do.
 */
const lightboxArrows = (iconClass: string) => html`
  <empty-tortilla-icon
    slot="previous-button"
    icon="lucide:chevron-left"
    size="20"
    outer-class=${iconClass}
  ></empty-tortilla-icon>
  <empty-tortilla-icon
    slot="next-button"
    icon="lucide:chevron-right"
    size="20"
    outer-class=${iconClass}
  ></empty-tortilla-icon>
`;

const lightboxThumbs = (btnClass: string, imgClass: string) => html`
  <div slot="trigger" class="lb-thumbs" @click=${openLightboxAt} @keydown=${roveThumbs}>
    ${LIGHTBOX_PHOTOS.map(
      (p, i) => html`
        <button type="button" data-index=${i} class=${btnClass} aria-label=${'Open ' + p.caption}>
          <img src=${p.src} alt="" class=${imgClass} draggable="false" />
        </button>
      `,
    )}
  </div>
`;

export const TailwindLightbox: Story = {
  name: 'Tailwind — Lightbox',
  parameters: { tailwind: true },
  args: {
    heading: '',
    label: 'Image gallery',
    closeLabel: 'Close gallery',
    closeOnOverlayClick: true,
    closeOnEscape: true,
    modal: true,
    overlayClass:
      'fixed inset-0 z-50 grid place-items-center bg-overlay p-4 backdrop-blur-sm data-[no-animation]:transition-none',
    panelClass: 'relative w-[min(92vw,960px)] outline-hidden',
    headerClass: 'absolute -top-12 end-0 z-10',
    closeButtonClass:
      'grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-line bg-surface text-fg shadow-md hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    footerClass: 'hidden',
  },
  render: (args) => html`
    <style>
      /* The carousel shows one slide: the inactive ones are hidden by their aria state. */
      .lb-tw empty-tortilla-carousel-slide[aria-hidden='true'] {
        display: none;
      }
      .lb-tw .lb-thumbs {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
    </style>
    <div
      class="lb-tw"
      @emptyTortillaDialogOpen=${focusLightboxCarousel}
      @keydown=${forwardLightboxKeys}
    >
      ${renderDialog(
        args,
        html`
          ${lightboxThumbs(
            'h-20 w-28 cursor-pointer overflow-hidden rounded-lg border border-line bg-subtle p-0 hover:border-line-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
            'block h-full w-full object-cover',
          )}
          <empty-tortilla-carousel
            aria-label="Gallery"
            outer-class="relative"
            viewport-class="overflow-hidden rounded-xl border border-line bg-surface shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            previous-button-class="absolute start-3 top-[calc(50%-1.5rem)] grid h-10 w-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-line bg-surface text-fg shadow-md hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
            next-button-class="absolute end-3 top-[calc(50%-1.5rem)] grid h-10 w-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-line bg-surface text-fg shadow-md hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
            indicators-class="mx-auto mt-3 flex w-fit justify-center rounded-full border border-line bg-surface px-1 shadow-md [&_[data-part=indicator]]:grid [&_[data-part=indicator]]:h-6 [&_[data-part=indicator]]:w-6 [&_[data-part=indicator]]:cursor-pointer [&_[data-part=indicator]]:place-items-center [&_[data-part=indicator]]:rounded-full [&_[data-part=indicator]]:border-0 [&_[data-part=indicator]]:bg-transparent [&_[data-part=indicator]]:p-0 [&_[data-part=indicator]]:before:block [&_[data-part=indicator]]:before:h-2 [&_[data-part=indicator]]:before:w-2 [&_[data-part=indicator]]:before:rounded-full [&_[data-part=indicator]]:before:bg-line-strong [&_[data-part=indicator]]:before:content-[''] [&_[data-part=indicator][data-state=active]]:before:w-4 [&_[data-part=indicator][data-state=active]]:before:bg-accent [&_[data-part=indicator]]:focus-visible:outline-2 [&_[data-part=indicator]]:focus-visible:-outline-offset-2 [&_[data-part=indicator]]:focus-visible:outline-ring"
          >
            ${lightboxSlides(
              'block max-h-[70vh] w-full bg-subtle object-contain',
              'px-3 py-2 text-center text-sm text-fg-muted',
            )}
            ${lightboxArrows('block rtl:-scale-x-100')}
          </empty-tortilla-carousel>
        `,
      )}
    </div>
  `,
  play: inTestRunner(lightboxPlay),
};

export const CSSLightbox: Story = {
  name: 'CSS — Lightbox',
  parameters: { tailwind: false },
  args: {
    heading: '',
    label: 'Image gallery',
    closeLabel: 'Close gallery',
    closeOnOverlayClick: true,
    closeOnEscape: true,
    modal: true,
  },
  render: (args) => html`
    <style>
      .lb-css {
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .lb-css *,
      .lb-css *::before,
      .lb-css *::after {
        box-sizing: border-box;
      }
      .lb-css .lb-thumbs {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .lb-css .lb-thumbs button {
        width: 112px;
        height: 80px;
        margin: 0;
        padding: 0;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
        cursor: pointer;
      }
      .lb-css .lb-thumbs button:hover {
        border-color: var(--demo-line-strong);
      }
      .lb-css .lb-thumbs img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .lb-css [data-part='overlay'] {
        position: fixed;
        inset: 0;
        z-index: 50;
        display: grid;
        place-items: center;
        padding: 16px;
        background: var(--demo-overlay);
        backdrop-filter: blur(8px);
      }
      .lb-css [data-part='overlay'][hidden] {
        display: none;
      }
      .lb-css [data-part='panel'] {
        position: relative;
        width: min(92vw, 960px);
        outline: 2px solid transparent;
      }
      .lb-css [data-part='header'] {
        position: absolute;
        top: -48px;
        inset-inline-end: 0;
        z-index: 10;
      }
      .lb-css [data-part='close-button'],
      .lb-css [data-part='previous-button'],
      .lb-css [data-part='next-button'] {
        display: grid;
        place-items: center;
        width: 40px;
        height: 40px;
        margin: 0;
        padding: 0;
        border: 1px solid var(--demo-line);
        border-radius: 9999px;
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow);
        font: inherit;
        font-size: 16px;
        cursor: pointer;
      }
      .lb-css [data-part='close-button']:hover,
      .lb-css [data-part='previous-button']:hover,
      .lb-css [data-part='next-button']:hover {
        background: var(--demo-muted);
      }
      .lb-css [data-part='previous-button']:disabled,
      .lb-css [data-part='next-button']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .lb-css button:focus-visible,
      .lb-css [data-part='viewport']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .lb-css [data-part='footer'] {
        display: none;
      }
      .lb-css empty-tortilla-carousel [data-empty-tortilla-component-name='carousel'] {
        position: relative;
      }
      .lb-css [data-part='viewport'] {
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-lg);
      }
      .lb-css empty-tortilla-carousel-slide[aria-hidden='true'] {
        display: none;
      }
      .lb-css .lb-figure {
        margin: 0;
      }
      .lb-css .lb-figure img {
        display: block;
        width: 100%;
        max-height: 70vh;
        object-fit: contain;
        background: var(--demo-subtle);
      }
      .lb-css .lb-figure figcaption {
        padding: 8px 12px;
        text-align: center;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .lb-css [data-part='previous-button'],
      .lb-css [data-part='next-button'] {
        position: absolute;
        top: calc(50% - 1.5rem);
        transform: translateY(-50%);
      }
      .lb-css [data-part='previous-button'] [data-empty-tortilla-component-name='icon'],
      .lb-css [data-part='next-button'] [data-empty-tortilla-component-name='icon'] {
        display: block;
      }
      .lb-css [data-part='previous-button'] [data-empty-tortilla-component-name='icon']:dir(rtl),
      .lb-css [data-part='next-button'] [data-empty-tortilla-component-name='icon']:dir(rtl) {
        transform: scaleX(-1);
      }
      .lb-css [data-part='previous-button'] {
        inset-inline-start: 12px;
      }
      .lb-css [data-part='next-button'] {
        inset-inline-end: 12px;
      }
      .lb-css [data-part='indicators'] {
        display: flex;
        justify-content: center;
        width: fit-content;
        margin: 12px auto 0;
        padding: 0 4px;
        border: 1px solid var(--demo-line);
        border-radius: 9999px;
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      /* A 24 px hit area around an 8 px dot; the current one is wider, not only coloured. */
      .lb-css [data-part='indicator'] {
        display: grid;
        place-items: center;
        width: 24px;
        height: 24px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 9999px;
        background: transparent;
        cursor: pointer;
      }
      .lb-css [data-part='indicator']::before {
        content: '';
        display: block;
        width: 8px;
        height: 8px;
        border-radius: 9999px;
        background: var(--demo-line-strong);
      }
      .lb-css [data-part='indicator'][data-state='active']::before {
        width: 16px;
        background: var(--demo-accent);
      }
      .lb-css [data-part='indicator']:focus-visible {
        outline-offset: -2px;
      }
    </style>
    <div
      class="lb-css"
      @emptyTortillaDialogOpen=${focusLightboxCarousel}
      @keydown=${forwardLightboxKeys}
    >
      ${renderDialog(
        args,
        html`
          ${lightboxThumbs('', '')}
          <empty-tortilla-carousel aria-label="Gallery"
            >${lightboxSlides('', '')} ${lightboxArrows('')}</empty-tortilla-carousel
          >
        `,
      )}
    </div>
  `,
  play: inTestRunner(lightboxPlay),
};

// ── Display / theme settings (DSFR) ────────────────────────────────────────
//
// DSFR's "Paramètres d'affichage": a dialog holding one radio group — light, dark or the
// system's — that applies the choice at once to the page behind it. Composed from dialog and
// radio-group; the page preview stands in for the site. The preview is drawn from the demo
// theme, so a choice only has to set its colour scheme: Light and Dark pin it, System leaves it
// to the page's own scheme (the operating system, or the Storybook toolbar's Theme switch).
// Each option is a tile, and the tile draws the focus ring: the native radio inside it draws
// none of its own (its outline is a square around a circle, whatever radius it is given).

const THEMES = [
  { value: 'light', label: 'Light', hint: 'Dark text on a light background' },
  { value: 'dark', label: 'Dark', hint: 'Light text on a dark background' },
  { value: 'system', label: 'System', hint: 'Follows your device setting' },
];

/** Applies the chosen theme to the demo page; "system" follows the page's own colour scheme. */
const applyTheme = (e: CustomEvent<string>) => {
  const root = (e.currentTarget as HTMLElement).closest<HTMLElement>('[data-theme-demo]')!;
  const choice = e.detail;
  root.dataset.theme = THEMES.some((t) => t.value === choice) ? choice : 'system';
  root.querySelector('[data-theme-current]')!.textContent =
    THEMES.find((t) => t.value === choice)?.label ?? '';
};

/** Choosing Dark in the dialog turns the page behind it dark at once; Close keeps it. */
const themePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const root = canvasElement.querySelector<HTMLElement>('[data-theme-demo]')!;
  await userEvent.click(canvas.getByRole('button', { name: 'Display settings' }));
  await waitFor(() => expect(canvas.getByRole('radio', { name: /^Dark/ })).toBeVisible());
  await userEvent.click(canvas.getByRole('radio', { name: /^Dark/ }));
  await waitFor(() => expect(root).toHaveAttribute('data-theme', 'dark'));
  await userEvent.click(canvas.getByRole('button', { name: 'Close' }));
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="overlay"]')).toHaveAttribute('hidden'),
  );
  expect(root).toHaveAttribute('data-theme', 'dark');
};

export const TailwindThemeSettings: Story = {
  name: 'Tailwind — Display settings',
  parameters: { tailwind: true },
  args: {
    heading: 'Display settings',
    description: 'Choose how this site looks to you.',
    overlayClass: 'fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4',
    panelClass: 'w-full max-w-sm rounded-xl border border-line bg-surface p-6 text-fg shadow-lg',
    headerClass: 'mb-1 flex items-center justify-between gap-4',
    titleClass: 'm-0 text-lg font-semibold text-fg',
    descriptionClass: 'm-0 mb-4 text-sm text-fg-muted',
    closeButtonClass: TW_CLOSE,
    footerClass: 'mt-6 flex justify-end',
  },
  render: (args) => html`
    <div
      data-theme-demo
      data-theme="system"
      class="max-w-md rounded-xl border border-line bg-surface p-6 font-sans text-fg data-[theme=dark]:[color-scheme:dark] data-[theme=light]:[color-scheme:light]"
    >
      <p class="m-0 text-sm font-semibold">Ministry of Examples</p>
      <p class="m-0 mt-2 text-sm text-fg-muted">Theme: <span data-theme-current>System</span></p>
      <div class="mt-4">
        ${renderDialog(
          args,
          html`
            <button slot="trigger" type="button" class=${TW_SECONDARY}>Display settings</button>
            <empty-tortilla-radio-group
              label="Theme"
              value="system"
              legend-class="sr-only"
              items-class="flex flex-col gap-2"
              @emptyTortillaRadioGroupChange=${applyTheme}
            >
              ${THEMES.map(
                (t) => html`
                  <empty-tortilla-radio
                    value=${t.value}
                    label=${`${t.label} — ${t.hint}`}
                    outer-class="flex rounded-lg border border-line has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
                    field-class="flex w-full cursor-pointer items-center gap-3 px-3 py-3"
                    input-class="m-0 h-4 w-4 shrink-0 accent-accent focus-visible:outline-none"
                    label-class="text-sm text-fg"
                  ></empty-tortilla-radio>
                `,
              )}
            </empty-tortilla-radio-group>
            <button slot="footer" type="button" class=${TW_PRIMARY} @click=${closeDialog}>
              Close
            </button>
          `,
        )}
      </div>
    </div>
  `,
  play: inTestRunner(themePlay),
};

export const CSSThemeSettings: Story = {
  name: 'CSS — Display settings',
  parameters: { tailwind: false },
  args: {
    heading: 'Display settings',
    description: 'Choose how this site looks to you.',
  },
  render: (args) => html`
    <style>
      .ts-demo {
        box-sizing: border-box;
        max-width: 28rem;
        padding: 24px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .ts-demo *,
      .ts-demo *::before,
      .ts-demo *::after {
        box-sizing: border-box;
      }
      .ts-demo[data-theme='light'] {
        color-scheme: light;
      }
      .ts-demo[data-theme='dark'] {
        color-scheme: dark;
      }
      .ts-demo > p {
        margin: 0;
        font-size: 14px;
        line-height: 20px;
      }
      .ts-demo .ts-site {
        font-weight: 600;
      }
      .ts-demo .ts-now {
        margin-top: 8px;
        color: var(--demo-fg-muted);
      }
      .ts-demo .ts-trigger-row {
        margin-top: 16px;
      }
      ${cssButtons('ts-demo')} .ts-demo [data-part='overlay'] {
        position: fixed;
        inset: 0;
        z-index: 50;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        background: var(--demo-overlay);
      }
      .ts-demo [data-part='overlay'][hidden] {
        display: none;
      }
      .ts-demo [data-part='panel'] {
        width: 100%;
        max-width: 24rem;
        padding: 24px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow-lg);
      }
      .ts-demo [data-part='header'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 4px;
      }
      .ts-demo [data-part='title'] {
        margin: 0;
        font-size: 18px;
        font-weight: 600;
        line-height: 28px;
        color: var(--demo-fg);
      }
      .ts-demo [data-part='description'] {
        margin: 0 0 16px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .ts-demo [data-part='items'] {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .ts-demo legend {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip: rect(0 0 0 0);
        white-space: nowrap;
      }
      .ts-demo fieldset {
        margin: 0;
        padding: 0;
        border: 0;
        min-inline-size: 0;
      }
      .ts-demo empty-tortilla-radio [data-part='field'] {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .ts-demo empty-tortilla-radio [data-part='field']:has(:checked) {
        border-color: var(--demo-accent);
        background: var(--demo-accent-soft);
      }
      .ts-demo empty-tortilla-radio [data-part='input'] {
        flex-shrink: 0;
        width: 16px;
        height: 16px;
        margin: 0;
        accent-color: var(--demo-accent);
      }
      .ts-demo [data-part='footer'] {
        display: flex;
        justify-content: flex-end;
        margin-top: 24px;
      }
      /* The option's tile draws the focus ring, so the radio inside it draws none of its own:
         a native radio's outline is a square around a circle. */
      .ts-demo empty-tortilla-radio [data-part='field']:has(:focus-visible) {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .ts-demo [data-part='input']:focus-visible {
        outline: none;
      }
    </style>
    <div class="ts-demo" data-theme-demo data-theme="system">
      <p class="ts-site">Ministry of Examples</p>
      <p class="ts-now">Theme: <span data-theme-current>System</span></p>
      <div class="ts-trigger-row">
        ${renderDialog(
          args,
          html`
            <button slot="trigger" type="button" class="css-btn css-btn-secondary">
              Display settings
            </button>
            <empty-tortilla-radio-group
              label="Theme"
              value="system"
              @emptyTortillaRadioGroupChange=${applyTheme}
            >
              ${THEMES.map(
                (t) => html`
                  <empty-tortilla-radio
                    value=${t.value}
                    label=${`${t.label} — ${t.hint}`}
                  ></empty-tortilla-radio>
                `,
              )}
            </empty-tortilla-radio-group>
            <button
              slot="footer"
              type="button"
              class="css-btn css-btn-primary"
              @click=${closeDialog}
            >
              Close
            </button>
          `,
        )}
      </div>
    </div>
  `,
  play: inTestRunner(themePlay),
};

// ── Alert dialog (variant="alertdialog") ───────────────────────────────────
//
// A decision, not a form: `role="alertdialog"`, no close button and a backdrop that does not
// dismiss, so the only ways out are the two actions (and Escape, which cancels). Focus lands on
// Cancel, the first Tab stop, so a reflexive Enter never deletes.

const alertPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: 'Delete project…' }));
  const prompt = await waitFor(() => canvas.getByRole('alertdialog'));
  expect(prompt).toHaveAccessibleName('Delete project?');
  expect(canvasElement.querySelector('[data-part="close-button"]')).toBeNull();
  await waitFor(() => expect(canvas.getByRole('button', { name: 'Cancel' })).toHaveFocus());
  await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="overlay"]')).toHaveAttribute('hidden'),
  );
};

const alertBody = (trigger: string, cancel: string, confirm: string) => html`
  <button slot="trigger" type="button" aria-haspopup="dialog" class=${trigger}>
    Delete project…
  </button>
  <button slot="footer" type="button" class=${cancel} @click=${closeDialog}>Cancel</button>
  <button slot="footer" type="button" class=${confirm} @click=${closeDialog}>Delete project</button>
`;

const ALERT_ARGS = {
  variant: 'alertdialog',
  heading: 'Delete project?',
  description:
    'The project “Atlas”, its files and its history will be permanently deleted. This cannot be undone.',
  hideCloseButton: true,
  closeOnOverlayClick: false,
  closeOnEscape: true,
  modal: true,
};

export const TailwindAlertDialog: Story = {
  name: 'Tailwind — Alert dialog',
  parameters: { tailwind: true },
  args: {
    ...ALERT_ARGS,
    overlayClass: 'fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4',
    panelClass: 'w-full max-w-sm rounded-xl border border-line bg-surface p-6 shadow-lg',
    headerClass: 'mb-2',
    titleClass: 'm-0 text-lg font-semibold text-fg',
    descriptionClass: 'm-0 text-sm text-fg-muted',
    footerClass: 'mt-6 flex flex-wrap justify-end gap-2',
  },
  render: (args) =>
    renderDialog(
      args,
      alertBody(
        `${TW_BUTTON} border-line-strong bg-surface text-danger-fg hover:bg-muted`,
        TW_SECONDARY,
        TW_DANGER,
      ),
    ),
  play: inTestRunner(alertPlay),
};

export const CSSAlertDialog: Story = {
  name: 'CSS — Alert dialog',
  parameters: { tailwind: false },
  args: { ...ALERT_ARGS },
  render: (args) => html`
    <style>
      .ad-css {
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .ad-css *,
      .ad-css *::before,
      .ad-css *::after {
        box-sizing: border-box;
      }
      .ad-css [data-part='overlay'] {
        position: fixed;
        inset: 0;
        z-index: 50;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        background: var(--demo-overlay);
      }
      .ad-css [data-part='overlay'][hidden] {
        display: none;
      }
      .ad-css [data-part='panel'] {
        width: 100%;
        max-width: 24rem;
        padding: 24px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-lg);
      }
      .ad-css [data-part='header'] {
        margin-bottom: 8px;
      }
      .ad-css [data-part='title'] {
        margin: 0;
        font-size: 18px;
        font-weight: 600;
        line-height: 28px;
        color: var(--demo-fg);
      }
      .ad-css [data-part='description'] {
        margin: 0;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .ad-css [data-part='footer'] {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 24px;
      }
      ${cssButtons('ad-css')} .ad-css .css-btn[slot='trigger'] {
        color: var(--demo-danger-fg);
      }
    </style>
    <div class="ad-css">
      ${renderDialog(
        args,
        alertBody(
          'css-btn css-btn-secondary',
          'css-btn css-btn-secondary',
          'css-btn css-btn-danger',
        ),
      )}
    </div>
  `,
  play: inTestRunner(alertPlay),
};

// ── Non-modal, opened from the page (modal={false}, no trigger slot) ───────
//
// The APG's non-modal dialog: no backdrop, no focus trap, no scroll lock — the reader keeps
// typing in the page while the help stays open beside it. Nothing is slotted as `trigger`: a
// button elsewhere on the page calls `show()`, and focus goes back to it on close.

const showHelp = (e: Event) =>
  (e.currentTarget as HTMLElement)
    .closest('[data-help-demo]')!
    .querySelector<HTMLElement & { show(): Promise<void> }>('empty-tortilla-dialog')!
    .show();

const HELP_ROWS = [
  ['**bold**', 'Bold'],
  ['_italic_', 'Italic'],
  ['# Title', 'Heading'],
  ['- item', 'List item'],
  ['[text](url)', 'Link'],
];

const helpPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const opener = canvas.getByRole('button', { name: 'Formatting help' });
  await userEvent.click(opener);
  const panel = await waitFor(() => canvas.getByRole('dialog', { name: 'Formatting help' }));
  expect(panel).not.toHaveAttribute('aria-modal');
  // The page stays usable behind it.
  await userEvent.click(canvas.getByRole('textbox', { name: 'Release notes' }));
  await userEvent.keyboard('Fixed');
  expect(canvas.getByRole('textbox', { name: 'Release notes' })).toHaveValue('Fixed');
  expect(panel).toBeVisible();
};

const helpPage = (
  args: Record<string, any>,
  c: { page: string; label: string; field: string; opener: string; table: string; code: string },
) => html`
  <div data-help-demo class=${c.page}>
    <label for="dialog-help-notes" class=${c.label}>Release notes</label>
    <textarea
      id="dialog-help-notes"
      rows="4"
      class=${c.field}
      placeholder="What changed?"
    ></textarea>
    <button type="button" aria-haspopup="dialog" class=${c.opener} @click=${showHelp}>
      Formatting help
    </button>
    ${renderDialog(
      args,
      html`
        <table class=${c.table}>
          <tbody>
            ${HELP_ROWS.map(
              ([code, label]) => html`
                <tr>
                  <td><code class=${c.code}>${code}</code></td>
                  <td>${label}</td>
                </tr>
              `,
            )}
          </tbody>
        </table>
      `,
    )}
  </div>
`;

const HELP_ARGS = {
  heading: 'Formatting help',
  closeLabel: 'Close help',
  modal: false,
  closeOnEscape: true,
  closeOnOverlayClick: true,
};

export const TailwindNonModal: Story = {
  name: 'Tailwind — Non-modal',
  parameters: { tailwind: true },
  args: {
    ...HELP_ARGS,
    overlayClass:
      'fixed inset-0 z-50 flex items-end justify-end bg-overlay p-4 data-[modal=false]:bg-transparent',
    panelClass: 'w-full max-w-xs rounded-xl border border-line bg-surface p-4 shadow-lg',
    headerClass: 'mb-3 flex items-center justify-between gap-4',
    titleClass: 'm-0 text-base font-semibold text-fg',
    closeButtonClass: TW_CLOSE,
    footerClass: 'hidden',
  },
  render: (args) =>
    helpPage(args, {
      page: 'flex max-w-md flex-col items-start rounded-xl border border-line bg-surface p-6 font-sans',
      label: 'mb-1.5 text-sm font-medium text-fg',
      field:
        'block w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      opener: `mt-3 ${TW_SECONDARY}`,
      table:
        'w-full border-collapse text-sm text-fg-muted [&_td]:border-t [&_td]:border-line [&_td]:py-2 [&_td:last-child]:text-end [&_tr:first-child_td]:border-t-0',
      code: 'rounded-sm border border-line-strong bg-subtle px-1.5 py-0.5 font-mono text-xs text-fg',
    }),
  play: inTestRunner(helpPlay),
};

export const CSSNonModal: Story = {
  name: 'CSS — Non-modal',
  parameters: { tailwind: false },
  args: { ...HELP_ARGS },
  render: (args) => html`
    <style>
      .nm-css {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        box-sizing: border-box;
        max-width: 28rem;
        padding: 24px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .nm-css *,
      .nm-css *::before,
      .nm-css *::after {
        box-sizing: border-box;
      }
      .nm-css label {
        margin-bottom: 6px;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .nm-css textarea {
        display: block;
        width: 100%;
        margin: 0;
        padding: 8px 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
      }
      .nm-css textarea::placeholder {
        color: var(--demo-fg-subtle);
      }
      ${cssButtons('nm-css')} .nm-css .nm-opener {
        margin-top: 12px;
      }
      .nm-css textarea:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .nm-css [data-part='overlay'] {
        position: fixed;
        inset: 0;
        z-index: 50;
        display: flex;
        align-items: flex-end;
        justify-content: flex-end;
        padding: 16px;
        background: var(--demo-overlay);
      }
      .nm-css [data-part='overlay'][data-modal='false'] {
        background: transparent;
      }
      .nm-css [data-part='overlay'][hidden] {
        display: none;
      }
      .nm-css [data-part='panel'] {
        width: 100%;
        max-width: 20rem;
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-lg);
      }
      .nm-css [data-part='header'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 12px;
      }
      .nm-css [data-part='title'] {
        margin: 0;
        font-size: 16px;
        font-weight: 600;
        line-height: 24px;
        color: var(--demo-fg);
      }
      .nm-css [data-part='footer'] {
        display: none;
      }
      .nm-css table {
        width: 100%;
        border-collapse: collapse;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .nm-css td {
        padding: 8px 0;
        border-top: 1px solid var(--demo-line);
      }
      .nm-css tr:first-child td {
        border-top: 0;
      }
      .nm-css td:last-child {
        text-align: end;
      }
      .nm-css code {
        padding: 2px 6px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-sm);
        background: var(--demo-subtle);
        color: var(--demo-fg);
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 12px;
        line-height: 16px;
      }
    </style>
    ${helpPage(args, {
      page: 'nm-css',
      label: '',
      field: '',
      opener: 'css-btn css-btn-secondary nm-opener',
      table: '',
      code: '',
    })}
  `,
  play: inTestRunner(helpPlay),
};

// ── Side drawer (side="right" | "left" | "top" | "bottom") ─────────────────
//
// `side` turns the centred modal into a drawer anchored to an edge (`empty-tortilla-sheet` is
// this preset). The panel carries `data-side`, and the stylesheet places it: full height on
// the left and right with the free corners rounded, full width on the top and bottom. The
// Side control switches between all four.

const resetFilters = (e: Event) =>
  (e.currentTarget as HTMLElement)
    .closest('[data-part="panel"]')!
    .querySelectorAll<HTMLInputElement>('input[type="checkbox"]')
    .forEach((box) => (box.checked = false));

const FILTER_GROUPS = [
  { legend: 'Status', options: ['Open', 'In review', 'Closed'], checked: ['Open'] },
  { legend: 'Owner', options: ['Assigned to me', 'Unassigned'], checked: [] as string[] },
];

const drawerPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: 'Filters' }));
  const panel = await waitFor(() => canvas.getByRole('dialog', { name: 'Filters' }));
  expect(panel).toHaveAttribute('data-side', 'right');
  await userEvent.click(canvas.getByRole('button', { name: 'Reset' }));
  expect(canvas.getByRole('checkbox', { name: 'Open' })).not.toBeChecked();
  await userEvent.click(canvas.getByRole('button', { name: 'Show results' }));
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="overlay"]')).toHaveAttribute('hidden'),
  );
};

const drawerBody = (c: {
  trigger: string;
  fieldset: string;
  legend: string;
  option: string;
  box: string;
  secondary: string;
  primary: string;
}) => html`
  <button slot="trigger" type="button" aria-haspopup="dialog" class=${c.trigger}>Filters</button>
  ${FILTER_GROUPS.map(
    (g) => html`
      <fieldset class=${c.fieldset}>
        <legend class=${c.legend}>${g.legend}</legend>
        ${g.options.map(
          (o) => html`
            <label class=${c.option}>
              <input type="checkbox" class=${c.box} ?checked=${g.checked.includes(o)} />
              ${o}
            </label>
          `,
        )}
      </fieldset>
    `,
  )}
  <button slot="footer" type="button" class=${c.secondary} @click=${resetFilters}>Reset</button>
  <button slot="footer" type="button" class=${c.primary} @click=${closeDialog}>Show results</button>
`;

const DRAWER_ARGS = {
  side: 'right',
  heading: 'Filters',
  description: 'Narrow the list of issues.',
  closeLabel: 'Close filters',
  closeOnOverlayClick: true,
  closeOnEscape: true,
  modal: true,
};

export const TailwindSideDrawer: Story = {
  name: 'Tailwind — Side drawer',
  parameters: { tailwind: true },
  args: {
    ...DRAWER_ARGS,
    overlayClass: 'fixed inset-0 z-50 bg-overlay',
    panelClass:
      'fixed overflow-y-auto border-line bg-surface p-6 shadow-lg data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:w-80 data-[side=right]:max-w-[calc(100%-3rem)] data-[side=right]:rounded-l-xl data-[side=right]:border-l data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:w-80 data-[side=left]:max-w-[calc(100%-3rem)] data-[side=left]:rounded-r-xl data-[side=left]:border-r data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:max-h-[85vh] data-[side=top]:rounded-b-xl data-[side=top]:border-b data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:max-h-[85vh] data-[side=bottom]:rounded-t-xl data-[side=bottom]:border-t data-[side=bottom]:shadow-up',
    headerClass: 'mb-1 flex items-center justify-between gap-4',
    titleClass: 'm-0 text-lg font-semibold text-fg',
    descriptionClass: 'm-0 mb-4 text-sm text-fg-muted',
    closeButtonClass: TW_CLOSE,
    footerClass: 'mt-6 flex flex-wrap justify-end gap-2 border-t border-line pt-4',
  },
  render: (args) =>
    renderDialog(
      args,
      drawerBody({
        trigger: TW_SECONDARY,
        fieldset: 'm-0 mb-4 border-0 p-0',
        legend: 'mb-1 p-0 text-xs font-medium text-fg-subtle',
        option: 'flex cursor-pointer items-center gap-3 py-1.5 text-sm text-fg',
        box: 'm-0 h-4 w-4 shrink-0 accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        secondary: TW_SECONDARY,
        primary: TW_PRIMARY,
      }),
    ),
  play: inTestRunner(drawerPlay),
};

export const CSSSideDrawer: Story = {
  name: 'CSS — Side drawer',
  parameters: { tailwind: false },
  args: { ...DRAWER_ARGS },
  render: (args) => html`
    <style>
      .sd-css {
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .sd-css *,
      .sd-css *::before,
      .sd-css *::after {
        box-sizing: border-box;
      }
      .sd-css [data-part='overlay'] {
        position: fixed;
        inset: 0;
        z-index: 50;
        background: var(--demo-overlay);
      }
      .sd-css [data-part='overlay'][hidden] {
        display: none;
      }
      .sd-css [data-part='panel'] {
        position: fixed;
        overflow-y: auto;
        padding: 24px;
        border: 0 solid var(--demo-line);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-lg);
      }
      .sd-css [data-part='panel'][data-side='right'],
      .sd-css [data-part='panel'][data-side='left'] {
        top: 0;
        bottom: 0;
        width: 20rem;
        max-width: calc(100% - 3rem);
      }
      .sd-css [data-part='panel'][data-side='right'] {
        right: 0;
        border-left-width: 1px;
        border-radius: var(--demo-radius-xl) 0 0 var(--demo-radius-xl);
      }
      .sd-css [data-part='panel'][data-side='left'] {
        left: 0;
        border-right-width: 1px;
        border-radius: 0 var(--demo-radius-xl) var(--demo-radius-xl) 0;
      }
      .sd-css [data-part='panel'][data-side='top'],
      .sd-css [data-part='panel'][data-side='bottom'] {
        left: 0;
        right: 0;
        max-height: 85vh;
      }
      .sd-css [data-part='panel'][data-side='top'] {
        top: 0;
        border-bottom-width: 1px;
        border-radius: 0 0 var(--demo-radius-xl) var(--demo-radius-xl);
      }
      .sd-css [data-part='panel'][data-side='bottom'] {
        bottom: 0;
        border-top-width: 1px;
        border-radius: var(--demo-radius-xl) var(--demo-radius-xl) 0 0;
        box-shadow: var(--demo-shadow-up);
      }
      .sd-css [data-part='header'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 4px;
      }
      .sd-css [data-part='title'] {
        margin: 0;
        font-size: 18px;
        font-weight: 600;
        line-height: 28px;
        color: var(--demo-fg);
      }
      .sd-css [data-part='description'] {
        margin: 0 0 16px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .sd-css fieldset {
        min-inline-size: 0;
        margin: 0 0 16px;
        padding: 0;
        border: 0;
      }
      .sd-css legend {
        margin-bottom: 4px;
        padding: 0;
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .sd-css label {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 6px 0;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .sd-css input[type='checkbox'] {
        flex-shrink: 0;
        width: 16px;
        height: 16px;
        margin: 0;
        accent-color: var(--demo-accent);
      }
      .sd-css [data-part='footer'] {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 24px;
        padding-top: 16px;
        border-top: 1px solid var(--demo-line);
      }
      ${cssButtons('sd-css')} .sd-css input:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    <div class="sd-css">
      ${renderDialog(
        args,
        drawerBody({
          trigger: 'css-btn css-btn-secondary',
          fieldset: '',
          legend: '',
          option: '',
          box: '',
          secondary: 'css-btn css-btn-secondary',
          primary: 'css-btn css-btn-primary',
        }),
      )}
    </div>
  `,
  play: inTestRunner(drawerPlay),
};
