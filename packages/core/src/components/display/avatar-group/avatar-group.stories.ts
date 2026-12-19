import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, type TemplateResult } from 'lit';
import { expect, fn, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Display/AvatarGroup',
  component: 'empty-tortilla-avatar-group',
  tags: ['autodocs'],
  args: {
    collapseLabel: 'Show fewer',
    overflowAction: 'none',
    overflowHeading: '{count} more',
    overflowLabel: '+{count} more',
    open: false,
    defaultOpen: false,
    strategy: 'absolute',
    offset: 8,
    onEmptyTortillaAvatarGroupOverflowClick: fn(),
    onEmptyTortillaAvatarGroupOpenChange: fn(),
    onAvatarClick: fn(),
  },
  argTypes: {
    locale: { control: 'text' },
    max: { control: 'number' },
    overflowAction: {
      control: 'select',
      options: ['none', 'expand', 'popover', 'dialog'],
      description: 'What activating the +N indicator does.',
    },
    open: { control: 'boolean' },
    defaultOpen: { control: 'boolean' },
    strategy: { control: 'inline-radio', options: ['absolute', 'fixed'] },
    zIndex: { control: 'number' },
    offset: { control: 'number' },
    collapseLabel: { control: 'text' },
    overflowHeading: { control: 'text' },
    outerClass: { control: 'text' },
    overflowClass: { control: 'text' },
    overflowAvatarClass: { control: 'text' },
    overflowWrapperClass: { control: 'text' },
    overflowOverlayClass: { control: 'text' },
    overflowPanelClass: { control: 'text' },
    overflowListClass: { control: 'text' },
    overflowLabel: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

// The demo avatars are fixed, real content in every story (matching card.stories.ts's
// documented exception — children aren't args-driven since there's no prop fallback for
// "which avatars"); everything else goes through args via renderGroup() below. `max` is
// simply left out of a story's args to mean "unset" (an empty-string `max=""` attribute
// would coerce to `NaN`, which is not the same thing).
//
// A person's hue is one of the theme's categorical colours: the same person keeps the same
// hue in light and in dark, the way an avatar colour derived from a user id does. The disc is
// a tint of that hue over the surface, with the theme's text for the initials, so it reads in
// either theme.
// Written out in full so Tailwind's scanner sees every class.
const HUES = [
  {
    tw: 'bg-[color-mix(in_srgb,var(--demo-cat-1)_18%,var(--demo-surface))] text-fg',
    css: 'ag-avatar--indigo',
  },
  {
    tw: 'bg-[color-mix(in_srgb,var(--demo-cat-5)_18%,var(--demo-surface))] text-fg',
    css: 'ag-avatar--sky',
  },
  {
    tw: 'bg-[color-mix(in_srgb,var(--demo-cat-7)_18%,var(--demo-surface))] text-fg',
    css: 'ag-avatar--emerald',
  },
  {
    tw: 'bg-[color-mix(in_srgb,var(--demo-cat-3)_18%,var(--demo-surface))] text-fg',
    css: 'ag-avatar--amber',
  },
  {
    tw: 'bg-[color-mix(in_srgb,var(--demo-cat-4)_18%,var(--demo-surface))] text-fg',
    css: 'ag-avatar--rose',
  },
  {
    tw: 'bg-[color-mix(in_srgb,var(--demo-cat-6)_18%,var(--demo-surface))] text-fg',
    css: 'ag-avatar--violet',
  },
];

// Long enough that the popover/dialog list has to scroll rather than just stack.
const NAMES = [
  'Ada Lovelace',
  'Grace Hopper',
  'Katherine Johnson',
  'Margaret Hamilton',
  'Hedy Lamarr',
  'Radia Perlman',
  'Barbara Liskov',
  'Frances Allen',
  'Karen Sparck Jones',
  'Anita Borg',
  'Shafi Goldwasser',
  'Adele Goldberg',
  'Jean Bartik',
  'Evelyn Boyd Granville',
];

const PEOPLE = NAMES.map((name, i) => ({ name, ...HUES[i % HUES.length] }));

/** `max` used by every story that shows an overflow, so counts stay in one place. */
const MAX = 4;
const OVERFLOW = PEOPLE.length - MAX;
const HIDDEN_PEOPLE = PEOPLE.slice(MAX);
const LAST = PEOPLE[PEOPLE.length - 1];

// One binding site for every prop in argTypes, so no control is a dead control in any
// story that uses it. `action` is a parameter rather than an arg read only because the
// clickable showcases put all four interaction types on one canvas.
const renderGroup = (
  args: Record<string, unknown>,
  children: unknown,
  action = args.overflowAction,
): TemplateResult => html`
  <empty-tortilla-avatar-group
    .max=${args.max}
    .overflowAction=${action}
    .open=${args.open}
    .defaultOpen=${args.defaultOpen}
    .strategy=${args.strategy}
    .zIndex=${args.zIndex}
    .offset=${args.offset}
    .collapseLabel=${args.collapseLabel}
    .overflowHeading=${args.overflowHeading}
    .outerClass=${args.outerClass}
    .overflowClass=${args.overflowClass}
    .overflowAvatarClass=${args.overflowAvatarClass}
    .overflowWrapperClass=${args.overflowWrapperClass}
    .overflowOverlayClass=${args.overflowOverlayClass}
    .overflowPanelClass=${args.overflowPanelClass}
    .overflowListClass=${args.overflowListClass}
    @emptyTortillaAvatarGroupOverflowClick=${args.onEmptyTortillaAvatarGroupOverflowClick}
    @emptyTortillaAvatarGroupOpenChange=${args.onEmptyTortillaAvatarGroupOpenChange}
    .locale=${args.locale}
    .overflowLabel=${args.overflowLabel ?? '+{count} more'}
  >
    ${children}
  </empty-tortilla-avatar-group>
`;

const plainAvatars = () =>
  PEOPLE.map((p) => html`<empty-tortilla-avatar name=${p.name}></empty-tortilla-avatar>`);

// ── Tailwind class sets ─────────────────────────────────────────────────────
// Shared by the Tailwind stories so the four interaction types differ only in
// `overflowAction`, not in styling.

// The dialog's header parts. avatar-group forwards a class for the dialog's overlay and
// panel only; the header inside is reached with arbitrary variants on the panel itself.
const TW_DIALOG_PARTS =
  '[&_[data-part=header]]:mb-4 [&_[data-part=header]]:flex [&_[data-part=header]]:items-center ' +
  '[&_[data-part=header]]:justify-between [&_[data-part=header]]:gap-4 ' +
  '[&_[data-part=title]]:m-0 [&_[data-part=title]]:text-base [&_[data-part=title]]:font-semibold ' +
  // The close button is a square 32 px icon button, the cross centred.
  '[&_[data-part=close-button]]:inline-flex [&_[data-part=close-button]]:size-8 ' +
  '[&_[data-part=close-button]]:shrink-0 [&_[data-part=close-button]]:items-center ' +
  '[&_[data-part=close-button]]:justify-center [&_[data-part=close-button]]:cursor-pointer ' +
  '[&_[data-part=close-button]]:rounded-md [&_[data-part=close-button]]:border-0 ' +
  '[&_[data-part=close-button]]:bg-transparent [&_[data-part=close-button]]:p-0 ' +
  '[&_[data-part=close-button]]:text-fg-muted [&_[data-part=close-button]]:hover:bg-muted ' +
  '[&_[data-part=close-button]]:focus-visible:outline-2 ' +
  '[&_[data-part=close-button]]:focus-visible:outline-offset-2 ' +
  '[&_[data-part=close-button]]:focus-visible:outline-ring';

const TW = {
  // The stack: every item slides 8px over its predecessor (-ms-2, see `stack`), and the
  // matching ps-2 here puts the first one back on the edge. Done this way rather than
  // "every item but the first" so that a row which wraps — the expanded group on a phone —
  // starts on the same edge as the row above it.
  root: 'flex flex-wrap items-center gap-y-2 ps-2',
  // The face. ring-canvas is the page colour, so the ring reads as a gap between two
  // circles in either theme.
  avatar:
    'inline-flex items-center justify-center size-11 rounded-full ring-2 ring-canvas text-xs font-semibold shadow-sm',
  // -ms-2 (8px) is enough overlap to read as a stack while leaving each set of
  // initials clear of the circle in front of it. The hovered face comes to the front.
  stack: 'relative -ms-2 hover:z-10',
  overflow:
    'relative appearance-none border-0 bg-transparent p-0 -ms-2 cursor-pointer rounded-full hover:z-10 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  overflowAvatar:
    'inline-flex items-center justify-center min-w-11 h-11 px-3 rounded-full ring-2 ring-canvas bg-muted text-fg text-xs font-semibold hover:bg-emphasis motion-safe:transition-colors',
  // The clickable wrapper carries the stack offset, so the avatar inside it takes the
  // face classes without `stack`. Focus raises it, or the next face would cover the ring.
  person:
    'group relative appearance-none border-0 bg-transparent p-0 -ms-2 cursor-pointer rounded-full hover:z-10 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  // The face of a clickable avatar lifts under the pointer; the button itself stays put,
  // so the hit area does not move away from the cursor.
  lift: 'group-hover:-translate-y-0.5 motion-safe:transition-transform',
  wrapper: 'relative',
  panel: 'z-50 min-w-56 rounded-lg border border-line bg-surface p-3 text-sm text-fg shadow-md',
  // The built-in name list: it never takes focus, so it must not scroll either — a region
  // only the pointer can scroll is out of reach from the keyboard. Ten names fit any panel.
  nameList: 'list-none m-0 p-0 flex flex-col gap-2',
  // max-h + overflow-y is what makes a long member list scroll inside the panel
  // instead of growing it past the viewport. The outline is for the consumer's own
  // focusable list (see twPanelRows); the built-in name list never takes focus.
  list: 'list-none m-0 p-0 flex flex-col gap-2 max-h-60 overflow-y-auto pe-1 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  rowAvatar:
    'inline-flex items-center justify-center size-9 rounded-full text-[11px] font-semibold',
  row: 'flex items-center justify-between gap-4 w-full',
  overlay: 'fixed inset-0 z-50 grid place-items-center bg-overlay p-4',
  dialogPanel:
    'w-full max-w-sm rounded-xl border border-line bg-surface p-6 text-sm text-fg shadow-lg ' +
    TW_DIALOG_PARTS,
  // One class for a canvas that shows the popover and the dialog side by side: the popover
  // look, and the dialog's own width, corners, padding and elevation only where the panel
  // sits in the dialog's overlay — spelled out, rather than left to whichever of two
  // conflicting utilities comes last in the stylesheet.
  eitherPanel:
    'z-50 min-w-56 rounded-lg border border-line bg-surface p-3 text-sm text-fg shadow-md ' +
    '[[data-part=overlay]>&]:w-full [[data-part=overlay]>&]:max-w-sm ' +
    '[[data-part=overlay]>&]:rounded-xl [[data-part=overlay]>&]:p-6 ' +
    '[[data-part=overlay]>&]:shadow-lg ' +
    TW_DIALOG_PARTS,
};

const twArgs = {
  max: MAX,
  outerClass: TW.root,
  overflowClass: TW.overflow,
  overflowAvatarClass: TW.overflowAvatar,
  overflowWrapperClass: TW.wrapper,
  overflowOverlayClass: TW.overlay,
  overflowPanelClass: TW.panel,
  overflowListClass: TW.nameList,
};

const twAvatars = () =>
  PEOPLE.map(
    (p) =>
      html`<empty-tortilla-avatar
        name=${p.name}
        title=${p.name}
        class=${`${TW.avatar} ${TW.stack} ${p.tw}`}
      ></empty-tortilla-avatar>`,
  );

// Rows for the popover/dialog panels: the name on the left, its avatar on the
// right — one `empty-tortilla-avatar` per row with `label-placement="left"`,
// rather than a separate name element next to the circle.
const twPanelRows = () => html`
  <ul slot="overflow-content" class=${TW.list} tabindex="0" aria-label="More members">
    ${HIDDEN_PEOPLE.map(
      (p) => html`
        <li>
          <empty-tortilla-avatar
            name=${p.name}
            label-placement="left"
            class="block w-full"
            wrapper-class=${TW.row}
            label-class="text-sm text-fg"
            outer-class=${`${TW.rowAvatar} ${p.tw}`}
          ></empty-tortilla-avatar>
        </li>
      `,
    )}
  </ul>
`;

// ── Plain CSS theme ─────────────────────────────────────────────────────────
// One stylesheet shared by the CSS stories, scoped to `.ag-demo`. Everything is
// driven off the parts the component exposes — no component-owned styling.

const cssTheme = () => html`
  <style>
    .ag-demo {
      font-family: ui-sans-serif, system-ui, sans-serif;
    }
    /* The group's own outer element — scoped to a direct child of the group, so the
       avatars inside it (and the image nested inside each of those) are not matched.
       The stack is "every item slides 8px over its predecessor" plus a matching padding
       here that puts the first one back on the edge, so a row that wraps (the expanded
       group on a phone) starts on the same edge as the row above it. */
    .ag-demo empty-tortilla-avatar-group > [data-empty-tortilla-component-name='avatar-group'] {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      row-gap: 8px;
      padding-inline-start: 8px;
    }
    /* UA chrome resets come first, ahead of the layout rules below: an all:unset
       further down would win on order and wipe the negative margin that does the
       stacking. Both are scoped to the buttons themselves — the old version of
       this story reset the sibling avatars too and stripped their sizing. */
    .ag-demo [data-part='overflow'],
    .ag-demo .ag-person {
      all: unset;
      position: relative;
      border-radius: 9999px;
      cursor: pointer;
    }
    /* The stack: every top-level child slides over its predecessor — bare avatars,
       clickable wrappers and the indicator alike. */
    .ag-demo empty-tortilla-avatar-group > [data-empty-tortilla-component-name='avatar-group'] > *,
    /* With overflow-action="popover"/"dialog" the indicator sits inside the
       popover/dialog markup rather than directly in the group, so the child
       selector above misses it — offset the button itself as well. */
    .ag-demo [data-part='overflow'] {
      margin-inline-start: -8px;
    }
    .ag-demo empty-tortilla-avatar {
      display: inline-flex;
    }
    /* The circle itself. Two selectors because a labelled avatar nests its outer element
       one level deeper, inside [data-part="wrapper"]; both stay direct-child so the
       image's own outer element, deeper again, never picks this up. The first shadow is
       the page colour, so it reads as a gap between two circles in either theme. */
    .ag-demo empty-tortilla-avatar > [data-empty-tortilla-component-name='avatar'],
    .ag-demo [data-part='wrapper'] > [data-empty-tortilla-component-name='avatar'] {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      inline-size: 44px;
      block-size: 44px;
      border-radius: 9999px;
      background: var(--demo-muted);
      color: var(--demo-fg);
      font-size: 12px;
      line-height: 16px;
      font-weight: 600;
      box-shadow:
        0 0 0 2px var(--demo-bg),
        var(--demo-shadow-sm);
    }
    /* Hue per person, passed in as the avatar's outerClass: the same categorical tints
       as the Tailwind twin. The component-name
       qualifier is load-bearing: without it these rules would tie on specificity
       with the circle rule above and lose on source order. */
    .ag-demo [data-empty-tortilla-component-name='avatar'].ag-avatar--indigo {
      background: color-mix(in srgb, var(--demo-cat-1) 18%, var(--demo-surface));
      color: var(--demo-fg);
    }
    .ag-demo [data-empty-tortilla-component-name='avatar'].ag-avatar--sky {
      background: color-mix(in srgb, var(--demo-cat-5) 18%, var(--demo-surface));
      color: var(--demo-fg);
    }
    .ag-demo [data-empty-tortilla-component-name='avatar'].ag-avatar--emerald {
      background: color-mix(in srgb, var(--demo-cat-7) 18%, var(--demo-surface));
      color: var(--demo-fg);
    }
    .ag-demo [data-empty-tortilla-component-name='avatar'].ag-avatar--amber {
      background: color-mix(in srgb, var(--demo-cat-3) 18%, var(--demo-surface));
      color: var(--demo-fg);
    }
    .ag-demo [data-empty-tortilla-component-name='avatar'].ag-avatar--rose {
      background: color-mix(in srgb, var(--demo-cat-4) 18%, var(--demo-surface));
      color: var(--demo-fg);
    }
    .ag-demo [data-empty-tortilla-component-name='avatar'].ag-avatar--violet {
      background: color-mix(in srgb, var(--demo-cat-6) 18%, var(--demo-surface));
      color: var(--demo-fg);
    }
    /* Bring the hovered face to the front of the stack. */
    .ag-demo
      empty-tortilla-avatar-group
      > [data-empty-tortilla-component-name='avatar-group']
      > *:hover {
      position: relative;
      z-index: 1;
    }
    /* The indicator's face grows with its label — "+2" collapsed, a wider
       "Show fewer" (or whatever the collapse slot holds) once expanded. */
    .ag-demo
      [data-part='overflow']
      > empty-tortilla-avatar
      > [data-empty-tortilla-component-name='avatar'] {
      inline-size: auto;
      min-inline-size: 44px;
      padding-inline: 12px;
      background: var(--demo-muted);
      color: var(--demo-fg);
    }
    .ag-demo
      [data-part='overflow']:hover
      > empty-tortilla-avatar
      > [data-empty-tortilla-component-name='avatar'] {
      background: var(--demo-emphasis);
    }
    /* The collapse slot's minus sign, a little larger than the count it replaces. */
    .ag-demo .ag-collapse {
      padding-inline: 4px;
      font-size: 16px;
      line-height: 1;
    }
    /* The ring sits on the control itself, an outline so forced colors keep it. A focused
       control comes to the front, or the next face in the stack would cover its ring. */
    .ag-demo [data-part='overflow']:hover,
    .ag-demo [data-part='overflow']:focus-visible,
    .ag-demo .ag-person:focus-visible {
      z-index: 1;
    }
    .ag-demo [data-part='overflow']:focus-visible,
    .ag-demo .ag-person:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }

    /* Clickable avatars: the wrapper is the control, the avatar is its face. The face
       lifts under the pointer; the button stays put, so the hit area does not move
       away from the cursor. */
    .ag-demo
      .ag-person:hover
      > empty-tortilla-avatar
      > [data-empty-tortilla-component-name='avatar'] {
      transform: translateY(-2px);
    }
    @media (prefers-reduced-motion: no-preference) {
      .ag-demo .ag-person > empty-tortilla-avatar > [data-empty-tortilla-component-name='avatar'] {
        transition: transform 150ms cubic-bezier(0.4, 0, 0.2, 1);
      }
      .ag-demo
        [data-part='overflow']
        > empty-tortilla-avatar
        > [data-empty-tortilla-component-name='avatar'] {
        transition: background-color 150ms cubic-bezier(0.4, 0, 0.2, 1);
      }
    }

    /* Popover panel — the popover's own outer element is the positioning context. Scoped
       by component-name, not just the tag, since the popover panel also hosts overflowed
       empty-tortilla-avatar children (each carrying
       [data-empty-tortilla-component-name='avatar']) when overflowAction="popover" is
       active. */
    .ag-demo [data-empty-tortilla-component-name='popover'] {
      position: relative;
    }
    .ag-demo [data-part='panel'] {
      z-index: 50;
      box-sizing: border-box;
      min-inline-size: 14rem;
      padding: 12px;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
      background: var(--demo-surface);
      box-shadow: var(--demo-shadow);
      color: var(--demo-fg);
      font-size: 14px;
      line-height: 20px;
    }
    .ag-demo [data-part='overflow-list'],
    .ag-demo .ag-row-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    /* The consumer's list scrolls inside the panel rather than stretching it, and takes
       focus to do so. The built-in name list never takes focus, so it does not scroll: a
       region only the pointer can scroll is out of reach from the keyboard. */
    .ag-demo .ag-row-list {
      max-block-size: 15rem;
      overflow-y: auto;
      padding-inline-end: 4px;
      border-radius: var(--demo-radius-sm);
    }
    /* The consumer's list waits in the group's light DOM, hidden, until a panel opens;
       the display above must not bring it back. */
    .ag-demo .ag-row-list[hidden] {
      display: none;
    }
    /* It scrolls, so it takes focus (tabindex="0") — and shows it. */
    .ag-demo .ag-row-list:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    /* Panel rows: name on the left, its avatar on the right — one labelled
       avatar per row, laid out by its own wrapper part. */
    .ag-demo .ag-row-list empty-tortilla-avatar {
      display: block;
    }
    .ag-demo .ag-row-list [data-part='wrapper'] {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .ag-demo .ag-row-list [data-part='wrapper'] > [data-empty-tortilla-component-name='avatar'] {
      inline-size: 36px;
      block-size: 36px;
      font-size: 11px;
      box-shadow: none;
    }

    /* Dialog overlay + panel. The overlay is a fixed-position child of the group's outer
       element, so the stacking margin above has to be neutralised on it. */
    .ag-demo [data-part='overlay'] {
      position: fixed;
      inset: 0;
      z-index: 50;
      box-sizing: border-box;
      margin: 0;
      display: grid;
      place-items: center;
      padding: 16px;
      background: var(--demo-overlay);
    }
    /* Closed is the hidden attribute; the display above must not undo it. */
    .ag-demo [data-part='overlay'][hidden] {
      display: none;
    }
    .ag-demo [data-part='overlay'] [data-part='panel'] {
      inline-size: min(100%, 24rem);
      padding: 24px;
      border-radius: var(--demo-radius-xl);
      box-shadow: var(--demo-shadow-lg);
    }
    .ag-demo [data-part='header'] {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-block-end: 16px;
    }
    .ag-demo [data-part='title'] {
      margin: 0;
      font-size: 16px;
      line-height: 24px;
      font-weight: 600;
    }
    /* A square 32 px icon button, the cross centred. */
    .ag-demo [data-part='close-button'] {
      all: unset;
      display: inline-flex;
      flex-shrink: 0;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      inline-size: 32px;
      block-size: 32px;
      cursor: pointer;
      border-radius: var(--demo-radius);
      color: var(--demo-fg-muted);
    }
    .ag-demo [data-part='close-button']:hover {
      background: var(--demo-muted);
    }
    .ag-demo [data-part='close-button']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
  </style>
`;

const cssAvatars = () =>
  PEOPLE.map(
    (p) =>
      html`<empty-tortilla-avatar
        name=${p.name}
        title=${p.name}
        outer-class=${p.css}
      ></empty-tortilla-avatar>`,
  );

// Same rows as twPanelRows(), styled by the .ag-row-list rules in cssTheme().
const cssPanelRows = () => html`
  <ul slot="overflow-content" class="ag-row-list" tabindex="0" aria-label="More members">
    ${HIDDEN_PEOPLE.map(
      (p) => html`
        <li>
          <empty-tortilla-avatar
            name=${p.name}
            label-placement="left"
            outer-class=${p.css}
          ></empty-tortilla-avatar>
        </li>
      `,
    )}
  </ul>
`;

// ── Clickable avatars ───────────────────────────────────────────────────────
// The component hides the wrapper of an overflowed avatar, not the avatar inside
// it, so a collapsed group leaves no empty buttons behind in the tab order — and
// avatars revealed by `overflowAction="expand"` are clickable exactly like the
// ones that were visible all along.

const clickableAvatars = (
  args: Record<string, unknown>,
  wrapperClass: string,
  avatar: (person: (typeof PEOPLE)[number]) => TemplateResult,
) =>
  PEOPLE.map(
    (p) => html`
      <button
        type="button"
        class=${wrapperClass}
        aria-label=${p.name}
        title=${p.name}
        @click=${(e: Event) => {
          (args.onAvatarClick as (name: string) => void)(p.name);
          // Show the click on the canvas too, not only in the Actions panel.
          const out = (e.currentTarget as HTMLElement)
            .closest('[data-ag-clicks]')
            ?.querySelector('output');
          if (out) out.textContent = p.name;
        }}
      >
        ${avatar(p)}
      </button>
    `,
  );

const ACTIONS = ['none', 'expand', 'popover', 'dialog'] as const;

// ── Default (no max) ────────────────────────────────────────────────────────

/**
 * Bare by design: ten avatars with no styles, so each is a person's initials on a line of
 * their own; the overlap and the overflow count are the styled pairs' work.
 */
export const Default: Story = {
  render: (args) => renderGroup(args, plainAvatars()),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelectorAll('empty-tortilla-avatar')).toHaveLength(PEOPLE.length);
    expect(canvasElement.querySelector('[data-part="overflow"]')).toBeNull();
  }),
};

