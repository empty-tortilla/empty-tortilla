import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing, svg } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

/** Who can be mentioned in every story: the kitchen team of the demo channel. */
const TEAM = [
  { value: 'ana', label: 'Ana Ferreira', description: 'Head baker' },
  { value: 'rui', label: 'Rui Costa', description: 'Line cook' },
  { value: 'mei', label: 'Mei Tan', description: 'Pastry' },
  { value: 'sam', label: 'Sam Okafor', description: 'Front of house' },
  { value: 'lena', label: 'Lena Brandt', description: 'Supplier, Molino Norte' },
];

const meta: Meta = {
  title: 'Form/ChatComposer',
  component: 'empty-tortilla-chat-composer',
  tags: ['autodocs'],
  args: {
    limitLive: 'polite',
    sendLive: 'polite',
    errorLive: 'polite',
    mentionLive: 'polite',
    attachmentLive: 'polite',
    linkLive: 'polite',
    ariaLabel: 'Message',
    placeholder: 'Message the team…',
    requiredMessage: 'Write a message or attach a file',
    sendLabel: 'Send',
    busyLabel: 'Sending…',
    attachLabel: 'Attach files',
    toolbarLabel: 'Message tools',
    removeFileLabel: 'Remove {name}',
    countLabel: '{count} / {max}',
    overLimitLabel: '{over} over the limit',
    hideSendLabel: false,
    richText: false,
    richToolbar: true,
    sanitize: true,
    formatLabels: {
      bold: 'Bold',
      italic: 'Italic',
      code: 'Code',
      link: 'Link',
      bulletList: 'Bulleted list',
      numberedList: 'Numbered list',
    },
    linkLabels: {
      url: 'Link address',
      placeholder: 'https://',
      apply: 'Add link',
      cancel: 'Cancel',
      remove: 'Remove link',
      invalid: 'Enter a web address, an email (mailto:) or a phone number (tel:)',
    },
    mentionOptions: TEAM,
    mentionTriggers: ['@'],
    mentionEmptyText: 'No one on the team by that name',
    mentionStatusTemplate: '{count} people found',
    mentionPlacement: 'top-start',
    minRows: 1,
    maxRows: 6,
    showCount: false,
    submitOnEnter: true,
    allowEmpty: false,
    clearOnSubmit: true,
    submitForm: false,
    attachments: true,
    multiple: true,
    disabled: false,
    busy: false,
    readonly: false,
    required: false,
    invalid: false,
    onEmptyTortillaChatComposerInput: fn(),
    onEmptyTortillaChatComposerChange: fn(),
    onEmptyTortillaChatComposerSubmit: fn(),
    onEmptyTortillaChatComposerAttach: fn(),
  },
  argTypes: {
    limitLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    sendLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    mentionLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    attachmentLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    linkLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    value: { control: 'text' },
    defaultValue: { control: 'text' },
    name: { control: 'text' },
    attachmentsName: { control: 'text' },
    label: { control: 'text' },
    ariaLabel: { control: 'text' },
    placeholder: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    requiredMessage: { control: 'text' },
    sendLabel: { control: 'text' },
    busyLabel: { control: 'text' },
    attachLabel: { control: 'text' },
    toolbarLabel: { control: 'text' },
    removeFileLabel: { control: 'text' },
    countLabel: { control: 'text' },
    overLimitLabel: { control: 'text' },
    hideSendLabel: { control: 'boolean' },
    richText: { control: 'boolean' },
    richToolbar: { control: 'boolean' },
    sanitize: { control: 'boolean' },
    sanitizeOptions: { control: 'object' },
    ariaLabelledby: { control: 'text' },
    formatLabels: { control: 'object' },
    linkLabels: { control: 'object' },
    mentionOptions: { control: 'object' },
    mentionTriggers: { control: 'object' },
    mentionEmptyText: { control: 'text' },
    mentionStatusTemplate: { control: 'text' },
    mentionPlacement: { control: 'inline-radio', options: ['top-start', 'bottom-start'] },
    minRows: { control: { type: 'number', min: 1, max: 20 } },
    maxRows: { control: { type: 'number', min: 1, max: 40 } },
    maxlength: { control: 'number' },
    showCount: { control: 'boolean' },
    submitOnEnter: { control: 'boolean' },
    allowEmpty: { control: 'boolean' },
    clearOnSubmit: { control: 'boolean' },
    submitForm: { control: 'boolean' },
    attachments: { control: 'boolean' },
    accept: { control: 'text' },
    multiple: { control: 'boolean' },
    maxFiles: { control: 'number' },
    maxSize: { control: 'number' },
    locale: { control: 'text' },
    disabled: { control: 'boolean' },
    busy: { control: 'boolean' },
    readonly: { control: 'boolean' },
    required: { control: 'boolean' },
    invalid: { control: 'boolean' },
    outerClass: { control: 'text' },
    fieldClass: { control: 'text' },
    textareaClass: { control: 'text' },
    editorClass: { control: 'text' },
    attachmentsClass: { control: 'text' },
    attachButtonClass: { control: 'text' },
    chipClass: { control: 'text' },
    footerClass: { control: 'text' },
    toolbarClass: { control: 'text' },
    formatButtonClass: { control: 'text' },
    sendClass: { control: 'text' },
    countClass: { control: 'text' },
    linkPanelClass: { control: 'text' },
    linkInputClass: { control: 'text' },
    linkButtonClass: { control: 'text' },
    mentionClass: { control: 'text' },
    mentionListboxClass: { control: 'text' },
    mentionOptionClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

type SubmitDetail = { text: string; html?: string; files: File[] };

const FILE_GLYPH =
  '<svg data-file-glyph viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>';

/**
 * Story-only: each chip gets a leading visual — a thumbnail for an image (an object URL, revoked
 * once loaded), a document glyph for anything else — so the stylesheets can draw image tiles and
 * file chips differently. What a chip shows is the consumer's call, not the component's.
 */
const demoAttachments = (e: CustomEvent<{ files: File[] }>) => {
  const host = e.currentTarget as HTMLElement;
  requestAnimationFrame(() => {
    const items = host.querySelectorAll<HTMLElement>('[data-part="file-item"]');
    e.detail.files.forEach((file, i) => {
      const item = items[i];
      const chip = item?.querySelector('[data-empty-tortilla-component-name="chip"]') ?? item;
      if (!chip || chip.querySelector('[data-thumb], [data-file-glyph]')) return;
      if (file.type.startsWith('image/')) {
        try {
          const url = URL.createObjectURL(file);
          const img = document.createElement('img');
          img.src = url;
          img.alt = '';
          img.setAttribute('data-thumb', '');
          img.onload = () => URL.revokeObjectURL(url);
          chip.prepend(img);
          return;
        } catch {
          // No object URLs (a sandbox): fall through to the glyph.
        }
      }
      chip.insertAdjacentHTML('afterbegin', FILE_GLYPH);
    });
  });
};

const demoBusy = (host: HTMLElement & { busy?: boolean }, ms = 1200) => {
  host.busy = true;
  setTimeout(() => (host.busy = false), ms);
};

/** Every prop bound through args so any story's Controls panel works. */
const renderComposer = (
  args: Record<string, any>,
  slot: ReturnType<typeof html> = html``,
  demo: { busy?: boolean; reply?: string } = {},
) => html`
  <empty-tortilla-chat-composer
    .limitLive=${args.limitLive ?? 'polite'}
    .sendLive=${args.sendLive ?? 'polite'}
    .errorLive=${args.errorLive ?? 'polite'}
    .mentionLive=${args.mentionLive ?? 'polite'}
    .attachmentLive=${args.attachmentLive ?? 'polite'}
    .linkLive=${args.linkLive ?? 'polite'}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .name=${args.name}
    .attachmentsName=${args.attachmentsName}
    .label=${args.label}
    .ariaLabel=${args.ariaLabel ?? 'Message'}
    .ariaLabelledby=${args.ariaLabelledby}
    .placeholder=${args.placeholder}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .requiredMessage=${args.requiredMessage ?? 'Write a message or attach a file'}
    .sendLabel=${args.sendLabel ?? 'Send'}
    .busyLabel=${args.busyLabel ?? 'Sending…'}
    .attachLabel=${args.attachLabel ?? 'Attach files'}
    .toolbarLabel=${args.toolbarLabel ?? 'Message tools'}
    .removeFileLabel=${args.removeFileLabel ?? 'Remove {name}'}
    .countLabel=${args.countLabel ?? '{count} / {max}'}
    .overLimitLabel=${args.overLimitLabel ?? '{over} over the limit'}
    .hideSendLabel=${Boolean(args.hideSendLabel)}
    .richText=${Boolean(args.richText)}
    .richToolbar=${args.richToolbar ?? true}
    .sanitize=${args.sanitize ?? true}
    .sanitizeOptions=${args.sanitizeOptions}
    .formatLabels=${args.formatLabels}
    .linkLabels=${args.linkLabels}
    .mentionOptions=${args.mentionOptions ?? TEAM}
    .mentionTriggers=${args.mentionTriggers ?? ['@']}
    .mentionEmptyText=${args.mentionEmptyText}
    .mentionStatusTemplate=${args.mentionStatusTemplate ?? '{count} results available'}
    .mentionPlacement=${args.mentionPlacement ?? 'top-start'}
    .minRows=${args.minRows ?? 1}
    .maxRows=${args.maxRows ?? 6}
    .maxlength=${args.maxlength}
    .showCount=${Boolean(args.showCount)}
    .submitOnEnter=${args.submitOnEnter ?? true}
    .allowEmpty=${Boolean(args.allowEmpty)}
    .clearOnSubmit=${args.clearOnSubmit ?? true}
    .submitForm=${Boolean(args.submitForm)}
    .attachments=${args.attachments ?? true}
    .accept=${args.accept}
    .multiple=${args.multiple ?? true}
    .maxFiles=${args.maxFiles}
    .maxSize=${args.maxSize}
    .locale=${args.locale}
    ?disabled=${Boolean(args.disabled)}
    .busy=${Boolean(args.busy)}
    ?readonly=${Boolean(args.readonly)}
    .required=${Boolean(args.required)}
    .invalid=${Boolean(args.invalid)}
    .outerClass=${args.outerClass}
    .fieldClass=${args.fieldClass}
    .textareaClass=${args.textareaClass}
    .editorClass=${args.editorClass}
    .attachmentsClass=${args.attachmentsClass}
    .attachButtonClass=${args.attachButtonClass}
    .chipClass=${args.chipClass}
    .footerClass=${args.footerClass}
    .toolbarClass=${args.toolbarClass}
    .formatButtonClass=${args.formatButtonClass}
    .sendClass=${args.sendClass}
    .countClass=${args.countClass}
    .linkPanelClass=${args.linkPanelClass}
    .linkInputClass=${args.linkInputClass}
    .linkButtonClass=${args.linkButtonClass}
    .mentionClass=${args.mentionClass}
    .mentionListboxClass=${args.mentionListboxClass}
    .mentionOptionClass=${args.mentionOptionClass}
    @emptyTortillaChatComposerInput=${args.onEmptyTortillaChatComposerInput}
    @emptyTortillaChatComposerChange=${args.onEmptyTortillaChatComposerChange}
    @emptyTortillaChatComposerSubmit=${(e: CustomEvent<SubmitDetail>) => {
      args.onEmptyTortillaChatComposerSubmit?.(e);
      const host = e.currentTarget as HTMLElement & { busy?: boolean };
      if (demo.busy) demoBusy(host);
      // The demo transcript beside the box shows what was sent — the html when there is any.
      const log = host
        .closest('[data-composer-log-scope]')
        ?.querySelector<HTMLElement>('[data-sent-log]');
      if (!log) return;
      const li = document.createElement('li');
      const count = e.detail.files.length;
      const files = count
        ? ` (${new Intl.NumberFormat(args.locale).format(count)} file${count === 1 ? '' : 's'})`
        : '';
      if (e.detail.html) {
        // Sanitised by the editor; the transcript renders it as a reader would see it.
        const body = document.createElement('div');
        body.innerHTML = e.detail.html;
        li.appendChild(body);
        if (files) li.append(files);
      } else {
        li.textContent = `${e.detail.text || '—'}${files}`;
      }
      log.appendChild(li);
      // A stand-in answer once the short busy state is over.
      const reply = demo.reply;
      if (reply)
        setTimeout(() => {
          const answer = document.createElement('li');
          answer.dataset.from = 'assistant';
          answer.textContent = reply;
          log.appendChild(answer);
        }, 1200);
    }}
    @emptyTortillaChatComposerAttach=${(e: CustomEvent<{ files: File[] }>) => {
      args.onEmptyTortillaChatComposerAttach?.(e);
      demoAttachments(e);
    }}
    >${slot}</empty-tortilla-chat-composer
  >
`;

const svgIcon = (d: string[], slot?: string, cls?: string) =>
  html`<svg
    slot=${slot ?? nothing}
    class=${cls ?? nothing}
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    ${d.map((p) => svg`<path d=${p} />`)}
  </svg>`;

const PAPER_CLIP = svgIcon(
  [
    'm21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48',
  ],
  'attach-icon',
);

/**
 * An arrow while idle, a composed spinner while `busy` — the stylesheet picks one by the root's
 * `data-state`. The spinner is a bare `empty-tortilla-spinner`: the ring is drawn by the story.
 */
const SEND_ICON = (arrowClass = 'send-arrow', spinnerClass = 'send-spinner') => html`
  ${svgIcon(['M12 19V5', 'm5 12 7-7 7 7'], 'send-icon', arrowClass)}
  <empty-tortilla-spinner
    slot="send-icon"
    class=${spinnerClass}
    size="16px"
    loading-label="Sending"
  ></empty-tortilla-spinner>
`;

type ComposerEl = HTMLElement & {
  clear: () => Promise<void>;
  insertText: (text: string) => Promise<void>;
  startMention: (trigger?: string) => Promise<void>;
};
const composerOf = (el: EventTarget | null) =>
  (el as HTMLElement | null)?.closest<ComposerEl>('empty-tortilla-chat-composer') ?? null;

/** A short picker, named for screen readers; a real one would search a full set. */
const EMOJIS: [string, string][] = [
  ['👍', 'Thumbs up'],
  ['🎉', 'Party popper'],
  ['🙏', 'Folded hands'],
  ['🔥', 'Fire'],
  ['😂', 'Tears of joy'],
  ['👀', 'Eyes'],
  ['✅', 'Check mark'],
  ['🌮', 'Taco'],
];

type MenuClasses = { panel?: string; menu?: string; item?: string };

/**
 * A "Mention someone" button for the `toolbar` slot: `startMention()` types `@` at the caret
 * and opens the list. Pressing it keeps the caret in the text (no focus move on pointerdown).
 */
const MENTION_TOOL = (cls = '') => html`
  <button
    slot="toolbar"
    type="button"
    class=${cls}
    aria-label="Mention someone"
    title="Mention someone"
    @pointerdown=${(e: Event) => e.preventDefault()}
    @click=${(e: Event) => void composerOf(e.currentTarget)?.startMention('@')}
  >
    ${svgIcon([
      'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
      'M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94',
    ])}
  </button>
`;

/**
 * Two consumer actions for the `toolbar` slot — the composer places them after its own.
 * The emoji picker is a composed `empty-tortilla-dropdown-menu` (its trigger is the toolbar
 * item; the menu takes focus and Escape gives it back); a choice goes in through
 * `insertText()`, which remembers where the caret was. The mention button calls
 * `startMention()`, which types `@` at the caret and opens the list.
 */
const TOOLS = (cls = '', menu: MenuClasses = {}) => html`
  <empty-tortilla-dropdown-menu
    slot="toolbar"
    data-emoji-menu
    placement="top-start"
    strategy="fixed"
    menu-label="Emoji"
    .panelClass=${menu.panel}
    .menuClass=${menu.menu}
    .itemClass=${menu.item}
    @emptyTortillaDropdownMenuSelect=${(e: CustomEvent<{ value: string }>) => {
      const composer = composerOf(e.currentTarget);
      const emoji = e.detail.value;
      // After the menu has closed and handed focus back to its trigger.
      requestAnimationFrame(() => requestAnimationFrame(() => void composer?.insertText(emoji)));
    }}
  >
    <button
      slot="trigger"
      type="button"
      class=${cls}
      aria-label="Insert emoji"
      title="Insert emoji"
    >
      ${svgIcon([
        'M8 14s1.5 2 4 2 4-2 4-2',
        'M9 9h.01',
        'M15 9h.01',
        'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18',
      ])}
    </button>
    ${EMOJIS.map(
      ([emoji, name]) => html`
        <empty-tortilla-menu-item value=${emoji}>
          <span data-emoji aria-hidden="true">${emoji}</span> ${name}
        </empty-tortilla-menu-item>
      `,
    )}
  </empty-tortilla-dropdown-menu>
  ${MENTION_TOOL(cls)}
`;

/**
 * The layout every styled story below shares, in plain CSS (the Tailwind pair spells the same
 * rules as utilities). The composer renders its parts in reading order — attachments, field,
 * footer — and the composed tags wrap them; `display: contents` on those wrappers lifts the
 * pieces onto one grid: the chips above the text, then one footer row with the toolbar (attach,
 * formatting, your tools), the count and send. The grid never re-orders anything, so the Tab
 * order is the visual order: chips → text → toolbar (one stop, arrows inside) → send.
 */
const LAYOUT_CSS = (scope: string) => `
  ${scope} [data-empty-tortilla-component-name='chat-composer'] {
    position: relative;
    container-type: inline-size;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto;
    grid-template-areas:
      'label label label'
      'files files files'
      'field field field'
      'note note note'
      'error error error'
      'link link link'
      'tools count send';
    align-items: center;
  }
  ${scope} [data-part='attachments'],
  ${scope} [data-part='attachments'] :is(empty-tortilla-file-upload, [data-empty-tortilla-component-name='file-upload'], empty-tortilla-field, [data-empty-tortilla-component-name='field'], [data-part='control']),
  ${scope} [data-part='footer'],
  ${scope} [data-mode='plain'] [data-part='field'],
  ${scope} [data-mode='plain'] [data-part='field'] :is([data-empty-tortilla-component-name='textarea'], empty-tortilla-text-field, [data-empty-tortilla-component-name='text-field'], empty-tortilla-field, [data-empty-tortilla-component-name='field'], [data-part='control']) {
    display: contents;
  }
  ${scope} [data-part='attachments'] [data-part='helper'] {
    display: none;
  }
  ${scope} [data-empty-tortilla-component-name='chat-composer'] label { grid-area: label; }
  ${scope} [data-part='file-list'] { grid-area: files; }
  ${scope} [data-mode='rich'] > [data-part='field'],
  ${scope} [data-part='input-wrapper'] { grid-area: field; }
  ${scope} [data-part='helper'] { grid-area: note; }
  /* Its own row: in the helper's area the two were drawn over each other. */
  ${scope} [data-part='error'] { grid-area: error; }
  ${scope} [data-part='toolbar'] { grid-area: tools; min-width: 0; }
  ${scope} [data-part='count'] { grid-area: count; }
  ${scope} [data-part='send'] { grid-area: send; }
  ${scope} [data-part='link-panel'] { grid-area: link; }
  ${scope} [data-part='send'] [data-part='start-icon'] { display: inline-flex; }
`;

/** The transcript sits above the box, as in a chat; `data-composer-log-scope` finds it. */
const withLog = (composer: ReturnType<typeof html>, logClass = 'cc-log') => html`
  <div data-composer-log-scope style="display: grid; gap: 12px">
    <ul data-sent-log aria-label="Sent messages" class=${logClass}></ul>
    ${composer}
  </div>
`;

/**
 * A neutral frame for the behaviour stories: enough geometry to see where to type and what the
 * footer holds, no design. The styled pairs further down are the designs.
 */
const FRAME = (content: ReturnType<typeof html>) => html`
  <style>
    ${LAYOUT_CSS('.cc-frame')} .cc-frame {
      max-width: 560px;
    }
    .cc-frame [data-empty-tortilla-component-name='chat-composer'] {
      gap: 0 4px;
      padding: 6px;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius-lg);
      background: var(--demo-surface);
    }
    /* The box draws the ring while the text has focus; each button draws its own. */
    .cc-frame
      [data-empty-tortilla-component-name='chat-composer']:has(
        :is(textarea, [data-part='editor']):focus-visible
      ) {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    .cc-frame [data-part='input-wrapper'],
    .cc-frame [data-mode='rich'] > [data-part='field'] {
      position: relative;
      padding: 4px 6px;
    }
    .cc-frame textarea[data-part='input'],
    .cc-frame [data-part='editor'] {
      display: block;
      width: 100%;
      box-sizing: border-box;
      padding: 0;
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      font-size: 15px;
      line-height: 24px;
      outline: 2px solid transparent;
      resize: none;
    }
    .cc-frame textarea[data-part='input']::placeholder,
    .cc-frame [data-part='placeholder'] {
      color: var(--demo-fg-subtle);
      opacity: 1;
    }
    .cc-frame [data-part='placeholder'] {
      position: absolute;
      inset: 4px 6px auto;
      font-size: 15px;
      line-height: 24px;
      pointer-events: none;
    }
    .cc-frame [data-part='editor'] :is(p, ul, ol) {
      margin: 0;
    }
    .cc-frame [data-part='editor'] :is(ul, ol) {
      padding-inline-start: 20px;
    }
    .cc-frame [data-part='editor'] ul {
      list-style: disc;
    }
    .cc-frame [data-part='editor'] ol {
      list-style: decimal;
    }
    .cc-frame [data-part='editor'] a {
      color: var(--demo-accent-fg);
      text-decoration: underline;
    }
    .cc-frame [data-part='editor'] code {
      padding: 0 3px;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-sm);
      background: var(--demo-subtle);
    }
    .cc-frame [data-part='file-list'] {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin: 0;
      padding: 2px 2px 6px;
      list-style: none;
    }
    .cc-frame [data-empty-tortilla-component-name='chip'] {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding-block: 2px;
      padding-inline: 8px 2px;
      border-radius: var(--demo-radius);
      background: var(--demo-muted);
      font-size: 12px;
    }
    .cc-frame [data-empty-tortilla-component-name='chip'] > :is(img, svg) {
      width: 20px;
      height: 20px;
      border-radius: var(--demo-radius-sm);
      object-fit: cover;
    }
    .cc-frame [data-part='file-size'],
    .cc-frame [data-part='count'] {
      color: var(--demo-fg-subtle);
      font-size: 12px;
      font-variant-numeric: tabular-nums;
    }
    .cc-frame [data-part='count'] {
      padding: 0 6px;
    }
    .cc-frame [data-part='count'][data-state='over'] {
      color: var(--demo-danger-fg);
      font-weight: 600;
    }
    .cc-frame [data-part='helper'],
    .cc-frame [data-part='error'] {
      padding: 0 6px;
      font-size: 12px;
    }
    .cc-frame [data-part='error'],
    .cc-frame [data-part='required-indicator'] {
      color: var(--demo-danger-fg);
    }
    .cc-frame [data-part='toolbar'] [role='toolbar'] {
      display: flex;
      gap: 2px;
      overflow-x: auto;
    }
    .cc-frame :is([data-part='toolbar'] button, [data-emoji-menu] [slot='trigger']) {
      display: inline-flex;
      min-width: 28px;
      min-height: 28px;
      align-items: center;
      justify-content: center;
      padding: 0 4px;
      border: 1px solid transparent;
      border-radius: var(--demo-radius);
      background: none;
      color: var(--demo-fg-muted);
      font: inherit;
      cursor: pointer;
    }
    .cc-frame :is([data-part='toolbar'] button, [data-emoji-menu] [slot='trigger']):hover {
      background: var(--demo-muted);
      color: var(--demo-fg);
    }
    /* Drawn inside the button: the toolbar scrolls sideways and would clip a ring outside it. */
    .cc-frame :is([data-part='toolbar'] button, [data-emoji-menu] [slot='trigger']):focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: -2px;
    }
    .cc-frame :is([data-part='toolbar'] button, [data-emoji-menu] [slot='trigger']):disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .cc-frame [data-part='toolbar'] [data-part='format-button'][aria-pressed='true'],
    .cc-frame [data-part='toolbar'] [data-part='format-button'][aria-pressed='true']:hover {
      border-color: var(--demo-accent);
      background: var(--demo-accent-soft);
      color: var(--demo-accent-fg);
    }
    .cc-frame [data-part='close-button'] {
      display: inline-flex;
      width: 24px;
      height: 24px;
      align-items: center;
      justify-content: center;
      padding: 0;
      border: 0;
      border-radius: 9999px;
      background: none;
      color: var(--demo-fg-muted);
      font: inherit;
      font-size: 10px;
      cursor: pointer;
    }
    .cc-frame [data-part='close-button']:hover {
      background: var(--demo-emphasis);
      color: var(--demo-fg);
    }
    .cc-frame [data-part='close-button']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    .cc-frame [data-part='send'] button {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 32px;
      padding: 0 12px;
      border: 0;
      border-radius: var(--demo-radius);
      background: var(--demo-accent);
      color: var(--demo-on-accent);
      font: inherit;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
    }
    .cc-frame [data-part='send'] button:hover:enabled {
      background: var(--demo-accent-hover);
    }
    .cc-frame [data-part='send'] button:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    .cc-frame [data-part='send'] button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    /* Busy is not switched off: the reply is on its way. */
    .cc-frame [data-state='busy'] [data-part='send'] button:disabled {
      opacity: 1;
      cursor: progress;
    }
    .cc-frame [data-part='link-panel'] {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: 6px;
      padding: 6px;
    }
    .cc-frame [data-part='link-panel'] [data-part='helper']:empty {
      display: none;
    }
    .cc-frame [data-part='link-panel'] label {
      display: block;
      font-size: 12px;
    }
    .cc-frame [data-part='link-panel'] input {
      box-sizing: border-box;
      min-height: 30px;
      padding: 0 8px;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius);
      background: var(--demo-surface);
      color: inherit;
      font: inherit;
      font-size: 14px;
    }
    .cc-frame [data-part='link-panel'] input::placeholder {
      color: var(--demo-fg-subtle);
      opacity: 1;
    }
    .cc-frame [data-part='link-panel'] input[aria-invalid='true'] {
      border-color: var(--demo-danger);
    }
    .cc-frame [data-part='link-panel'] [data-part='error'] {
      display: block;
    }
    .cc-frame [data-part='link-action'] button {
      min-height: 30px;
      padding: 0 10px;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius);
      background: var(--demo-surface);
      color: var(--demo-fg);
      font: inherit;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
    }
    .cc-frame [data-part='link-action'] button:hover {
      background: var(--demo-muted);
    }
    .cc-frame [data-action='apply'] button {
      border-color: var(--demo-accent);
      background: var(--demo-accent);
      color: var(--demo-on-accent);
    }
    .cc-frame [data-action='apply'] button:hover {
      border-color: var(--demo-accent-hover);
      background: var(--demo-accent-hover);
    }
    .cc-frame [data-part='link-panel'] :is(input, button):focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    /* The listbox's own list element sits inside the listbox part's box. */
    .cc-frame [data-part='listbox'] [role='listbox'] {
      margin: 0;
      padding: 0;
    }
    .cc-frame :is([data-part='listbox'], [data-emoji-menu] [role='menu']) {
      min-width: 200px;
      margin: 0;
      padding: 4px;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
      background: var(--demo-surface);
      list-style: none;
      box-shadow: var(--demo-shadow);
    }
    .cc-frame :is([data-part='option'], [data-emoji-menu] [role^='menuitem']) {
      display: block;
      padding: 4px 8px;
      border-radius: var(--demo-radius);
      cursor: pointer;
    }
    .cc-frame [data-part='option'][data-state='active'],
    .cc-frame [data-emoji-menu] [role^='menuitem']:is(:hover, :focus) {
      background: var(--demo-muted);
    }
    .cc-frame [data-emoji-menu] [role^='menuitem']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: -2px;
    }
    .cc-frame [data-part='option-description'] {
      display: block;
      color: var(--demo-fg-subtle);
      font-size: 12px;
    }
    .cc-frame [data-part='editor'] [data-part='mention'] {
      padding: 0 3px;
      border-radius: var(--demo-radius-sm);
      background: var(--demo-accent-soft);
      color: var(--demo-accent-fg);
    }
    .cc-frame .cc-log {
      margin: 0;
      padding-inline-start: 20px;
      font-size: 14px;
    }
    .cc-frame .cc-log:empty {
      display: none;
    }
  </style>
  <div class="cc-frame">${content}</div>
`;

/** Plain mode: types, sends with Enter, and checks the box cleared and the transcript grew. */
const play = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const box = canvas.getByRole('textbox');
  const send = canvas.getByRole('button', { name: args.sendLabel ?? 'Send' });
  expect(send).toBeDisabled();
  await userEvent.click(box);
  await userEvent.type(box, 'Hello team');
  await waitFor(() => expect(send).toBeEnabled());
  expect(args.onEmptyTortillaChatComposerInput).toHaveBeenCalled();
  await userEvent.keyboard('{Shift>}{Enter}{/Shift}');
  expect((box as HTMLTextAreaElement).value).toContain('\n');
  expect(args.onEmptyTortillaChatComposerSubmit).not.toHaveBeenCalled();
  await userEvent.keyboard('{Enter}');
  await waitFor(() => expect(args.onEmptyTortillaChatComposerSubmit).toHaveBeenCalledTimes(1));
  expect(args.onEmptyTortillaChatComposerSubmit.mock.calls[0][0].detail.text).toBe('Hello team\n');
  await waitFor(() => expect((box as HTMLTextAreaElement).value).toBe(''));
  await waitFor(() => expect(send).toBeDisabled());
  expect(canvasElement.querySelector('[data-sent-log] li')?.textContent).toBe('Hello team\n');
};

/**
 * Rich mode: types, bolds the text through the built-in toolbar, pastes a payload that the
 * editor must clean, and sends with Enter — the detail carries text and sanitised html.
 */
const richPlay = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const editor = canvas.getByRole('textbox');
  const send = canvas.getByRole('button', { name: args.sendLabel ?? 'Send' });
  expect(send).toBeDisabled();
  expect(canvasElement.querySelector('textarea')).toBeNull();
  await userEvent.click(editor);
  await userEvent.type(editor, 'Hello team');
  await waitFor(() => expect(send).toBeEnabled());
  // Select what was typed and press Bold: the command runs on the editor's real selection.
  const range = document.createRange();
  range.selectNodeContents(editor);
  const selection = window.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(range);
  const bold = canvas.getByRole('button', { name: args.formatLabels?.bold ?? 'Bold' });
  await userEvent.click(bold);
  await waitFor(() => expect(editor.innerHTML).toMatch(/<(b|strong)>/i));
  await waitFor(() => expect(bold).toHaveAttribute('aria-pressed', 'true'));
  // Collapse to the end, then paste a payload: the sanitiser strips the handler and the script.
  selection.selectAllChildren(editor);
  selection.collapseToEnd();
  const payload = new DataTransfer();
  payload.setData(
    'text/html',
    ' <i onclick="window.__pwned = 1">now</i><img src="x" onerror="window.__pwned = 1"><script>window.__pwned = 1</script>',
  );
  payload.setData('text/plain', ' now');
  await userEvent.paste(payload);
  await waitFor(() => expect(editor.textContent).toContain('now'));
  expect(editor.innerHTML).not.toMatch(/onclick|onerror|<img|<script/i);
  expect(args.onEmptyTortillaChatComposerSubmit).not.toHaveBeenCalled();
  await userEvent.keyboard('{Enter}');
  await waitFor(() => expect(args.onEmptyTortillaChatComposerSubmit).toHaveBeenCalledTimes(1));
  const detail = args.onEmptyTortillaChatComposerSubmit.mock.calls[0][0].detail as SubmitDetail;
  expect(detail.text).toContain('Hello team');
  expect(detail.html).toMatch(/<(b|strong)>/i);
  expect(detail.html).toContain('<i>now</i>');
  expect(detail.html).not.toMatch(/onclick|onerror|<img|<script/i);
  expect((window as any).__pwned).toBeUndefined();
  await waitFor(() => expect(editor.textContent).toBe(''));
  await waitFor(() => expect(send).toBeDisabled());
  const logged = canvasElement.querySelector('[data-sent-log] li')!;
  expect(logged.querySelector('b, strong')).not.toBeNull();
  expect(logged.innerHTML).not.toMatch(/onclick|onerror|<img|<script/i);
};

