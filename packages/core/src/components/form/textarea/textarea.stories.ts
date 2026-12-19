import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, render as renderInto, type TemplateResult } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { ref } from 'lit/directives/ref.js';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/Textarea',
  component: 'empty-tortilla-textarea',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    errorLive: 'polite',
    showCount: false,
    countLabel: '{count} / {max}',
    overLimitLabel: '{over} over the limit',
    animateInitialValue: false,
    disabled: false,
    initialValueAnimationDuration: 800,
    invalid: false,
    readonly: false,
    required: false,
    onEmptyTortillaTextareaInput: fn(),
    onEmptyTortillaTextareaChange: fn(),
    onEmptyTortillaTextareaFocus: fn(),
    onEmptyTortillaTextareaBlur: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    showCount: { control: 'boolean' },
    countLabel: { control: 'text' },
    overLimitLabel: { control: 'text' },
    countClass: { control: 'text' },
    maxwords: { control: 'number' },
    threshold: { control: { type: 'range', min: 0, max: 100, step: 5 } },
    locale: { control: 'text' },
    label: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    placeholder: { control: 'text' },
    value: { control: 'text' },
    defaultValue: { control: 'text' },
    requiredMessage: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    animateInitialValue: { control: 'boolean' },
    initialValueAnimationDuration: { control: { type: 'number', min: 100, max: 5000, step: 100 } },
    invalid: { control: 'boolean' },
    disabled: { control: 'boolean' },
    required: { control: 'boolean' },
    readonly: { control: 'boolean' },
    rows: { control: 'number' },
    cols: { control: 'number' },
    resize: { control: 'select', options: ['none', 'vertical', 'horizontal', 'both'] },
    name: { control: 'text' },
    autocomplete: { control: 'text' },
    maxlength: { control: 'number' },
    minlength: { control: 'number' },
    inputId: { control: 'text' },
    ariaDescribedby: { control: 'text' },
    ariaLabel: { control: 'text' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    inputClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Every prop bound through `args` so any story's Controls panel works,
 * regardless of which story is currently open. Each story supplies its own
 * preset via `args`, not by hardcoding values in the template.
 */
const renderTextarea = (args: Record<string, any>) => html`
  <empty-tortilla-textarea
    .live=${args.live ?? 'polite'}
    .errorLive=${args.errorLive ?? 'polite'}
    .label=${args.label}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .placeholder=${args.placeholder}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .requiredMessage=${args.requiredMessage}
    .ariaLabelledby=${args.ariaLabelledby}
    ?animate-initial-value=${Boolean(args.animateInitialValue)}
    .initialValueAnimationDuration=${args.initialValueAnimationDuration ?? 800}
    ?invalid=${Boolean(args.invalid)}
    ?disabled=${Boolean(args.disabled)}
    ?required=${Boolean(args.required)}
    ?readonly=${Boolean(args.readonly)}
    .rows=${args.rows ?? 3}
    .cols=${args.cols}
    .resize=${args.resize ?? 'vertical'}
    .name=${args.name}
    .autocomplete=${args.autocomplete}
    .maxlength=${args.maxlength}
    .minlength=${args.minlength}
    .inputId=${args.inputId}
    .ariaDescribedby=${args.ariaDescribedby}
    .ariaLabel=${args.ariaLabel}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .inputClass=${args.inputClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    .showCount=${Boolean(args.showCount)}
    .countLabel=${args.countLabel ?? '{count} / {max}'}
    .overLimitLabel=${args.overLimitLabel ?? '{over} over the limit'}
    .countClass=${args.countClass}
    .maxwords=${args.maxwords}
    .threshold=${args.threshold}
    .locale=${args.locale}
    @emptyTortillaTextareaInput="${args.onEmptyTortillaTextareaInput}"
    @emptyTortillaTextareaChange="${args.onEmptyTortillaTextareaChange}"
    @emptyTortillaTextareaFocus="${args.onEmptyTortillaTextareaFocus}"
    @emptyTortillaTextareaBlur="${args.onEmptyTortillaTextareaBlur}"
  ></empty-tortilla-textarea>
`;

/**
 * The look the `Tailwind — …` stories share. The field stacks label, box and helper 6px apart
 * (its outer element is reached from `outerClass`).
 */
const FIELD_TW =
  '[&_[data-empty-tortilla-component-name=field]]:flex [&_[data-empty-tortilla-component-name=field]]:flex-col [&_[data-empty-tortilla-component-name=field]]:gap-1.5';
const TW_LABEL = 'text-sm font-medium text-fg';
const TW_TEXTAREA =
  'block w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=invalid]:border-danger data-[state=readonly]:bg-subtle disabled:cursor-not-allowed disabled:opacity-50';
const TW_HELPER = 'text-xs text-fg-subtle';
const TW_ERROR = 'text-xs text-danger-fg';

/**
 * The same look for the `CSS — …` stories, under `.ta-css`. With no Tailwind preflight the
 * textarea brings the browser's own border, padding and font, so each is reset here.
 */
const CSS_FIELD = html`
  <style>
    .ta-css [data-empty-tortilla-component-name='textarea'] {
      inline-size: min(20rem, 100%);
    }
    .ta-css [data-empty-tortilla-component-name='field'] {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .ta-css label[data-empty-tortilla-component-name='label'] {
      font-size: 14px;
      font-weight: 500;
      line-height: 20px;
      color: var(--demo-fg);
    }
    .ta-css [data-part='input'] {
      display: block;
      box-sizing: border-box;
      inline-size: 100%;
      margin: 0;
      padding: 8px 12px;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius);
      background: var(--demo-surface);
      color: var(--demo-fg);
      font: inherit;
      font-size: 14px;
      line-height: 20px;
      outline: 2px solid transparent;
    }
    .ta-css [data-part='input']::placeholder {
      color: var(--demo-fg-subtle);
      opacity: 1;
    }
    .ta-css [data-part='input']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    .ta-css [data-part='input'][data-state='invalid'] {
      border-color: var(--demo-danger);
    }
    .ta-css [data-part='input'][data-state='readonly'] {
      background: var(--demo-subtle);
    }
    .ta-css [data-part='input']:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .ta-css [data-part='helper'] {
      font-size: 12px;
      line-height: 16px;
      color: var(--demo-fg-subtle);
    }
    .ta-css [data-part='error'] {
      font-size: 12px;
      line-height: 16px;
      color: var(--demo-danger-fg);
    }
  </style>
`;

// ── Default ────────────────────────────────────────────────────────────────

export const Default: Story = {
  args: { label: 'Bio', placeholder: 'Tell us about yourself' },
  render: renderTextarea,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const textarea = canvas.getByRole('textbox');
    await userEvent.click(textarea);
    await userEvent.type(textarea, 'hello');
    expect(args.onEmptyTortillaTextareaInput).toHaveBeenCalled();
  }),
};

