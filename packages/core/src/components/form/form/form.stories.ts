import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner, themeColor } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/Form',
  component: 'empty-tortilla-form',
  tags: ['autodocs'],
  args: {
    summaryLive: 'assertive',
    busyLive: 'polite',
    busy: false,
    busyLabel: 'Submitting',
    disabled: false,
    focusFirstInvalid: false,
    invalidLabel: 'This field is invalid',
    nativeSubmit: false,
    resetOnSubmit: false,
    summary: true,
    summaryLabel: { one: '{count} field needs attention', other: '{count} fields need attention' },
    validateOn: 'submit',
    warnOnLeave: false,
    onEmptyTortillaFormSubmit: fn(),
    onEmptyTortillaFormInvalid: fn(),
    onEmptyTortillaFormChange: fn(),
  },
  argTypes: {
    summaryLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    busyLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    locale: { control: 'text' },
    summary: { control: 'boolean' },
    focusFirstInvalid: { control: 'boolean' },
    busy: { control: 'boolean' },
    nativeSubmit: { control: 'boolean' },
    validateOn: { control: 'inline-radio', options: ['submit', 'blur', 'input'] },
    disabled: { control: 'boolean' },
    resetOnSubmit: { control: 'boolean' },
    warnOnLeave: { control: 'boolean' },
    summaryLabel: { control: 'object' },
    invalidLabel: { control: 'text' },
    busyLabel: { control: 'text' },
    outerClass: { control: 'text' },
    summaryClass: { control: 'text' },
    summaryHeadingClass: { control: 'text' },
    summaryListClass: { control: 'text' },
    summaryLinkClass: { control: 'text' },
    contentClass: { control: 'text' },
    overlayClass: { control: 'text' },
    spinnerClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

/** Classes for the fields — the form's own parts come through args. */
interface FieldClasses {
  intro?: string;
  heading?: string;
  lead?: string;
  grid?: string;
  field?: string;
  wide?: string;
  label?: string;
  input?: string;
  helper?: string;
  error?: string;
  check?: string;
  /** The checkbox's own row: the box beside its label. */
  checkField?: string;
  checkInput?: string;
  checkLabel?: string;
  footer?: string;
  cancel?: string;
  submit?: string;
}

/**
 * A sign-up: four of the library's text fields (two required, one with a `min`), a required
 * checkbox, Cancel (a reset button: it puts every field back and clears the summary) and Send.
 * Every control is form-associated, so the browser's own constraint validation is what the
 * form reports. `lead` is the line under the heading that says what to try.
 */
const FIELDS = (
  c: FieldClasses = {},
  lead = 'Press Send with the fields as they are to see the summary.',
) => html`
  <div class=${c.intro ?? ''}>
    <h2 class=${c.heading ?? ''}>Create your account</h2>
    <p class=${c.lead ?? ''}>${lead}</p>
  </div>
  <div class=${c.grid ?? ''}>
    <empty-tortilla-text-field
      name="first"
      label="First name"
      required
      autocomplete="given-name"
      outer-class=${c.field ?? ''}
      label-class=${c.label ?? ''}
      input-class=${c.input ?? ''}
      error-class=${c.error ?? ''}
    ></empty-tortilla-text-field>
    <empty-tortilla-text-field
      name="last"
      label="Last name"
      autocomplete="family-name"
      outer-class=${c.field ?? ''}
      label-class=${c.label ?? ''}
      input-class=${c.input ?? ''}
      error-class=${c.error ?? ''}
    ></empty-tortilla-text-field>
    <empty-tortilla-text-field
      name="email"
      label="Email"
      type="email"
      required
      helper-text="We only use it to sign you in"
      autocomplete="email"
      outer-class=${`${c.field ?? ''} ${c.wide ?? ''}`}
      label-class=${c.label ?? ''}
      input-class=${c.input ?? ''}
      helper-class=${c.helper ?? ''}
      error-class=${c.error ?? ''}
    ></empty-tortilla-text-field>
    <empty-tortilla-text-field
      name="age"
      label="Age"
      type="number"
      min="18"
      value="12"
      helper-text="18 or older"
      outer-class=${c.field ?? ''}
      label-class=${c.label ?? ''}
      input-class=${c.input ?? ''}
      helper-class=${c.helper ?? ''}
      error-class=${c.error ?? ''}
    ></empty-tortilla-text-field>
    <empty-tortilla-checkbox
      name="terms"
      value="yes"
      label="I agree to the terms"
      required
      outer-class=${`${c.check ?? ''} ${c.wide ?? ''}`}
      field-class=${c.checkField ?? ''}
      input-class=${c.checkInput ?? ''}
      label-class=${c.checkLabel ?? ''}
      error-class=${c.error ?? ''}
    ></empty-tortilla-checkbox>
  </div>
  <div class=${c.footer ?? ''}>
    <button type="reset" class=${c.cancel ?? ''}>Cancel</button>
    <button type="submit" class=${c.submit ?? ''}>Send</button>
  </div>
`;

/**
 * With `nativeSubmit` the browser sends the form once it passes, and the canvas (an iframe)
 * would load the response in place of the story. The story stops that last step, after the
 * form has done its part (validation, `emptyTortillaFormSubmit`), and says what would have
 * been sent instead.
 */
const keepSubmitInStory = (e: SubmitEvent) => {
  if (e.defaultPrevented) return; // the form kept it: not native, or not valid
  e.preventDefault();
  const note = (e.currentTarget as HTMLElement).querySelector<HTMLElement>('[data-native-submit]');
  if (!note) return;
  const sent = [...new FormData(e.target as HTMLFormElement, e.submitter).entries()]
    .map(([name, value]) => `${name}=${typeof value === 'string' ? value : value.name}`)
    .join('&');
  note.textContent = `The browser would now send ${sent || 'nothing'}; the story stays instead.`;
  note.hidden = false;
};

/** Every prop bound through args so any story's Controls panel works. */
const render = (args: Record<string, any>, fields: unknown = FIELDS()) => html`
  <empty-tortilla-form
    .summaryLive=${args.summaryLive ?? 'assertive'}
    .busyLive=${args.busyLive ?? 'polite'}
    .summary=${args.summary ?? true}
    .focusFirstInvalid=${Boolean(args.focusFirstInvalid)}
    .busy=${Boolean(args.busy)}
    .nativeSubmit=${Boolean(args.nativeSubmit)}
    .validateOn=${args.validateOn ?? 'submit'}
    .disabled=${Boolean(args.disabled)}
    .resetOnSubmit=${Boolean(args.resetOnSubmit)}
    .warnOnLeave=${Boolean(args.warnOnLeave)}
    .summaryLabel=${args.summaryLabel ?? {
      one: '{count} field needs attention',
      other: '{count} fields need attention',
    }}
    .invalidLabel=${args.invalidLabel ?? 'This field is invalid'}
    .busyLabel=${args.busyLabel ?? 'Submitting'}
    .outerClass=${args.outerClass}
    .locale=${args.locale}
    .summaryClass=${args.summaryClass}
    .summaryHeadingClass=${args.summaryHeadingClass}
    .summaryListClass=${args.summaryListClass}
    .summaryLinkClass=${args.summaryLinkClass}
    .contentClass=${args.contentClass}
    .overlayClass=${args.overlayClass}
    .spinnerClass=${args.spinnerClass}
    @emptyTortillaFormSubmit=${args.onEmptyTortillaFormSubmit}
    @emptyTortillaFormInvalid=${args.onEmptyTortillaFormInvalid}
    @emptyTortillaFormChange=${args.onEmptyTortillaFormChange}
    @submit=${keepSubmitInStory}
  >
    ${fields}
    <p data-native-submit role="status" hidden></p>
  </empty-tortilla-form>
`;

const input = (canvasElement: HTMLElement, name: string) =>
  canvasElement.querySelector<HTMLInputElement>(`[name="${name}"] input`)!;
const links = (canvasElement: HTMLElement) =>
  canvasElement.querySelectorAll('[data-part="summary-link"]').length;

/** Fill every field in, in the order the summary lists them. */
const fixAll = async (canvasElement: HTMLElement) => {
  await userEvent.type(input(canvasElement, 'first'), 'Ada');
  await userEvent.type(input(canvasElement, 'email'), 'ada@example.com');
  await userEvent.clear(input(canvasElement, 'age'));
  await userEvent.type(input(canvasElement, 'age'), '30');
  await userEvent.click(input(canvasElement, 'terms'));
};

// ── Unstyled ───────────────────────────────────────────────────────────────
// A native form around the library's own controls; the summary is the browser's constraint
// validation, listed. Press Send with the fields as they are.

export const Default: Story = {
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    const summary = canvasElement.querySelector<HTMLElement>('[data-part="summary"]')!;
    await waitFor(() => expect(summary).toBeVisible());
    expect(links(canvasElement)).toBe(4);
    expect(args.onEmptyTortillaFormInvalid).toHaveBeenCalledTimes(1);
    expect(args.onEmptyTortillaFormSubmit).not.toHaveBeenCalled();
    // Focus goes to the summary, which is then named by all of it: what a reader says on focus.
    await waitFor(() => expect(summary).toHaveFocus());
    expect(summary).toHaveAccessibleName(/^4 fields need attention\. First name: /);
    // One Tab to its first link, which takes the user to the field; the group is its heading again.
    await userEvent.tab();
    expect(canvasElement.querySelector('[data-part="summary-link"]')).toHaveFocus();
    expect(canvas.getByRole('group', { name: '4 fields need attention' })).toBeVisible();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(input(canvasElement, 'first')).toHaveFocus());
    // Focus on it says it is invalid, and why.
    expect(input(canvasElement, 'first')).toHaveAttribute('aria-invalid', 'true');
    expect(input(canvasElement, 'first')).not.toHaveAccessibleDescription('');
  }),
};

