import { Component, Element, Event, EventEmitter, Listen, Method, Prop, h } from '@stencil/core';
import { hasSlotContent } from '../../../utils/slots';
import { uniqueId } from '../../../utils/id';
import { adoptHostAria, commitChange } from '../../../utils/form-control';

/** A text field, a select or a `contenteditable` region: anything that owns Ctrl+B. */
function isEditable(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el || typeof el.closest !== 'function') return false;
  if (el.isContentEditable) return true;
  if (el.closest('[contenteditable=""], [contenteditable="true"]')) return true;
  return /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
}

/**
 * `empty-tortilla-sidebar` — a persistent side panel that collapses.
 *
 * The non-modal counterpart of `empty-tortilla-sheet`: it lives in the page's flow, stays
 * open beside the content, and folds down to a rail on request. What it owns is the state —
 * `collapsed`, a toggle that announces it (`aria-expanded`, `aria-controls`), the
 * `data-state` and `data-side` hooks a stylesheet needs to draw the two widths — and nothing
 * about what is inside: put a `navigation-menu`, a `tree`, plain links, anything.
 *
 * ```html
 * <empty-tortilla-sidebar aria-label="Main navigation">
 *   <span slot="header">Acme</span>
 *   <nav>…</nav>
 * </empty-tortilla-sidebar>
 * ```
 *
 * ## State
 * `collapsed` is the current state. The toggle and the shortcut write it and fire
 * `emptyTortillaSidebarChange` with the new state; cancel that event and the sidebar stays as it
 * was. `defaultCollapsed` is the start state when `collapsed` is unset. Writing `collapsed` or
 * calling `toggle()` from script fires nothing, and nothing fires at load.
 *
 * ## Collapsed is a width, not a removal
 * The content stays in the DOM and in the tab order when collapsed; a rail that shows only
 * icons is the stylesheet's decision (`[data-state="collapsed"] [data-part="content"] …`).
 * A sidebar that must disappear entirely on a narrow screen is a *modal* drawer there — use
 * `empty-tortilla-sheet` for that, and keep this component for wider screens.
 *
 * ## The toggle
 * A disclosure button (APG): `aria-expanded` is the state ("Sidebar, expanded, button") and
 * `aria-controls` names the content. Its name (`toggleLabel`) is the same in both states: a
 * name that swapped as well ("Collapse sidebar" → "Expand sidebar") was read with the state,
 * so readers said it twice ("collapsed, Expand sidebar, collapsed"). The visible arrow is
 * decoration and turns with the state; the name is the label a voice control user says.
 *
 * ## Ctrl/⌘+B toggles it
 * As in shadcn's sidebar, Ctrl+B (⌘+B on Apple keyboards) anywhere on the page flips the
 * state. It never fires inside an editable field — a text field or a `contenteditable` editor
 * owns Ctrl+B for bold — nor when another handler already called `preventDefault()`.
 * `keyboardShortcut` names the letter; an empty string turns it off (do that on all but one
 * sidebar when a page has two). It does nothing when `collapsible` is false.
 *
 * ## Slots
 * - (default) — the content
 * - `header` — above the content, beside the toggle
 * - `footer` — below the content
 * - `toggle` — custom content for the toggle button
 *
 * ## Styling
 * - **Tailwind**: `outerClass`, `headerClass`, `toggleClass`, `contentClass`, `footerClass`
 * - **State CSS**: `[data-empty-tortilla-component-name="sidebar"][data-state="expanded"|"collapsed"]`, `[data-side="start"|"end"]`
 *
 * The default toggle arrow points the way the sidebar moves: towards its own edge to collapse,
 * away from it to expand (mirrored for `side="end"` and under RTL).
 *
 * The outer element (an `<aside>`) carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="sidebar"]` or the `empty-tortilla-sidebar` tag.
 * @part header - The header row
 * @part toggle - The collapse/expand `<button>`
 * @part content - Wrapper around the content
 * @part footer - The footer
 */
@Component({
  tag: 'empty-tortilla-sidebar',
  shadow: false,
})
export class EmptyTortillaSidebar {
  @Element() host!: HTMLElement;

  private _generatedId?: string;

  /** Whether the sidebar is folded to its narrow state. See "State". */
  @Prop({ mutable: true, reflect: true }) collapsed?: boolean;

  /** The start state when `collapsed` is unset. */
  @Prop() defaultCollapsed?: boolean;

  /** Render the toggle button. */
  @Prop() collapsible: boolean = true;