/**
 * The keyboard model, walked with real key presses: the chips above the text come before it,
 * the footer toolbar is one Tab stop (attach first, arrows across every tool, wrapping), and
 * send is its own stop after it. Visual order and Tab order are the same.
 */
const keyboardWalk = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  const box = canvas.getByRole('textbox');
  const toolbar = canvasElement.querySelector<HTMLElement>(
    '[data-part="footer"] [role="toolbar"]',
  )!;
  const tools = Array.from(toolbar.querySelectorAll<HTMLButtonElement>('button')).filter(
    (b) => !b.disabled,
  );
  const send = canvasElement.querySelector<HTMLButtonElement>('[data-part="send"] button')!;
  expect(tools[0]).toHaveAttribute('data-part', 'attach-button');

  const upload = canvasElement.querySelector('empty-tortilla-file-upload') as HTMLElement & {
    addFiles: (files: File[]) => Promise<void>;
  };
  await upload.addFiles([new File(['hello'], 'notes.txt', { type: 'text/plain' })]);
  const remove = await waitFor(() => {
    const el = canvasElement.querySelector<HTMLButtonElement>(
      '[data-part="attachments"] [data-part="close-button"]',
    );
    expect(el).not.toBeNull();
    return el!;
  });

  // A styled story shows a short busy state after the previous send: let it finish.
  const composer = canvasElement.querySelector(
    '[data-empty-tortilla-component-name="chat-composer"]',
  )!;
  await waitFor(() => expect(composer).not.toHaveAttribute('aria-busy'), { timeout: 5000 });
  await userEvent.click(box);
  await userEvent.type(box, 'Walk');
  await waitFor(() => expect(send).toBeEnabled());

  // The chip sits above the text, so it is the stop before it.
  await userEvent.tab({ shift: true });
  expect(remove).toHaveFocus();
  await userEvent.tab();
  expect(box).toHaveFocus();

  // One stop for the whole toolbar; the arrows reach every tool and wrap.
  await userEvent.tab();
  expect(toolbar.contains(document.activeElement)).toBe(true);
  await userEvent.keyboard('{Home}');
  expect(tools[0]).toHaveFocus();
  for (const tool of tools.slice(1)) {
    await userEvent.keyboard('{ArrowRight}');
    expect(tool).toHaveFocus();
  }
  await userEvent.keyboard('{ArrowRight}');
  expect(tools[0]).toHaveFocus();
  await userEvent.keyboard('{End}');
  expect(tools.at(-1)).toHaveFocus();

  // Send is the stop after the toolbar; Shift+Tab comes back to the tool used last.
  await userEvent.tab();
  expect(send).toHaveFocus();
  await userEvent.tab({ shift: true });
  expect(tools.at(-1)).toHaveFocus();
  await userEvent.tab({ shift: true });
  expect(box).toHaveFocus();

  // The chip's remove button works from the keyboard.
  await userEvent.tab({ shift: true });
  expect(remove).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  await waitFor(() =>
    expect(
      canvasElement.querySelector('[data-part="attachments"] [data-part="close-button"]'),
    ).toBeNull(),
  );
};