// ── Animated initial value ────────────────────────────────────────────────

// The reveal runs once, on mount, so it is usually over before a visitor scrolls to it. These
// stories render the field into a box of their own (`replayField`), and the Replay button mounts
// it there afresh under a new `keyed` key, which runs the reveal again.
const replayKeys = new WeakMap<Element, number>();
const replayTemplates = new WeakMap<Element, TemplateResult>();

const mountReplay = (box: HTMLElement) => {
  const field = replayTemplates.get(box);
  if (field) renderInto(keyed(replayKeys.get(box) ?? 0, field), box);
};

/** The field, in a box the Replay button inside the same `[data-replay]` wrapper can remount. */
const replayField = (field: TemplateResult) =>
  html`<div
    data-replay-field
    ${ref((el) => {
      if (!el) return;
      replayTemplates.set(el, field);
      mountReplay(el as HTMLElement);
    })}
  ></div>`;

const replayButton = (cls = '') =>
  html`<button
    type="button"
    class=${cls}
    @click=${(e: Event) => {
      const box = (e.currentTarget as HTMLElement)
        .closest('[data-replay]')
        ?.querySelector<HTMLElement>('[data-replay-field]');
      if (!box) return;
      replayKeys.set(box, (replayKeys.get(box) ?? 0) + 1);
      mountReplay(box);
    }}
  >
    Replay
  </button>`;

/**
 * `animateInitialValue` types the starting `value` into the field once, when it mounts. Press
 * Replay to mount it again and watch. With reduced motion on, the text simply appears.
 */