// ── With overflow (max) ─────────────────────────────────────────────────────

/**
 * Clicking the `+10` changes nothing on the canvas, on purpose: with the default
 * `overflowAction="none"` the group only emits `emptyTortillaAvatarGroupOverflowClick` (see
 * the Actions panel) and your app decides what happens. The Expand, Popover and Dialog
 * stories use the built-in actions.
 */

export const WithOverflow: Story = {
  args: { max: MAX },
  render: (args) => renderGroup(args, plainAvatars()),
  play: inTestRunner(async ({ args, canvasElement }) => {
    // Query by [data-part="overflow"] directly rather than getByText('+2') — the
    // latter resolves to the innermost matching element (the avatar's own fallback
    // <span>), not the outer <button> — a common gotcha.
    const overflowBtn = canvasElement.querySelector('[data-part="overflow"]')!;
    expect(overflowBtn).toBeInTheDocument();
    expect(overflowBtn.tagName).toBe('BUTTON');
    expect(overflowBtn.textContent).toContain(`+${OVERFLOW}`);
    (overflowBtn as HTMLElement).click();
    await waitFor(() => {
      expect(args.onEmptyTortillaAvatarGroupOverflowClick).toHaveBeenCalledWith(
        expect.objectContaining({ detail: { count: OVERFLOW } }),
      );
    });
  }),
};