/**
 * The styled pairs: the mention list opens above the caret and nothing in the footer paints
 * over it; a bare caret turns Code on and ArrowRight steps out of it.
 */
const popupPlay = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  const editor = canvas.getByRole('textbox');
  const composer = canvasElement.querySelector<ComposerEl>('empty-tortilla-chat-composer')!;
  await waitFor(() => expect(composer).not.toHaveAttribute('busy'), { timeout: 5000 });
  await userEvent.click(editor);
  await composer.startMention('@');
  const option = await waitFor(() => {
    const el = canvasElement.querySelector<HTMLElement>('[data-part="option"]');
    expect(el).not.toBeNull();
    expect(el!.getBoundingClientRect().height).toBeGreaterThan(0);
    return el!;
  });
  // The popover positions itself asynchronously: wait for it to settle above the caret.
  await waitFor(() => {
    const box = option.getBoundingClientRect();
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    expect(hit?.closest('[data-part="option"]')).toBe(option);
    const list = canvasElement.querySelector('[data-part="listbox"]')!.getBoundingClientRect();
    // Above the caret's line (the list is anchored to the caret, offset 0).
    const caret = window.getSelection()!.getRangeAt(0).getBoundingClientRect();
    expect(list.bottom).toBeLessThanOrEqual(caret.top + 1);
    expect(list.top).toBeLessThan(editor.getBoundingClientRect().top);
  });
  await userEvent.keyboard('{Escape}');
  await userEvent.keyboard('{Backspace}');

  const code = canvas.getByRole('button', { name: 'Code' });
  await userEvent.keyboard('Run ');
  await userEvent.keyboard('{Control>}e{/Control}');
  await waitFor(() => expect(code).toHaveAttribute('aria-pressed', 'true'));
  await userEvent.keyboard('make');
  await userEvent.keyboard('{ArrowRight}');
  await userEvent.keyboard(' now');
  await waitFor(() =>
    expect(editor.querySelector('code')?.textContent?.replace(/\u200b/g, '')).toBe('make'),
  );
  expect(editor.textContent).toContain('now');
  await composer.clear();
};

/** Bare markup with no styling of its own: the parts in reading order. */
export const Default: Story = {
  render: (args) => html`
    <div data-composer-log-scope>
      <ul data-sent-log aria-label="Sent messages"></ul>
      ${renderComposer(args)}
    </div>
  `,
  play: inTestRunner(play),
};

/**
 * `richText` swaps the textarea for `empty-tortilla-rich-text`. The value and the form value are
 * HTML; `emptyTortillaChatComposerSubmit` carries both `text` and `html`. The formatting buttons in the footer
 * are the component's (`richToolbar`, named through `formatLabels`); the two after them are
 * slotted by the story. Everything pasted or set is sanitised by the editor — try pasting markup
 * with an `onclick` — and the server must still sanitise again: never trust client HTML.
 */
export const RichText: Story = {
  name: 'Rich text',
  args: { richText: true, showCount: true, maxlength: 1000 },
  render: (args) => FRAME(withLog(renderComposer(args, html`${TOOLS()}${PAPER_CLIP}`))),
  play: inTestRunner(async (ctx) => {
    await richPlay(ctx);
    await keyboardWalk(ctx.canvasElement);
  }),
};

export const WithToolbar: Story = {
  name: 'With toolbar actions',
  args: { showCount: true, maxlength: 500 },
  render: (args) =>
    FRAME(withLog(renderComposer(args, html`${TOOLS()}${PAPER_CLIP}${SEND_ICON()}`))),
  play: inTestRunner(async (ctx) => {
    const canvas = within(ctx.canvasElement);
    const toolbar = canvas.getByRole('toolbar', { name: 'Message tools' });
    expect(within(toolbar).getByRole('button', { name: 'Insert emoji' })).toBeInTheDocument();
    expect(canvas.getByRole('button', { name: 'Attach files' })).toBeInTheDocument();
    // The send icon is inside the send button, not a loose child of its host.
    const send = canvas.getByRole('button', { name: 'Send' });
    expect(send.querySelector('svg')).not.toBeNull();
    await play(ctx);
    await keyboardWalk(ctx.canvasElement);
  }),
};

export const Busy: Story = {
  name: 'Busy (a reply streaming in)',
  args: { busy: true, value: 'Can you summarise the thread?' },
  render: (args) => FRAME(withLog(renderComposer(args))),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: 'Sending…' })).toBeDisabled();
    expect(canvas.getByRole('textbox')).toBeEnabled();
    expect(canvas.getByRole('group')).toHaveAttribute('aria-busy', 'true');
  }),
};

export const InAForm: Story = {
  name: 'In a form',
  args: { name: 'message', attachmentsName: 'files', submitForm: true, required: true },
  render: (args) =>
    FRAME(html`
      <form
        @submit=${(e: SubmitEvent) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget as HTMLFormElement);
          const out = (e.currentTarget as HTMLElement).querySelector<HTMLElement>(
            '[data-form-out]',
          )!;
          out.textContent = `message=${JSON.stringify(data.get('message'))} · files=${new Intl.NumberFormat(args.locale).format(data.getAll('files').length)}`;
        }}
      >
        ${renderComposer(args)}
        <p data-form-out style="font: 13px ui-monospace, monospace; margin: 8px 0 0"></p>
      </form>
    `),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const box = canvas.getByRole('textbox');
    await userEvent.click(box);
    await userEvent.type(box, 'Ship it{Enter}');
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-form-out]')!.textContent).toContain(
        'message="Ship it"',
      ),
    );
  }),
};

/**
 * A story-side switch between the two modes; the component takes either at any time. A real
 * `role="switch"` checkbox, drawn as a track and a thumb by each stylesheet.
 */
const modeSwitch = (args: Record<string, any>, cls: string) => html`
  <label class=${cls} data-mode-switch>
    <input
      type="checkbox"
      role="switch"
      .checked=${Boolean(args.richText)}
      @change=${(e: Event) => {
        const input = e.target as HTMLInputElement;
        const el = input
          .closest('[data-composer-demo]')
          ?.querySelector<HTMLElement & { richText?: boolean }>('empty-tortilla-chat-composer');
        if (el) el.richText = input.checked;
      }}
    />
    <span>Formatting</span>
  </label>
`;

/** The keys, as a compact caption under the box. */
const hint = (kbdClass: string, itemClass = '') => html`
  <span data-keyboard-hint class=${itemClass}><kbd class=${kbdClass}>Enter</kbd> sends</span>
  <span class=${itemClass}
    ><kbd class=${kbdClass}>Shift</kbd><kbd class=${kbdClass}>Enter</kbd> new line or list
    item</span
  >
  <span class=${itemClass}><kbd class=${kbdClass}>@</kbd> mentions</span>
  <span class=${itemClass}
    ><kbd class=${kbdClass}>Ctrl</kbd><kbd class=${kbdClass}>K</kbd> adds a link</span
  >
`;

/** The demo channel's recent messages, above the sent ones. */
const THREAD = [
  {
    who: 'Ana Ferreira',
    initials: 'AF',
    at: [9, 12],
    body: html`The back oven is up to temperature again. First batch of corn tortillas goes in now.`,
  },
  {
    who: 'Mei Tan',
    initials: 'MT',
    at: [9, 14],
    body: html`Nice. <span data-mention>@Rui Costa</span> can you pull the masa out of the fridge so
      it warms up?`,
  },
];

const clock = (locale: string | undefined, [h, m]: number[]) =>
  new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(
    new Date(2026, 8, 30, h, m),
  );

type ShellClasses = {
  shell: string;
  header: string;
  channel: string;
  members: string;
  toggle: string;
  body: string;
  thread: string;
  message: string;
  avatar: string;
  meta: string;
  name: string;
  time: string;
  text: string;
  log: string;
  caption: string;
  kbd: string;
  captionItem: string;
};

/**
 * One chat surface for both styled pairs: the channel header with the formatting switch, the
 * thread, the messages you sent, the composer anchored at the bottom and the keys under it.
 * Reading order is visual order, so the Tab order is too.
 */
const CHAT = (
  args: Record<string, any>,
  c: ShellClasses,
  composer: ReturnType<typeof html>,
) => html`
  <section class=${c.shell} data-composer-demo aria-label="Channel dough-room">
    <header class=${c.header}>
      <div>
        <h3 class=${c.channel}>dough-room</h3>
        <p class=${c.members}>
          ${new Intl.NumberFormat(args.locale).format(TEAM.length)} members, kitchen shift
        </p>
      </div>
      ${modeSwitch(args, c.toggle)}
    </header>
    <div class=${c.body} data-composer-log-scope>
      <ol class=${c.thread} aria-label="Earlier messages">
        ${THREAD.map(
          (m) => html`
            <li class=${c.message}>
              <span class=${c.avatar} aria-hidden="true">${m.initials}</span>
              <p class=${c.meta}>
                <span class=${c.name}>${m.who}</span>
                <time class=${c.time}>${clock(args.locale, m.at)}</time>
              </p>
              <p class=${c.text}>${m.body}</p>
            </li>
          `,
        )}
      </ol>
      <ul data-sent-log aria-label="Sent messages" class=${c.log}></ul>
      ${composer}
      <p class=${c.caption}>${hint(c.kbd, c.captionItem)}</p>
    </div>
  </section>
`;

/**
 * The Tailwind rendering of `LAYOUT_CSS`: one grid on the composer's outer element, the
 * composed wrappers flattened with `display: contents`, each part placed in a named area.
 */
const TW_LAYOUT = [
  'relative @container grid grid-cols-[minmax(0,1fr)_auto_auto] items-center',
  "[grid-template-areas:'label_label_label'_'files_files_files'_'field_field_field'_'note_note_note'_'error_error_error'_'link_link_link'_'tools_count_send']",
  '[&>[data-part=attachments]]:contents [&>[data-part=footer]]:contents',
  '[&_[data-part=attachments]_:is(empty-tortilla-file-upload,[data-empty-tortilla-component-name=file-upload],empty-tortilla-field,[data-empty-tortilla-component-name=field],[data-part=control])]:contents',
  '[&_[data-part=attachments]_[data-part=helper]]:hidden',
  '[&[data-mode=plain]_[data-part=field]]:contents',
  '[&[data-mode=plain]_[data-part=field]_:is([data-empty-tortilla-component-name=textarea],empty-tortilla-text-field,[data-empty-tortilla-component-name=text-field],empty-tortilla-field,[data-empty-tortilla-component-name=field],[data-part=control])]:contents',
  '[&_label]:[grid-area:label] [&_[data-part=file-list]]:[grid-area:files]',
  '[&[data-mode=rich]>[data-part=field]]:[grid-area:field] [&_[data-part=input-wrapper]]:[grid-area:field]',
  '[&_[data-part=helper]]:[grid-area:note] [&_[data-part=error]]:[grid-area:error]',
  '[&_[data-part=toolbar]]:[grid-area:tools] [&_[data-part=toolbar]]:min-w-0',
  '[&_[data-part=count]]:[grid-area:count] [&_[data-part=send]]:[grid-area:send]',
  '[&_[data-part=link-panel]]:[grid-area:link] [&_[data-part=send]_[data-part=start-icon]]:inline-flex',
].join(' ');

/** The box draws the focus ring while the text has focus; each button inside draws its own. */
const TW_BOX_FOCUS =
  'has-[:is(textarea,[data-part=editor]):focus-visible]:outline-2 has-[:is(textarea,[data-part=editor]):focus-visible]:outline-offset-2 has-[:is(textarea,[data-part=editor]):focus-visible]:outline-ring';

/**
 * A toolbar button. Its focus ring is drawn inside the button: the toolbar scrolls sideways on
 * a narrow box and would clip a ring drawn outside. A format that is on is a tinted tile with a
 * border, so the state is not carried by colour alone.
 */
const TW_ICON_BUTTON =
  'relative inline-flex h-8 min-w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-transparent px-1.5 text-[15px] text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent-fg disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-colors';

/** The round send button; while busy it stays at full strength and shows the spinner. */
const TW_SEND =
  'inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-accent text-on-accent enabled:hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 [[data-state=busy]_&]:disabled:cursor-progress [[data-state=busy]_&]:disabled:opacity-100 motion-safe:transition-colors motion-safe:enabled:active:scale-95';