export const AnimatedInitialValue: Story = {
  name: 'Animated initial value (typewriter)',
  args: {
    label: 'Bio',
    value: 'Hi, I build accessible, headless web components for a living.',
    animateInitialValue: true,
    initialValueAnimationDuration: 1500,
  },
  render: (args) => html`
    <div data-replay>${replayField(renderTextarea(args))} ${replayButton()}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const textarea = canvas.getByRole('textbox') as HTMLTextAreaElement;
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="textarea"]')!;

    // Right after mount the reveal is still in progress.
    expect(root.getAttribute('data-state')).toBe('animating');

    await waitFor(
      () => {
        expect(root.getAttribute('data-state')).toBe('default');
      },
      { timeout: 3000 },
    );
    expect(textarea.value).toBe('Hi, I build accessible, headless web components for a living.');

    // Replay mounts the field afresh, so the reveal runs again.
    await userEvent.click(canvas.getByRole('button', { name: 'Replay' }));
    await waitFor(() =>
      expect(
        canvasElement.querySelector('[data-empty-tortilla-component-name="textarea"]'),
      ).toHaveAttribute('data-state', 'animating'),
    );
  }),
};

// ── With helper text ───────────────────────────────────────────────────────

export const WithHelper: Story = {
  args: {
    label: 'Comments',
    helperText: 'Markdown is supported.',
    placeholder: 'Leave a comment…',
  },
  render: renderTextarea,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Markdown is supported.')).toBeInTheDocument();
  }),
};

// ── Invalid ────────────────────────────────────────────────────────────────

export const Invalid: Story = {
  args: {
    label: 'Bio',
    invalid: true,
    errorText: 'Bio must be at least 20 characters.',
    value: 'Too short',
  },
  render: renderTextarea,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Bio must be at least 20 characters.')).toBeInTheDocument();
    expect(canvas.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
  }),
};

// ── Disabled ───────────────────────────────────────────────────────────────

export const Disabled: Story = {
  args: { label: 'Bio', disabled: true, value: 'Editing is currently locked.' },
  render: renderTextarea,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('textbox')).toBeDisabled();
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Bio',
    helperText: 'Brief description for your profile.',
    placeholder: 'Tell us about yourself',
    rows: 4,
    outerClass: `w-full max-w-80 ${FIELD_TW}`,
    labelClass: TW_LABEL,
    inputClass: TW_TEXTAREA,
    helperClass: TW_HELPER,
  },
  render: renderTextarea,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Brief description for your profile.')).toBeInTheDocument();
    const textarea = canvas.getByRole('textbox');
    await userEvent.click(textarea);
    await userEvent.type(textarea, 'test');
    expect(args.onEmptyTortillaTextareaInput).toHaveBeenCalled();
  }),
};

export const TailwindInvalid: Story = {
  name: 'Tailwind — Invalid state',
  parameters: { tailwind: true },
  args: {
    label: 'Bio',
    invalid: true,
    errorText: 'Bio must be at least 20 characters.',
    value: 'Too short',
    rows: 4,
    outerClass: `w-full max-w-80 ${FIELD_TW}`,
    labelClass: TW_LABEL,
    inputClass: TW_TEXTAREA,
    errorClass: TW_ERROR,
  },
  render: renderTextarea,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Bio must be at least 20 characters.')).toBeInTheDocument();
    expect(canvas.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: {
    label: 'Bio',
    helperText: 'Brief description for your profile.',
    placeholder: 'Tell us about yourself',
    rows: 4,
  },
  render: (args) =>
    html`${CSS_FIELD}
      <div class="ta-css">${renderTextarea(args)}</div>`,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Brief description for your profile.')).toBeInTheDocument();
    const textarea = canvas.getByRole('textbox');
    await userEvent.type(textarea, 'hello');
    expect(args.onEmptyTortillaTextareaInput).toHaveBeenCalled();
  }),
};

// ── Read-only ──────────────────────────────────────────────────────────────
// Locked, not switched off: the control stays focusable and tabbable and is
// announced read-only. Inherited from an ancestor fieldset with `readonly` set.

export const Readonly: Story = {
  args: { label: 'Bio', value: 'Countess of Lovelace.', readonly: true },
  render: (args) => renderTextarea(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const host = canvasElement.querySelector('empty-tortilla-textarea')!;
    expect(host).toHaveAttribute('readonly');
    expect(
      canvasElement.querySelectorAll('input[disabled], select[disabled], button[disabled]'),
    ).toHaveLength(0);
  }),
};

export const CSSInvalid: Story = {
  name: 'CSS — Invalid state',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: {
    label: 'Bio',
    invalid: true,
    errorText: 'Bio must be at least 20 characters.',
    value: 'Too short',
    rows: 4,
  },
  render: (args) =>
    html`${CSS_FIELD}
      <div class="ta-css">${renderTextarea(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Bio must be at least 20 characters.')).toBeInTheDocument();
    // The red border is decoration; `aria-invalid` is what carries the state.
    expect(canvas.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
  }),
};

// ── JSON input (a textarea that validates as JSON) ───────────────────────────

type JsonHost = HTMLElement & {
  value?: string;
  invalid?: boolean;
  errorText?: string;
  helperText?: string;
};

/**
 * The parser's message, with its position turned into a line and column the reader can find:
 * Chromium and WebKit say "at position N" (newer Chromium adds "(line L column C)"), Firefox
 * "at line L column C of the JSON data".
 */
const describeJsonError = (
  err: unknown,
  text: string,
): { message: string; offset?: number; line?: number; column?: number } => {
  const raw = (err as Error).message;
  const lc = /line (\d+) column (\d+)/i.exec(raw);
  const pos = /position (\d+)/i.exec(raw);
  let line: number | undefined;
  let column: number | undefined;
  let offset: number | undefined;
  if (lc) {
    line = Number(lc[1]);
    column = Number(lc[2]);
    offset =
      text
        .split('\n')
        .slice(0, line - 1)
        .join('\n').length +
      (line > 1 ? 1 : 0) +
      column -
      1;
  } else if (pos || /end of JSON input/i.test(raw)) {
    // "Unexpected end of JSON input" carries no position: the error is at the end of the text.
    offset = pos ? Number(pos[1]) : text.length;
    const before = text.slice(0, offset);
    line = before.split('\n').length;
    column = offset - before.lastIndexOf('\n');
  }
  const message = raw
    .replace(/\s*in JSON at position \d+.*$/i, '')
    .replace(/\s*at line \d+ column \d+.*$/i, '')
    .replace(/^JSON\.parse:\s*/i, '');
  return line
    ? { message: `Line ${line}, column ${column} — ${message}`, offset, line, column }
    : { message };
};

const summariseJson = (parsed: unknown): string => {
  if (Array.isArray(parsed)) return `Valid JSON — ${parsed.length} items`;
  if (parsed && typeof parsed === 'object')
    return `Valid JSON — ${Object.keys(parsed).length} keys`;
  return `Valid JSON — a ${parsed === null ? 'null' : typeof parsed}`;
};

/** Parses on every keystroke: the error text names the line and column; valid input reports its shape. */
/**
 * The error as a code frame under the field: the line before for context, the offending line,
 * and a caret under the column with the parser's message. Clicking it puts the caret there.
 * The component's own error text (`role="alert"`) carries the one-line message, so the frame
 * is decoration for sighted readers and stays out of the accessibility tree.
 */
const renderJsonFrame = (
  root: HTMLElement,
  text: string,
  err: ReturnType<typeof describeJsonError> | undefined,
) => {
  const frame = root.querySelector<HTMLElement>('[data-json-frame]');
  if (!frame) return;
  if (!err?.line) {
    frame.hidden = true;
    frame.textContent = '';
    return;
  }
  const lines = text.split('\n');
  const { line, column = 1 } = err;
  const width = String(line).length;
  const gutter = (n?: number) =>
    (n === undefined ? ' '.repeat(width) : String(n).padStart(width)) + ' │ ';
  const out: string[] = [];
  if (line > 1) out.push(gutter(line - 1) + lines[line - 2]);
  out.push(gutter(line) + (lines[line - 1] ?? ''));
  out.push(gutter() + ' '.repeat(Math.max(0, column - 1)) + '^');
  // The message sits on its own line under the caret, behind a small error glyph (story
  // decoration; the component draws no icon of its own).
  const code = document.createElement('span');
  code.className = 'json-frame-code';
  code.textContent = out.join('\n');
  const msg = document.createElement('span');
  msg.className = 'json-frame-msg';
  msg.innerHTML = JSON_ERROR_ICON;
  msg.append(document.createTextNode(err.message.replace(/^Line \d+, column \d+ — /, '')));
  frame.replaceChildren(code, document.createTextNode('\n'), msg);
  frame.dataset.offset = String(err.offset ?? '');
  frame.hidden = false;
};

/** A 14 px circled exclamation mark in `currentColor`; hidden from assistive tech, the text says it all. */
const JSON_ERROR_ICON =
  '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true" focusable="false">' +
  '<circle cx="8" cy="8" r="6.5"/><path d="M8 4.75v4" stroke-linecap="round"/><circle cx="8" cy="11.4" r=".9" fill="currentColor" stroke="none"/></svg>';

const validateJson = (e: CustomEvent<string>) => {
  const host = e.target as JsonHost;
  const root = (e.currentTarget as HTMLElement).closest<HTMLElement>('[data-json-demo]')!;
  try {
    host.invalid = false;
    host.errorText = undefined;
    host.helperText = summariseJson(JSON.parse(e.detail));
    renderJsonFrame(root, e.detail, undefined);
  } catch (err) {
    const described = describeJsonError(err, e.detail);
    host.invalid = true;
    host.errorText = described.message;
    // The last valid state's helper would otherwise run into the error on the same line.
    host.helperText = undefined;
    renderJsonFrame(root, e.detail, described);
  }
};

/** Clicking the frame moves the caret to the error. */
const jumpToJsonError = (e: Event) => {
  const frame = e.currentTarget as HTMLElement;
  const offset = Number(frame.dataset.offset);
  const el = frame.closest('[data-json-demo]')?.querySelector('textarea');
  if (!el || Number.isNaN(offset)) return;
  el.focus();
  el.setSelectionRange(offset, offset);
};

const jsonFrame = (cls = '') => html`
  <pre
    class=${'json-frame ' + cls}
    data-json-frame
    hidden
    aria-hidden="true"
    @click=${jumpToJsonError}
  ></pre>
`;

/**
 * Rewrites the value the way typing would: into the native textarea first, then an `input`
 * event so the component syncs from the DOM and emits. Setting the prop alone would be undone
 * by that same sync a frame later, before the render had written the new value.
 */
const setJson = (host: JsonHost, value: string) => {
  const el = host.querySelector('textarea');
  if (!el) {
    host.value = value;
    return;
  }
  el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
};

/** On commit (blur), pretty-prints valid JSON back into the field. */
const formatJson = (e: CustomEvent<string>) => {
  const host = e.target as JsonHost;
  try {
    setJson(host, JSON.stringify(JSON.parse(e.detail), null, 2));
  } catch {
    // Invalid JSON stays as typed, with the error showing.
  }
};

/**
 * The toolbar: Format pretty-prints (or, on invalid JSON, moves the caret to the error),
 * Minify collapses to one line. Both go through the component's value.
 */
const jsonTool = (action: 'format' | 'minify') => (e: Event) => {
  const root = (e.currentTarget as HTMLElement).closest('[data-json-demo]')!;
  const host = root.querySelector('empty-tortilla-textarea') as JsonHost;
  const el = host.querySelector('textarea');
  const text = host.value ?? el?.value ?? '';
  try {
    const parsed = JSON.parse(text);
    setJson(host, action === 'format' ? JSON.stringify(parsed, null, 2) : JSON.stringify(parsed));
  } catch (err) {
    const { offset } = describeJsonError(err, text);
    if (el && offset !== undefined) {
      el.focus();
      el.setSelectionRange(offset, offset);
    }
  }
};

/**
 * Enter keeps the current line's indentation, adds a level after an opening bracket and drops
 * a closing bracket onto its own line — the editor feel without trapping Tab.
 */
const jsonAutoIndent = (e: KeyboardEvent) => {
  const el = e.target as HTMLTextAreaElement;
  if (e.key !== 'Enter' || el.tagName !== 'TEXTAREA' || e.shiftKey) return;
  e.preventDefault();
  const { selectionStart: start, selectionEnd: end, value } = el;
  const lineStart = value.lastIndexOf('\n', start - 1) + 1;
  const indent = /^[ \t]*/.exec(value.slice(lineStart, start))![0];
  const prev = value.slice(0, start).trimEnd().slice(-1);
  const next = value.slice(end).trimStart().slice(0, 1);
  const opens = prev === '{' || prev === '[';
  const closes = (prev === '{' && next === '}') || (prev === '[' && next === ']');
  let insert = '\n' + indent + (opens ? '  ' : '');
  if (closes) insert += '\n' + indent;
  el.setRangeText(insert, start, end, 'end');
  if (closes) el.setSelectionRange(start + indent.length + 3, start + indent.length + 3);
  el.dispatchEvent(new Event('input', { bubbles: true }));
};

const jsonTools = (cls = '') => html`
  <div class="json-tools" role="group" aria-label="JSON tools">
    <button type="button" class=${cls} @click=${jsonTool('format')}>Format</button>
    <button type="button" class=${cls} @click=${jsonTool('minify')}>Minify</button>
  </div>
`;

const jsonPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const textarea = canvas.getByRole('textbox') as HTMLTextAreaElement;
  await userEvent.clear(textarea);
  // `[` opens a key descriptor for user-event: it is typed as `[[`.
  await userEvent.type(textarea, '[[1,');
  await waitFor(() => expect(canvas.getByRole('alert')).toBeInTheDocument());
  expect(canvas.getByRole('alert').textContent).toMatch(/^Line 1, column \d+ — /);
  const frame = canvasElement.querySelector<HTMLElement>('[data-json-frame]')!;
  expect(frame.hidden).toBe(false);
  expect(frame.textContent).toMatch(/^1 │ \[1,\n {2}│ {4}\^\nUnexpected end of JSON input$/);
  expect(frame.querySelector('.json-frame-msg svg')).not.toBeNull();
  await userEvent.type(textarea, '2]');
  await waitFor(() => expect(canvas.queryByRole('alert')).not.toBeInTheDocument());
  expect(frame.hidden).toBe(true);
  expect(canvas.getByText('Valid JSON — 2 items')).toBeInTheDocument();
  await userEvent.click(canvas.getByRole('button', { name: 'Format' }));
  await waitFor(() => expect(textarea.value).toBe('[\n  1,\n  2\n]'));
  await userEvent.click(canvas.getByRole('button', { name: 'Minify' }));
  await waitFor(() => expect(textarea.value).toBe('[1,2]'));
  // Enter after the opening bracket indents the new line.
  textarea.focus();
  textarea.setSelectionRange(1, 1);
  await userEvent.keyboard('{Enter}');
  await waitFor(() => expect(textarea.value).toBe('[\n  1,2]'));
};

export const TailwindJSON: Story = {
  name: 'Tailwind — JSON input',
  parameters: { tailwind: true },
  args: {
    label: 'Payload',
    value: '{"name": "tortilla", "layers": 3, "toppings": ["salsa", "guacamole"]}',
    helperText: 'Valid JSON — 3 keys',
    rows: 8,
    outerClass: FIELD_TW,
    labelClass: TW_LABEL,
    inputClass:
      'block w-full rounded-md border border-line-strong bg-subtle px-3 py-2 font-mono text-[13px] leading-6 text-fg [tab-size:2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=invalid]:border-danger data-[state=invalid]:text-danger-fg',
    helperClass: TW_HELPER,
    errorClass: 'font-mono text-xs text-danger-fg',
  },
  render: (args) => html`
    <div
      class="flex w-full max-w-[28rem] flex-col gap-2 [&_.json-tools]:flex [&_.json-tools]:flex-wrap [&_.json-tools]:gap-2"
      data-json-demo
      @emptyTortillaTextareaInput=${validateJson}
      @emptyTortillaTextareaChange=${formatJson}
      @keydown=${jsonAutoIndent}
    >
      ${renderTextarea(args)}
      ${jsonFrame(
        'm-0 cursor-pointer overflow-x-auto rounded-md border border-danger bg-danger-soft px-3 py-2 font-mono text-xs leading-5 text-fg [&_.json-frame-msg]:mt-1.5 [&_.json-frame-msg]:flex [&_.json-frame-msg]:items-start [&_.json-frame-msg]:gap-1.5 [&_.json-frame-msg]:border-t [&_.json-frame-msg]:border-danger [&_.json-frame-msg]:pt-1.5 [&_.json-frame-msg]:font-sans [&_.json-frame-msg]:font-medium [&_.json-frame-msg]:whitespace-normal [&_.json-frame-msg]:text-danger-fg [&_svg]:mt-[3px] [&_svg]:shrink-0',
      )}
      ${jsonTools(
        'inline-flex h-8 cursor-pointer items-center rounded-md border border-line-strong bg-surface px-2.5 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      )}
    </div>
  `,
  play: inTestRunner(jsonPlay),
};

export const CSSJSON: Story = {
  name: 'CSS — JSON input',
  parameters: { tailwind: false },
  args: {
    label: 'Payload',
    value: '{"name": "tortilla", "layers": 3, "toppings": ["salsa", "guacamole"]}',
    helperText: 'Valid JSON — 3 keys',
    rows: 8,
    outerClass: 'json-demo',
  },
  render: (args) => html`
    <style>
      .json-demo-root {
        display: flex;
        flex-direction: column;
        gap: 8px;
        inline-size: min(28rem, 100%);
        max-inline-size: 100%;
      }
      .json-demo [data-empty-tortilla-component-name='field'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .json-demo-root .json-frame {
        margin: 0;
        padding: 8px 12px;
        overflow-x: auto;
        border: 1px solid var(--demo-danger);
        border-radius: var(--demo-radius);
        background: var(--demo-danger-soft);
        color: var(--demo-fg);
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 12px;
        line-height: 20px;
        cursor: pointer;
      }
      /* The message wraps inside the frame; only the code lines scroll sideways. */
      .json-demo-root .json-frame-msg {
        display: flex;
        white-space: normal;
        align-items: flex-start;
        gap: 6px;
        margin-block-start: 6px;
        padding-block-start: 6px;
        border-block-start: 1px solid var(--demo-danger);
        font-family:
          ui-sans-serif, system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji',
          'Segoe UI Symbol', 'Noto Color Emoji';
        font-weight: 500;
        color: var(--demo-danger-fg);
      }
      /* On the first line's centre: (20px line - 14px icon) / 2. */
      .json-demo-root .json-frame-msg svg {
        flex-shrink: 0;
        margin-block-start: 3px;
      }
      .json-demo-root .json-tools {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .json-demo-root .json-tools button {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        block-size: 32px;
        margin: 0;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        padding: 0 10px;
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .json-demo-root .json-tools button:hover {
        background: var(--demo-muted);
      }
      .json-demo-root .json-tools button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .json-demo [data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .json-demo [data-part='input'] {
        display: block;
        box-sizing: border-box;
        inline-size: 100%;
        margin: 0;
        padding: 8px 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-subtle);
        color: var(--demo-fg);
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 13px;
        line-height: 24px;
        tab-size: 2;
        outline: 2px solid transparent;
      }
      .json-demo [data-part='input']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .json-demo [data-part='input'][data-state='invalid'] {
        border-color: var(--demo-danger);
        color: var(--demo-danger-fg);
      }
      .json-demo [data-part='helper'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .json-demo [data-part='error'] {
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
    </style>
    <div
      class="json-demo-root"
      data-json-demo
      @emptyTortillaTextareaInput=${validateJson}
      @emptyTortillaTextareaChange=${formatJson}
      @keydown=${jsonAutoIndent}
    >
      ${renderTextarea(args)} ${jsonFrame()} ${jsonTools()}
    </div>
  `,
  play: inTestRunner(jsonPlay),
};

// ── Character count (forwarded to the composed text-field) ──────────────────────

const countPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const textarea = canvas.getByRole('textbox');
  const count = canvasElement.querySelector('[data-part="count"]')!;
  await userEvent.clear(textarea);
  await userEvent.type(textarea, 'Short bio.');
  await waitFor(() => expect(count).toHaveTextContent('10 / 40'));
  await userEvent.type(textarea, ' A second sentence that runs long.');
  await waitFor(() => expect(count).toHaveTextContent('4 over the limit'));
  expect(count).toHaveAttribute('data-state', 'over');
};

