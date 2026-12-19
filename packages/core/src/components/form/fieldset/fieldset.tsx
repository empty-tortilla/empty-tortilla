import { Component, Element, Prop, Watch, h } from '@stencil/core';
import { observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';
import { controlState, describedBy, hasHelper } from '../../../utils/form-control';
import { uniqueId } from '../../../utils/id';
import { hasSlotContent } from '../../../utils/slots';
import { liveAttrs, type LiveMode } from '../../../utils/live';

/**
 * `empty-tortilla-fieldset` — headless generic form-field grouping,
 * rendered as a native `<fieldset>`.
 *
 * Groups related form controls under a shared accessible name — e.g. wrap a set of
 * related inputs in a form (a "Shipping address" block, a "Notification preferences"
 * section) so screen readers announce them as belonging together and `disabled` can
 * turn the whole block off in one place. Native `<fieldset>` carries implicit
 * `role="group"`. Its `<legend>` is rendered by the composed `empty-tortilla-label`, so it is
 * not a direct child of the `<fieldset>` and the browser would not take the name from it:
 * the `<fieldset>` points `aria-labelledby` at the legend instead (whenever there is a `label`
 * or `legend` slot content), so the group — and the radio-group / checkbox-group built on
 * it — is announced by name.
 *
 * ## `disabled` behavior
 * `<fieldset disabled>` is native and cascades automatically to every descendant
 * form control (`:disabled` CSS, actual interaction blocking, exclusion from form
 * submission, and correctly reaches form-associated custom elements like
 * `empty-tortilla-checkbox`/`empty-tortilla-text-field` via their own
 * `formDisabledCallback`) — no propagation code needed for any of that.
 *
 * Those components keep a group-level disable in their own internal state rather
 * than writing it to their `disabled` prop, so the cascade releases cleanly when the
 * group is re-enabled, and their `disabled` prop keeps meaning "the consumer disabled
 * this field", nothing else. While the group is off, each of their parts carries
 * `data-state="disabled"` (style off that), and the host itself matches `:disabled`
 * (`el.matches(':disabled')` if you need to test it in JS). The one
 * gap: Chromium's `HTMLInputElement.disabled` **JS property getter** does not
 * reflect the cascade for *plain native* `<input>`/`<select>`/`<textarea>`/`<button>`
 * elements that have no `disabled` attribute of their own — `:disabled` CSS and
 * real interaction are correct, but `input.disabled` reads `false` in JS, which
 * would mislead any consumer code that checks the property directly. This
 * component closes that gap itself: when `disabled` is set, it also walks
 * descendant native form controls and sets their `disabled` attribute directly
 * (tracked via a `WeakSet` so only controls *it* disabled get re-enabled if
 * `disabled` is later cleared — a control the consumer disabled individually,
 * for its own reason, is left alone either way).
 *
 * ## `readonly`
 * Same reach as `disabled` — every descendant control, inherited from the group — but
 * the values are locked rather than the controls switched off: nothing is disabled, so
 * everything stays focusable, tabbable and selectable, and assistive tech announces
 * read-only rather than disabled. There is no platform cascade for it, so the group
 * propagates it: this library's own `readonly`-capable components get their prop set,
 * native `<input>`/`<textarea>` of a type that honours `readonly` get the real attribute, and
 * everything else (`<select>`, checkboxes, radios, range and colour inputs, composed widgets)
 * is marked `aria-readonly` where the role allows it, with a capture-phase guard refusing the
 * interactions that would commit a value. The guard leaves text selection and click-to-focus
 * alone: it cancels a press only on a `<select>` or a range input, whose press itself
 * commits a value, and it cancels every drag started (and drop landed) inside the group, so
 * a drag-and-drop widget cannot move a value either. Links still navigate — that is not a value
 * change — and so does a `<summary>` (a disclosure). Any other button in the group is treated
 * as one that could change something, so it is blocked too, and marked `aria-disabled="true"`
 * while the group is read-only so a screen reader hears that pressing it does nothing (the
 * buttons inside this library's own controls are left to the control, which renders its own
 * read-only state). A genuinely inert control (a "help" toggle, say) opts out with
 * `data-readonly-exempt` on it or on a wrapper: the guard then leaves it, and everything inside
 * it, alone. It ships no styling of its own — `[data-readonly]` on the outer element is there
 * if you want one.
 *
 * ## Group-level helper and error text
 * Like every form control in this library, the group can carry `helperText`/`errorText` (or the
 * `helper`/`error` slots) below its controls, and `invalid` shows the error and marks the group
 * `data-state="invalid"`. Both are wired into the `<fieldset>`'s own `aria-describedby`, so the
 * description is announced when a screen reader enters the group. `required` shows the
 * legend's required indicator; `groupRole` swaps the implicit `group` role for another
 * (`radiogroup`, say), which is also when `aria-required`/`aria-readonly` are reflected —
 * the plain `group` role accepts neither, so a required plain group says so in words instead:
 * `requiredText` is read with the legend (visually hidden), and the group is announced as
 * "Toppings required, group".
 *
 * ## Slots
 * - `legend` — the group label; falls back to the `label` prop
 * - `start` / `end` — forwarded to the nested `empty-tortilla-label`'s `start`/`end` slots
 * - `required-indicator` — forwarded to the nested `empty-tortilla-label`'s own slot
 * - (default) — the grouped form controls
 * - `helper` — helper text below the controls; falls back to the `helperText` prop
 * - `error` — error message; only rendered when `invalid` is set; falls back to `errorText`
 *
 * ## Styling
 * - **Tailwind**: use `outerClass` / `legendClass` / `helperClass` / `errorClass` props, plus the
 *   label-forwarded `startClass`/`endClass`/`requiredIndicatorClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="fieldset"]` / the nested `empty-tortilla-label`'s own `[data-empty-tortilla-component-name="label"]`
 * - **State CSS**: `[data-empty-tortilla-component-name="fieldset"][data-state="default|disabled|invalid"]`,
 *   `[data-readonly]`
 *
 * The outer element (the `<fieldset>` element) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="fieldset"]` or the `empty-tortilla-fieldset` tag.
 * @part helper - Helper text `<span>` (rendered only when there is helper text or a `helper` slot)
 * @part error - Error message `<span>`, `role="alert"`
 *
 * The legend is composed via `empty-tortilla-label` (`as="legend"`) — its own parts
 * (`start`/`end`/`required-indicator`) live one level deeper, inside
 * `empty-tortilla-fieldset empty-tortilla-label`.
 */
@Component({
  tag: 'empty-tortilla-fieldset',
  shadow: false,
})
export class EmptyTortillaFieldset {
  @Element() host!: HTMLElement;

  // --- Content ---

  /** Legend text fallback when no `legend` slot content is provided. */
  @Prop() label?: string;

  /** Helper text shown below the grouped controls. */
  @Prop() helperText?: string;

  /** Error message shown when `invalid` is set. */
  @Prop() errorText?: string;

  /**
   * How urgently a screen reader hears the error message when it appears: `'polite'`
   * (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing. The message
   * is `role="alert"` while it speaks and loses the role when off.
   */
  @Prop() errorLive: LiveMode = 'polite';

  /** Shows the legend's required-field indicator (and `aria-required`, where `groupRole` allows it). */
  @Prop() required?: boolean;

  /** Fallback text for the legend's `required-indicator` slot. */
  @Prop() requiredIndicatorText?: string;

  /**
   * What a screen reader hears after the legend when the group is `required` and its role
   * cannot carry `aria-required` (the implicit `group`). Visually hidden; the visible marker is
   * the required indicator.
   */
  @Prop() requiredText: string = 'required';

  /**
   * Explicit ARIA role for the `<fieldset>`, replacing its implicit `group` — `radiogroup` is
   * the usual one. Named `groupRole` because `role` is already an `Element` property.
   */
  @Prop() groupRole?: string;

  // --- State ---

  /** Marks the group as invalid, showing the error slot/message. */
  @Prop({ reflect: true }) invalid?: boolean;

  /** Disables the fieldset — natively cascades to every descendant form control. */
  @Prop({ reflect: true }) disabled?: boolean;

  /**
   * Marks the whole group read-only: values can't be changed, but nothing is
   * disabled — controls stay focusable, tabbable and selectable, and are announced
   * as read-only rather than disabled. No styling of its own; hang yours off
   * `[data-readonly]` on the outer element, or off each control's own read-only state.
   */
  @Prop({ reflect: true }) readonly?: boolean;

  // --- Class props ---

  /** CSS class(es) on the outer `<fieldset>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<legend>`. */
  @Prop() legendClass?: string;

  /** CSS class(es) on the legend's `start` slot wrapper. */
  @Prop() startClass?: string;

  /** CSS class(es) on the legend's `end` slot wrapper. */
  @Prop() endClass?: string;

  /** CSS class(es) on the legend's required-indicator wrapper. */
  @Prop() requiredIndicatorClass?: string;

  /** CSS class(es) on the helper `<span>`. */
  @Prop() helperClass?: string;

  /** CSS class(es) on the error `<span>`. */
  @Prop() errorClass?: string;

  private _id!: string;

  /**
   * The read-only guard and the child observer, wired while connected: a moved group (a keyed
   * reorder, a portal) keeps refusing edits and keeps reaching controls added after the move.
   */
  private wiring = whileConnected(() => {
    // Capture phase, on the group itself: the guard has to run before any control's
    // own handler, including those of composed widgets deeper in the tree.
    for (const type of EmptyTortillaFieldset.GUARDED_EVENTS) {
      this.host.addEventListener(type, this.handleReadonlyCapture, true);
    }
    this.syncTouchGuard();
    const stop = observeChildren(
      this.host,
      () => {
        this.syncFormControls();
        this.syncReadonly();
      },
      { subtree: true },
    );
    return () => {
      for (const type of EmptyTortillaFieldset.GUARDED_EVENTS) {
        this.host.removeEventListener(type, this.handleReadonlyCapture, true);
      }
      this.host.removeEventListener('touchstart', this.handleReadonlyCapture, true);
      stop();
    };
  });

  private static readonly GUARDED_EVENTS = [
    'click',
    'keydown',
    'mousedown',
    'dragstart',
    'drop',
  ] as const;

  /** Never guarded: navigation, a disclosure, and whatever the consumer opted out. */
  private static readonly READONLY_EXEMPT =
    'a[href], [role="link"], summary, [data-readonly-exempt]';

  /** The buttons the guard blocks, which it marks `aria-disabled` while read-only. */
  private static readonly BUTTONS =
    'button, input[type="button"], input[type="submit"], input[type="reset"], input[type="image"], [role="button"]';

  /** Roles that take `aria-required`; the implicit `group` does not. */
  private static readonly ARIA_REQUIRED_ROLES = new Set([
    'checkbox',
    'combobox',
    'gridcell',
    'listbox',
    'radiogroup',
    'spinbutton',
    'textbox',
    'tree',
    'switch',
  ]);

  // Controls *this component* set `disabled` on — so re-enabling the group never
  // touches a control the consumer disabled individually, for its own reason.
  private touchedControls = new WeakSet<HTMLElement>();

  // Controls this component set `readonly` on, same rule as touchedControls above.
  private touchedReadonly = new WeakSet<HTMLElement>();

  // Buttons this component marked `aria-disabled`, same rule again.
  private touchedButtons = new WeakSet<HTMLElement>();

  /**
   * Every form component in this library owns a `readonly` prop, so the group sets the
   * real thing and lets each one render its own read-only state. Only plain native
   * controls and third-party content fall through to the tiers below. Attribute-based, so
   * it works whether or not a child is defined yet. `fieldset.spec.ts` fails when a
   * component declares a `readonly` prop and is missing here; its exemptions are
   * `empty-tortilla-toggle` (it would render `aria-readonly` on a plain button, which the
   * role does not allow — the guard already stops its click, Enter and Space) and a nested
   * `empty-tortilla-fieldset` (this group already reaches its subtree).
   */
  private static readonly READONLY_AWARE = [
    'autocomplete',
    'calendar',
    'cascader',
    'chat-composer',
    'checkbox',
    'checkbox-group',
    'color-picker',
    'combobox',
    'date-picker',
    'date-time-picker',
    'editable',
    'file-upload',
    'image-cropper',
    'input-mask',
    'input-otp',
    'knob',
    'listbox',
    'mention',
    'number-field',
    'password-input',
    'radio',
    'radio-group',
    'rating',
    'rich-text',
    'scheduler',
    'select',
    'signature-pad',
    'slider',
    'switch',
    'tag-input',
    'text-field',
    'textarea',
    'time-picker',
    'toggle-group',
  ]
    .map((tag) => `empty-tortilla-${tag}`)
    .join(', ');

  /**
   * Native controls where `readonly` is a real attribute the browser enforces: `<textarea>`
   * and every `<input>` except the types the HTML spec says ignore it (range, colour,
   * hidden, file, the checkable and button types) — those fall to the guarded tier
   * instead. A deny-list, so an unknown or obsolete `type` (`datetime`, a typo), which the
   * browser renders as a text input, is locked like one.
   */
  private static readonly NATIVE_READONLY = [
    'input' +
      [
        'checkbox',
        'radio',
        'range',
        'color',
        'file',
        'hidden',
        'button',
        'submit',
        'reset',
        'image',
      ]
        .map((type) => `:not([type="${type}"])`)
        .join(''),
    'textarea',
  ].join(', ');

  /** Native controls whose press itself commits a value: the guard cancels it there. */
  private static readonly PRESS_COMMITS = 'select, input[type="range"]';

  /**
   * Roles for which `aria-readonly` is valid. Everything else (a plain `role="button"`,
   * a `role="group"`) would be an `aria-allowed-attr` violation, so those elements are
   * left unmarked and the interaction guard alone keeps them from changing anything.
   */
  private static readonly ARIA_READONLY_ROLES = new Set([
    'checkbox',
    'combobox',
    'grid',
    'gridcell',
    'listbox',
    'radiogroup',
    'searchbox',
    'slider',
    'spinbutton',
    'switch',
    'textbox',
    'treegrid',
  ]);

  private getNativeControls(): HTMLElement[] {
    return Array.from(
      this.host.querySelectorAll<HTMLElement>('input, select, textarea, button, optgroup, option'),
    );
  }

  // Attribute-based throughout (setAttribute/hasAttribute), not the `.disabled` IDL
  // property: that property is exactly the thing this whole mechanism exists to work
  // around (see class doc comment) — it can lie about cascaded-disabled state, and
  // Stencil's mock-doc test environment doesn't reliably reflect it to the attribute
  // for every element type either (mock-doc's `button.disabled` has the same gap).
  private syncFormControls() {
    const controls = this.getNativeControls();
    if (this.disabled) {
      controls.forEach((el) => {
        if (!el.hasAttribute('disabled')) {
          el.setAttribute('disabled', '');
          this.touchedControls.add(el);
        }
      });
    } else {
      controls.forEach((el) => {
        if (this.touchedControls.has(el)) {
          el.removeAttribute('disabled');
          this.touchedControls.delete(el);
        }
      });
    }
  }

  /**
   * There is no platform cascade for read-only the way there is for `<fieldset disabled>`,
   * so the group propagates it itself, in three tiers:
   *
   * 1. this library's own components that have a `readonly` prop — set the prop and let
   *    them render their own read-only state;
   * 2. native `<input>`/`<textarea>` — set the real `readonly` attribute, which the
   *    browser enforces while leaving the control focusable and selectable;
   * 3. everything else (`<select>`, checkboxes, radios, composed widgets) — nothing
   *    native to set, so mark `aria-readonly` where the role allows it and let the
   *    capture-phase guard below refuse the interactions that would change a value.
   *
   * Tracked in a WeakSet, like the disabled path: releasing the group never clears a
   * `readonly` the consumer set on a control themselves.
   */
  private syncReadonly() {
    const aware = Array.from(
      this.host.querySelectorAll<HTMLElement>(EmptyTortillaFieldset.READONLY_AWARE),
    );
    const native = Array.from(
      this.host.querySelectorAll<HTMLElement>(EmptyTortillaFieldset.NATIVE_READONLY),
    );
    const marks = Array.from(
      this.host.querySelectorAll<HTMLElement>('[role], select, input[type="checkbox"]'),
    );

    if (this.readonly) {
      aware.forEach((el) => {
        if (!el.hasAttribute('readonly')) {
          el.setAttribute('readonly', '');
          this.touchedReadonly.add(el);
        }
      });
      native.forEach((el) => {
        if (!el.hasAttribute('readonly')) {
          el.setAttribute('readonly', '');
          this.touchedReadonly.add(el);
        }
      });
      marks.forEach((el) => {
        if (this.ariaReadonlyApplies(el) && !el.hasAttribute('aria-readonly')) {
          el.setAttribute('aria-readonly', 'true');
          this.touchedReadonly.add(el);
        }
      });
    } else {
      [...aware, ...native, ...marks].forEach((el) => {
        if (this.touchedReadonly.has(el)) {
          el.removeAttribute('readonly');
          el.removeAttribute('aria-readonly');
          this.touchedReadonly.delete(el);
        }
      });
    }
    this.syncBlockedButtons();
  }

  /**
   * The guard blocks every button that is not a link, a `<summary>` or exempt, so while the
   * group is read-only those buttons say so: `aria-disabled="true"` (they stay focusable, and
   * nothing is really disabled). A button inside one of this library's controls is the
   * control's own business: it renders its own read-only state.
   */
  private syncBlockedButtons() {
    const buttons = Array.from(
      this.host.querySelectorAll<HTMLElement>(EmptyTortillaFieldset.BUTTONS),
    );
    buttons.forEach((el) => {
      const blocked =
        !!this.readonly &&
        !el.closest(EmptyTortillaFieldset.READONLY_EXEMPT) &&
        !this.insideAwareControl(el);
      if (blocked && !el.hasAttribute('aria-disabled')) {
        el.setAttribute('aria-disabled', 'true');
        this.touchedButtons.add(el);
      } else if (!blocked && this.touchedButtons.has(el)) {
        el.removeAttribute('aria-disabled');
        this.touchedButtons.delete(el);
      }
    });
  }

  /** Whether `el` sits inside one of this library's read-only-aware controls in this group. */
  private insideAwareControl(el: HTMLElement): boolean {
    const owner = el.closest(EmptyTortillaFieldset.READONLY_AWARE);
    return !!owner && owner !== this.host && this.host.contains(owner);
  }

  private ariaReadonlyApplies(el: HTMLElement): boolean {
    const explicit = el.getAttribute('role');
    if (explicit) return EmptyTortillaFieldset.ARIA_READONLY_ROLES.has(explicit);
    const tag = el.tagName.toLowerCase();
    if (tag === 'select') return true;
    return tag === 'input' && el.getAttribute('type') === 'checkbox';
  }

  /**
   * Read-only has to stop the interactions that commit a value, without disabling
   * anything: focus, Tab, arrow-key navigation and text selection all still work.
   * Runs in the capture phase on the group, so a control's own handler never sees the
   * event. Native text controls are skipped — their `readonly` attribute already does
   * the job, and swallowing their clicks would break focusing and selecting text.
   */
  private handleReadonlyCapture = (e: Event) => {
    if (!this.readonly) return;
    const target = e.target as HTMLElement | null;
    if (!target?.closest) return;

    // Navigation is not a value change: a link inside a read-only group still works, and so
    // does a disclosure's <summary> and anything the consumer marked `data-readonly-exempt`.
    if (target.closest(EmptyTortillaFieldset.READONLY_EXEMPT)) return;

    // A drag would let a drag-and-drop widget (a transfer's drag-to-move, say) commit a
    // value without any press the guard below cancels; a dropped payload likewise.
    if (e.type === 'dragstart' || e.type === 'drop') {
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    if (target.closest(EmptyTortillaFieldset.NATIVE_READONLY)) return;
    // A native <select> or range changes value on a press and on plain arrow keys, with no
    // click involved.
    const pressCommits = !!target.closest(EmptyTortillaFieldset.PRESS_COMMITS);

    if (e.type === 'keydown') {
      const key = (e as KeyboardEvent).key;
      if (key === 'Tab') return;
      // So those lose every key but Tab; elsewhere only the activation keys go.
      if (!pressCommits && key !== 'Enter' && key !== ' ' && key !== 'Spacebar') return;
    } else if (e.type !== 'click' && !pressCommits) {
      // A press (mousedown / touchstart) elsewhere is kept from script-driven widgets, but
      // its default — focusing the control, starting a text selection — still happens.
      e.stopPropagation();
      return;
    }

    e.preventDefault();
    e.stopPropagation();
  };

  @Watch('disabled')
  onDisabledChange() {
    this.syncFormControls();
  }

  @Watch('readonly')
  onReadonlyChange() {
    this.syncReadonly();
    this.syncTouchGuard();
  }

  /**
   * A tap moves a range thumb without a mousedown the guard could cancel, so the guard
   * needs touchstart too, non-passive so it may cancel it. A non-passive touch listener
   * makes the browser wait on the main thread before scrolling from a touch in the
   * subtree, so it is registered only while the group is readonly — not on every group
   * (each radio-group and checkbox-group composes one) for nothing.
   */
  private syncTouchGuard() {
    if (this.readonly) {
      this.host.addEventListener('touchstart', this.handleReadonlyCapture, {
        capture: true,
        passive: false,
      });
    } else {
      this.host.removeEventListener('touchstart', this.handleReadonlyCapture, true);
    }
  }

  componentWillLoad() {
    this._id = this._id ?? uniqueId('empty-tortilla-fieldset');
    this.syncFormControls();
    this.syncReadonly();
  }

  componentDidLoad() {
    // Re-run once the tree below has rendered: a composed control (a select inside
    // empty-tortilla-select, say) does not exist yet at componentWillLoad time, and
    // read-only has no native cascade to fall back on the way disabled does.
    this.syncReadonly();
    this.wiring.start();
  }

  connectedCallback() {
    // After a move: wire again, and reach whatever changed in the subtree meanwhile.
    if (this.wiring.resume()) {
      this.syncFormControls();
      this.syncReadonly();
    }
  }

  disconnectedCallback() {
    this.wiring.stop();
  }

  render() {
    // Read-only is a marker (`data-readonly`), not a state: the group stays in its default state.
    const state = controlState({ disabled: this.disabled, invalid: this.invalid });
    const id = this._id;
    const role = this.groupRole;
    const showHelper = hasHelper(this.host, this.helperText);
    const describedby = describedBy(id, {
      helper: showHelper,
      error: !!this.invalid,
    });
    // The legend sits inside the composed label host, not directly in the <fieldset>, so
    // the platform does not take the group's name from it: point at it explicitly.
    const legendId = `${id}-legend`;
    const named = !!this.label || hasSlotContent(this.host, 'legend');
    const ariaRequired =
      !!this.required && !!role && EmptyTortillaFieldset.ARIA_REQUIRED_ROLES.has(role);

    return (
      <fieldset
        data-empty-tortilla-component-name="fieldset"
        data-state={state}
        data-readonly={this.readonly ? '' : undefined}
        class={this.outerClass}
        disabled={this.disabled}
        role={role}
        aria-required={ariaRequired ? 'true' : undefined}
        aria-readonly={
          this.readonly && role && EmptyTortillaFieldset.ARIA_READONLY_ROLES.has(role)
            ? 'true'
            : undefined
        }
        aria-invalid={this.invalid && role ? 'true' : undefined}
        aria-describedby={describedby}
        aria-labelledby={named ? legendId : undefined}
      >
        <empty-tortilla-label
          as="legend"
          labelId={legendId}
          contentSlotName="legend"
          label={this.label}
          required={this.required}
          requiredIndicatorText={this.requiredIndicatorText}
          requiredText={
            // Inline fallback: newSpecPage's first pass skips a non-mutable prop's initializer.
            this.required && !ariaRequired ? (this.requiredText ?? 'required') : undefined
          }
          state={state}
          outerClass={this.legendClass}
          startClass={this.startClass}
          endClass={this.endClass}
          requiredIndicatorClass={this.requiredIndicatorClass}
        >
          <slot name="legend" />
          <slot name="start" />
          <slot name="end" />
          <slot name="required-indicator" />
        </empty-tortilla-label>
        <slot />

        {/* Only when there is something to say: an empty helper would still take a flex gap. */}
        {showHelper && (
          <span data-part="helper" data-state={state} class={this.helperClass} id={`${id}-helper`}>
            <slot name="helper">{this.helperText}</slot>
          </span>
        )}

        {this.invalid && (
          <span
            data-part="error"
            data-state="invalid"
            class={this.errorClass}
            id={`${id}-error`}
            {...liveAttrs(this.errorLive, 'polite', { role: 'alert' })}
          >
            <slot name="error">{this.errorText}</slot>
          </span>
        )}
      </fieldset>
    );
  }
}