/** The rich editor's parts, shared by every Tailwind story in rich mode. */
const TW_RICH = {
  field:
    'relative px-2.5 pb-1 pt-1.5 [&_[data-part=placeholder]]:pointer-events-none [&_[data-part=placeholder]]:absolute [&_[data-part=placeholder]]:start-2.5 [&_[data-part=placeholder]]:top-1.5 [&_[data-part=placeholder]]:text-[15px] [&_[data-part=placeholder]]:leading-6 [&_[data-part=placeholder]]:text-fg-subtle',
  editor:
    'overflow-y-auto text-[15px] leading-6 outline-2 outline-transparent [scrollbar-width:thin] [&_a]:text-accent-fg [&_a]:underline [&_code]:rounded-sm [&_code]:border [&_code]:border-line [&_code]:bg-subtle [&_code]:px-1 [&_code]:font-mono [&_code]:text-[13px] [&_ol]:my-0 [&_ol]:list-decimal [&_ol]:ps-5 [&_ul]:my-0 [&_ul]:list-disc [&_ul]:ps-5 [&_p]:my-0',
  linkPanel:
    'mx-1 my-1 flex flex-wrap items-start gap-2 rounded-md border border-line bg-subtle p-2.5 [&>[data-part=link-action]]:mt-5 [&_[data-part=helper]:empty]:hidden [&>empty-tortilla-text-field]:min-w-48 [&>empty-tortilla-text-field]:flex-1 [&_label]:mb-1 [&_label]:block [&_label]:text-xs [&_label]:leading-4 [&_label]:font-medium [&_[data-part=error]]:mt-1 [&_[data-part=error]]:block [&_[data-part=error]]:text-xs [&_[data-part=error]]:text-danger-fg [&_[data-action=apply]_button]:bg-accent [&_[data-action=apply]_button]:text-on-accent [&_[data-action=apply]_button:hover]:bg-accent-hover',
  linkInput:
    'h-9 w-full rounded-md border border-line-strong bg-surface px-3 text-sm placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-[invalid=true]:border-danger',
  linkButton:
    'h-9 cursor-pointer rounded-md px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-safe:transition-colors',
  mention:
    'mx-px cursor-pointer rounded-sm bg-accent-soft px-1.5 py-px font-medium text-accent-fg [box-decoration-break:clone] selection:bg-accent selection:text-on-accent',
  mentionListbox:
    'm-0 max-h-64 min-w-60 list-none overflow-y-auto rounded-lg border border-line bg-surface p-1 text-sm shadow-md',
  mentionOption:
    'grid cursor-pointer rounded-md px-2.5 py-1.5 data-[state=active]:bg-muted [&_[data-part=option-label]]:font-medium [&_[data-part=option-description]]:text-xs [&_[data-part=option-description]]:text-fg-subtle',
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    richText: true,
    showCount: true,
    maxlength: 2000,
    hideSendLabel: true,
    accept: 'image/*,.pdf,.txt',
    outerClass: `${TW_LAYOUT} ${TW_BOX_FOCUS} group/composer gap-x-0.5 rounded-lg border border-line-strong bg-surface p-2 shadow-sm data-[drag-over=true]:border-dashed data-[drag-over=true]:border-accent data-[drag-over=true]:bg-accent-soft data-[state=disabled]:opacity-50 data-[state=invalid]:border-danger [&_[data-part=file-list]]:m-0 [&_[data-part=file-list]]:flex [&_[data-part=file-list]]:list-none [&_[data-part=file-list]]:flex-wrap [&_[data-part=file-list]]:gap-2 [&_[data-part=file-list]]:p-1 [&_[data-part=file-list]]:pb-2 [&>[data-part=field]_[data-part=helper]]:px-2.5 [&>[data-part=field]_[data-part=helper]]:text-xs [&>[data-part=field]_[data-part=helper]]:text-fg-subtle [&>[data-part=field]_[data-part=error]]:px-2.5 [&>[data-part=field]_[data-part=error]]:text-xs [&>[data-part=field]_[data-part=error]]:text-danger-fg`,
    fieldClass: TW_RICH.field,
    textareaClass:
      'block w-full resize-none border-0 bg-transparent px-2.5 pb-1 pt-1.5 text-[15px] leading-6 outline-2 outline-transparent placeholder:text-fg-subtle',
    editorClass: TW_RICH.editor,
    countClass:
      'whitespace-nowrap px-2 text-xs tabular-nums text-fg-subtle data-[state=over]:font-semibold data-[state=over]:text-danger-fg',
    attachmentsClass: 'contents',
    attachButtonClass: `${TW_ICON_BUTTON} group-data-[drag-over=true]/composer:bg-accent-soft group-data-[drag-over=true]/composer:text-accent-fg`,
    chipClass:
      'relative inline-grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 rounded-md bg-muted py-1.5 ps-1.5 pe-1 text-xs [&>svg]:row-span-2 [&>svg]:h-9 [&>svg]:w-9 [&>svg]:rounded-sm [&>svg]:bg-surface [&>svg]:p-2 [&>svg]:text-accent-fg [&_[data-part=file-name]]:col-start-2 [&_[data-part=file-name]]:max-w-40 [&_[data-part=file-name]]:truncate [&_[data-part=file-name]]:font-medium [&_[data-part=file-size]]:col-start-2 [&_[data-part=file-size]]:text-xs [&_[data-part=file-size]]:tabular-nums [&_[data-part=file-size]]:text-fg-subtle [&_[data-part=close-button]]:col-start-3 [&_[data-part=close-button]]:row-span-2 [&_[data-part=close-button]]:row-start-1 [&_[data-part=close-button]]:inline-flex [&_[data-part=close-button]]:h-6 [&_[data-part=close-button]]:w-6 [&_[data-part=close-button]]:cursor-pointer [&_[data-part=close-button]]:items-center [&_[data-part=close-button]]:justify-center [&_[data-part=close-button]]:rounded-full [&_[data-part=close-button]]:text-[10px] [&_[data-part=close-button]]:text-fg-muted [&_[data-part=close-button]:hover]:bg-emphasis [&_[data-part=close-button]:hover]:text-fg [&_[data-part=close-button]:focus-visible]:outline-2 [&_[data-part=close-button]:focus-visible]:outline-offset-2 [&_[data-part=close-button]:focus-visible]:outline-ring [&:has(>img)]:block [&:has(>img)]:h-16 [&:has(>img)]:w-16 [&:has(>img)]:overflow-hidden [&:has(>img)]:p-0 [&>img]:h-full [&>img]:w-full [&>img]:object-cover [&:has(>img)_:is([data-part=file-name],[data-part=file-size])]:sr-only [&:has(>img)_[data-part=close-button]]:absolute [&:has(>img)_[data-part=close-button]]:end-1 [&:has(>img)_[data-part=close-button]]:top-1 [&:has(>img)_[data-part=close-button]]:bg-fg [&:has(>img)_[data-part=close-button]]:text-canvas [&:has(>img)_[data-part=close-button]]:opacity-0 motion-safe:[&:has(>img)_[data-part=close-button]]:transition-opacity [&:has(>img):hover_[data-part=close-button]]:opacity-100 [&:has(>img):focus-within_[data-part=close-button]]:opacity-100 [@media(hover:none)]:[&:has(>img)_[data-part=close-button]]:opacity-100',
    footerClass: 'contents',
    toolbarClass:
      'flex min-w-0 flex-nowrap items-center gap-0.5 overflow-x-auto [scrollbar-width:none] @max-[28rem]:scroll-pe-7 @max-[28rem]:pe-7 @max-[28rem]:mask-r-from-[calc(100%-28px)] rtl:@max-[28rem]:mask-r-from-100% rtl:@max-[28rem]:mask-l-from-[calc(100%-28px)] [&>[data-emoji-menu]]:relative [&>[data-emoji-menu]]:inline-flex [&>:is([data-part=attach-button]+button,[data-command=link],[data-command=bulletList],[data-command=numberedList]+*)]:ms-[9px] [&>:is([data-part=attach-button]+button,[data-command=link],[data-command=bulletList],[data-command=numberedList]+*)]:before:absolute [&>:is([data-part=attach-button]+button,[data-command=link],[data-command=bulletList],[data-command=numberedList]+*)]:before:inset-y-2 [&>:is([data-part=attach-button]+button,[data-command=link],[data-command=bulletList],[data-command=numberedList]+*)]:before:-start-[5.5px] [&>:is([data-part=attach-button]+button,[data-command=link],[data-command=bulletList],[data-command=numberedList]+*)]:before:w-px [&>:is([data-part=attach-button]+button,[data-command=link],[data-command=bulletList],[data-command=numberedList]+*)]:before:bg-line',
    formatButtonClass: TW_ICON_BUTTON,
    sendClass: `${TW_SEND} ms-1`,
    linkPanelClass: TW_RICH.linkPanel,
    linkInputClass: TW_RICH.linkInput,
    linkButtonClass: TW_RICH.linkButton,
    mentionClass: TW_RICH.mention,
    mentionListboxClass: TW_RICH.mentionListbox,
    mentionOptionClass: TW_RICH.mentionOption,
  },
  render: (args) =>
    CHAT(
      args,
      {
        shell: 'mx-auto grid max-w-xl rounded-lg border border-line bg-surface font-sans shadow-sm',
        header:
          'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-4 py-3',
        channel:
          "m-0 text-[15px] font-semibold before:me-0.5 before:text-fg-subtle before:content-['#']",
        members: 'm-0 text-xs text-fg-subtle',
        toggle:
          'inline-flex min-h-6 cursor-pointer select-none items-center gap-2 text-[13px] leading-6 font-medium [&>input]:relative [&>input]:m-0 [&>input]:h-6 [&>input]:w-11 [&>input]:shrink-0 [&>input]:cursor-pointer [&>input]:appearance-none [&>input]:rounded-full [&>input]:bg-line-strong [&>input:checked]:bg-accent [&>input]:before:absolute [&>input]:before:start-0.5 [&>input]:before:top-0.5 [&>input]:before:h-5 [&>input]:before:w-5 [&>input]:before:rounded-full [&>input]:before:bg-surface [&>input]:before:shadow-sm [&>input:checked]:before:start-[22px] [&>input:focus-visible]:outline-2 [&>input:focus-visible]:outline-offset-2 [&>input:focus-visible]:outline-ring motion-safe:[&>input]:transition-colors motion-safe:[&>input]:before:transition-[inset-inline-start]',
        body: 'grid gap-4 p-3 sm:p-4',
        thread: 'm-0 grid list-none gap-4 p-0',
        message: 'grid grid-cols-[2rem_minmax(0,1fr)] gap-x-2.5',
        avatar:
          'row-span-2 grid h-8 w-8 place-items-center rounded-full bg-muted text-xs font-semibold',
        meta: 'm-0 flex flex-wrap items-baseline gap-x-2 text-[13px]',
        name: 'font-semibold',
        time: 'text-xs text-fg-subtle',
        text: 'm-0 text-sm leading-6 text-fg-muted [&_[data-mention]]:mx-px [&_[data-mention]]:rounded-sm [&_[data-mention]]:bg-accent-soft [&_[data-mention]]:px-1.5 [&_[data-mention]]:py-px [&_[data-mention]]:font-medium [&_[data-mention]]:text-accent-fg [&_[data-mention]]:[box-decoration-break:clone]',
        log: 'm-0 grid list-none gap-2 p-0 empty:hidden [&>li]:max-w-[85%] [&>li]:justify-self-end [&>li]:rounded-xl [&>li]:rounded-ee-sm [&>li]:bg-accent [&>li]:px-3.5 [&>li]:py-2 [&>li]:text-sm [&>li]:leading-6 [&>li]:text-on-accent [&_a]:underline [&_code]:rounded-sm [&_code]:bg-on-accent [&_code]:px-1 [&_code]:font-mono [&_code]:text-[13px] [&_code]:text-accent [&_ol]:list-decimal [&_ol]:ps-5 [&_p]:m-0 [&_ul]:list-disc [&_ul]:ps-5 [&_[data-part=mention]]:rounded-sm [&_[data-part=mention]]:bg-on-accent [&_[data-part=mention]]:px-1.5 [&_[data-part=mention]]:py-px [&_[data-part=mention]]:font-semibold [&_[data-part=mention]]:text-accent',
        caption: 'm-0 -mt-2 flex flex-wrap gap-x-4 gap-y-1 px-3 text-xs text-fg-subtle',
        kbd: 'me-0.5 rounded-sm border border-line-strong bg-subtle px-1 py-px font-sans text-xs text-fg',
        captionItem: 'whitespace-nowrap',
      },
      renderComposer(
        args,
        html`${TOOLS(TW_ICON_BUTTON, {
          panel: 'z-30 rounded-lg border border-line bg-surface p-1 shadow-md',
          menu: 'grid min-w-64 grid-cols-2 gap-0.5',
          item: 'flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-start text-sm hover:bg-muted focus:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&_[data-emoji]]:text-lg',
        })}${PAPER_CLIP}${SEND_ICON(
          'group-data-[state=busy]/composer:hidden',
          'hidden group-data-[state=busy]/composer:inline-flex [&>span]:block [&>span]:rounded-full [&>span]:border-2 [&>span]:border-current [&>span]:border-e-transparent motion-safe:[&>span]:animate-spin',
        )}`,
        { busy: true },
      ),
    ),
  play: inTestRunner(async (ctx) => {
    await richPlay(ctx);
    await keyboardWalk(ctx.canvasElement);
    await popupPlay(ctx.canvasElement);
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: {
    richText: true,
    showCount: true,
    maxlength: 2000,
    hideSendLabel: true,
    accept: 'image/*,.pdf,.txt',
  },
  render: (args) => html`
    <style>
      ${LAYOUT_CSS('.composer-css')} .composer-css {
        display: grid;
        max-width: 576px;
        margin: 0 auto;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        font-family: ui-sans-serif, system-ui, sans-serif;
        line-height: 1.5;
      }
      /* No reset is loaded with this story: the sizes below count the border in. */
      .composer-css,
      .composer-css *,
      .composer-css *::before,
      .composer-css *::after {
        box-sizing: border-box;
      }
      .composer-css [data-empty-tortilla-component-name='chat-composer'] {
        column-gap: 2px;
        padding: 8px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      /* The box draws the ring while the text has focus; each button draws its own. */
      .composer-css
        [data-empty-tortilla-component-name='chat-composer']:has(
          :is(textarea, [data-part='editor']):focus-visible
        ) {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .composer-css [data-empty-tortilla-component-name='chat-composer'][data-drag-over='true'] {
        border-style: dashed;
        border-color: var(--demo-accent);
        background: var(--demo-accent-soft);
      }
      .composer-css [data-empty-tortilla-component-name='chat-composer'][data-state='disabled'] {
        opacity: 0.5;
      }
      .composer-css [data-empty-tortilla-component-name='chat-composer'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }

      /* The text: rich editor or plain textarea, same metrics. */
      .composer-css [data-mode='rich'] > [data-part='field'] {
        position: relative;
        padding: 6px 10px 4px;
      }
      .composer-css textarea[data-part='input'],
      .composer-css [data-part='editor'] {
        display: block;
        width: 100%;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 15px;
        line-height: 24px;
        outline: 2px solid transparent;
        resize: none;
        scrollbar-width: thin;
      }
      .composer-css textarea[data-part='input'] {
        padding: 6px 10px 4px;
      }
      .composer-css textarea[data-part='input']::placeholder,
      .composer-css [data-part='placeholder'] {
        color: var(--demo-fg-subtle);
        opacity: 1;
      }
      .composer-css [data-part='placeholder'] {
        position: absolute;
        top: 6px;
        inset-inline-start: 10px;
        pointer-events: none;
        font-size: 15px;
        line-height: 24px;
      }
      .composer-css [data-part='editor'] :is(p, ul, ol) {
        margin: 0;
      }
      .composer-css [data-part='editor'] :is(ul, ol) {
        padding-inline-start: 20px;
      }
      .composer-css [data-part='editor'] ul {
        list-style: disc;
      }
      .composer-css [data-part='editor'] ol {
        list-style: decimal;
      }
      .composer-css [data-part='editor'] a {
        color: var(--demo-accent-fg);
        text-decoration: underline;
      }
      .composer-css [data-part='editor'] code {
        padding: 0 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-sm);
        background: var(--demo-subtle);
        font-family: ui-monospace, monospace;
        font-size: 13px;
      }
      .composer-css [data-part='field'] :is([data-part='helper'], [data-part='error']) {
        padding: 0 10px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .composer-css [data-part='field'] [data-part='error'] {
        color: var(--demo-danger-fg);
      }

      /* Attachments: files as two-line chips, images as square tiles. */
      .composer-css [data-part='file-list'] {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin: 0;
        padding: 4px 4px 8px;
        list-style: none;
      }
      .composer-css [data-part='file-item'] [data-empty-tortilla-component-name='chip'] {
        position: relative;
        display: inline-grid;
        grid-template-columns: auto minmax(0, 1fr) auto;
        align-items: center;
        column-gap: 10px;
        padding-block: 6px;
        padding-inline: 6px 4px;
        border-radius: var(--demo-radius);
        background: var(--demo-muted);
        font-size: 12px;
        line-height: 16px;
      }
      .composer-css [data-empty-tortilla-component-name='chip'] > svg {
        grid-row: span 2;
        width: 36px;
        height: 36px;
        padding: 8px;
        border-radius: var(--demo-radius-sm);
        background: var(--demo-surface);
        color: var(--demo-accent-fg);
      }
      .composer-css [data-part='file-name'] {
        grid-column: 2;
        max-width: 160px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-weight: 500;
      }
      .composer-css [data-part='file-size'] {
        grid-column: 2;
        font-size: 12px;
        line-height: 16px;
        font-variant-numeric: tabular-nums;
        color: var(--demo-fg-subtle);
      }
      .composer-css [data-part='close-button'] {
        grid-column: 3;
        grid-row: 1 / span 2;
        display: inline-flex;
        width: 24px;
        height: 24px;
        align-items: center;
        justify-content: center;
        padding: 0;
        border: 0;
        border-radius: 9999px;
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 10px;
        cursor: pointer;
      }
      .composer-css [data-part='close-button']:hover {
        background: var(--demo-emphasis);
        color: var(--demo-fg);
      }
      .composer-css [data-part='close-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .composer-css [data-part='file-item'] [data-empty-tortilla-component-name='chip']:has(> img) {
        display: block;
        width: 64px;
        height: 64px;
        padding: 0;
        overflow: hidden;
      }
      .composer-css [data-part='file-item'] [data-empty-tortilla-component-name='chip'] > img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .composer-css
        [data-part='file-item']
        [data-empty-tortilla-component-name='chip']:has(> img)
        :is([data-part='file-name'], [data-part='file-size']) {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
      }
      /* On a photo: the inverse pair, readable over any picture in either theme. */
      .composer-css
        [data-part='file-item']
        [data-empty-tortilla-component-name='chip']:has(> img)
        [data-part='close-button']:not(:hover) {
        background: var(--demo-fg);
        color: var(--demo-bg);
      }
      .composer-css
        [data-part='file-item']
        [data-empty-tortilla-component-name='chip']:has(> img)
        [data-part='close-button'] {
        position: absolute;
        top: 4px;
        inset-inline-end: 4px;
        opacity: 0;
      }
      .composer-css
        [data-part='file-item']
        [data-empty-tortilla-component-name='chip']:has(> img):is(:hover, :focus-within)
        [data-part='close-button'] {
        opacity: 1;
      }
      @media (hover: none) {
        .composer-css
          [data-part='file-item']
          [data-empty-tortilla-component-name='chip']:has(> img)
          [data-part='close-button'] {
          opacity: 1;
        }
      }

      /* Footer: attach, formatting and actions, count, send. */
      .composer-css [data-part='toolbar'] [role='toolbar'] {
        display: flex;
        flex-wrap: nowrap;
        align-items: center;
        gap: 2px;
        min-width: 0;
        overflow-x: auto;
        scrollbar-width: none;
      }
      /* A narrow box scrolls its tools sideways: fade the far edge, and keep the tool in use
         clear of the fade. */
      @container (max-width: 28rem) {
        .composer-css [data-part='toolbar'] [role='toolbar'] {
          padding-inline-end: 28px;
          scroll-padding-inline-end: 28px;
          /* A mask: only the alpha of its opaque stop counts. */
          mask-image: linear-gradient(to right, var(--demo-fg) calc(100% - 28px), transparent);
        }
        .composer-css [data-part='toolbar'] [role='toolbar']:dir(rtl) {
          /* A mask: only the alpha of its opaque stop counts. */
          mask-image: linear-gradient(to left, var(--demo-fg) calc(100% - 28px), transparent);
        }
      }
      .composer-css
        :is([data-part='toolbar'] [role='toolbar'] > button, [data-emoji-menu] [slot='trigger']) {
        position: relative;
        display: inline-flex;
        flex: none;
        min-width: 32px;
        height: 32px;
        align-items: center;
        justify-content: center;
        padding: 0 6px;
        border: 1px solid transparent;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 15px;
        cursor: pointer;
      }
      .composer-css
        :is(
          [data-part='toolbar'] [role='toolbar'] > button,
          [data-emoji-menu] [slot='trigger']
        ):hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .composer-css [data-drag-over='true'] [data-part='attach-button'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      /* On at the caret: a tinted tile with a border, so colour is not the only cue. */
      .composer-css [role='toolbar'] > [data-part='format-button'][aria-pressed='true'],
      .composer-css [role='toolbar'] > [data-part='format-button'][aria-pressed='true']:hover {
        border-color: var(--demo-accent);
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      /* Drawn inside the button: the toolbar scrolls sideways and would clip a ring outside. */
      .composer-css
        :is(
          [data-part='toolbar'] [role='toolbar'] > button,
          [data-emoji-menu] [slot='trigger']
        ):focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .composer-css
        :is(
          [data-part='toolbar'] [role='toolbar'] > button,
          [data-emoji-menu] [slot='trigger']
        ):disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .composer-css
        [role='toolbar']
        > :is(
          [data-part='attach-button'] + button,
          [data-command='link'],
          [data-command='bulletList'],
          [data-command='numberedList'] + *
        ) {
        margin-inline-start: 9px;
      }
      .composer-css
        [role='toolbar']
        > :is(
          [data-part='attach-button'] + button,
          [data-command='link'],
          [data-command='bulletList'],
          [data-command='numberedList'] + *
        )::before {
        content: '';
        position: absolute;
        top: 8px;
        bottom: 8px;
        inset-inline-start: -5.5px;
        width: 1px;
        background: var(--demo-line);
      }
      .composer-css [data-part='count'] {
        padding: 0 8px;
        white-space: nowrap;
        font-size: 12px;
        line-height: 16px;
        font-variant-numeric: tabular-nums;
        color: var(--demo-fg-subtle);
      }
      .composer-css [data-part='count'][data-state='over'] {
        color: var(--demo-danger-fg);
        font-weight: 600;
      }
      .composer-css [data-part='send'] button {
        display: inline-flex;
        width: 36px;
        height: 36px;
        margin-inline-start: 4px;
        align-items: center;
        justify-content: center;
        padding: 0;
        border: 0;
        border-radius: 9999px;
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font: inherit;
        cursor: pointer;
      }
      .composer-css [data-part='send'] button:hover:enabled {
        background: var(--demo-accent-hover);
      }
      .composer-css [data-part='send'] button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      /* Busy is not switched off: it stays at full strength and shows the spinner. */
      .composer-css [data-state='busy'] [data-part='send'] button:disabled {
        opacity: 1;
        cursor: progress;
      }
      .composer-css [data-part='send'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .composer-css .send-spinner,
      .composer-css [data-state='busy'] .send-arrow {
        display: none;
      }
      .composer-css [data-state='busy'] .send-spinner {
        display: inline-flex;
      }
      .composer-css .send-spinner > span {
        display: block;
        border: 2px solid currentColor;
        border-inline-end-color: transparent;
        border-radius: 9999px;
      }
      @keyframes composer-spin {
        to {
          transform: rotate(360deg);
        }
      }

      /* The channel around the composer. */
      .composer-css .chat-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px 16px;
        padding: 12px 16px;
        border-bottom: 1px solid var(--demo-line);
      }
      .composer-css .chat-channel {
        margin: 0;
        font-size: 15px;
        font-weight: 600;
      }
      .composer-css .chat-channel::before {
        content: '#';
        margin-inline-end: 2px;
        color: var(--demo-fg-subtle);
      }
      .composer-css .chat-members {
        margin: 0;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .composer-css [data-mode-switch] {
        display: inline-flex;
        min-height: 24px;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        line-height: 24px;
        font-weight: 500;
        cursor: pointer;
        user-select: none;
      }
      .composer-css [data-mode-switch] input {
        position: relative;
        flex: none;
        width: 44px;
        height: 24px;
        margin: 0;
        border: 0;
        border-radius: 9999px;
        background: var(--demo-line-strong);
        appearance: none;
        cursor: pointer;
      }
      .composer-css [data-mode-switch] input::before {
        content: '';
        position: absolute;
        top: 2px;
        inset-inline-start: 2px;
        width: 20px;
        height: 20px;
        border-radius: 9999px;
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      .composer-css [data-mode-switch] input:checked {
        background: var(--demo-accent);
      }
      .composer-css [data-mode-switch] input:checked::before {
        inset-inline-start: 22px;
      }
      .composer-css [data-mode-switch] input:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .composer-css .chat-body {
        display: grid;
        gap: 16px;
        padding: 12px;
      }
      @media (min-width: 40rem) {
        .composer-css .chat-body {
          padding: 16px;
        }
      }
      .composer-css .chat-thread {
        display: grid;
        gap: 16px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .composer-css .chat-message {
        display: grid;
        grid-template-columns: 32px minmax(0, 1fr);
        column-gap: 10px;
      }
      .composer-css .chat-avatar {
        grid-row: span 2;
        display: grid;
        width: 32px;
        height: 32px;
        place-items: center;
        border-radius: 9999px;
        background: var(--demo-muted);
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
      }
      .composer-css .chat-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        column-gap: 8px;
        margin: 0;
        font-size: 13px;
      }
      .composer-css .chat-name {
        font-weight: 600;
      }
      .composer-css .chat-time {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .composer-css .chat-text {
        margin: 0;
        font-size: 14px;
        line-height: 24px;
        color: var(--demo-fg-muted);
      }
      /* Mention chips: a pill on the line box (one pixel of padding, so nothing clips). */
      .composer-css :is(.chat-text [data-mention], [data-part='editor'] [data-part='mention']) {
        margin: 0 1px;
        padding: 1px 6px;
        border-radius: var(--demo-radius-sm);
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 500;
        box-decoration-break: clone;
        -webkit-box-decoration-break: clone;
      }
      .composer-css [data-part='editor'] [data-part='mention'] {
        cursor: pointer;
      }
      /* A chip selected whole (Shift+Arrow, or a click) reads as selected. */
      .composer-css [data-part='editor'] [data-part='mention']::selection {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .composer-css .chat-caption {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 16px;
        margin: -8px 0 0;
        padding: 0 12px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .composer-css .chat-caption > span {
        white-space: nowrap;
      }
      .composer-css .chat-caption kbd {
        margin-inline-end: 2px;
        padding: 1px 4px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-sm);
        background: var(--demo-subtle);
        color: var(--demo-fg);
        font:
          12px/16px ui-sans-serif,
          system-ui,
          sans-serif;
      }

      /* The link panel, between the text and the footer. */
      .composer-css [data-part='link-panel'] {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: 8px;
        margin: 4px;
        padding: 10px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius);
        background: var(--demo-subtle);
      }
      .composer-css [data-part='link-panel'] > empty-tortilla-text-field {
        flex: 1;
        min-width: 12rem;
      }
      .composer-css [data-part='link-panel'] label {
        display: block;
        margin-bottom: 4px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
      }
      .composer-css [data-part='link-panel'] input {
        width: 100%;
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: inherit;
        font: inherit;
        font-size: 14px;
      }
      .composer-css [data-part='link-panel'] input::placeholder {
        color: var(--demo-fg-subtle);
        opacity: 1;
      }
      .composer-css [data-part='link-panel'] input[aria-invalid='true'] {
        border-color: var(--demo-danger);
      }
      .composer-css [data-part='link-panel'] [data-part='helper']:empty {
        display: none;
      }
      .composer-css [data-part='link-panel'] [data-part='error'] {
        display: block;
        margin-top: 4px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
      /* Level with the input: below the 16px label and its 4px gap. */
      .composer-css [data-part='link-action'] {
        margin-top: 20px;
      }
      .composer-css [data-part='link-action'] button {
        height: 36px;
        padding: 0 12px;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
      }
      .composer-css [data-part='link-action'] button:hover {
        background: var(--demo-muted);
      }
      .composer-css [data-action='apply'] button {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .composer-css [data-action='apply'] button:hover {
        background: var(--demo-accent-hover);
      }
      .composer-css [data-part='link-panel'] :is(input, button):focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }

      /* Pop-ups: the mention list and the emoji menu. */
      /* The listbox's own list element sits inside the listbox part's box. */
      .composer-css [data-part='listbox'] [role='listbox'] {
        margin: 0;
        padding: 0;
      }
      .composer-css [data-part='listbox'] {
        min-width: 240px;
        max-height: 256px;
        margin: 0;
        padding: 4px;
        overflow-y: auto;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        list-style: none;
        box-shadow: var(--demo-shadow);
        font-size: 14px;
        line-height: 20px;
      }
      .composer-css [data-part='option'] {
        display: grid;
        padding: 6px 10px;
        border-radius: var(--demo-radius);
        cursor: pointer;
      }
      .composer-css [data-part='option'][data-state='active'] {
        background: var(--demo-muted);
      }
      .composer-css [data-part='option-label'] {
        font-weight: 500;
      }
      .composer-css [data-part='option-description'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .composer-css [data-emoji-menu] {
        position: relative;
        display: inline-flex;
      }
      .composer-css [data-emoji-menu] [data-part='panel'] {
        z-index: 30;
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .composer-css [data-emoji-menu] [role='menu'] {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 2px;
        min-width: 256px;
      }
      .composer-css [data-emoji-menu] [data-empty-tortilla-component-name='menu-item'] {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 10px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        cursor: pointer;
      }
      .composer-css
        [data-emoji-menu]
        [data-empty-tortilla-component-name='menu-item']:is(:hover, :focus) {
        background: var(--demo-muted);
      }
      .composer-css
        [data-emoji-menu]
        [data-empty-tortilla-component-name='menu-item']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .composer-css [data-emoji] {
        font-size: 18px;
        line-height: 28px;
      }

      /* The messages you sent, as bubbles above the box. */
      .composer-css [data-sent-log] {
        display: grid;
        gap: 8px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .composer-css [data-sent-log]:empty {
        display: none;
      }
      .composer-css [data-sent-log] > li {
        justify-self: end;
        max-width: 85%;
        padding: 8px 14px;
        border-radius: var(--demo-radius-xl);
        border-end-end-radius: var(--demo-radius-sm);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font-size: 14px;
        line-height: 24px;
      }
      .composer-css [data-sent-log] :is(p, ul, ol) {
        margin: 0;
      }
      .composer-css [data-sent-log] :is(ul, ol) {
        padding-inline-start: 20px;
      }
      .composer-css [data-sent-log] a {
        color: inherit;
        text-decoration: underline;
      }
      .composer-css [data-sent-log] ul {
        list-style: disc;
      }
      .composer-css [data-sent-log] ol {
        list-style: decimal;
      }
      /* On the accent bubble: the same pair the other way round. */
      .composer-css [data-sent-log] :is(code, [data-part='mention']) {
        border-radius: var(--demo-radius-sm);
        background: var(--demo-on-accent);
        color: var(--demo-accent);
      }
      .composer-css [data-sent-log] [data-part='mention'] {
        padding: 1px 6px;
        font-weight: 600;
      }
      .composer-css [data-sent-log] code {
        padding: 0 4px;
        font-family: ui-monospace, monospace;
        font-size: 13px;
      }

      @media (prefers-reduced-motion: no-preference) {
        .composer-css
          :is(
            [data-part='toolbar'] [role='toolbar'] > button,
            [data-emoji-menu] [slot='trigger'],
            [data-part='link-action'] button,
            [data-part='send'] button,
            [data-mode-switch] input
          ) {
          transition:
            background-color 0.15s,
            border-color 0.15s,
            color 0.15s;
        }
        .composer-css [data-part='send'] button:active:enabled {
          transform: scale(0.95);
        }
        .composer-css [data-mode-switch] input::before {
          transition: inset-inline-start 0.15s;
        }
        .composer-css
          [data-part='file-item']
          [data-empty-tortilla-component-name='chip']:has(> img)
          [data-part='close-button'] {
          transition: opacity 0.15s;
        }
        .composer-css .send-spinner > span {
          animation: composer-spin 1s linear infinite;
        }
      }
    </style>
    ${CHAT(
      args,
      {
        shell: 'composer-css',
        header: 'chat-head',
        channel: 'chat-channel',
        members: 'chat-members',
        toggle: '',
        body: 'chat-body',
        thread: 'chat-thread',
        message: 'chat-message',
        avatar: 'chat-avatar',
        meta: 'chat-meta',
        name: 'chat-name',
        time: 'chat-time',
        text: 'chat-text',
        log: '',
        caption: 'chat-caption',
        kbd: '',
        captionItem: '',
      },
      renderComposer(args, html`${TOOLS()}${PAPER_CLIP}${SEND_ICON()}`, { busy: true }),
    )}
  `,
  play: inTestRunner(async (ctx) => {
    await richPlay(ctx);
    await keyboardWalk(ctx.canvasElement);
    await popupPlay(ctx.canvasElement);
  }),
};

// ── Attachments with per-file state ────────────────────────────────────────
//
// The composer's chips are its composed file-upload's, so the file-upload's per-file state
// reaches them unchanged: the page uploads each attached file and reports back with
// `setFileState()` on that file-upload. This stand-in "uploads" in steps and fails a file when
// the story's "Make uploads fail" box is ticked, or when its name contains "fail".
// Every chip shows its state as text and a percentage, and `done`/`error` are announced.

type FileUploadHost = HTMLElement & {
  setFileState: (f: File, s: string, d?: { message?: string; progress?: number }) => Promise<void>;
};

const uploadedAttachments = new WeakSet<File>();
const uploadAttachments = (e: CustomEvent<{ files: File[] }>) => {
  const composer = e.target as HTMLElement;
  const upload = composer.querySelector<FileUploadHost>('empty-tortilla-file-upload');
  if (!upload) return;
  const failBox = composer
    .closest('[data-attach-demo]')
    ?.querySelector<HTMLInputElement>('[data-fail-uploads]');
  const fail = (file: File) => Boolean(failBox?.checked) || /fail/i.test(file.name);
  for (const file of e.detail.files) {
    if (uploadedAttachments.has(file)) continue;
    uploadedAttachments.add(file);
    let progress = 0;
    upload.setFileState(file, 'uploading', { progress });
    const tick = setInterval(() => {
      progress = Math.min(1, progress + 0.25);
      if (progress < 1) {
        upload.setFileState(file, 'uploading', { progress });
        return;
      }
      clearInterval(tick);
      if (fail(file)) {
        upload.setFileState(file, 'error', { message: 'Upload failed — remove it and try again.' });
      } else {
        upload.setFileState(file, 'done');
      }
    }, 400);
  }
};

/** A file attached through the picker shows "Uploading", then "Done"; a "fail" file errors. */
const attachmentPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const input = canvasElement.querySelector<HTMLInputElement>('input[type="file"]')!;
  await userEvent.upload(input, [
    new File(['menu'], 'menu.pdf', { type: 'application/pdf' }),
    new File(['x'], 'fail-photo.txt', { type: 'text/plain' }),
  ]);
  const items = () => [...canvasElement.querySelectorAll<HTMLElement>('[data-part="file-item"]')];
  await waitFor(() => expect(items()).toHaveLength(2));
  await waitFor(() => expect(items()[0]).toHaveAttribute('data-state', 'uploading'));
  await waitFor(
    () => {
      expect(items()[0]).toHaveAttribute('data-state', 'done');
      expect(items()[1]).toHaveAttribute('data-state', 'error');
    },
    { timeout: 4000 },
  );
  expect(within(items()[1]).getByText(/Upload failed/)).toBeVisible();
};