// ── Custom overflow content ──────────────────────────────────────────────────

export const CustomOverflowContent: Story = {
  args: { max: MAX },
  render: (args) =>
    renderGroup(args, [...plainAvatars(), html`<span slot="overflow">More…</span>`]),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('More…')).toBeInTheDocument();
  }),
};

// ── Unstyled (headless baseline) ────────────────────────────────────────────
// The same four interaction types with no classes and no stylesheet at all —
// what the component gives you before any design is applied: initials in normal
// text flow, the indicator with its default UA button chrome, and (for
// `dialog`) an overlay that sits in the flow rather than over the page, since
// positioning it is the consumer's job. The behavior is all there regardless.

/**
 * Event only: clicking the `+10` emits `emptyTortillaAvatarGroupOverflowClick` (see the
 * Actions panel) and changes nothing on the canvas. Your app decides what happens.
 */
export const UnstyledNone: Story = {
  name: 'Unstyled — Event only',
  args: { max: MAX, overflowAction: 'none' },
  render: (args) => renderGroup(args, plainAvatars()),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const overflow = canvasElement.querySelector('[data-part="overflow"]') as HTMLElement;
    expect(overflow.tagName).toBe('BUTTON');
    expect(overflow).not.toHaveAttribute('aria-expanded');
    overflow.click();
    await waitFor(() => {
      expect(args.onEmptyTortillaAvatarGroupOverflowClick).toHaveBeenCalledWith(
        expect.objectContaining({ detail: { count: OVERFLOW } }),
      );
    });
    // Nothing is revealed — with `none` the consumer owns what happens next.
    expect(canvasElement.querySelectorAll('empty-tortilla-avatar[hidden]')).toHaveLength(OVERFLOW);
  }),
};

