import { Component, Element, Event, EventEmitter, Method, Prop, Watch, h } from '@stencil/core';
import { hasSlotContent } from '../../../utils/slots';
import { containsDeep, findFocusableTarget, getActiveElement } from '../../../utils/focusable';
import { uniqueId } from '../../../utils/id';
import { whileConnected } from '../../../utils/while-connected';

/**
 * `empty-tortilla-spoiler` — headless reveal-on-click concealer.
 *
 * Hides content behind a blur until the reader asks for it: plot details, a puzzle answer, a
 * flagged image, a salary figure on a shared screen.
 *
 * ```html
 * <empty-tortilla-spoiler label="Show ending">
 *   The butler did it.
 * </empty-tortilla-spoiler>
 * ```
 *
 * ## A blur is not concealment
 * This is the thing the component exists to get right. `filter: blur()` is a paint-time effect
 * and nothing more: a screen reader still reads the text out in full, and a keyboard user still
 * tabs into every link inside it. A spoiler that only blurs is not hidden from the people most
 * likely to be surprised by it, and it is trivially defeated by selecting the text and copying.
 *
 * So while concealed, the content is genuinely out of reach — `inert` (removing it from the tab
 * order and from hit-testing), `aria-hidden` (removing it from the accessibility tree), and
 * `user-select: none` (so it cannot be selected and pasted out). `pointer-events` and
 * `user-select` are set explicitly rather than left to `inert`, which is unevenly supported in
 * older engines; the blur is only ever the visual half of the effect.
 *
 * ## Not `empty-tortilla-collapsible`
 * If the goal is to shorten long content behind a "show more", that is `collapsible` — the
 * content is not secret, just long. This is for content that should not be *read* yet.
 *
 * ## Bring your own trigger
 * Slot any element or component into `trigger` and it becomes the control, in place of the
 * built-in button:
 *
 * ```html
 * <empty-tortilla-spoiler>
 *   <empty-tortilla-button slot="trigger" label="Reveal"></empty-tortilla-button>
 *   The butler did it.
 * </empty-tortilla-spoiler>
 * ```
 *
 * The slotted element does not have to be focusable itself — a custom-element wrapper works,
 * and the click handler, `aria-expanded` and `aria-controls` are wired to the real focusable
 * descendant inside it (the same discovery `empty-tortilla-tooltip` does). `click` bubbles, so
 * one listener on the slot host covers a nested button; `aria-*` goes on the focusable element,
 * because that is what a screen reader reports state for.
 *
 * A custom trigger is rendered in normal flow *above* the content, and is never given the
 * built-in trigger's `position: absolute; inset: 0`. Covering the blur is a deliberate default
 * for a bare button, not something to impose on a component that has its own box — position it
 * yourself if you want that.
 *
 * ## Keyboard
 * The built-in trigger is a real `<button>`: `Enter`/`Space` reveal, and it carries
 * `aria-expanded` plus `aria-controls` — the APG disclosure button. Its label (`label`,
 * "Spoiler") is the same in both states and `aria-expanded` alone says the state: a label that
 * swapped as well ("Show spoiler" → "Hide spoiler") was read with the state, so readers said
 * it twice ("expanded, Hide spoiler, expanded"), and VoiceOver, which reads a name change on
 * the focused button, said the new name besides. The visible text is the name, so a voice
 * control user says what they see (WCAG 2.5.3); a state icon is the stylesheet's
 * (`[aria-expanded="true"]`). There is no hover-to-reveal mode — hover is unreachable
 * by touch and keyboard, so it would make the content unopenable for some readers. A slotted
 * trigger inherits whatever keyboard behaviour its own element has, which is why it should be
 * a button or contain one.
 *
 * With `reHideable="false"` the trigger goes away once the content is revealed; when it had
 * focus, the content takes it (`tabindex="-1"` while revealed), so focus never falls to the
 * document. A reveal from script (`reveal()`, the `revealed` prop) leaves focus alone.
 *
 * ## Slots
 * - `trigger` — your own control, replacing the built-in button entirely
 * - _(default)_ — the concealed content
 * - `label` — rich content *inside* the built-in button; ignored when `trigger` is slotted
 *
 * ## Styling
 * - **Tailwind**: `outerClass`, `triggerClass`, `contentClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="spoiler"]`, `[data-part="trigger"]`,
 *   `[data-part="content"]`
 * - **State CSS**: `[data-empty-tortilla-component-name="spoiler"][data-state="concealed"]`,
 *   `[data-state="revealed"]`
 *
 * The outer element (the wrapper `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="spoiler"]` or the
 * `empty-tortilla-spoiler` tag.
 * @part trigger - The built-in `<button>`; covers the content while concealed, sits above it
 *   once revealed. Not rendered when a `trigger` slot is supplied.
 * @part trigger-slot - The wrapper around a slotted custom trigger
 * @part content - The `<div>` wrapping the concealed content
 */