/**
 * Each attached file shows its upload state as text and a percentage. Attach any file to watch
 * it upload; tick "Make uploads fail" first to see the error state instead.
 */
export const TailwindAttachmentStates: Story = {
  name: 'Tailwind — Attachment states',
  parameters: { tailwind: true },
  args: {
    placeholder: 'Message #kitchen',
    hideSendLabel: true,
    maxFiles: 4,
    outerClass: `${TW_BOX_FOCUS} flex w-full max-w-xl flex-col gap-1 rounded-lg border border-line-strong bg-surface p-2 font-sans shadow-sm [&_[data-part=file-list]]:m-0 [&_[data-part=file-list]]:flex [&_[data-part=file-list]]:list-none [&_[data-part=file-list]]:flex-wrap [&_[data-part=file-list]]:gap-2 [&_[data-part=file-list]]:p-1 [&_[data-part=file-item][data-state=done]_[data-empty-tortilla-component-name=chip]]:border-success [&_[data-part=file-item][data-state=done]_[data-part=file-status]]:bg-success [&_[data-part=file-item][data-state=done]_[data-part=file-status]]:text-on-success [&_[data-part=file-item][data-state=error]_[data-empty-tortilla-component-name=chip]]:border-danger [&_[data-part=file-item][data-state=error]_[data-empty-tortilla-component-name=chip]]:bg-danger-soft [&_[data-part=file-item][data-state=error]_[data-part=file-status]]:bg-danger [&_[data-part=file-item][data-state=error]_[data-part=file-status]]:text-on-danger`,
    textareaClass:
      'block w-full resize-none border-0 bg-transparent px-2.5 py-1.5 text-[15px] leading-6 outline-2 outline-transparent placeholder:text-fg-subtle',
    attachmentsClass: 'px-1',
    chipClass:
      'flex max-w-64 flex-wrap items-center gap-x-2 gap-y-0.5 rounded-md border border-transparent bg-muted py-1.5 ps-2.5 pe-1 text-xs has-[>img]:max-w-76 [&>svg]:hidden [&>img]:block [&>img]:size-9 [&>img]:shrink-0 [&>img]:rounded-sm [&>img]:object-cover [&_[data-part=file-name]]:max-w-32 [&_[data-part=file-name]]:truncate [&_[data-part=file-name]]:font-medium [&_[data-part=file-size]]:text-fg-muted [&_[data-part=file-status]]:rounded-full [&_[data-part=file-status]]:bg-surface [&_[data-part=file-status]]:px-1.5 [&_[data-part=file-status]]:text-xs [&_[data-part=file-status]]:font-semibold [&_[data-part=file-status]]:uppercase [&_[data-part=file-progress]]:tabular-nums [&_[data-part=file-progress]]:text-fg-muted [&_[data-part=file-message]]:basis-full [&_[data-part=file-message]]:text-danger-fg [&_[data-part=close-button]]:inline-flex [&_[data-part=close-button]]:h-6 [&_[data-part=close-button]]:w-6 [&_[data-part=close-button]]:cursor-pointer [&_[data-part=close-button]]:items-center [&_[data-part=close-button]]:justify-center [&_[data-part=close-button]]:rounded-full [&_[data-part=close-button]]:text-fg-muted [&_[data-part=close-button]:hover]:bg-emphasis [&_[data-part=close-button]:hover]:text-fg [&_[data-part=close-button]:focus-visible]:outline-2 [&_[data-part=close-button]:focus-visible]:outline-offset-2 [&_[data-part=close-button]:focus-visible]:outline-ring',
    footerClass: 'flex items-center justify-between gap-2',
    toolbarClass: 'flex items-center gap-0.5',
    attachButtonClass: TW_ICON_BUTTON,
    sendClass: TW_SEND,
  },
  render: (args) => html`
    <div
      class="grid max-w-xl gap-2"
      data-attach-demo
      @emptyTortillaChatComposerAttach=${uploadAttachments}
    >
      ${renderComposer(args, html`${PAPER_CLIP}${SEND_ICON('', 'hidden')}`)}
      <p class="m-0 px-2 text-xs text-fg-subtle">Attach a file to watch it upload.</p>
      <label
        class="flex cursor-pointer items-center gap-2 justify-self-start px-2 text-xs text-fg-muted"
      >
        <input
          type="checkbox"
          class="m-0 size-4 cursor-pointer accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          data-fail-uploads
        />
        Make uploads fail
      </label>
    </div>
  `,
  play: inTestRunner(attachmentPlay),
};

