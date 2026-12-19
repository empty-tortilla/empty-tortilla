import { Component, Element, Event, EventEmitter, Prop, State, h } from '@stencil/core';
import { hasDefaultSlotContent } from '../../../utils/slots';
import { SrStatus, nextAnnouncement } from '../../../utils/sr-status';
import { type LiveMode } from '../../../utils/live';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';

/**
 * `empty-tortilla-copy-button` — a button that copies a value to the clipboard
 * and shows a transient "copied" state (cf. Ark UI / Chakra UI Clipboard).
 *
 * A thin preset over `empty-tortilla-button`: composes it entirely for the real
 * `<button>`/focus/click/disabled behavior, and owns only the clipboard write and
 * the transient state swap on top.
 *
 * ```html
 * <empty-tortilla-copy-button value="npm install empty-tortilla"></empty-tortilla-copy-button>
 * ```
 *
 * ## Slots
 * - (default) — content shown in the normal state; falls back to the `label` prop
 * - `copied` — content shown for `resetDelay` ms after a successful copy; falls
 *   back to the `copiedLabel` prop. Both this and the default slot are always
 *   mounted (only their visibility toggles) rather than one being added/removed
 *   from the render on state change — a `<slot>` that doesn't exist yet at
 *   mount never gets its real assigned content mapped by Stencil's light-DOM
 *   slot polyfill, silently falling back to `copiedLabel` forever instead.
 * - `start-icon` / `end-icon` — forwarded to the inner button's identically-named
 *   slots (shown in both states, since they're not state-specific)
 *
 * ## Behavior
 * Uses `navigator.clipboard.writeText()`. If it throws (denied permission,
 * non-secure context, unsupported browser), `emptyTortillaCopyButtonError` fires and the
 * button never enters the "copied" state — this component does not fall back to
 * the legacy `document.execCommand('copy')` API.
 *
 * ## Accessibility
 * A visually-hidden `role="status"` region (`[data-part="status"]`, a sibling of the inner button
 * so it never joins the button's name) announces `copiedLabel` after a copy and `errorLabel` when
 * it fails, and is cleared after `resetDelay`. An icon-only button is named with `aria-label`
 * (or `ariaLabel`), moved off the host onto the inner `<button>`.
 *
 * The button's name never changes: it is `label` (or the default slot, or `ariaLabel`) in both
 * states. The visible "Copied" swap (`copied-label`) is `aria-hidden`, and the normal content
 * (`copy-label`) stays in the tree, visually hidden, while it shows. The status region is the
 * one channel every reader speaks: VoiceOver does not read a name change on the focused
 * button, so a renamed button alone would be silent there, while NVDA, JAWS and Orca read the
 * new name and the status both ("Copied", "Copied"). So one announcement per copy everywhere.
 * The name differs from the visible text only for the `resetDelay` the swap shows.
 *
 * ## Styling
 * `outerClass`/`labelClass`/`startIconClass`/`endIconClass` forward straight to the
 * inner `empty-tortilla-button`'s identically-named prop; CSS via `[data-part="..."]`
 * — the inner button's own parts live one level deeper, inside
 * `empty-tortilla-copy-button empty-tortilla-button`.
 * - **State CSS**: `[data-empty-tortilla-component-name="copy-button"][data-state="default"|"copied"|"disabled"]`

 *
 * The component renders an `empty-tortilla-button` and no wrapper of its own, so its outer
 * element is the host itself, which carries no `data-part`. Select it with
 * `[data-empty-tortilla-component-name="copy-button"]` or the `empty-tortilla-copy-button` tag.
 * @part copy-label - The `<span>` around the normal content (the button's name)
 * @part copied-label - The `<span>` around the copied content, shown while copied, `aria-hidden`
 */
@Component({
  tag: 'empty-tortilla-copy-button',
  shadow: false,
})
export class EmptyTortillaCopyButton {
  @Element() host!: HTMLElement;

  private resetTimer: ReturnType<typeof setTimeout> | null = null;

