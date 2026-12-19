import { Component, Element, Method, Prop, h } from '@stencil/core';

type GroupEl = HTMLElement & {
  collapse(index: number): Promise<void>;
  expand(index: number): Promise<void>;
};

/**
 * `empty-tortilla-resizable-panel` — an individual resizable panel.
 *
 * Must be a direct child of `empty-tortilla-resizable-group`. With `collapsible` it folds to
 * `collapsedSize` instead of stopping at `minSize` — see the group's "Collapsible panels" — and
 * carries `data-state="collapsed"` or `"expanded"`.
 *
 * The outer element (outer `<div>` whose flex-basis is controlled by the group) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="resizable-panel"]` or the `empty-tortilla-resizable-panel` tag.
 */
@Component({
  tag: 'empty-tortilla-resizable-panel',
  shadow: false,
})
export class EmptyTortillaResizablePanel {
  @Element() host!: HTMLElement;

  /** Initial size as a percentage (0–100). Unset panels share remaining space equally. */
  @Prop() defaultSize?: number;

  /** Minimum size as a percentage. */
  @Prop() minSize?: number;

  /** Maximum size as a percentage. */
  @Prop() maxSize?: number;

  /** Let the panel collapse to `collapsedSize` when dragged past its `minSize`. */
  @Prop() collapsible: boolean = false;

  /** Size as a percentage when collapsed (with `collapsible`). */
  @Prop() collapsedSize: number = 0;

  /** CSS class(es) on `[data-empty-tortilla-component-name="resizable-panel"]`. */
  @Prop() outerClass?: string;

  /** Collapses this panel (with `collapsible`), as the group's `collapse()` would. */
  @Method()
  async collapse() {
    const [group, index] = this.locate();
    await group?.collapse(index);
  }

  /** Expands this panel back to its size before collapsing. */
  @Method()
  async expand() {
    const [group, index] = this.locate();
    await group?.expand(index);
  }

  private locate(): [GroupEl | null, number] {
    const group = this.host.closest('empty-tortilla-resizable-group') as GroupEl | null;
    if (!group) return [null, -1];
    const panels: Element[] = Array.from(
      group.querySelectorAll('empty-tortilla-resizable-panel'),
    ).filter((p) => (p.closest('empty-tortilla-resizable-group') as Element | null) === group);
    return [group, panels.indexOf(this.host)];
  }

  render() {
    return (
      <div
        data-empty-tortilla-component-name="resizable-panel"
        class={this.outerClass}
        style={{ overflow: 'hidden', height: '100%' }}
      >
        <slot />
      </div>
    );
  }
}