export const UnstyledExpand: Story = {
  name: 'Unstyled — Expand',
  args: { max: MAX, overflowAction: 'expand', collapseLabel: 'Show fewer' },
  render: (args) => renderGroup(args, plainAvatars()),
  play: inTestRunner(async ({ canvasElement }) => {
    const overflow = canvasElement.querySelector('[data-part="overflow"]') as HTMLElement;
    const hidden = () => canvasElement.querySelectorAll('empty-tortilla-avatar[hidden]').length;
    expect(hidden()).toBe(OVERFLOW);

    overflow.click();
    await waitFor(() => expect(hidden()).toBe(0));
    await waitFor(() => expect(overflow).toHaveAttribute('aria-expanded', 'true'));
    expect(overflow).toHaveAttribute('aria-label', 'Show fewer');

    overflow.click();
    await waitFor(() => expect(hidden()).toBe(OVERFLOW));
  }),
};

export const UnstyledPopover: Story = {
  name: 'Unstyled — Popover',
  args: { max: MAX, overflowAction: 'popover', overflowHeading: `${OVERFLOW} more people` },
  render: (args) => renderGroup(args, plainAvatars()),
  play: inTestRunner(async ({ canvasElement }) => {
    const overflow = canvasElement.querySelector('[data-part="overflow"]') as HTMLElement;
    const panel = () => canvasElement.querySelector('empty-tortilla-popover [data-part="panel"]')!;
    expect(panel()).toHaveAttribute('hidden');

    overflow.click();
    await waitFor(() => {
      expect(panel()).not.toHaveAttribute('hidden');
      // No overflow-content slot here, so the built-in name list is what shows.
      expect(panel().querySelectorAll('[data-part="overflow-item"]')).toHaveLength(OVERFLOW);
    });
    overflow.click();
    await waitFor(() => expect(panel()).toHaveAttribute('hidden'));
  }),
};