/**
 * Each attached file shows its upload state as text and a percentage. Attach any file to watch
 * it upload; tick "Make uploads fail" first to see the error state instead.
 */
export const CSSAttachmentStates: Story = {
  name: 'CSS — Attachment states',
  parameters: { tailwind: false },
  args: {
    placeholder: 'Message #kitchen',
    hideSendLabel: true,
    maxFiles: 4,
    outerClass: 'as-composer',
  },
  render: (args) => html`
    <style>
      .as-demo {
        display: grid;
        gap: 8px;
        max-width: 36rem;
        font-family: ui-sans-serif, system-ui, sans-serif;
        line-height: 1.5;
      }
      /* No reset is loaded with this story: the sizes below count the border in. */
      .as-demo,
      .as-demo *,
      .as-demo *::before,
      .as-demo *::after {
        box-sizing: border-box;
      }
      .as-demo .as-composer {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 8px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      /* The box draws the ring while the text has focus; each button draws its own. */
      .as-demo .as-composer:has(textarea:focus-visible) {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .as-demo textarea {
        display: block;
        width: 100%;
        margin: 0;
        padding: 6px 10px;
        border: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 15px;
        line-height: 24px;
        resize: none;
        outline: 2px solid transparent;
      }
      .as-demo textarea::placeholder {
        color: var(--demo-fg-subtle);
        opacity: 1;
      }
      .as-demo [data-part='attachments'] {
        padding: 0 4px;
      }
      .as-demo [data-part='file-list'] {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin: 0;
        padding: 4px;
        list-style: none;
      }
      .as-demo [data-empty-tortilla-component-name='chip'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 2px 8px;
        max-width: 16rem;
        padding-block: 6px;
        padding-inline: 10px 4px;
        border: 1px solid transparent;
        border-radius: var(--demo-radius);
        background: var(--demo-muted);
        font-size: 12px;
        line-height: 16px;
      }
      .as-demo [data-empty-tortilla-component-name='chip'] > svg {
        display: none;
      }
      /* A photo's thumbnail is a small square crop, whatever the photo's own shape: scaled to
         the chip's width only, a portrait photo made a chip several hundred pixels tall. */
      .as-demo [data-empty-tortilla-component-name='chip'] > img {
        display: block;
        flex-shrink: 0;
        width: 36px;
        height: 36px;
        border-radius: var(--demo-radius-sm);
        object-fit: cover;
      }
      /* Room for the thumbnail beside the name, size and state, still on one row. */
      .as-demo [data-empty-tortilla-component-name='chip']:has(> img) {
        max-width: 19rem;
      }
      /* Each state is named by the chip's own text; the colours only repeat it. */
      .as-demo
        [data-part='file-item'][data-state='done']
        [data-empty-tortilla-component-name='chip'] {
        border-color: var(--demo-success);
      }
      .as-demo
        [data-part='file-item'][data-state='error']
        [data-empty-tortilla-component-name='chip'] {
        border-color: var(--demo-danger);
        background: var(--demo-danger-soft);
      }
      .as-demo [data-part='file-name'] {
        max-width: 8rem;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-weight: 500;
      }
      .as-demo [data-part='file-size'],
      .as-demo [data-part='file-progress'] {
        color: var(--demo-fg-muted);
      }
      .as-demo [data-part='file-progress'] {
        font-variant-numeric: tabular-nums;
      }
      .as-demo [data-part='file-status'] {
        padding: 0 6px;
        border-radius: 9999px;
        background: var(--demo-surface);
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        text-transform: uppercase;
      }
      .as-demo [data-part='file-item'][data-state='done'] [data-part='file-status'] {
        background: var(--demo-success);
        color: var(--demo-on-success);
      }
      .as-demo [data-part='file-item'][data-state='error'] [data-part='file-status'] {
        background: var(--demo-danger);
        color: var(--demo-on-danger);
      }
      .as-demo [data-part='file-message'] {
        flex-basis: 100%;
        color: var(--demo-danger-fg);
      }
      .as-demo [data-part='close-button'] {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        padding: 0;
        border: 0;
        border-radius: 9999px;
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        cursor: pointer;
      }
      .as-demo [data-part='close-button']:hover {
        background: var(--demo-emphasis);
        color: var(--demo-fg);
      }
      .as-demo [data-part='close-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .as-demo [data-part='footer'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .as-demo [data-part='toolbar'] [role='toolbar'] {
        display: flex;
        align-items: center;
        gap: 2px;
      }
      .as-demo [data-part='attach-button'] {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 32px;
        height: 32px;
        padding: 0 6px;
        border: 1px solid transparent;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 15px;
        cursor: pointer;
      }
      .as-demo [data-part='attach-button']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .as-demo [data-part='attach-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .as-demo [data-part='attach-button']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .as-demo [data-part='send'] button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
        padding: 0;
        border: 0;
        border-radius: 9999px;
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font: inherit;
        cursor: pointer;
      }
      .as-demo [data-part='send'] button:hover:enabled {
        background: var(--demo-accent-hover);
      }
      .as-demo [data-part='send'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .as-demo [data-part='send'] button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .as-demo [data-state='busy'] [data-part='send'] button:disabled {
        opacity: 1;
        cursor: progress;
      }
      .as-demo [data-part='send'] [data-part='start-icon'] {
        display: inline-flex;
      }
      .as-demo .as-hidden {
        display: none;
      }
      .as-demo .as-note {
        margin: 0;
        padding: 0 8px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .as-demo .as-fail {
        display: flex;
        align-items: center;
        justify-self: start;
        gap: 8px;
        color: var(--demo-fg-muted);
        cursor: pointer;
      }
      .as-demo .as-fail input {
        inline-size: 16px;
        block-size: 16px;
        margin: 0;
        accent-color: var(--demo-accent);
        cursor: pointer;
      }
      .as-demo .as-fail input:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .as-demo :is([data-part='attach-button'], [data-part='send'] button) {
          transition:
            background-color 0.15s,
            border-color 0.15s,
            color 0.15s;
        }
        .as-demo [data-part='send'] button:active:enabled {
          transform: scale(0.95);
        }
      }
    </style>
    <div class="as-demo" data-attach-demo @emptyTortillaChatComposerAttach=${uploadAttachments}>
      ${renderComposer(args, html`${PAPER_CLIP}${SEND_ICON('', 'as-hidden')}`)}
      <p class="as-note">Attach a file to watch it upload.</p>
      <label class="as-note as-fail">
        <input type="checkbox" data-fail-uploads />
        Make uploads fail
      </label>
    </div>
  `,
  play: inTestRunner(attachmentPlay),
};

// ── Compact: plain text and send on one row ────────────────────────────────
//
// The smallest composer the component makes: plain mode, `attachments` off and nothing in the
// `toolbar` slot, so there is no toolbar at all — only the text box and send. The layout puts
// them side by side (send stays level with the last line as the box grows to `maxRows`), with
// the helper and the count on a row underneath. An assistant or support widget.