/**
 * `focusFirstInvalid`: a failed submit puts focus on the first invalid control instead of the
 * summary, and the summary is announced after it (at `summaryLive`).
 */
export const FocusFirstInvalid: Story = {
  name: 'Focus the first invalid control',
  args: { focusFirstInvalid: true },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(input(canvasElement, 'first')).toHaveFocus());
    expect(canvas.getByRole('group', { name: '4 fields need attention' })).toBeVisible();
    expect(input(canvasElement, 'first')).toHaveAttribute('aria-invalid', 'true');
  }),
};

/**
 * Press Send to list what is missing, then fix the fields one by one: the summary shrinks as
 * you go and disappears when all is well. Press Send with only the checkbox left and its link
 * in the summary moves focus to it, as it does to a text field, without ticking it. Press Send
 * again once all is well and the form reports the values (see the Actions panel) instead of a
 * summary.
 */
export const FixAndSubmit: Story = {
  name: 'Fix and submit',
  render: (args) =>
    render(
      args,
      FIELDS(
        {},
        'Press Send, then fix each field listed: the summary shrinks as you go. Then Send again.',
      ),
    ),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(links(canvasElement)).toBe(4));
    await userEvent.type(input(canvasElement, 'first'), 'Ada');
    await waitFor(() => expect(links(canvasElement)).toBe(3));
    await userEvent.type(input(canvasElement, 'email'), 'ada@example.com');
    await waitFor(() => expect(links(canvasElement)).toBe(2));
    await userEvent.clear(input(canvasElement, 'age'));
    await userEvent.type(input(canvasElement, 'age'), '30');
    await waitFor(() => expect(links(canvasElement)).toBe(1));
    // Only the checkbox is left: Send focuses the summary, and its link the checkbox, ring
    // showing, as it does a text field — and does not tick it.
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(canvasElement.querySelector('[data-part="summary"]')).toHaveFocus());
    await userEvent.click(canvasElement.querySelector<HTMLElement>('[data-part="summary-link"]')!);
    await waitFor(() => expect(input(canvasElement, 'terms')).toHaveFocus());
    expect(input(canvasElement, 'terms').matches(':focus-visible')).toBe(true);
    expect(input(canvasElement, 'terms')).not.toBeChecked();
    await userEvent.click(input(canvasElement, 'terms'));
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-part="summary"]')).not.toBeVisible(),
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(args.onEmptyTortillaFormSubmit).toHaveBeenCalledTimes(1));
    expect(args.onEmptyTortillaFormSubmit.mock.calls[0][0].detail.values).toMatchObject({
      first: 'Ada',
      email: 'ada@example.com',
      age: '30',
      terms: 'yes',
    });
  }),
};