  // --- Content ---

  /** The text value copied to the clipboard on click. */
  @Prop() value!: string;

  /** Fallback label text for the normal state (use the default slot for rich content). */
  @Prop() label?: string;

  /**
   * Fallback label text for the copied state (use the `copied` slot for rich content), shown
   * but `aria-hidden`. Also the text announced after a copy; the button's name stays `label`.
   */
  @Prop() copiedLabel?: string;

  /** Announced to screen readers when the copy fails. */
  @Prop() errorLabel?: string;

  // --- ARIA ---

  /**
   * Accessible name for the inner `<button>` — required for an icon-only button. An `aria-label`
   * written on the host is moved here (a role-less host may not carry one).
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the inner `<button>`; a host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** Id(s) of the element(s) describing the inner `<button>`; a host `aria-describedby` moves here. */
  @Prop({ mutable: true }) ariaDescribedby?: string;

  // --- Behavior ---

  /** How long (ms) the copied state stays shown before reverting. */
  @Prop() resetDelay: number = 2000;

  // --- State ---

  /** Disables the button. */
  @Prop({ reflect: true }) disabled?: boolean;

  @State() private copied = false;

  /**
   * The live region's text while a copy or a failure is reported. A repeat within `resetDelay`
   * gets a changed text (`nextAnnouncement`), so a second copy is announced too.
   */
  @State() private announcement = '';

  // --- Class props ---

  /** CSS class(es) on the inner button's own root `<button>` (forwarded). */
  @Prop() outerClass?: string;

  /** CSS class(es) on the label `<span>` (forwarded). */
  @Prop() labelClass?: string;

  /** CSS class(es) on the start-icon wrapper `<span>` (forwarded). */
  @Prop() startIconClass?: string;

  /** CSS class(es) on the end-icon wrapper `<span>` (forwarded). */
  @Prop() endIconClass?: string;

  /**
   * How urgently a screen reader hears this component's announcements: `'polite'` (default)
   * waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  // --- Events ---

  /** Fires after a successful copy, with the copied value. */
  @Event() emptyTortillaCopyButtonCopy!: EventEmitter<string>;

  /** Fires when `navigator.clipboard.writeText()` throws or is unavailable. */
  @Event() emptyTortillaCopyButtonError!: EventEmitter<unknown>;

  /**
   * Whether the consumer put real content in the default slot. Resolved here rather than
   * left to a `<slot>` with JSX fallback children: Stencil's light-DOM polyfill counts *any* child node
   * as assigned content — a whitespace text node or an HTML comment included — and hides the
   * `<slot-fb>` fallback when it finds one, so pretty-printed markup with the closing tag on
   * its own line would silently render nothing. `hasDefaultSlotContent` ignores blank text
   * and comments. (Browser-only: mock-doc does not reproduce it.)
   */
  @State() private hasSlottedContent = false;

  componentWillLoad() {
    this.hasSlottedContent = hasDefaultSlotContent(this.host);
    // This component's own render() root is a composed <empty-tortilla-button>
    // (see render() below) rather than an element of its own, so "its own root"
    // is the host itself — written imperatively (not via <Host> JSX, which
    // throws in mock-doc for shadow:false), same convention as alert-dialog.
    this.host.setAttribute('data-empty-tortilla-component-name', 'copy-button');

    // Forwarded to the inner button: a role-less host may not carry them (axe:
    // aria-prohibited-attr), and the real <button> would otherwise have no name.
    // Each value is read before its attribute goes: removing it resets the prop.
    const self = this as unknown as Record<string, string | null | undefined>;
    for (const [attr, prop] of [
      ['aria-label', 'ariaLabel'],
      ['aria-labelledby', 'ariaLabelledby'],
      ['aria-describedby', 'ariaDescribedby'],
    ]) {
      const value = self[prop] ?? this.host.getAttribute(attr);
      this.host.removeAttribute(attr);
      if (value) self[prop] = value;
    }
  }