/** The compact grid, in plain CSS; `TW_COMPACT_LAYOUT` spells the same rules as utilities. */
const COMPACT_LAYOUT_CSS = (scope: string) => `
  ${scope} [data-empty-tortilla-component-name='chat-composer'] {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      'label label'
      'field send'
      'note count'
      'error error';
    align-items: end;
    column-gap: 8px;
  }
  ${scope} [data-part='footer'],
  ${scope} [data-mode='plain'] [data-part='field'],
  ${scope} [data-mode='plain'] [data-part='field'] :is([data-empty-tortilla-component-name='textarea'], empty-tortilla-text-field, [data-empty-tortilla-component-name='text-field'], empty-tortilla-field, [data-empty-tortilla-component-name='field'], [data-part='control']) {
    display: contents;
  }
  ${scope} [data-empty-tortilla-component-name='chat-composer'] label { grid-area: label; }
  ${scope} [data-mode='rich'] > [data-part='field'],
  ${scope} [data-part='input-wrapper'] { grid-area: field; }
  ${scope} [data-part='helper'] { grid-area: note; }
  /* Its own row: in the helper's area the two were drawn over each other. */
  ${scope} [data-part='error'] { grid-area: error; }
  ${scope} [data-part='count'] { grid-area: count; }
  ${scope} [data-part='send'] { grid-area: send; }
  ${scope} [data-part='send'] [data-part='start-icon'] { display: inline-flex; }
`;

const TW_COMPACT_LAYOUT = [
  'grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-2',
  "[grid-template-areas:'label_label'_'field_send'_'note_count'_'error_error']",
  '[&>[data-part=footer]]:contents [&[data-mode=plain]_[data-part=field]]:contents',
  '[&[data-mode=plain]_[data-part=field]_:is([data-empty-tortilla-component-name=textarea],empty-tortilla-text-field,[data-empty-tortilla-component-name=text-field],empty-tortilla-field,[data-empty-tortilla-component-name=field],[data-part=control])]:contents',
  '[&_label]:[grid-area:label] [&[data-mode=rich]>[data-part=field]]:[grid-area:field] [&_[data-part=input-wrapper]]:[grid-area:field]',
  '[&_[data-part=helper]]:[grid-area:note] [&_[data-part=error]]:[grid-area:error]',
  '[&_[data-part=count]]:[grid-area:count] [&_[data-part=send]]:[grid-area:send] [&_[data-part=send]_[data-part=start-icon]]:inline-flex',
].join(' ');

type CompactClasses = {
  shell: string;
  header: string;
  mark: string;
  title: string;
  sub: string;
  body: string;
  bot: string;
  log: string;
};

/** The assistant's card: a header, its greeting, what you asked, and the composer. */
const ASSISTANT = (c: CompactClasses, composer: ReturnType<typeof html>) => html`
  <section class=${c.shell} aria-label="Kitchen assistant">
    <header class=${c.header}>
      <span class=${c.mark} aria-hidden="true"
        >${svgIcon(['M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'])}</span
      >
      <div>
        <h3 class=${c.title}>Kitchen assistant</h3>
        <p class=${c.sub}>Recipes, stock and the rota</p>
      </div>
    </header>
    <div class=${c.body} data-composer-log-scope>
      <p class=${c.bot}>
        Hi! Ask me how much masa a batch needs, what is in stock, or who is on shift.
      </p>
      <ul data-sent-log aria-label="Conversation" class=${c.log}></ul>
      ${composer}
    </div>
  </section>
`;

const COMPACT_REPLY =
  'This demo has no real assistant behind it: in your app, the answer would appear here.';

const COMPACT_ARGS = {
  ariaLabel: 'Ask the kitchen assistant',
  placeholder: 'Ask a question…',
  helperText: 'Enter sends, Shift+Enter adds a line',
  sendLabel: 'Ask',
  busyLabel: 'Thinking…',
  attachments: false,
  maxRows: 4,
  showCount: true,
  maxlength: 280,
};

/** A support-style widget: ask a question and a stand-in assistant answers after a moment. */
export const TailwindCompact: Story = {
  name: 'Tailwind — Compact',
  parameters: { tailwind: true },
  args: {
    ...COMPACT_ARGS,
    outerClass: `${TW_COMPACT_LAYOUT} group/composer data-[state=disabled]:opacity-50 [&_[data-part=input-wrapper]]:rounded-md [&_[data-part=input-wrapper]]:border [&_[data-part=input-wrapper]]:border-line-strong [&_[data-part=input-wrapper]]:bg-surface [&_[data-part=input-wrapper]:focus-within]:outline-2 [&_[data-part=input-wrapper]:focus-within]:outline-offset-2 [&_[data-part=input-wrapper]:focus-within]:outline-ring [&[data-state=invalid]_[data-part=input-wrapper]]:border-danger [&[data-state=readonly]_[data-part=input-wrapper]]:bg-subtle [&_[data-part=helper]]:px-1 [&_[data-part=helper]]:pt-1.5 [&_[data-part=helper]]:text-xs [&_[data-part=helper]]:text-fg-subtle [&_[data-part=error]]:px-1 [&_[data-part=error]]:pt-1.5 [&_[data-part=error]]:text-xs [&_[data-part=error]]:text-danger-fg`,
    textareaClass:
      'block w-full resize-none border-0 bg-transparent px-3 py-[7px] text-[15px] leading-6 outline-2 outline-transparent placeholder:text-fg-subtle',
    countClass:
      'justify-self-end whitespace-nowrap px-1 pt-1.5 text-xs tabular-nums text-fg-subtle data-[state=over]:font-semibold data-[state=over]:text-danger-fg',
    footerClass: 'contents',
    sendClass:
      'inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-md bg-accent px-4 text-sm font-medium text-on-accent enabled:hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 [[data-state=busy]_&]:disabled:cursor-progress [[data-state=busy]_&]:disabled:opacity-100 motion-safe:transition-colors',
  },
  render: (args) =>
    ASSISTANT(
      {
        shell: 'mx-auto grid max-w-md rounded-xl border border-line bg-surface font-sans shadow-sm',
        header: 'flex items-center gap-3 border-b border-line px-4 py-3',
        mark: 'grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-fg',
        title: 'm-0 text-[15px] leading-5 font-semibold',
        sub: 'm-0 text-xs text-fg-subtle',
        body: 'grid gap-3 p-3 sm:p-4',
        bot: 'm-0 max-w-[85%] justify-self-start rounded-xl rounded-es-sm bg-muted px-3.5 py-2 text-sm leading-6',
        log: 'm-0 grid list-none gap-2 p-0 empty:hidden [&>li]:max-w-[85%] [&>li]:justify-self-end [&>li]:whitespace-pre-wrap [&>li]:rounded-xl [&>li]:rounded-ee-sm [&>li]:bg-accent [&>li]:px-3.5 [&>li]:py-2 [&>li]:text-sm [&>li]:leading-6 [&>li]:text-on-accent [&>li[data-from=assistant]]:justify-self-start [&>li[data-from=assistant]]:rounded-ee-xl [&>li[data-from=assistant]]:rounded-es-sm [&>li[data-from=assistant]]:bg-muted [&>li[data-from=assistant]]:text-fg',
      },
      renderComposer(
        args,
        SEND_ICON(
          'group-data-[state=busy]/composer:hidden',
          'hidden group-data-[state=busy]/composer:inline-flex [&>span]:block [&>span]:rounded-full [&>span]:border-2 [&>span]:border-current [&>span]:border-e-transparent motion-safe:[&>span]:animate-spin',
        ),
        { busy: true, reply: COMPACT_REPLY },
      ),
    ),
  play: inTestRunner(async (ctx) => {
    // No toolbar at all: nothing to attach, no tools slotted.
    expect(ctx.canvasElement.querySelector('[data-part="toolbar"]')).toBeNull();
    await play(ctx);
  }),
};

/** A support-style widget: ask a question and a stand-in assistant answers after a moment. */
export const CSSCompact: Story = {
  name: 'CSS — Compact',
  parameters: { tailwind: false },
  args: { ...COMPACT_ARGS },
  render: (args) => html`
    <style>
      ${COMPACT_LAYOUT_CSS('.cc-compact')} .cc-compact {
        display: grid;
        max-width: 28rem;
        margin: 0 auto;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        font-family: ui-sans-serif, system-ui, sans-serif;
        line-height: 1.5;
      }
      /* No reset is loaded with this story: the sizes below count the border in. */
      .cc-compact,
      .cc-compact *,
      .cc-compact *::before,
      .cc-compact *::after {
        box-sizing: border-box;
      }
      .cc-compact .cpt-head {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 16px;
        border-bottom: 1px solid var(--demo-line);
      }
      .cc-compact .cpt-mark {
        display: grid;
        flex: none;
        width: 32px;
        height: 32px;
        place-items: center;
        border-radius: 9999px;
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      .cc-compact .cpt-title {
        margin: 0;
        font-size: 15px;
        line-height: 20px;
        font-weight: 600;
      }
      .cc-compact .cpt-sub {
        margin: 0;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .cc-compact .cpt-body {
        display: grid;
        gap: 12px;
        padding: 12px;
      }
      @media (min-width: 40rem) {
        .cc-compact .cpt-body {
          padding: 16px;
        }
      }
      .cc-compact .cpt-bot {
        justify-self: start;
        max-width: 85%;
        margin: 0;
        padding: 8px 14px;
        border-radius: var(--demo-radius-xl);
        border-end-start-radius: var(--demo-radius-sm);
        background: var(--demo-muted);
        font-size: 14px;
        line-height: 24px;
      }
      .cc-compact [data-sent-log] {
        display: grid;
        gap: 8px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .cc-compact [data-sent-log]:empty {
        display: none;
      }
      .cc-compact [data-sent-log] > li {
        justify-self: end;
        max-width: 85%;
        padding: 8px 14px;
        border-radius: var(--demo-radius-xl);
        border-end-end-radius: var(--demo-radius-sm);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font-size: 14px;
        line-height: 24px;
        white-space: pre-wrap;
      }
      .cc-compact [data-sent-log] > li[data-from='assistant'] {
        justify-self: start;
        border-end-end-radius: var(--demo-radius-xl);
        border-end-start-radius: var(--demo-radius-sm);
        background: var(--demo-muted);
        color: var(--demo-fg);
      }

      /* The text box: the wrapper is the control's edge and draws the ring. */
      .cc-compact [data-empty-tortilla-component-name='chat-composer'][data-state='disabled'] {
        opacity: 0.5;
      }
      .cc-compact [data-part='input-wrapper'] {
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
      }
      .cc-compact [data-part='input-wrapper']:focus-within {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .cc-compact [data-state='invalid'] [data-part='input-wrapper'] {
        border-color: var(--demo-danger);
      }
      .cc-compact [data-state='readonly'] [data-part='input-wrapper'] {
        background: var(--demo-subtle);
      }
      .cc-compact textarea[data-part='input'] {
        display: block;
        width: 100%;
        margin: 0;
        padding: 7px 12px;
        border: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 15px;
        line-height: 24px;
        outline: 2px solid transparent;
        resize: none;
      }
      .cc-compact textarea[data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
        opacity: 1;
      }
      .cc-compact :is([data-part='helper'], [data-part='error'], [data-part='count']) {
        padding: 6px 4px 0;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .cc-compact [data-part='error'] {
        color: var(--demo-danger-fg);
      }
      .cc-compact [data-part='count'] {
        justify-self: end;
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }
      .cc-compact [data-part='count'][data-state='over'] {
        color: var(--demo-danger-fg);
        font-weight: 600;
      }

      /* Send: level with the box's last line, the label beside its icon. */
      .cc-compact [data-part='send'] button {
        display: inline-flex;
        height: 40px;
        align-items: center;
        gap: 6px;
        padding: 0 16px;
        border: 0;
        border-radius: var(--demo-radius);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
      }
      .cc-compact [data-part='send'] button:hover:enabled {
        background: var(--demo-accent-hover);
      }
      .cc-compact [data-part='send'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .cc-compact [data-part='send'] button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      /* Busy is not switched off: it stays at full strength and shows the spinner. */
      .cc-compact [data-state='busy'] [data-part='send'] button:disabled {
        opacity: 1;
        cursor: progress;
      }
      .cc-compact .send-spinner,
      .cc-compact [data-state='busy'] .send-arrow {
        display: none;
      }
      .cc-compact [data-state='busy'] .send-spinner {
        display: inline-flex;
      }
      .cc-compact .send-spinner > span {
        display: block;
        border: 2px solid currentColor;
        border-inline-end-color: transparent;
        border-radius: 9999px;
      }
      @keyframes cc-compact-spin {
        to {
          transform: rotate(360deg);
        }
      }
      @media (prefers-reduced-motion: no-preference) {
        .cc-compact [data-part='send'] button {
          transition: background-color 0.15s;
        }
        .cc-compact .send-spinner > span {
          animation: cc-compact-spin 1s linear infinite;
        }
      }
    </style>
    ${ASSISTANT(
      {
        shell: 'cc-compact',
        header: 'cpt-head',
        mark: 'cpt-mark',
        title: 'cpt-title',
        sub: 'cpt-sub',
        body: 'cpt-body',
        bot: 'cpt-bot',
        log: '',
      },
      renderComposer(args, SEND_ICON(), { busy: true, reply: COMPACT_REPLY }),
    )}
  `,
  play: inTestRunner(async (ctx) => {
    expect(ctx.canvasElement.querySelector('[data-part="toolbar"]')).toBeNull();
    await play(ctx);
  }),
};

// ── Comment box: mentions without the formatting toolbar ───────────────────
//
// Rich mode with `richToolbar` off: the editor still takes mentions, pastes and the shortcuts
// (Ctrl/⌘+K still opens the link panel), but the footer holds only the consumer's own tool —
// here one "Mention someone" button. The box sits above the comments it adds to, so the
// mention list opens below the caret (`mentionPlacement: 'bottom-start'`).

/** The order's earlier comments, below the box. */
const COMMENTS = [
  {
    who: 'Lena Brandt',
    initials: 'LB',
    at: [8, 40],
    body: html`The masa for this order ships Thursday morning instead of Friday.`,
  },
  {
    who: 'Ana Ferreira',
    initials: 'AF',
    at: [9, 5],
    body: html`Thanks. <span data-mention>@Sam Okafor</span> can you tell the market stall it is
      confirmed?`,
  },
];

type CommentClasses = {
  shell: string;
  header: string;
  title: string;
  sub: string;
  heading: string;
  badge: string;
  log: string;
  list: string;
  comment: string;
  avatar: string;
  meta: string;
  name: string;
  time: string;
  text: string;
};

/** One order's comments: the heading, the box, what you posted, then the earlier ones. */
const ORDER_COMMENTS = (
  args: Record<string, any>,
  c: CommentClasses,
  composer: ReturnType<typeof html>,
) => html`
  <section class=${c.shell} aria-label="Weekend market order" data-composer-log-scope>
    <header class=${c.header}>
      <h3 class=${c.title}>Weekend market order</h3>
      <p class=${c.sub}>Corn tortillas for the Saturday stall, due Friday</p>
    </header>
    <h4 class=${c.heading}>
      Comments
      <span class=${c.badge}>${new Intl.NumberFormat(args.locale).format(COMMENTS.length)}</span>
    </h4>
    ${composer}
    <ul data-sent-log aria-label="Your comments" class=${c.log}></ul>
    <ol class=${c.list} aria-label="Earlier comments">
      ${COMMENTS.map(
        (m) => html`
          <li class=${c.comment}>
            <span class=${c.avatar} aria-hidden="true">${m.initials}</span>
            <p class=${c.meta}>
              <span class=${c.name}>${m.who}</span>
              <time class=${c.time}>${clock(args.locale, m.at)}</time>
            </p>
            <p class=${c.text}>${m.body}</p>
          </li>
        `,
      )}
    </ol>
  </section>
`;

const COMMENT_ARGS = {
  richText: true,
  richToolbar: false,
  attachments: false,
  mentionPlacement: 'bottom-start',
  ariaLabel: 'Comment',
  placeholder: 'Add a comment, @ to mention someone',
  sendLabel: 'Comment',
  busyLabel: 'Posting…',
  minRows: 2,
  maxRows: 8,
};

/**
 * No formatting buttons, and the mention list opens below the caret; picking a person and
 * pressing Enter posts the comment with the mention chip in its html.
 */
