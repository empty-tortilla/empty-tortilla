import { Component, Element, Event, EventEmitter, Listen, Prop, h } from '@stencil/core';
import { inlineArrowKeys } from '../../../utils/direction';
import { hasModifier } from '../../../utils/keys';
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { nextRovingIndex } from '../../../utils/roving-focus';
import { whileConnected } from '../../../utils/while-connected';
import { adoptHostAria, commitChange } from '../../../utils/form-control';
import { uniqueId } from '../../../utils/id';

const ITEM_BTN = 'button[data-part="item"]';
const ITEM_TAG = 'empty-tortilla-stepper-item';

/**
 * `empty-tortilla-stepper` — headless step indicator.
 *
 * Use with `empty-tortilla-stepper-item` children:
 * ```html
 * <empty-tortilla-stepper aria-label="Checkout" default-step="1">
 *   <empty-tortilla-stepper-item value="cart" label="Cart"></empty-tortilla-stepper-item>
 *   <empty-tortilla-stepper-item value="shipping" label="Shipping"></empty-tortilla-stepper-item>
 *   <empty-tortilla-stepper-item value="payment" label="Payment"></empty-tortilla-stepper-item>
 * </empty-tortilla-stepper>
 * ```
 *
 * ## Behavior
 * - `step` (0-based index) is the current step. Choosing a step writes it and fires
 *   `emptyTortillaStepperChange` with the new index; cancel that event and the current step
 *   stays. `defaultStep` is the start step when `step` is unset. Writing `step` from script
 *   fires nothing.
 * - `linear` restricts navigation to completed and current steps only.
 * - Every enabled step is a Tab stop (a list of buttons, not a composite widget); the arrow
 *   keys also move between them.
 * - The current step is `aria-current="step"`; a completed step is described as
 *   `completedLabel` ("Completed"), so the states do not sound alike.
 * - Steps added, removed, enabled or disabled after load are re-synced (an appended step
 *   joins the list at the end, gets its state and is linear-locked like the others).
 *
 * ## Step states (`data-state` on `[data-part="item"]`)
 * - `active` — the current step (`aria-current="step"`)
 * - `completed` — steps before current
 * - `upcoming` — steps after current
 * - `disabled` — explicitly disabled item
 *
 * ## Connector states (`data-state` on each step's `[data-part="separator"]`)
 * The separator after a step is the line to the next step. Its `data-state` is
 * - `completed` — the step before it is behind the current step (disabled or not), so the
 *   line leads to a reached step
 * - `upcoming` — every other connector, the one after the current step included
 *
 * The last step's separator leads nowhere; hide it with CSS
 * (`empty-tortilla-stepper-item:last-child [data-part="separator"]`).
 *
 * ## Slots
 * - (default) — `empty-tortilla-stepper-item` elements
 *
 * ## Styling
 * - **Tailwind**: use `outerClass` prop
 * - **CSS**: target `[data-empty-tortilla-component-name="stepper"]`, `[data-part="list"]`
 * - **Orientation**: `[data-orientation="horizontal"]` / `[data-orientation="vertical"]`
 *
 * The outer element (the outer `<nav>` element) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="stepper"]` or the `empty-tortilla-stepper` tag.
 * @part list - The `<ol>` containing all steps
 * @part completed-label - The hidden `<span>` holding `completedLabel`, the completed steps' description
 */
@Component({
  tag: 'empty-tortilla-stepper',
  shadow: false,
})
export class EmptyTortillaStepper {
  @Element() host!: HTMLElement;

  // --- Behavior ---

  /** The current step (0-based index). Choosing a step writes it. */
  @Prop({ mutable: true }) step?: number;

  /** The start step (0-based index) when `step` is unset. */
  @Prop() defaultStep?: number;

  /** Layout and keyboard navigation direction. */
  @Prop() orientation: 'horizontal' | 'vertical' = 'horizontal';

  /**
   * When true, only completed steps and the current step are clickable.
   * Upcoming steps are rendered as disabled buttons.
   */
  @Prop() linear?: boolean;

  // --- Accessibility ---

  /**
   * Accessible name for the `<nav>` landmark. Required when no visible heading labels the
   * stepper. A host `aria-label` moves here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the landmark. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** The description of a completed step, read after its label. */
  @Prop() completedLabel: string = 'Completed';

  // --- Class props ---

  /** CSS class(es) on the outer `<nav>`. */
  @Prop() outerClass?: string;

  // --- State ---

  /** The current step, `0` when unset. */
  private get _step(): number {
    return this.step ?? 0;
  }

  private completedId = uniqueId('empty-tortilla-stepper-completed');

  // --- Events ---

  /**
   * Fires when the user chooses a step, with its index. Cancelable: the current step then
   * stays.
   */
  @Event({ cancelable: true }) emptyTortillaStepperChange!: EventEmitter<number>;

  // --- Lifecycle ---