/**
 * `nativeSubmit`: once the form passes, the browser sends it as a plain form would. In a page
 * that loads the response; here the story stops at that point and shows what would be sent,
 * since the canvas would otherwise leave the story.
 */
export const NativeSubmit: Story = {
  name: 'Native submit',
  args: { nativeSubmit: true },
  render: (args) =>
    render(args, FIELDS({}, 'Fill the fields in and press Send: the browser takes over.')),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await fixAll(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(args.onEmptyTortillaFormSubmit).toHaveBeenCalledTimes(1));
    expect(canvasElement.querySelector('[data-native-submit]')).toHaveTextContent(
      'The browser would now send first=Ada&last=&email=ada@example.com&age=30&terms=yes',
    );
  }),
};

/** `busy` locks the form under the composed block-ui while a submission is in flight. */
export const Busy: Story = {
  args: { busy: true, busyLabel: 'Sending' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(
      canvasElement.querySelector('empty-tortilla-block-ui [data-part="content"]'),
    ).toHaveAttribute('inert');
    expect(canvasElement.querySelector('[data-part="status"]')).toHaveTextContent('Sending');
  }),
};

/** No summary to focus: a failed submit focuses the first invalid control, whatever `focusFirstInvalid` says. */
export const NoSummary: Story = {
  name: 'Without a summary',
  args: { summary: false },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(input(canvasElement, 'first')).toHaveFocus());
    expect(canvasElement.querySelector('[data-part="summary"]')).not.toBeVisible();
  }),
};