  connectedCallback() {
    // Moved while "Copied" was showing: the reset that the move cancelled is scheduled again.
    if ((this.copied || this.announcement) && this.resetTimer === null) this.scheduleReset();
  }

  componentWillRender() {
    const state = this.disabled ? 'disabled' : this.copied ? 'copied' : 'default';
    this.host.setAttribute('data-state', state);
  }

  disconnectedCallback() {
    this.clearResetTimer();
  }

  private clearResetTimer() {
    if (this.resetTimer !== null) {
      clearTimeout(this.resetTimer);
      this.resetTimer = null;
    }
  }

  private handleClick = async () => {
    if (this.disabled) return;
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      this.fail(new Error('Clipboard API unavailable'));
      return;
    }
    try {
      await navigator.clipboard.writeText(this.value ?? '');
    } catch (err) {
      this.fail(err);
      return;
    }
    this.emptyTortillaCopyButtonCopy.emit(this.value ?? '');
    this.clearResetTimer();
    this.copied = true;
    this.announcement = nextAnnouncement(this.announcement, this.copiedLabel ?? 'Copied');
    // Inline fallback, not the component default: a consumer/story binding this
    // prop via property assignment (e.g. lit's `.resetDelay=${args.resetDelay}`)
    // clobbers the class-field default the moment it assigns `undefined`
    // — and `setTimeout(fn, undefined)` coerces to a 0ms delay, so the
    // "copied" state reverted to default on the very next tick, before it ever
    // had a chance to actually render as visible.
    this.scheduleReset();
  };

  private fail(err: unknown) {
    this.emptyTortillaCopyButtonError.emit(err);
    this.clearResetTimer();
    this.copied = false;
    this.announcement = nextAnnouncement(this.announcement, this.errorLabel ?? 'Copy failed');
    this.scheduleReset();
  }

  private scheduleReset() {
    const resetDelay = this.resetDelay || 2000;
    this.resetTimer = setTimeout(() => {
      this.copied = false;
      this.announcement = '';
      this.resetTimer = null;
    }, resetDelay);
  }

  render() {
    // Inline fallbacks, not component defaults: newSpecPage()'s first pass doesn't
    // apply a non-mutable @Prop's declared initializer.
    const label = this.label ?? 'Copy';
    const copiedLabel = this.copiedLabel ?? 'Copied';

    return [
      <empty-tortilla-button
        // One name in both states (see "Accessibility"): the status says "Copied".
        ariaLabel={this.ariaLabel ?? undefined}
        ariaLabelledby={this.ariaLabelledby}
        ariaDescribedby={this.ariaDescribedby}
        outerClass={this.outerClass}
        labelClass={this.labelClass}
        startIconClass={this.startIconClass}
        endIconClass={this.endIconClass}
        disabled={this.disabled}
        onEmptyTortillaButtonClick={this.handleClick}
      >
        <slot name="start-icon" slot="start-icon" />
        {/*
          Both slots are always mounted (never conditionally added/removed from
          the vdom) — only visibility toggles. Stencil's light-DOM slot
          polyfill maps a slot's real assigned children once, at the render
          where that <slot> tag first appears; a slot that doesn't exist yet
          at mount (e.g. only rendered once `copied` first becomes true) never
          gets its real assigned content mapped, and permanently falls back to
          its own JSX fallback text instead — a real bug this shape avoids.
        */}
        {/* The name: kept in the tree while copied (visually hidden), so it never changes. */}
        <span data-part="copy-label" style={this.copied ? SR_ONLY_STYLE : undefined}>
          {this.hasSlottedContent ? <slot /> : label}
        </span>
        {/* What the eye sees while copied; the status region says it, once. */}
        <span
          data-part="copied-label"
          aria-hidden="true"
          style={{ display: this.copied ? '' : 'none' }}
        >
          <slot name="copied">{copiedLabel}</slot>
        </span>
        <slot name="end-icon" slot="end-icon" />
      </empty-tortilla-button>,
      <SrStatus live={this.live} part="status" text={this.announcement} />,
    ];
  }
}
