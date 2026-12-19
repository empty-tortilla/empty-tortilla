import { Component, Element, Prop, State, h } from '@stencil/core';
import { iconStore, lookupIcon, onIconsChange, type ResolvedIcon } from '../../../icons/store.js';
import { iconToSvg } from '../../../icons/svg.js';
import { uniqueId } from '../../../utils/id';

type IconState = 'ready' | 'loading' | 'missing' | 'unsupported';

/**
 * `empty-tortilla-icon` draws one icon from a registered icon set, as an inline `<svg>`.
 *
 * `icon` is an Iconify name, `"prefix:name"` (`"lucide:star"`). Register the icon first, once
 * for the whole app, with `registerIcons()` from `@empty-tortilla/core/icons`:
 *
 * ```ts
 * import { registerIcons } from '@empty-tortilla/core/icons';
 * import { icons as lucide } from '@iconify-json/lucide';
 * registerIcons(lucide);
 * ```
 *
 * Nothing is fetched by default. `enableRemoteIcons()` opts in to fetching unregistered icons
 * from an Iconify API host; it only asks for sets that are free to use with no attribution.
 * Every icon body is cleaned before it is drawn: no scripts, event handlers, outside links or
 * `<style>`, and no `innerHTML`.
 *
 * The `<svg>` is `1em` high, so `size` (or a font size) sizes it, and it draws in
 * `currentColor`, so `color` (or the text colour) colours it.
 *
 * ## Styling
 * - **Tailwind/CSS**: use `outerClass`, or target `[data-empty-tortilla-component-name="icon"]`.
 * - **State**: `data-state` on the `<svg>` is `ready` (drawn), `loading` (a remote fetch is in
 *   flight), `missing` (not registered, or not found) or `unsupported` (remote mode refused the
 *   set: its licence is not on the allowlist). Anything but `ready` is an empty `1em` box.
 */
@Component({
  tag: 'empty-tortilla-icon',
  shadow: false,
})
export class EmptyTortillaIcon {
  @Element() host!: HTMLElement;

  /** Bumped when the registry changes in a way that matters to this icon. */
  @State() private revision = 0;

  private uid = uniqueId('et-icon');
  private unsubscribe?: () => void;
  private shown?: ResolvedIcon;
  private shownState?: IconState;

  /** Icon name, `"prefix:name"`, e.g. `"lucide:star"` or `"ph:arrow-right-bold"`. */
  @Prop() icon!: string;

  /**
   * Icon size. Accepts any CSS length value or a plain number (treated as px) — as a number
   * property or a numeric attribute (`size="22"`).
   */
  @Prop() size?: string | number;

  /** CSS color for the icon. Defaults to `currentColor` (inherits from parent). */
  @Prop() color?: string;

  /**
   * Accessible name. When set, the icon is an image with this name (`role="img"`); unset, it is
   * decorative and hidden from assistive technology.
   */
  @Prop() ariaLabel: string | null = null;

  /** Additional CSS class(es) applied to the outer element. */
  @Prop() outerClass?: string;

  connectedCallback() {
    this.unsubscribe?.();
    this.unsubscribe = onIconsChange(() => {
      if (lookupIcon(this.icon ?? '') !== this.shown || this.stateFor() !== this.shownState) {
        this.revision++;
      }
    });
  }

  disconnectedCallback() {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  componentWillRender() {
    if (this.ariaLabel) {
      this.host.setAttribute('role', 'img');
      this.host.setAttribute('aria-label', this.ariaLabel);
      this.host.removeAttribute('aria-hidden');
    } else {
      this.host.setAttribute('role', 'presentation');
      this.host.removeAttribute('aria-label');
      this.host.setAttribute('aria-hidden', 'true');
    }
  }

  private stateFor(): IconState {
    const name = this.icon ?? '';
    if (!name) return 'missing';
    const store = iconStore();
    if (store.icons.has(name)) return 'ready';
    if (store.failed.has(name) || !store.remote) return 'missing';
    const prefix = name.includes(':') ? name.slice(0, name.indexOf(':')) : name;
    return store.remote.supports(prefix) ? 'loading' : 'unsupported';
  }

  /** One message per name per page, after the current task, and only if it still applies. */
  private warn(name: string, state: IconState) {
    const store = iconStore();
    const key = `${state}:${name}`;
    if (store.warned.has(key)) return;
    store.warned.add(key);
    setTimeout(() => {
      if (lookupIcon(name)) return;
      if (state === 'unsupported') {
        console.error(
          `empty-tortilla-icon: remote loading refused "${name}": its set is not on the ` +
            `free-to-use, no-attribution allowlist. Register it yourself with registerIcons() ` +
            `if its licence suits you.`,
        );
      } else {
        console.warn(
          `empty-tortilla-icon: "${name}" is not registered. Register its set with ` +
            `registerIcons() from "@empty-tortilla/core/icons".`,
        );
      }
    }, 0);
  }

  render() {
    // Read so Stencil re-renders when the registry changes.
    void this.revision;
    const name = this.icon ?? '';
    let state = this.stateFor();
    const data = state === 'ready' ? lookupIcon(name) : undefined;
    const svg = data ? iconToSvg(data, this.uid) : null;
    if (data && !svg) state = 'missing';
    if (state === 'loading') iconStore().remote?.load(name);
    if (name && (state === 'missing' || state === 'unsupported')) this.warn(name, state);
    this.shown = data;
    this.shownState = state;

    const style: Record<string, string> = {};
    if (this.size !== undefined) {
      // An attribute always arrives as a string: `size="22"` is a plain number too.
      const size = typeof this.size === 'number' ? String(this.size) : this.size.trim();
      style['font-size'] = /^\d+(?:\.\d+)?$/.test(size) ? `${size}px` : size;
    }
    if (this.color !== undefined) {
      style['color'] = this.color;
    }

    return (
      <svg
        data-empty-tortilla-component-name="icon"
        data-state={state}
        class={this.outerClass}
        style={style}
        viewBox={svg ? svg.viewBox : '0 0 16 16'}
        width={svg ? `${svg.ratio}em` : '1em'}
        height="1em"
        aria-hidden="true"
      >
        {svg ? svg.children : null}
      </svg>
    );
  }
}