@Component({
  tag: 'empty-tortilla-spoiler',
  shadow: false,
})
export class EmptyTortillaSpoiler {
  @Element() host!: HTMLElement;

  private readonly _contentId = uniqueId('empty-tortilla-spoiler');
  private _customFocusTarget: HTMLElement | null = null;
  /**
   * A one-way reveal from the focused trigger: the trigger is about to leave (built-in) or be
   * hidden (slotted) with focus on it, so the content takes focus instead of `<body>`. Set in
   * `handleClick`, read by the render (`tabindex="-1"` on the content) and `componentDidRender`.
   */
  private _focusContent = false;
  /** The content carries `tabindex="-1"` from that hand-off until it is concealed again. */
  private _contentFocusable = false;
  private _contentEl?: HTMLElement;

  /** Controlled reveal state. */
  @Prop({ mutable: true }) revealed?: boolean;

  /** Initial reveal state (uncontrolled). */
  @Prop() defaultRevealed?: boolean;

  /**
   * The trigger's text and name, the same while concealed and revealed: `aria-expanded` says
   * which (see "Keyboard").
   */
  @Prop() label: string = 'Spoiler';

  /**
   * Blur radius applied to the concealed content, in px.
   *
   * Named `blurRadius` rather than `blur` because `blur` is already a method on every
   * HTMLElement: the generated React wrapper constrains its element type to HTMLElement, and a
   * number-typed prop of that name fails to build. Same class of collision as `prefix`,
   * and it only ever surfaces at the framework-wrapper build.
   */
  @Prop() blurRadius: number = 8;

  /** Whether the content can be concealed again after being revealed. */
  @Prop() reHideable: boolean = true;

  /** CSS class(es) on the wrapper `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the trigger `<button>`. */
  @Prop() triggerClass?: string;

  /** CSS class(es) on the content `<div>`. */
  @Prop() contentClass?: string;

  /**
   * Fires when the user reveals or conceals the content, with the new state. Never at load,
   * nor for `revealed`, `reveal()`, `hide()` or `toggle()` from script.
   */
  @Event() emptyTortillaSpoilerChange!: EventEmitter<boolean>;

  /** Fires when the user reveals the content. */
  @Event() emptyTortillaSpoilerReveal!: EventEmitter<void>;

  /** Fires when the user conceals the content again. */
  @Event() emptyTortillaSpoilerHide!: EventEmitter<void>;

  /**
   * Whether a custom trigger was supplied. Read once at load: swapping the trigger at runtime
   * is not a case worth carrying a MutationObserver for, and `hasCustomTrigger` is needed
   * during the very first render, before `componentDidLoad` could have observed anything.
   */
  private _hasCustomTrigger = false;

  componentWillLoad() {
    this._hasCustomTrigger = hasSlotContent(this.host, 'trigger');
    // `?? defaultRevealed ?? false` rather than a `revealed === undefined` branch: `revealed`
    // is declared without an initializer precisely so that undefined means "uncontrolled" in a
    // real browser as well as under mock-doc. Keying the uncontrolled path off a prop that has
    // a declared default is the mistake that made `tour.defaultOpen` a no-op outside tests.
    this.revealed = this.revealed ?? this.defaultRevealed ?? false;
  }

  componentDidLoad() {
    this.wiring.start();
  }

  connectedCallback() {
    // After a DOM move the slotted trigger's listener comes back.
    this.wiring.resume();
  }

  /** The slotted trigger's click listener; re-attached after a DOM move. */
  private wiring = whileConnected(() => {
    if (!this._hasCustomTrigger) return;
    const trigger = this.host.querySelector<HTMLElement>('[slot="trigger"]');
    if (!trigger) return;
    // `click` bubbles, so listening on the slotted host catches a click on a button nested
    // inside a custom element as well as one on the element itself.
    trigger.addEventListener('click', this.handleClick);
    this._customFocusTarget = findFocusableTarget(trigger);
    this.syncCustomTriggerAria();
    return () => trigger.removeEventListener('click', this.handleClick);
  });