export const UnstyledDialog: Story = {
  name: 'Unstyled — Dialog',
  args: { max: MAX, overflowAction: 'dialog', overflowHeading: 'Everyone on this task' },
  render: (args) => renderGroup(args, plainAvatars()),
  play: inTestRunner(async ({ canvasElement }) => {
    const overflow = canvasElement.querySelector('[data-part="overflow"]') as HTMLElement;
    const panel = () => canvasElement.querySelector('empty-tortilla-dialog [data-part="panel"]')!;
    // It is the overlay that carries `hidden`, not the panel nested inside it.
    const overlay = () =>
      canvasElement.querySelector('empty-tortilla-dialog [data-part="overlay"]')!;
    expect(overlay()).toHaveAttribute('hidden');

    overflow.click();
    await waitFor(() => {
      expect(overlay()).not.toHaveAttribute('hidden');
      expect(panel().textContent).toContain('Everyone on this task');
      expect(panel().textContent).toContain(LAST.name);
    });
    // Leave the modal closed — an open dialog locks page scroll in the docs page.
    (
      canvasElement.querySelector('empty-tortilla-dialog [data-part="close-button"]') as HTMLElement
    )?.click();
    await waitFor(() => expect(overlay()).toHaveAttribute('hidden'));
  }),
};

export const UnstyledAllActions: Story = {
  name: 'Unstyled — All actions',
  args: { max: MAX, collapseLabel: 'Show fewer', overflowHeading: 'The rest of the team' },
  render: (args) => html`
    ${ACTIONS.map(
      (action) => html`
        <section>
          <h4>overflow-action="${action}"</h4>
          ${renderGroup(args, plainAvatars(), action)}
        </section>
      `,
    )}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const groups = canvasElement.querySelectorAll('empty-tortilla-avatar-group');
    expect(groups).toHaveLength(ACTIONS.length);
    // Each group hides the same overflow and offers the same indicator; only what
    // activating it does differs.
    groups.forEach((group) => {
      expect(group.querySelectorAll('empty-tortilla-avatar[hidden]')).toHaveLength(OVERFLOW);
      expect(group.querySelector('[data-part="overflow"]')).toBeInTheDocument();
    });
    // aria-expanded is claimed by every action except "none".
    expect(groups[0].querySelector('[data-part="overflow"]')).not.toHaveAttribute('aria-expanded');
    ACTIONS.slice(1).forEach((_, i) => {
      expect(groups[i + 1].querySelector('[data-part="overflow"]')).toHaveAttribute(
        'aria-expanded',
        'false',
      );
    });

    // Spot-check the built-in reveal in the expand group.
    const expandGroup = groups[1];
    (expandGroup.querySelector('[data-part="overflow"]') as HTMLElement).click();
    await waitFor(() =>
      expect(expandGroup.querySelectorAll('empty-tortilla-avatar[hidden]')).toHaveLength(0),
    );
    (expandGroup.querySelector('[data-part="overflow"]') as HTMLElement).click();
  }),
};

// ── Tailwind ────────────────────────────────────────────────────────────────

/**
 * Event only: clicking the `+10` emits `emptyTortillaAvatarGroupOverflowClick` (see the
 * Actions panel) and changes nothing on the canvas. Your app decides what happens.
 */
export const TailwindStyled: Story = {
  name: 'Tailwind — Event only',
  parameters: { tailwind: true },
  args: { ...twArgs, overflowAction: 'none' },
  render: (args) => renderGroup(args, twAvatars()),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText(`+${OVERFLOW}`)).toBeInTheDocument();
  }),
};

export const TailwindExpand: Story = {
  name: 'Tailwind — Expand',
  parameters: { tailwind: true },
  args: {
    ...twArgs,
    overflowAction: 'expand',
    collapseLabel: 'Show fewer',
  },
  render: (args) =>
    renderGroup(args, [
      ...twAvatars(),
      // A "Show fewer" label would not fit the circle; the collapse slot keeps the
      // visible affordance compact while collapseLabel stays the accessible name.
      html`<span slot="collapse" class="px-1 text-base leading-none">&minus;</span>`,
    ]),
  play: inTestRunner(async ({ canvasElement }) => {
    const overflow = canvasElement.querySelector('[data-part="overflow"]') as HTMLElement;
    const hidden = () => canvasElement.querySelectorAll('empty-tortilla-avatar[hidden]').length;
    expect(hidden()).toBe(OVERFLOW);

    overflow.click();
    await waitFor(() => expect(hidden()).toBe(0));
    await waitFor(() => expect(overflow).toHaveAttribute('aria-expanded', 'true'));
    expect(overflow).toHaveAttribute('aria-label', 'Show fewer');

    overflow.click();
    await waitFor(() => expect(hidden()).toBe(OVERFLOW));
  }),
};

export const TailwindPopover: Story = {
  name: 'Tailwind — Popover',
  parameters: { tailwind: true },
  args: {
    ...twArgs,
    overflowAction: 'popover',
    overflowHeading: `${OVERFLOW} more people`,
  },
  render: (args) => renderGroup(args, twAvatars()),
  play: inTestRunner(async ({ canvasElement }) => {
    const overflow = canvasElement.querySelector('[data-part="overflow"]') as HTMLElement;
    overflow.click();
    await waitFor(() => {
      const panel = canvasElement.querySelector('empty-tortilla-popover [data-part="panel"]')!;
      expect(panel).not.toHaveAttribute('hidden');
      expect(panel.textContent).toContain(LAST.name);
    });
    overflow.click();
  }),
};

export const TailwindDialog: Story = {
  name: 'Tailwind — Dialog',
  parameters: { tailwind: true },
  args: {
    ...twArgs,
    overflowAction: 'dialog',
    overflowHeading: 'Everyone on this task',
    overflowPanelClass: TW.dialogPanel,
  },
  // Consumer content in the `overflow-content` slot instead of the built-in name
  // list — avatars inside it are panel content, never group items.
  render: (args) => renderGroup(args, [...twAvatars(), twPanelRows()]),
  play: inTestRunner(async ({ canvasElement }) => {
    const overflow = canvasElement.querySelector('[data-part="overflow"]') as HTMLElement;
    overflow.click();
    const list = () =>
      canvasElement.querySelector('empty-tortilla-dialog [data-part="panel"] ul') as HTMLElement;
    await waitFor(() => {
      // `hidden` sits on the overlay; the panel is the card nested inside it.
      expect(
        canvasElement.querySelector('empty-tortilla-dialog [data-part="overlay"]'),
      ).not.toHaveAttribute('hidden');
      const panel = canvasElement.querySelector('empty-tortilla-dialog [data-part="panel"]')!;
      expect(panel.textContent).toContain(LAST.name);
    });
    // The list is capped and scrolls rather than stretching the dialog. Wrapped in
    // waitFor: the slotted list is relocated into the panel a frame after it opens,
    // so measuring straight away can catch it at zero height.
    await waitFor(() => {
      expect(list().clientHeight).toBeGreaterThan(0);
      expect(list().scrollHeight).toBeGreaterThan(list().clientHeight);
    });
    // Leave the modal closed — an open dialog locks page scroll in the docs page.
    (
      canvasElement.querySelector('empty-tortilla-dialog [data-part="close-button"]') as HTMLElement
    )?.click();
  }),
};

/**
 * Each avatar is wrapped in its own button. Click one and its name shows under "Last
 * clicked" (and in the Actions panel); avatars revealed by Expand click the same way. In the
 * first group the `+10` is event only.
 */
export const TailwindClickable: Story = {
  name: 'Tailwind — Clickable avatars (all actions)',
  parameters: { tailwind: true },
  args: {
    ...twArgs,
    overflowHeading: 'The rest of the team',
    collapseLabel: 'Show fewer',
    // One canvas, four actions: the panel class has to work for the popover and
    // the dialog alike.
    overflowPanelClass: TW.eitherPanel,
  },
  render: (args) => html`
    <div class="flex flex-col gap-8" data-ag-clicks>
      <p class="m-0 text-sm text-fg">Last clicked: <output>nobody yet</output></p>
      ${ACTIONS.map(
        (action) => html`
          <section class="flex flex-col gap-2">
            <h4 class="m-0 font-mono text-xs uppercase tracking-wide text-fg-subtle">
              overflow-action="${action}"
            </h4>
            ${renderGroup(
              args,
              [
                ...clickableAvatars(
                  args,
                  TW.person,
                  (p) =>
                    html`<empty-tortilla-avatar
                      name=${p.name}
                      class=${`${TW.avatar} ${TW.lift} ${p.tw}`}
                    ></empty-tortilla-avatar>`,
                ),
                twPanelRows(),
                html`<span slot="collapse" class="px-1 text-base leading-none">&minus;</span>`,
              ],
              action,
            )}
          </section>
        `,
      )}
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const groups = canvasElement.querySelectorAll('empty-tortilla-avatar-group');
    expect(groups).toHaveLength(4);

    // A visible avatar is clickable in every mode.
    (groups[0].querySelector('button') as HTMLElement).click();
    await waitFor(() => expect(args.onAvatarClick).toHaveBeenCalledWith('Ada Lovelace'));
    expect(canvasElement.querySelector('output')).toHaveTextContent('Ada Lovelace');

    // Overflowed avatars take their wrapper out of the layout and the tab order.
    const wrappers = (group: Element) =>
      Array.from(group.querySelectorAll('button')).filter(
        (b) => !b.hasAttribute('data-part') && !b.closest('[data-part="overflow"]'),
      );
    expect(wrappers(groups[0]).filter((b) => b.hasAttribute('hidden'))).toHaveLength(OVERFLOW);

    // …and once expanded, the revealed avatars click through like any other.
    const expandGroup = groups[1];
    (expandGroup.querySelector('[data-part="overflow"]') as HTMLElement).click();
    await waitFor(() =>
      expect(wrappers(expandGroup).filter((b) => b.hasAttribute('hidden'))).toHaveLength(0),
    );
    wrappers(expandGroup)[PEOPLE.length - 1].click();
    await waitFor(() => expect(args.onAvatarClick).toHaveBeenCalledWith(LAST.name));
    (expandGroup.querySelector('[data-part="overflow"]') as HTMLElement).click();
  }),
};