export const CharacterCount: Story = {
  name: 'Character count',
  args: { label: 'Bio', maxlength: 40, showCount: true, helperText: 'Up to 40 characters.' },
  render: renderTextarea,
  play: inTestRunner(countPlay),
};

/**
 * Helper left, count right, on one row under the field. The count is rendered inside the
 * field's `control` part beside the input; `display: contents` on that part lifts both onto
 * the field's grid so the count can share a row with the helper.
 */
const COUNT_GRID_TW =
  '[&_[data-empty-tortilla-component-name=field]]:grid [&_[data-empty-tortilla-component-name=field]]:grid-cols-[1fr_auto] [&_[data-empty-tortilla-component-name=field]]:gap-x-3 [&_[data-empty-tortilla-component-name=field]]:gap-y-1.5 [&_[data-empty-tortilla-component-name=field]>*]:col-span-2 [&_[data-part=control]]:contents [&_[data-part=input-wrapper]]:col-span-2 [&_[data-part=count]]:self-center [&_[data-part=count]]:col-start-2 [&_[data-part=count]]:col-span-1 [&_[data-part=count]]:row-start-3 [&_[data-part=helper]]:self-center [&_[data-part=helper]]:col-start-1 [&_[data-part=helper]]:col-span-1 [&_[data-part=helper]]:row-start-3 [&_[data-part=error]]:col-span-2 [&_[data-part=error]]:row-start-4';