  componentWillLoad() {
    if (this.step === undefined || this.step === null) this.step = this.defaultStep ?? 0;
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  componentDidLoad() {
    this.syncAria();
    this.wiring.start();
  }

  connectedCallback() {
    if (this.wiring.resume()) this.syncAria();
  }

  disconnectedCallback() {
    this.wiring.stop();
  }

  /**
   * The child observer: items added or removed, and an item's `disabled` toggled. The stepper
   * re-syncs only on its own render otherwise, which leaves a late step without its tabindex,
   * state or linear lock. `syncAria` writes `disabled` on the buttons, so only an item host's
   * own attribute counts (else each sync would trigger the next).
   */
  private wiring = whileConnected(() =>
    observeChildren(
      this.host,
      (records) => {
        const relevant = records.some(
          (r) => r.type === 'childList' || (r.target as Element).localName === ITEM_TAG,
        );
        if (!relevant) return;
        if (this.adopt()) return; // the move fires the observer again
        this.syncAria();
      },
      { subtree: true, attributeFilter: ['disabled'] },
    ),
  );

  /** Items appended to the host after load belong in the list, after the existing ones. */
  private adopt(): boolean {
    const list = this.host.querySelector<HTMLElement>('[data-part="list"]');
    return adoptStrays(this.host, list, { accept: (c) => c.localName === ITEM_TAG });
  }

  componentDidRender() {
    this.syncAria();
  }

  // --- Private ---

  private getButtons(): HTMLButtonElement[] {
    return Array.from(this.host.querySelectorAll<HTMLButtonElement>(ITEM_BTN));
  }

  private getEnabledButtons(): HTMLButtonElement[] {
    return this.getButtons().filter((btn) => !btn.disabled);
  }

  private syncAria() {
    const buttons = this.getButtons();
    const step = this._step ?? 0;
    const linear = this.linear ?? false;

    buttons.forEach((btn, index) => {
      const itemEl = btn.closest('empty-tortilla-stepper-item');
      const isItemDisabled = itemEl?.hasAttribute('disabled') ?? false;
      const isLinearLocked = linear && index > step;
      const isCurrent = index === step;
      const isCompleted = index < step;

      // Manage disabled state for linear mode
      if (isLinearLocked && !isItemDisabled) {
        btn.setAttribute('disabled', '');
        btn.setAttribute('aria-disabled', 'true');
      } else if (!isItemDisabled) {
        btn.removeAttribute('disabled');
        btn.removeAttribute('aria-disabled');
      }

      btn.setAttribute('aria-current', isCurrent ? 'step' : 'false');
      if (isCompleted && !isItemDisabled) btn.setAttribute('aria-describedby', this.completedId);
      else if (btn.getAttribute('aria-describedby') === this.completedId)
        btn.removeAttribute('aria-describedby');
      // Every step is its own Tab stop: no roving tabindex on a list of buttons.
      if (btn.hasAttribute('tabindex')) btn.removeAttribute('tabindex');

      let state: string;
      if (isItemDisabled) state = 'disabled';
      else if (isCurrent) state = 'active';
      else if (isCompleted) state = 'completed';
      else state = 'upcoming';
      btn.setAttribute('data-state', state);

      // The connector after this step: on the travelled side of the path once the step is
      // behind the current one, disabled or not, so the line runs on through a disabled step.
      const separator = Array.from(btn.parentElement?.children ?? []).find(
        (el) => el.getAttribute('data-part') === 'separator',
      );
      separator?.setAttribute('data-state', isCompleted ? 'completed' : 'upcoming');
    });
  }

  // --- Event delegation ---

  @Listen('emptyTortillaStepperItemClick')
  handleItemClick(event: CustomEvent<{ value: string }>) {
    event.stopPropagation();
    const items = Array.from(
      this.host.querySelectorAll<HTMLElement>('empty-tortilla-stepper-item'),
    );
    const index = items.indexOf(event.target as HTMLElement);
    if (index === -1) return;
    const previous = this._step;
    if (index === previous) return;
    commitChange(this.emptyTortillaStepperChange, index, previous, (v) => (this.step = v));
  }

  @Listen('keydown')
  handleKeyDown(event: KeyboardEvent) {
    const target = (event.target as HTMLElement).closest(ITEM_BTN) as HTMLButtonElement | null;
    if (!target) return;

    const enabled = this.getEnabledButtons();
    if (!enabled.length) return;
    const currentIndex = enabled.indexOf(target);
    if (currentIndex === -1) return;

    // Inline arrows swap under RTL; the block axis never reverses.
    const { prevKey, nextKey } = inlineArrowKeys(
      this.host,
      (this.orientation || 'horizontal') !== 'vertical' ? 'horizontal' : 'vertical',
    );

    // Alt+ArrowLeft is the browser's Back; a held Alt, Ctrl or Meta is not this binding's.
    if (hasModifier(event)) return;
    const newIndex = nextRovingIndex(currentIndex, event.key, enabled.length, { prevKey, nextKey });
    if (newIndex != null) event.preventDefault();

    if (newIndex != null) enabled[newIndex].focus();
  }

  render() {
    const orientation = this.orientation || 'horizontal';

    return (
      <nav
        data-empty-tortilla-component-name="stepper"
        class={this.outerClass}
        aria-label={this.ariaLabel ?? undefined}
        aria-labelledby={this.ariaLabelledby}
        data-orientation={orientation}
      >
        <div data-part="list" role="list">
          <slot />
        </div>
        <span data-part="completed-label" id={this.completedId} hidden>
          {this.completedLabel ?? 'Completed'}
        </span>
      </nav>
    );
  }
}