// ── Plain CSS ───────────────────────────────────────────────────────────────

/**
 * Event only: clicking the `+10` emits `emptyTortillaAvatarGroupOverflowClick` (see the
 * Actions panel) and changes nothing on the canvas. Your app decides what happens.
 */
export const CSSStyled: Story = {
  name: 'CSS — Event only',
  parameters: { tailwind: false },
  args: { max: MAX, overflowAction: 'none' },
  render: (args) => html`
    ${cssTheme()}
    <div class="ag-demo">${renderGroup(args, cssAvatars())}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText(`+${OVERFLOW}`)).toBeInTheDocument();
    // The reset on the indicator must not reach the avatars next to it: their circle
    // (the avatar's own outer element, one level inside the host) keeps its own styling.
    const circle = canvasElement.querySelector(
      'empty-tortilla-avatar > [data-empty-tortilla-component-name="avatar"]',
    )!;
    expect(getComputedStyle(circle).borderRadius).toBe('9999px');
    expect(getComputedStyle(circle).width).toBe('44px');
  }),
};

export const CSSExpand: Story = {
  name: 'CSS — Expand',
  parameters: { tailwind: false },
  args: { max: MAX, overflowAction: 'expand', collapseLabel: 'Show fewer' },
  render: (args) => html`
    ${cssTheme()}
    <div class="ag-demo">
      ${renderGroup(args, [
        ...cssAvatars(),
        html`<span slot="collapse" class="ag-collapse">&minus;</span>`,
      ])}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const overflow = canvasElement.querySelector('[data-part="overflow"]') as HTMLElement;
    const hidden = () => canvasElement.querySelectorAll('empty-tortilla-avatar[hidden]').length;
    expect(hidden()).toBe(OVERFLOW);
    overflow.click();
    await waitFor(() => expect(hidden()).toBe(0));
    overflow.click();
    await waitFor(() => expect(hidden()).toBe(OVERFLOW));
  }),
};