export const TailwindCharacterCount: Story = {
  name: 'Tailwind — Character count',
  parameters: { tailwind: true },
  args: {
    ...TailwindStyled.args,
    value: '',
    maxlength: 40,
    showCount: true,
    helperText: 'Up to 40 characters.',
    outerClass: `w-full max-w-80 ${COUNT_GRID_TW}`,
    inputClass:
      'block w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm text-fg placeholder:text-fg-subtle motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-[invalid=true]:border-danger',
    countClass:
      'justify-self-end whitespace-nowrap rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-fg-muted motion-safe:transition-colors data-[state=over]:bg-danger-soft data-[state=over]:text-danger-fg',
  },
  render: renderTextarea,
  play: inTestRunner(countPlay),
};

export const CSSCharacterCount: Story = {
  name: 'CSS — Character count',
  parameters: { tailwind: false },
  args: {
    ...CSSStyled.args,
    value: '',
    maxlength: 40,
    showCount: true,
    helperText: 'Up to 40 characters.',
  },
  render: (args) => html`
    ${CSS_FIELD}
    <style>
      .ta-count {
        inline-size: min(20rem, 100%);
      }
      /* Helper left, count right, one row: the control part is lifted onto the field's grid. */
      .ta-count [data-empty-tortilla-component-name='field'] {
        display: grid;
        grid-template-columns: 1fr auto;
        column-gap: 12px;
        row-gap: 6px;
      }
      .ta-count [data-empty-tortilla-component-name='field'] > *,
      .ta-count [data-part='input-wrapper'] {
        grid-column: 1 / -1;
      }
      .ta-count [data-part='control'] {
        display: contents;
      }
      /* Invalid only once the text runs over the soft limit: aria-invalid carries it. */
      .ta-count [data-part='input'][aria-invalid='true'] {
        border-color: var(--demo-danger);
      }
      .ta-count [data-part='count'] {
        grid-column: 2;
        grid-row: 3;
        justify-self: end;
        align-self: center;
        padding: 2px 8px;
        border-radius: 9999px;
        background: var(--demo-muted);
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        color: var(--demo-fg-muted);
      }
      .ta-count [data-part='count'][data-state='over'] {
        background: var(--demo-danger-soft);
        color: var(--demo-danger-fg);
      }
      .ta-count [data-part='helper'] {
        grid-column: 1;
        grid-row: 3;
        align-self: center;
      }
      .ta-count [data-part='error'] {
        grid-column: 1 / -1;
        grid-row: 4;
      }
      @media (prefers-reduced-motion: no-preference) {
        .ta-count [data-part='input'] {
          transition: border-color 0.15s ease;
        }
        .ta-count [data-part='count'] {
          transition:
            background-color 0.15s ease,
            color 0.15s ease;
        }
      }
    </style>
    <div class="ta-css ta-count">${renderTextarea(args)}</div>
  `,
  play: inTestRunner(countPlay),
};