const commentPlay = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const editor = canvas.getByRole('textbox');
  const composer = canvasElement.querySelector<ComposerEl>('empty-tortilla-chat-composer')!;
  expect(canvasElement.querySelector('[data-part="format-button"]')).toBeNull();
  await userEvent.click(editor);
  await composer.startMention('@');
  await waitFor(() => {
    const el = canvasElement.querySelector<HTMLElement>('[data-part="option"]');
    expect(el).not.toBeNull();
    expect(el!.getBoundingClientRect().height).toBeGreaterThan(0);
  });
  // Below the caret's line (the list is anchored to the caret).
  await waitFor(() => {
    const list = canvasElement.querySelector('[data-part="listbox"]')!.getBoundingClientRect();
    const caret = window.getSelection()!.getRangeAt(0).getBoundingClientRect();
    expect(list.top).toBeGreaterThanOrEqual(caret.bottom - 1);
  });
  await userEvent.keyboard('{Enter}');
  await waitFor(() => expect(editor.querySelector('[data-part="mention"]')).not.toBeNull());
  expect(args.onEmptyTortillaChatComposerSubmit).not.toHaveBeenCalled();
  await userEvent.keyboard('the masa is in');
  await userEvent.keyboard('{Enter}');
  await waitFor(() => expect(args.onEmptyTortillaChatComposerSubmit).toHaveBeenCalledTimes(1));
  expect(args.onEmptyTortillaChatComposerSubmit.mock.calls[0][0].detail.html).toContain(
    'data-part="mention"',
  );
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-sent-log] [data-part="mention"]')).not.toBeNull(),
  );
};

export const TailwindCommentBox: Story = {
  name: 'Tailwind — Comment box',
  parameters: { tailwind: true },
  args: {
    ...COMMENT_ARGS,
    outerClass: `${TW_LAYOUT} ${TW_BOX_FOCUS} gap-x-1 rounded-lg border border-line-strong bg-surface p-1.5 data-[state=disabled]:opacity-50 data-[state=invalid]:border-danger data-[state=readonly]:bg-subtle [&>[data-part=field]_[data-part=helper]]:px-2.5 [&>[data-part=field]_[data-part=helper]]:text-xs [&>[data-part=field]_[data-part=helper]]:text-fg-subtle [&>[data-part=field]_[data-part=error]]:px-2.5 [&>[data-part=field]_[data-part=error]]:text-xs [&>[data-part=field]_[data-part=error]]:text-danger-fg`,
    fieldClass: TW_RICH.field,
    editorClass: TW_RICH.editor,
    footerClass: 'contents',
    toolbarClass: 'flex min-w-0 items-center gap-0.5',
    sendClass:
      'ms-1 inline-flex h-8 cursor-pointer items-center rounded-md bg-accent px-3 text-sm font-medium text-on-accent enabled:hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 [[data-state=busy]_&]:disabled:cursor-progress [[data-state=busy]_&]:disabled:opacity-100 motion-safe:transition-colors',
    linkPanelClass: TW_RICH.linkPanel,
    linkInputClass: TW_RICH.linkInput,
    linkButtonClass: TW_RICH.linkButton,
    mentionClass: TW_RICH.mention,
    mentionListboxClass: TW_RICH.mentionListbox,
    mentionOptionClass: TW_RICH.mentionOption,
  },
  render: (args) =>
    ORDER_COMMENTS(
      args,
      {
        shell:
          'mx-auto grid max-w-xl gap-3 rounded-lg border border-line bg-surface p-4 font-sans shadow-sm',
        header: 'grid gap-0.5 border-b border-line pb-3',
        title: 'm-0 text-[15px] leading-5 font-semibold',
        sub: 'm-0 text-xs text-fg-subtle',
        heading: 'm-0 flex items-center gap-2 text-sm font-semibold',
        badge: 'rounded-full bg-muted px-2 text-xs font-medium tabular-nums',
        log: "m-0 grid list-none gap-2 p-0 empty:hidden [&>li]:rounded-lg [&>li]:border [&>li]:border-line [&>li]:bg-subtle [&>li]:px-3 [&>li]:py-2 [&>li]:text-sm [&>li]:leading-6 [&>li]:before:block [&>li]:before:text-[13px] [&>li]:before:font-semibold [&>li]:before:content-['You'] [&_p]:m-0 [&_a]:text-accent-fg [&_a]:underline [&_code]:rounded-sm [&_code]:border [&_code]:border-line [&_code]:bg-surface [&_code]:px-1 [&_code]:font-mono [&_code]:text-[13px] [&_ol]:list-decimal [&_ol]:ps-5 [&_ul]:list-disc [&_ul]:ps-5 [&_[data-part=mention]]:rounded-sm [&_[data-part=mention]]:bg-accent-soft [&_[data-part=mention]]:px-1.5 [&_[data-part=mention]]:py-px [&_[data-part=mention]]:font-medium [&_[data-part=mention]]:text-accent-fg",
        list: 'm-0 grid list-none gap-4 p-0 pt-1',
        comment: 'grid grid-cols-[2rem_minmax(0,1fr)] gap-x-2.5',
        avatar:
          'row-span-2 grid h-8 w-8 place-items-center rounded-full bg-muted text-xs font-semibold',
        meta: 'm-0 flex flex-wrap items-baseline gap-x-2 text-[13px]',
        name: 'font-semibold',
        time: 'text-xs text-fg-subtle',
        text: 'm-0 text-sm leading-6 text-fg-muted [&_[data-mention]]:mx-px [&_[data-mention]]:rounded-sm [&_[data-mention]]:bg-accent-soft [&_[data-mention]]:px-1.5 [&_[data-mention]]:py-px [&_[data-mention]]:font-medium [&_[data-mention]]:text-accent-fg [&_[data-mention]]:[box-decoration-break:clone]',
      },
      renderComposer(args, MENTION_TOOL(TW_ICON_BUTTON), { busy: true }),
    ),
  play: inTestRunner(commentPlay),
};

export const CSSCommentBox: Story = {
  name: 'CSS — Comment box',
  parameters: { tailwind: false },
  args: { ...COMMENT_ARGS },
  render: (args) => html`
    <style>
      ${LAYOUT_CSS('.cc-comments')} .cc-comments {
        display: grid;
        gap: 12px;
        max-width: 36rem;
        margin: 0 auto;
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        font-family: ui-sans-serif, system-ui, sans-serif;
        line-height: 1.5;
      }
      /* No reset is loaded with this story: the sizes below count the border in. */
      .cc-comments,
      .cc-comments *,
      .cc-comments *::before,
      .cc-comments *::after {
        box-sizing: border-box;
      }
      .cc-comments .cmt-head {
        display: grid;
        gap: 2px;
        padding-bottom: 12px;
        border-bottom: 1px solid var(--demo-line);
      }
      .cc-comments .cmt-title {
        margin: 0;
        font-size: 15px;
        line-height: 20px;
        font-weight: 600;
      }
      .cc-comments .cmt-sub {
        margin: 0;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .cc-comments .cmt-heading {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 0;
        font-size: 14px;
        line-height: 20px;
        font-weight: 600;
      }
      .cc-comments .cmt-badge {
        padding: 0 8px;
        border-radius: 9999px;
        background: var(--demo-muted);
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
      }

      /* The box: the editor on top, the one tool and Comment underneath. */
      .cc-comments [data-empty-tortilla-component-name='chat-composer'] {
        column-gap: 4px;
        padding: 6px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
      }
      /* The box draws the ring while the text has focus; each button draws its own. */
      .cc-comments
        [data-empty-tortilla-component-name='chat-composer']:has(
          :is(textarea, [data-part='editor']):focus-visible
        ) {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .cc-comments [data-empty-tortilla-component-name='chat-composer'][data-state='disabled'] {
        opacity: 0.5;
      }
      .cc-comments [data-empty-tortilla-component-name='chat-composer'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .cc-comments [data-empty-tortilla-component-name='chat-composer'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .cc-comments [data-mode='rich'] > [data-part='field'] {
        position: relative;
        padding: 6px 10px 4px;
      }
      .cc-comments textarea[data-part='input'],
      .cc-comments [data-part='editor'] {
        display: block;
        width: 100%;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 15px;
        line-height: 24px;
        outline: 2px solid transparent;
        resize: none;
        scrollbar-width: thin;
      }
      .cc-comments textarea[data-part='input']::placeholder,
      .cc-comments [data-part='placeholder'] {
        color: var(--demo-fg-subtle);
        opacity: 1;
      }
      .cc-comments [data-part='placeholder'] {
        position: absolute;
        top: 6px;
        inset-inline-start: 10px;
        pointer-events: none;
        font-size: 15px;
        line-height: 24px;
      }
      .cc-comments [data-part='editor'] :is(p, ul, ol) {
        margin: 0;
      }
      .cc-comments [data-part='editor'] :is(ul, ol) {
        padding-inline-start: 20px;
      }
      .cc-comments [data-part='editor'] a {
        color: var(--demo-accent-fg);
        text-decoration: underline;
      }
      .cc-comments [data-part='editor'] code {
        padding: 0 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-sm);
        background: var(--demo-subtle);
        font-family: ui-monospace, monospace;
        font-size: 13px;
      }
      .cc-comments [data-part='field'] :is([data-part='helper'], [data-part='error']) {
        padding: 0 10px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .cc-comments [data-part='field'] [data-part='error'] {
        color: var(--demo-danger-fg);
      }
      .cc-comments [data-part='toolbar'] [role='toolbar'] {
        display: flex;
        align-items: center;
        gap: 2px;
        min-width: 0;
      }
      .cc-comments [data-part='toolbar'] [role='toolbar'] > button {
        display: inline-flex;
        min-width: 32px;
        height: 32px;
        align-items: center;
        justify-content: center;
        padding: 0 6px;
        border: 1px solid transparent;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 15px;
        cursor: pointer;
      }
      .cc-comments [data-part='toolbar'] [role='toolbar'] > button:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .cc-comments [data-part='toolbar'] [role='toolbar'] > button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .cc-comments [data-part='toolbar'] [role='toolbar'] > button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .cc-comments [data-part='send'] button {
        display: inline-flex;
        height: 32px;
        margin-inline-start: 4px;
        align-items: center;
        padding: 0 12px;
        border: 0;
        border-radius: var(--demo-radius);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
      }
      .cc-comments [data-part='send'] button:hover:enabled {
        background: var(--demo-accent-hover);
      }
      .cc-comments [data-part='send'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .cc-comments [data-part='send'] button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .cc-comments [data-state='busy'] [data-part='send'] button:disabled {
        opacity: 1;
        cursor: progress;
      }

      /* The link panel (Ctrl/Cmd+K), between the text and the footer. */
      .cc-comments [data-part='link-panel'] {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: 8px;
        margin: 4px;
        padding: 10px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius);
        background: var(--demo-subtle);
      }
      .cc-comments [data-part='link-panel'] > empty-tortilla-text-field {
        flex: 1;
        min-width: 12rem;
      }
      .cc-comments [data-part='link-panel'] label {
        display: block;
        margin-bottom: 4px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
      }
      .cc-comments [data-part='link-panel'] input {
        width: 100%;
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: inherit;
        font: inherit;
        font-size: 14px;
      }
      .cc-comments [data-part='link-panel'] input::placeholder {
        color: var(--demo-fg-subtle);
        opacity: 1;
      }
      .cc-comments [data-part='link-panel'] input[aria-invalid='true'] {
        border-color: var(--demo-danger);
      }
      .cc-comments [data-part='link-panel'] [data-part='helper']:empty {
        display: none;
      }
      .cc-comments [data-part='link-panel'] [data-part='error'] {
        display: block;
        margin-top: 4px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
      .cc-comments [data-part='link-action'] {
        margin-top: 20px;
      }
      .cc-comments [data-part='link-action'] button {
        height: 36px;
        padding: 0 12px;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
      }
      .cc-comments [data-part='link-action'] button:hover {
        background: var(--demo-muted);
      }
      .cc-comments [data-action='apply'] button {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .cc-comments [data-action='apply'] button:hover {
        background: var(--demo-accent-hover);
      }
      .cc-comments [data-part='link-panel'] :is(input, button):focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }

      /* The mention list, below the caret. */
      /* The listbox's own list element sits inside the listbox part's box. */
      .cc-comments [data-part='listbox'] [role='listbox'] {
        margin: 0;
        padding: 0;
      }
      .cc-comments [data-part='listbox'] {
        min-width: 240px;
        max-height: 256px;
        margin: 0;
        padding: 4px;
        overflow-y: auto;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        list-style: none;
        box-shadow: var(--demo-shadow);
        font-size: 14px;
        line-height: 20px;
      }
      .cc-comments [data-part='option'] {
        display: grid;
        padding: 6px 10px;
        border-radius: var(--demo-radius);
        cursor: pointer;
      }
      .cc-comments [data-part='option'][data-state='active'] {
        background: var(--demo-muted);
      }
      .cc-comments [data-part='option-label'] {
        font-weight: 500;
      }
      .cc-comments [data-part='option-description'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      /* Mention chips: in the editor, your comments and the earlier ones alike. */
      .cc-comments
        :is(
          .cmt-text [data-mention],
          [data-part='editor'] [data-part='mention'],
          [data-sent-log] [data-part='mention']
        ) {
        margin: 0 1px;
        padding: 1px 6px;
        border-radius: var(--demo-radius-sm);
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 500;
        box-decoration-break: clone;
        -webkit-box-decoration-break: clone;
      }
      .cc-comments [data-part='editor'] [data-part='mention'] {
        cursor: pointer;
      }
      .cc-comments [data-part='editor'] [data-part='mention']::selection {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }

      /* Your comments, then the earlier ones. */
      .cc-comments [data-sent-log],
      .cc-comments .cmt-list {
        display: grid;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .cc-comments [data-sent-log] {
        gap: 8px;
      }
      .cc-comments [data-sent-log]:empty {
        display: none;
      }
      .cc-comments [data-sent-log] > li {
        padding: 8px 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
        font-size: 14px;
        line-height: 24px;
      }
      .cc-comments [data-sent-log] > li::before {
        content: 'You';
        display: block;
        font-size: 13px;
        font-weight: 600;
      }
      .cc-comments [data-sent-log] :is(p, ul, ol) {
        margin: 0;
      }
      .cc-comments [data-sent-log] :is(ul, ol) {
        padding-inline-start: 20px;
      }
      .cc-comments [data-sent-log] a {
        color: var(--demo-accent-fg);
        text-decoration: underline;
      }
      .cc-comments [data-sent-log] code {
        padding: 0 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-sm);
        background: var(--demo-surface);
        font-family: ui-monospace, monospace;
        font-size: 13px;
      }
      .cc-comments .cmt-list {
        gap: 16px;
        padding-top: 4px;
      }
      .cc-comments .cmt-item {
        display: grid;
        grid-template-columns: 32px minmax(0, 1fr);
        column-gap: 10px;
      }
      .cc-comments .cmt-avatar {
        grid-row: span 2;
        display: grid;
        width: 32px;
        height: 32px;
        place-items: center;
        border-radius: 9999px;
        background: var(--demo-muted);
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
      }
      .cc-comments .cmt-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        column-gap: 8px;
        margin: 0;
        font-size: 13px;
      }
      .cc-comments .cmt-name {
        font-weight: 600;
      }
      .cc-comments .cmt-time {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .cc-comments .cmt-text {
        margin: 0;
        font-size: 14px;
        line-height: 24px;
        color: var(--demo-fg-muted);
      }
      @media (prefers-reduced-motion: no-preference) {
        .cc-comments
          :is(
            [data-part='toolbar'] [role='toolbar'] > button,
            [data-part='link-action'] button,
            [data-part='send'] button
          ) {
          transition:
            background-color 0.15s,
            border-color 0.15s,
            color 0.15s;
        }
      }
    </style>
    ${ORDER_COMMENTS(
      args,
      {
        shell: 'cc-comments',
        header: 'cmt-head',
        title: 'cmt-title',
        sub: 'cmt-sub',
        heading: 'cmt-heading',
        badge: 'cmt-badge',
        log: '',
        list: 'cmt-list',
        comment: 'cmt-item',
        avatar: 'cmt-avatar',
        meta: 'cmt-meta',
        name: 'cmt-name',
        time: 'cmt-time',
        text: 'cmt-text',
      },
      renderComposer(args, MENTION_TOOL(), { busy: true }),
    )}
  `,
  play: inTestRunner(commentPlay),
};