export const CSSPopover: Story = {
  name: 'CSS — Popover',
  parameters: { tailwind: false },
  args: { max: MAX, overflowAction: 'popover', overflowHeading: `${OVERFLOW} more people` },
  render: (args) => html`
    ${cssTheme()}
    <div class="ag-demo">${renderGroup(args, cssAvatars())}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const overflow = canvasElement.querySelector('[data-part="overflow"]') as HTMLElement;
    overflow.click();
    await waitFor(() => {
      const panel = canvasElement.querySelector('empty-tortilla-popover [data-part="panel"]')!;
      expect(panel).not.toHaveAttribute('hidden');
      expect(panel.textContent).toContain(LAST.name);
    });
    overflow.click();
  }),
};

export const CSSDialog: Story = {
  name: 'CSS — Dialog',
  parameters: { tailwind: false },
  args: { max: MAX, overflowAction: 'dialog', overflowHeading: 'Everyone on this task' },
  // The same consumer rows as the Tailwind twin, in the `overflow-content` slot.
  render: (args) => html`
    ${cssTheme()}
    <div class="ag-demo">${renderGroup(args, [...cssAvatars(), cssPanelRows()])}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const overflow = canvasElement.querySelector('[data-part="overflow"]') as HTMLElement;
    overflow.click();
    await waitFor(() => {
      // `hidden` sits on the overlay; the panel is the card nested inside it.
      expect(
        canvasElement.querySelector('empty-tortilla-dialog [data-part="overlay"]'),
      ).not.toHaveAttribute('hidden');
      const panel = canvasElement.querySelector('empty-tortilla-dialog [data-part="panel"]')!;
      expect(panel.textContent).toContain(LAST.name);
    });
    (
      canvasElement.querySelector('empty-tortilla-dialog [data-part="close-button"]') as HTMLElement
    )?.click();
  }),
};