  /** Which edge the sidebar sits on, published as `data-side` for styling. */
  @Prop({ reflect: true }) side: 'start' | 'end' = 'start';

  /** Letter that, with Ctrl or ⌘, toggles the sidebar; empty string turns it off. See the class doc. */
  @Prop() keyboardShortcut: string = 'b';

  /** Accessible name for the `<aside>`. A host `aria-label` moves here. */
  @Prop({ mutable: true }) ariaLabel: string | null = 'Sidebar';

  /** Id(s) of the element(s) that name the `<aside>`. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /**
   * Accessible name of the toggle, the same expanded and collapsed: its `aria-expanded` says
   * which (see "The toggle").
   */
  @Prop() toggleLabel: string = 'Sidebar';

  /** Id for the content wrapper (what the toggle controls). */
  @Prop() contentId?: string;

  /** CSS class(es) on the outer `<aside>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the header row. */
  @Prop() headerClass?: string;

  /** CSS class(es) on the toggle. */
  @Prop() toggleClass?: string;

  /** CSS class(es) on the content wrapper. */
  @Prop() contentClass?: string;

  /** CSS class(es) on the footer. */
  @Prop() footerClass?: string;

  /**
   * Fires when the user collapses or expands the sidebar (the toggle, the shortcut), with the new
   * `collapsed` state. Cancelable: the sidebar then stays as it was.
   */
  @Event({ cancelable: true }) emptyTortillaSidebarChange!: EventEmitter<boolean>;

  componentWillLoad() {
    if (this.collapsed === undefined || this.collapsed === null)
      this.collapsed = !!this.defaultCollapsed;
    this._generatedId = this._generatedId ?? uniqueId('empty-tortilla-sidebar');
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  /** Flips between collapsed and expanded from script. Fires nothing. */
  @Method()
  async toggle(): Promise<void> {
    this.collapsed = !this.collapsed;
  }

  /** A user's toggle: writes `collapsed` and fires the cancelable Change. */
  private userToggle() {
    const was = !!this.collapsed;
    commitChange(this.emptyTortillaSidebarChange, !was, was, (v) => (this.collapsed = v));
  }

  @Listen('keydown', { target: 'document' })
  onDocumentKeyDown(e: KeyboardEvent) {
    const key = this.keyboardShortcut ?? 'b';
    if (!key || e.defaultPrevented || !(this.collapsible ?? true)) return;
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
    if (e.key.toLowerCase() !== key.toLowerCase()) return;
    if (isEditable(e.composedPath()[0] ?? e.target)) return;
    e.preventDefault();
    this.userToggle();
  }

  private handleToggle = () => {
    this.userToggle();
  };

  render() {
    const collapsed = this.collapsed ?? false;
    const id = this.contentId ?? this._generatedId ?? '';
    const hasHeader = hasSlotContent(this.host, 'header');
    const hasFooter = hasSlotContent(this.host, 'footer');
    const toggleLabel = this.toggleLabel ?? 'Sidebar';
    // The default arrow points the way the sidebar will move: towards its own edge to collapse,
    // away from it to expand. Both glyphs are bidi-mirrored, so RTL flips them for free.
    const towardsStart = collapsed === ((this.side ?? 'start') === 'end');
    return (
      <aside
        data-empty-tortilla-component-name="sidebar"
        data-state={collapsed ? 'collapsed' : 'expanded'}
        data-side={this.side ?? 'start'}
        aria-label={this.ariaLabelledby ? undefined : (this.ariaLabel ?? 'Sidebar')}
        aria-labelledby={this.ariaLabelledby}
        class={this.outerClass}
      >
        {/* Always mounted: a slot that unmounts loses the content assigned to it. */}
        <div
          data-part="header"
          class={this.headerClass}
          hidden={!(this.collapsible ?? true) && !hasHeader}
        >
          <slot name="header" />
          {(this.collapsible ?? true) && (
            <button
              type="button"
              data-part="toggle"
              class={this.toggleClass}
              aria-expanded={collapsed ? 'false' : 'true'}
              aria-controls={id}
              aria-label={toggleLabel}
              onClick={this.handleToggle}
            >
              <slot name="toggle">{towardsStart ? '‹' : '›'}</slot>
            </button>
          )}
        </div>
        <div data-part="content" id={id} class={this.contentClass}>
          <slot />
        </div>
        <div data-part="footer" class={this.footerClass} hidden={!hasFooter}>
          <slot name="footer" />
        </div>
      </aside>
    );
  }
}