// ── Autosize (the textarea grows with its content) ───────────────────────────────────────
// `field-sizing: content` does this in CSS alone; where it is not supported the wrapper's
// input handler sets the height from `scrollHeight`. Nothing is added to the component.

const autosize = (e: Event) => {
  if (CSS.supports('field-sizing: content')) return;
  const ta = (e.currentTarget as HTMLElement).querySelector<HTMLTextAreaElement>(
    'textarea[data-part="input"]',
  );
  if (!ta) return;
  ta.style.height = 'auto';
  ta.style.height = `${ta.scrollHeight}px`;
};

const autosizePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const ta = within(canvasElement).getByRole('textbox');
  const before = ta.offsetHeight;
  await userEvent.type(ta, 'First line{enter}Second line{enter}Third line{enter}Fourth line');
  await waitFor(() => expect(ta.offsetHeight).toBeGreaterThan(before));
};

export const TailwindAutosize: Story = {
  name: 'Tailwind — Autosize',
  parameters: { tailwind: true },
  args: {
    label: 'Notes',
    placeholder: 'Type a few lines: the field grows as you write',
    rows: 1,
    resize: 'none',
    outerClass: `w-full max-w-80 ${FIELD_TW}`,
    labelClass: TW_LABEL,
    // One row is a 36px box, like a text field; ten rows (216px) is the most it grows to.
    inputClass:
      'block w-full min-h-9 max-h-[216px] [field-sizing:content] rounded-md border border-line-strong bg-surface px-3 py-[7px] text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    helperText: 'Grows to ten lines, then scrolls.',
    helperClass: TW_HELPER,
  },
  render: (args) =>
    html`<div class="autosize-demo" @emptyTortillaTextareaInput=${autosize}>
      ${renderTextarea(args)}
    </div>`,
  play: inTestRunner(autosizePlay),
};