/**
 * Each avatar is wrapped in its own button. Click one and its name shows under "Last
 * clicked" (and in the Actions panel); avatars revealed by Expand click the same way. In the
 * first group the `+10` is event only.
 */
export const CSSClickable: Story = {
  name: 'CSS — Clickable avatars (all actions)',
  parameters: { tailwind: false },
  args: {
    max: MAX,
    overflowHeading: 'The rest of the team',
    collapseLabel: 'Show fewer',
  },
  render: (args) => html`
    ${cssTheme()}
    <style>
      .ag-stack {
        display: flex;
        flex-direction: column;
        gap: 32px;
      }
      .ag-last-click {
        margin: 0;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .ag-stack h4 {
        margin: 0 0 8px;
        font:
          400 12px/16px ui-monospace,
          SFMono-Regular,
          Menlo,
          Monaco,
          Consolas,
          'Liberation Mono',
          'Courier New',
          monospace;
        letter-spacing: 0.025em;
        text-transform: uppercase;
        color: var(--demo-fg-subtle);
      }
    </style>
    <div class="ag-demo ag-stack" data-ag-clicks>
      <p class="ag-last-click">Last clicked: <output>nobody yet</output></p>
      ${ACTIONS.map(
        (action) => html`
          <section>
            <h4>overflow-action="${action}"</h4>
            ${renderGroup(
              args,
              [
                ...clickableAvatars(
                  args,
                  'ag-person',
                  (p) =>
                    html`<empty-tortilla-avatar
                      name=${p.name}
                      outer-class=${p.css}
                    ></empty-tortilla-avatar>`,
                ),
                cssPanelRows(),
                html`<span slot="collapse" class="ag-collapse">&minus;</span>`,
              ],
              action,
            )}
          </section>
        `,
      )}
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const groups = canvasElement.querySelectorAll('empty-tortilla-avatar-group');
    expect(groups).toHaveLength(4);

    (groups[0].querySelector('.ag-person') as HTMLElement).click();
    await waitFor(() => expect(args.onAvatarClick).toHaveBeenCalledWith('Ada Lovelace'));
    expect(canvasElement.querySelector('output')).toHaveTextContent('Ada Lovelace');

    const wrappers = (group: Element) => Array.from(group.querySelectorAll('.ag-person'));
    expect(wrappers(groups[0]).filter((b) => b.hasAttribute('hidden'))).toHaveLength(OVERFLOW);

    const expandGroup = groups[1];
    (expandGroup.querySelector('[data-part="overflow"]') as HTMLElement).click();
    await waitFor(() =>
      expect(wrappers(expandGroup).filter((b) => b.hasAttribute('hidden'))).toHaveLength(0),
    );
    (wrappers(expandGroup)[PEOPLE.length - 1] as HTMLElement).click();
    await waitFor(() => expect(args.onAvatarClick).toHaveBeenCalledWith(LAST.name));
    (expandGroup.querySelector('[data-part="overflow"]') as HTMLElement).click();
  }),
};