/** `validateOn="blur"`: a control is checked as it is left, before any submit — only the touched ones. */
export const ValidateOnBlur: Story = {
  name: 'Validate on blur',
  args: { validateOn: 'blur' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    await userEvent.click(input(canvasElement, 'first'));
    await userEvent.tab();
    await waitFor(() => expect(links(canvasElement)).toBe(1));
    expect(canvasElement.querySelector('[data-part="summary-link"]')).toHaveTextContent(
      /^First name/,
    );
    expect(args.onEmptyTortillaFormInvalid).not.toHaveBeenCalled();
    await userEvent.type(input(canvasElement, 'first'), 'Ada');
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-part="summary"]')).not.toBeVisible(),
    );
  }),
};

/** `disabled` is a `<fieldset disabled>` around the controls: the platform's cascade, box stripped. */
export const Disabled: Story = {
  args: { disabled: true },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(input(canvasElement, 'first')).toBeDisabled();
    expect(input(canvasElement, 'terms')).toBeDisabled();
    expect(canvas.getByRole('button', { name: 'Send' })).toBeDisabled();
    expect(canvasElement.querySelector('[data-part="fields"]')!.tagName).toBe('FIELDSET');
  }),
};

/**
 * Errors the browser cannot know: fill every field in correctly (a first name, any email, an age
 * of 18 or more, the terms ticked) and press Send. The submit handler here plays a server
 * rejecting the email, and `setErrors()` puts that on the control and in the summary as a failed
 * submit would. Editing the field clears it.
 */
export const ServerErrors: Story = {
  name: 'Server errors (setErrors)',
  args: {
    onEmptyTortillaFormSubmit: fn((e: CustomEvent) => {
      const form = e.currentTarget as HTMLElement & {
        setErrors: (errors: Record<string, string>) => Promise<void>;
      };
      void form.setErrors({ email: 'This email is already registered' });
    }),
  },
  render: (args) =>
    render(
      args,
      FIELDS({}, 'Fill every field in correctly and press Send: the server turns the email down.'),
    ),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await fixAll(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(args.onEmptyTortillaFormSubmit).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(links(canvasElement)).toBe(1));
    expect(canvasElement.querySelector('[data-part="summary-link"]')).toHaveTextContent(
      'Email: This email is already registered',
    );
    // As a failed submit: focus on the summary, read whole.
    await waitFor(() => expect(canvasElement.querySelector('[data-part="summary"]')).toHaveFocus());
    expect(canvasElement.querySelector('[name="email"] [data-part="error"]')).toHaveTextContent(
      'This email is already registered',
    );
    await userEvent.type(input(canvasElement, 'email'), 'x');
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-part="summary"]')).not.toBeVisible(),
    );
  }),
};