export const CSSAutosize: Story = {
  name: 'CSS — Autosize',
  parameters: { tailwind: false },
  args: {
    label: 'Notes',
    placeholder: 'Type a few lines: the field grows as you write',
    rows: 1,
    resize: 'none',
    helperText: 'Grows to ten lines, then scrolls.',
  },
  render: (args) => html`
    ${CSS_FIELD}
    <style>
      /* One row is a 36px box, like a text field; ten rows (216px) is the most it grows to. */
      .css-autosize [data-part='input'] {
        min-block-size: 36px;
        max-block-size: 216px;
        field-sizing: content;
        padding-block: 7px;
      }
    </style>
    <div class="autosize-demo ta-css css-autosize" @emptyTortillaTextareaInput=${autosize}>
      ${renderTextarea(args)}
    </div>
  `,
  play: inTestRunner(autosizePlay),
};

// ── R19: word limit, shown from a threshold (GOV.UK character count) ───────

const wordLimitArgs = {
  label: 'Describe the incident',
  value: '',
  maxlength: undefined,
  maxwords: 20,
  threshold: 75,
  countLabel: '{count} of {max} words',
  overLimitLabel: '{over} words too many',
  helperText: 'Up to 20 words. The count appears from 15.',
};

const wordLimitPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const area = canvas.getByRole('textbox', { name: /Describe the incident/ });
  const count = canvasElement.querySelector<HTMLElement>('[data-part="count"]')!;
  await userEvent.type(area, 'one two three four five six seven eight nine ten ');
  expect(count).not.toBeVisible();
  // Hidden is not enough: a hidden element named by aria-describedby is still read on focus.
  expect(area).toHaveAccessibleDescription(wordLimitArgs.helperText);
  await userEvent.type(area, 'a b c d e f');
  await waitFor(() => expect(count).toBeVisible());
  await waitFor(() => expect(count).toHaveTextContent('16 of 20 words'));
  // The description stands still while the field has focus (a reader that speaks each change
  // of it would read the helper and the count after every key): the count joins it on blur.
  expect(area).toHaveAccessibleDescription(wordLimitArgs.helperText);
  await userEvent.type(area, ' g h i j k l');
  await waitFor(() => expect(count).toHaveTextContent('2 words too many'));
  expect(area).toHaveAttribute('aria-invalid', 'true');
  area.blur();
  await waitFor(() => expect(area).toHaveAccessibleDescription(/2 words too many$/));
};

export const TailwindWordLimit: Story = {
  name: 'Tailwind — Word limit (shown from 75%)',
  parameters: { tailwind: true },
  args: { ...TailwindCharacterCount.args, showCount: true, ...wordLimitArgs },
  render: renderTextarea,
  play: inTestRunner(wordLimitPlay),
};

export const CSSWordLimit: Story = {
  name: 'CSS — Word limit (shown from 75%)',
  parameters: { tailwind: false },
  args: { ...CSSCharacterCount.args, showCount: true, ...wordLimitArgs },
  render: CSSCharacterCount.render,
  play: inTestRunner(wordLimitPlay),
};

// ── Animated draft (the initial-value reveal, styled) ──────────────────────

const draftArgs = {
  label: 'Suggested reply',
  value:
    "Thanks for flagging this. The fix ships in Tuesday's release; I'll follow up once it is live.",
  animateInitialValue: true,
  initialValueAnimationDuration: 2000,
  rows: 4,
  helperText: 'Edit anything before you send it.',
};

const draftPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const root = canvasElement.querySelector('[data-empty-tortilla-component-name="textarea"]')!;
  const textarea = within(canvasElement).getByRole('textbox') as HTMLTextAreaElement;
  const ready = canvasElement.querySelector<HTMLElement>('[data-draft-ready]')!;
  expect(root).toHaveAttribute('data-state', 'animating');
  expect(ready).not.toBeVisible();
  await waitFor(() => expect(root).toHaveAttribute('data-state', 'default'), { timeout: 4000 });
  expect(textarea.value).toBe(draftArgs.value);
  expect(ready).toBeVisible();
};