  componentDidRender() {
    this.syncCustomTriggerAria();
    if (this._focusContent && this.revealed) {
      this._focusContent = false;
      this._contentEl?.focus();
    }
  }

  disconnectedCallback() {
    this.wiring.stop();
  }

  private syncCustomTriggerAria() {
    const target = this._customFocusTarget;
    if (!target) return;
    target.setAttribute('aria-expanded', this.revealed ? 'true' : 'false');
    target.setAttribute('aria-controls', this._contentId);
  }

  @Watch('revealed')
  onRevealedChange(next: boolean, prev: boolean) {
    if (next === prev) return;
    if (!next) this._contentFocusable = false;
  }

  /** Reveal the content. Fires no event. */
  @Method()
  async reveal() {
    this.revealed = true;
  }

  /** Conceal the content again. Fires no event. */
  @Method()
  async hide() {
    this.revealed = false;
  }

  /** Toggle the reveal state. Fires no event. */
  @Method()
  async toggle() {
    this.revealed = !this.revealed;
  }

  private handleClick = () => {
    const oneWay = !(this.reHideable ?? true);
    if (this.revealed && oneWay) return;
    if (!this.revealed && oneWay) {
      // Revealing removes the built-in trigger (or hides the slotted one's wrapper) under the
      // reader's focus; the APG disclosure never drops focus to the document on activation.
      const trigger = this.host.querySelector('[data-part="trigger"], [data-part="trigger-slot"]');
      this._focusContent = !!trigger && containsDeep(trigger, getActiveElement());
      if (this._focusContent) this._contentFocusable = true;
    }
    const next = !this.revealed;
    this.revealed = next;
    // Only a user's click is announced: the page's own writes, and the load, fire nothing.
    this.emptyTortillaSpoilerChange.emit(next);
    if (next) this.emptyTortillaSpoilerReveal.emit();
    else this.emptyTortillaSpoilerHide.emit();
  };

  render() {
    const revealed = !!this.revealed;
    const state = revealed ? 'revealed' : 'concealed';
    // Once revealed with no way back, the trigger has nothing left to do — leaving a dead
    // button in the tab order is worse than removing it.
    const showTrigger = !revealed || (this.reHideable ?? true);
    const custom = this._hasCustomTrigger;

    return (
      <div
        data-empty-tortilla-component-name="spoiler"
        data-state={state}
        class={this.outerClass}
        style={{ position: 'relative' }}
      >
        {custom && (
          // Kept in the tree even when `showTrigger` is false, so a one-way spoiler does not
          // delete an element the consumer owns; it is hidden instead.
          <div data-part="trigger-slot" data-state={state} hidden={!showTrigger}>
            <slot name="trigger" />
          </div>
        )}
        {!custom && showTrigger && (
          <button
            type="button"
            data-part="trigger"
            data-state={state}
            class={this.triggerClass}
            aria-expanded={revealed ? 'true' : 'false'}
            aria-controls={this._contentId}
            onClick={this.handleClick}
            style={
              revealed
                ? undefined
                : {
                    // While concealed the trigger covers the content, so a click anywhere on
                    // the blurred area reveals it — the behaviour readers expect — without
                    // nesting the content inside a <button>, which would be invalid markup and
                    // would swallow any link in it.
                    position: 'absolute',
                    inset: '0',
                    zIndex: '1',
                    width: '100%',
                  }
            }
          >
            {/*
              Inline fallbacks, not a bare read: newSpecPage() drops a non-mutable @Prop's
              declared default on its first pass, and a framework wrapper passing an
              explicit `undefined` clears it the same way. Either produces a button with no
              accessible name at all — which is what axe caught here.
            */}
            <slot name="label">{this.label ?? 'Spoiler'}</slot>
          </button>
        )}
        <div
          id={this._contentId}
          data-part="content"
          data-state={state}
          class={this.contentClass}
          // Focusable from script only, once a one-way reveal has handed it focus.
          tabIndex={revealed && this._contentFocusable ? -1 : undefined}
          ref={(el) => (this._contentEl = el as HTMLElement)}
          // The three halves of actually hiding it; see the class doc.
          inert={!revealed}
          aria-hidden={revealed ? undefined : 'true'}
          style={{
            filter: revealed ? undefined : `blur(${this.blurRadius ?? 8}px)`,
            userSelect: revealed ? undefined : 'none',
            // Safari knows only the prefixed property.
            WebkitUserSelect: revealed ? undefined : 'none',
            pointerEvents: revealed ? undefined : 'none',
          }}
        >
          <slot />
        </div>
      </div>
    );
  }
}