/**
 * `emptyTortillaFormChange` fires on every edit with the values and `dirty`; `data-dirty` on the
 * outer element says the same for a stylesheet, and `reset()` makes the form clean again.
 * With `warnOnLeave`, a dirty form asks before the page unloads.
 */
export const DirtyTracking: Story = {
  name: 'Dirty tracking and reset',
  args: { warnOnLeave: true },
  render: (args) => html`
    <style>
      empty-tortilla-form:has([data-dirty='true']) + .dirty-note {
        display: block;
      }
      .dirty-note {
        display: none;
        margin-top: 8px;
        font-size: 13px;
      }
    </style>
    ${render(args)}
    <p class="dirty-note">Unsaved changes — leaving the page will ask first.</p>
    <button
      type="button"
      @click=${(e: Event) =>
        (
          (e.currentTarget as HTMLElement).parentElement!.querySelector(
            'empty-tortilla-form',
          ) as HTMLElement & { reset: () => Promise<void> }
        ).reset()}
    >
      Reset form
    </button>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const outer = canvasElement.querySelector('[data-empty-tortilla-component-name="form"]')!;
    expect(outer).not.toHaveAttribute('data-dirty');
    await userEvent.type(input(canvasElement, 'first'), 'Ada');
    await waitFor(() => expect(outer).toHaveAttribute('data-dirty', 'true'));
    const last = args.onEmptyTortillaFormChange.mock.calls.at(-1)![0].detail;
    expect(last).toMatchObject({ name: 'first', dirty: true });
    expect(last.values.first).toBe('Ada');
    expect(canvasElement.querySelector('.dirty-note')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Reset form' }));
    await waitFor(() => expect(outer).not.toHaveAttribute('data-dirty'));
    expect(input(canvasElement, 'first')).toHaveValue('');
  }),
};

// ── Styled: Tailwind / CSS pair ────────────────────────────────────────────
// The same design twice: a card with a heading, a field grid (two columns where there is
// room), a danger summary panel that lists the problems as links, danger borders on the
// invalid fields once a submit has failed (the form's `data-state="invalid"` scopes them, so
// nothing is red before the user tried), and a footer with Cancel and a primary Send.

/** The card and the summary: the form's own parts. */
const TW_FORM_ARGS = {
  outerClass:
    'group/form w-full max-w-[32rem] rounded-lg border border-line bg-surface p-6 font-sans shadow-sm',
  // The slotted controls sit in the form's `fields` fieldset, inside the content part.
  contentClass:
    'flex flex-col gap-6 [&>[data-part=fields]]:flex [&>[data-part=fields]]:flex-col [&>[data-part=fields]]:gap-6',
  // Focused after a failed submit (from script, after a mouse press too): `focus:`, not `focus-visible:`.
  summaryClass:
    'mb-6 rounded-lg border border-danger bg-danger-soft p-4 text-sm text-fg focus:outline-2 focus:outline-offset-2 focus:outline-ring',
  summaryHeadingClass: 'mb-1 font-semibold text-danger-fg',
  summaryListClass: 'list-disc space-y-0.5 ps-5',
  summaryLinkClass:
    'rounded-sm underline underline-offset-2 hover:text-danger-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
};

/** The required mark after a label: a hair apart, in the danger colour. */
const TW_REQUIRED_MARK =
  '[&_[data-part=required-indicator]]:ms-0.5 [&_[data-part=required-indicator]]:text-danger-fg';

/** The fields, footer and buttons inside the card. */
const TW_FIELDS: FieldClasses = {
  heading: 'text-lg font-semibold text-fg',
  lead: 'mt-1 text-sm text-fg-muted',
  grid: 'grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2',
  // The label, the box, the helper and the error are the children of the field element the
  // text field composes, not of its root: the stack (6px apart) goes on that element.
  field:
    '[&>empty-tortilla-field>[data-empty-tortilla-component-name=field]]:flex ' +
    '[&>empty-tortilla-field>[data-empty-tortilla-component-name=field]]:flex-col ' +
    '[&>empty-tortilla-field>[data-empty-tortilla-component-name=field]]:gap-1.5',
  wide: 'col-span-full',
  label: `text-sm font-medium text-fg ${TW_REQUIRED_MARK}`,
  input:
    'h-9 w-full rounded-md border border-line-strong bg-surface px-3 text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring group-data-[state=invalid]/form:invalid:border-danger disabled:cursor-not-allowed disabled:opacity-50',
  helper: 'text-xs text-fg-subtle',
  error: 'text-xs text-danger-fg',
  check: 'flex flex-col gap-1.5',
  checkField: 'flex items-start gap-2',
  // The checkbox's inner input is never :invalid itself: the host carries the validity.
  checkInput:
    'mt-0.5 size-4 accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 group-data-[state=invalid]/form:[empty-tortilla-checkbox:invalid_&]:outline-2 group-data-[state=invalid]/form:[empty-tortilla-checkbox:invalid_&]:outline-offset-2 group-data-[state=invalid]/form:[empty-tortilla-checkbox:invalid_&]:outline-danger',
  checkLabel: `text-sm text-fg ${TW_REQUIRED_MARK}`,
  footer: 'flex flex-wrap justify-end gap-2 border-t border-line pt-5',
  cancel:
    'inline-flex h-9 cursor-pointer items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
  submit:
    'inline-flex h-9 cursor-pointer items-center rounded-md bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { ...TW_FORM_ARGS },
  render: (args) => render(args, FIELDS(TW_FIELDS)),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-part="summary"]')!.className).toContain(
        'bg-danger-soft',
      ),
    );
    await waitFor(() =>
      expect(
        canvasElement.querySelector('empty-tortilla-form [data-state="invalid"]'),
      ).toBeTruthy(),
    );
    await fixAll(canvasElement);
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-part="summary"]')).not.toBeVisible(),
    );
  }),
};

/** The whole design of the `CSS — …` stories, scoped under `.fm-demo`. */
const CSS_FORM_STYLE = html`
  <style>
    .fm-demo,
    .fm-demo *,
    .fm-demo *::before,
    .fm-demo *::after {
      box-sizing: border-box;
    }
    .fm-demo {
      width: 100%;
      max-width: 32rem;
      padding: 24px;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
      background: var(--demo-surface);
      box-shadow: var(--demo-shadow-sm);
      font-family: ui-sans-serif, system-ui, sans-serif;
      font-size: 16px;
      line-height: 1.5;
    }
    /* The slotted controls sit in the form's fields fieldset, inside the content part. */
    .fm-demo [data-part='content'],
    .fm-demo [data-part='content'] > [data-part='fields'] {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }
    .fm-demo h2 {
      margin: 0;
      font-size: 18px;
      line-height: 28px;
      font-weight: 600;
      color: var(--demo-fg);
    }
    .fm-demo .lead {
      margin: 4px 0 0;
      font-size: 14px;
      line-height: 20px;
      color: var(--demo-fg-muted);
    }
    .fm-demo [data-part='summary'] {
      margin-bottom: 24px;
      padding: 16px;
      border: 1px solid var(--demo-danger);
      border-radius: var(--demo-radius-lg);
      background: var(--demo-danger-soft);
      color: var(--demo-fg);
      font-size: 14px;
      line-height: 20px;
    }
    /* Focused after a failed submit, by script and after a mouse press too: focus, not focus-visible. */
    .fm-demo [data-part='summary']:focus {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    .fm-demo [data-part='summary-heading'] {
      margin-bottom: 4px;
      font-weight: 600;
      color: var(--demo-danger-fg);
    }
    .fm-demo [data-part='summary-list'] {
      margin: 0;
      padding-inline-start: 20px;
      list-style: disc;
    }
    .fm-demo [data-part='summary-list'] > * + * {
      margin-top: 2px;
    }
    .fm-demo [data-part='summary-link'] {
      border-radius: var(--demo-radius-sm);
      color: inherit;
      text-decoration: underline;
      text-underline-offset: 2px;
    }
    .fm-demo [data-part='summary-link']:hover {
      color: var(--demo-danger-fg);
    }
    .fm-demo [data-part='summary-link']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    .fm-demo .field-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 20px 16px;
    }
    @media (min-width: 640px) {
      .fm-demo .field-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    /* The label, the box, the helper and the error are the children of the field element the
       text field composes, not of its root: the stack goes on that element. */
    .fm-demo .field > empty-tortilla-field > [data-empty-tortilla-component-name='field'] {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .fm-demo [data-part='required-indicator'] {
      margin-inline-start: 2px;
      color: var(--demo-danger-fg);
    }
    .fm-demo .wide {
      grid-column: 1 / -1;
    }
    .fm-demo .field label[data-empty-tortilla-component-name='label'] {
      font-size: 14px;
      line-height: 20px;
      font-weight: 500;
      color: var(--demo-fg);
    }
    /* A fixed height, no vertical padding: the browser centres the text in it. */
    .fm-demo input:not([type='checkbox']) {
      width: 100%;
      height: 36px;
      margin: 0;
      padding: 0 12px;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius);
      background: var(--demo-surface);
      font: inherit;
      font-size: 14px;
      line-height: 20px;
      color: var(--demo-fg);
    }
    .fm-demo input::placeholder {
      color: var(--demo-fg-subtle);
      opacity: 1;
    }
    .fm-demo input:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    .fm-demo input:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    /* Danger only once a submit has failed: the form's own state scopes the browser's :invalid. */
    .fm-demo[data-state='invalid'] input:invalid {
      border-color: var(--demo-danger);
    }
    /* The checkbox's inner input is never :invalid itself: the host carries the validity. */
    .fm-demo[data-state='invalid'] empty-tortilla-checkbox:invalid input[type='checkbox'] {
      outline: 2px solid var(--demo-danger);
      outline-offset: 2px;
    }
    .fm-demo [data-part='helper'] {
      font-size: 12px;
      line-height: 16px;
      color: var(--demo-fg-subtle);
    }
    .fm-demo [data-part='error'] {
      font-size: 12px;
      line-height: 16px;
      color: var(--demo-danger-fg);
    }
    .fm-demo .check {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .fm-demo .check [data-part='field'] {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      font-size: 14px;
      line-height: 20px;
      color: var(--demo-fg);
    }
    .fm-demo .check input {
      margin: 2px 0 0;
      width: 16px;
      height: 16px;
      accent-color: var(--demo-accent);
    }
    .fm-demo .footer {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 8px;
      padding-top: 20px;
      border-top: 1px solid var(--demo-line);
    }
    .fm-demo .footer button {
      display: inline-flex;
      align-items: center;
      height: 36px;
      margin: 0;
      padding: 0 12px;
      border-radius: var(--demo-radius);
      font: inherit;
      font-size: 14px;
      line-height: 20px;
      font-weight: 500;
      cursor: pointer;
    }
    .fm-demo .footer button[type='reset'] {
      border: 1px solid var(--demo-line-strong);
      background: var(--demo-surface);
      color: var(--demo-fg);
    }
    .fm-demo .footer button[type='reset']:hover {
      background: var(--demo-muted);
    }
    .fm-demo .footer button[type='submit'] {
      border: 0;
      background: var(--demo-accent);
      color: var(--demo-on-accent);
    }
    .fm-demo .footer button[type='submit']:hover {
      background: var(--demo-accent-hover);
    }
    .fm-demo .footer button:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    .fm-demo .footer button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  </style>
`;

const CSS_FIELDS: FieldClasses = {
  lead: 'lead',
  grid: 'field-grid',
  field: 'field',
  wide: 'wide',
  check: 'check',
  footer: 'footer',
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: { outerClass: 'fm-demo' },
  render: (args) => html`${CSS_FORM_STYLE}${render(args, FIELDS(CSS_FIELDS))}`,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The tokens as this theme resolves them, read once: nothing inside `waitFor` may touch
    // the DOM, since `waitFor` re-runs its callback on every mutation.
    const dangerSoft = themeColor('--demo-danger-soft');
    const danger = themeColor('--demo-danger');
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await waitFor(() =>
      expect(
        getComputedStyle(canvasElement.querySelector('[data-part="summary"]')!).backgroundColor,
      ).toBe(dangerSoft),
    );
    await waitFor(() =>
      expect(getComputedStyle(input(canvasElement, 'first')).borderColor).toBe(danger),
    );
    await fixAll(canvasElement);
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-part="summary"]')).not.toBeVisible(),
    );
  }),
};

// ── Styled: submitting (busy) ──────────────────────────────────────────────
// The other mode of the form: locked while a submission is in flight. The composed block-ui
// makes the fields inert and lays its overlay over them; the design puts the spinner on a
// frosted sheet, the overlay of `Feedback/BlockUI` (without its extra dimming of the content,
// which over a whole form left too little to read). The form forwards `contentClass`,
// `overlayClass` and `spinnerClass` to the block-ui; the CSS twin reaches the same overlay and
// spinner by their part and component names. Seeded busy; the Busy control releases it.

const BUSY_ARGS = { busy: true, busyLabel: 'Creating your account' };

export const TailwindBusy: Story = {
  name: 'Tailwind — Submitting (busy)',
  parameters: { tailwind: true },
  args: {
    ...BUSY_ARGS,
    outerClass: TW_FORM_ARGS.outerClass,
    overlayClass: 'flex items-center justify-center rounded-lg bg-surface/60 backdrop-blur-[2px]',
    spinnerClass:
      'block size-9 rounded-full border-4 border-muted border-t-accent motion-safe:animate-spin',
    contentClass: TW_FORM_ARGS.contentClass,
    summaryClass: TW_FORM_ARGS.summaryClass,
    summaryHeadingClass: TW_FORM_ARGS.summaryHeadingClass,
    summaryListClass: TW_FORM_ARGS.summaryListClass,
    summaryLinkClass: TW_FORM_ARGS.summaryLinkClass,
  },
  render: (args) => render(args, FIELDS(TW_FIELDS)),
  play: inTestRunner(async ({ canvasElement }) => {
    const content = canvasElement.querySelector('empty-tortilla-block-ui [data-part="content"]')!;
    expect(content).toHaveAttribute('inert');
    expect(
      canvasElement.querySelector('[data-empty-tortilla-component-name="form"]'),
    ).toHaveAttribute('data-state', 'busy');
    const overlay = canvasElement.querySelector<HTMLElement>('[data-part="overlay"]')!;
    await waitFor(() => expect(getComputedStyle(overlay).display).toBe('flex'));
  }),
};

export const CSSBusy: Story = {
  name: 'CSS — Submitting (busy)',
  parameters: { tailwind: false },
  args: { ...BUSY_ARGS, outerClass: 'fm-demo' },
  render: (args) => html`
    ${CSS_FORM_STYLE}
    <style>
      /* A display rule beats the browser's own [hidden] rule: guard it, or the overlay stays
         on screen after the form is released. */
      .fm-demo [data-part='overlay'][hidden] {
        display: none;
      }
      .fm-demo [data-part='overlay'] {
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: var(--demo-radius-lg);
        /* The frosted sheet: the surface at 60 %, so the spinner on it stays opaque. */
        background: color-mix(in srgb, var(--demo-surface) 60%, transparent);
        backdrop-filter: blur(2px);
      }
      .fm-demo [data-empty-tortilla-component-name='spinner'] {
        display: block;
        width: 36px;
        height: 36px;
        border: 4px solid var(--demo-muted);
        border-top-color: var(--demo-accent);
        border-radius: 50%;
      }
      @media (prefers-reduced-motion: no-preference) {
        .fm-demo [data-empty-tortilla-component-name='spinner'] {
          animation: fm-spin 0.75s linear infinite;
        }
      }
      @keyframes fm-spin {
        to {
          transform: rotate(360deg);
        }
      }
    </style>
    ${render(args, FIELDS(CSS_FIELDS))}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const content = canvasElement.querySelector('empty-tortilla-block-ui [data-part="content"]')!;
    expect(content).toHaveAttribute('inert');
    const overlay = canvasElement.querySelector<HTMLElement>('[data-part="overlay"]')!;
    await waitFor(() => expect(getComputedStyle(overlay).display).toBe('flex'));
    const spinner = canvasElement.querySelector('[data-empty-tortilla-component-name="spinner"]')!;
    expect(getComputedStyle(spinner).borderTopColor).toBe(themeColor('--demo-accent'));
  }),
};