/**
 * `animateInitialValue` types a suggested reply into the field once, on mount. While it runs the
 * outer element reports `data-state="animating"`: the field takes an accent edge and tint, and a
 * status line under it reads "Drafting…". Once the text is in, the state holds for a beat, then
 * the tint fades out and the line reads "Draft ready". Press Replay to watch it again. With
 * reduced motion on, the text simply appears.
 */
export const TailwindAnimatedDraft: Story = {
  name: 'Tailwind — Animated draft',
  parameters: { tailwind: true },
  args: {
    ...draftArgs,
    outerClass: `group/draft ${FIELD_TW}`,
    labelClass: TW_LABEL,
    inputClass: `${TW_TEXTAREA} motion-safe:transition-colors motion-safe:duration-300 group-data-[state=animating]/draft:border-accent group-data-[state=animating]/draft:bg-accent-soft`,
    helperClass: TW_HELPER,
  },
  render: (args) => html`
    <div class="group/wrap flex w-full max-w-80 flex-col gap-2" data-replay>
      ${replayField(renderTextarea(args))}
      <p class="m-0 flex items-center gap-1.5 text-xs font-medium">
        <span
          class="hidden items-center gap-1.5 text-accent-fg group-has-[[data-state=animating]]/wrap:inline-flex"
        >
          <span class="size-2 rounded-full bg-accent motion-safe:animate-pulse"></span>
          Drafting…
        </span>
        <span
          data-draft-ready
          class="inline-flex items-center gap-1.5 text-success-fg group-has-[[data-state=animating]]/wrap:hidden"
        >
          <span aria-hidden="true">✓</span>
          Draft ready
        </span>
      </p>
      ${replayButton(
        'inline-flex h-8 cursor-pointer items-center self-start rounded-md border border-line-strong bg-surface px-2.5 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      )}
    </div>
  `,
  play: inTestRunner(draftPlay),
};

/**
 * `animateInitialValue` types a suggested reply into the field once, on mount. While it runs the
 * outer element reports `data-state="animating"`: the field takes an accent edge and tint, and a
 * status line under it reads "Drafting…". Once the text is in, the state holds for a beat, then
 * the tint fades out and the line reads "Draft ready". Press Replay to watch it again. With
 * reduced motion on, the text simply appears.
 */
export const CSSAnimatedDraft: Story = {
  name: 'CSS — Animated draft',
  parameters: { tailwind: false },
  args: { ...draftArgs, outerClass: 'ta-draft-field' },
  render: (args) => html`
    <style>
      .ta-draft {
        display: flex;
        flex-direction: column;
        gap: 8px;
        inline-size: min(20rem, 100%);
      }
      .ta-draft [data-empty-tortilla-component-name='field'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .ta-draft [data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .ta-draft [data-part='input'] {
        display: block;
        box-sizing: border-box;
        inline-size: 100%;
        margin: 0;
        padding: 8px 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        outline: 2px solid transparent;
      }
      .ta-draft [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
        opacity: 1;
      }
      .ta-draft [data-part='input']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .ta-draft [data-part='input'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .ta-draft [data-part='input'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .ta-draft [data-part='input']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .ta-draft .ta-draft-field[data-state='animating'] [data-part='input'] {
        border-color: var(--demo-accent);
        background: var(--demo-accent-soft);
      }
      .ta-draft [data-part='helper'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .ta-draft [data-part='error'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
      .ta-draft-status {
        display: flex;
        align-items: center;
        margin: 0;
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
      }
      .ta-draft-status > span {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .ta-draft-drafting {
        color: var(--demo-accent-fg);
      }
      .ta-draft-dot {
        inline-size: 8px;
        block-size: 8px;
        border-radius: 9999px;
        background: var(--demo-accent);
      }
      .ta-draft-ready {
        color: var(--demo-success-fg);
      }
      .ta-draft-replay {
        display: inline-flex;
        align-items: center;
        align-self: flex-start;
        box-sizing: border-box;
        block-size: 32px;
        margin: 0;
        padding: 0 10px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .ta-draft-replay:hover {
        background: var(--demo-muted);
      }
      .ta-draft-replay:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .ta-draft .ta-draft-status > .ta-draft-drafting,
      .ta-draft:has([data-state='animating']) .ta-draft-status > .ta-draft-ready {
        display: none;
      }
      .ta-draft:has([data-state='animating']) .ta-draft-status > .ta-draft-drafting {
        display: inline-flex;
      }
      @media (prefers-reduced-motion: no-preference) {
        .ta-draft [data-part='input'] {
          transition:
            border-color 0.3s cubic-bezier(0.4, 0, 0.2, 1),
            background-color 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .ta-draft-dot {
          animation: ta-draft-pulse 1s ease-in-out infinite;
        }
        @keyframes ta-draft-pulse {
          50% {
            opacity: 0.4;
          }
        }
      }
    </style>
    <div class="ta-draft" data-replay>
      ${replayField(renderTextarea(args))}
      <p class="ta-draft-status">
        <span class="ta-draft-drafting"><span class="ta-draft-dot"></span>Drafting…</span>
        <span class="ta-draft-ready" data-draft-ready
          ><span aria-hidden="true">✓</span>Draft ready</span
        >
      </p>
      ${replayButton('ta-draft-replay')}
    </div>
  `,
  play: inTestRunner(draftPlay),
};
