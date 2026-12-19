import { Component, Element, Event, EventEmitter, Prop, State, Watch, h } from '@stencil/core';
import { observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';
import { adoptHostAria } from '../../../utils/form-control';

/** One entry after nesting, used only inside the component. */
interface TocNode {
  entry: TocItem;
  children: TocNode[];
}

/** One entry in the table of contents. */
export interface TocItem {
  /** `id` of the heading this links to. */
  id: string;
  /** Link text. */
  text: string;
  /** Heading depth, e.g. `2` for `<h2>`. Used to nest the list. */
  level: number;
}

/**
 * A heading's text as an id, in any script: letters and digits kept (diacritics dropped, NFKD),
 * everything else a single `-`. A suffix `-2`, `-3`… only when the id is already in the document.
 */
function uniqueSlug(text: string): string {
  const base =
    text
      .normalize('NFKD')
      .replace(/\p{M}+/gu, '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '') || 'section';
  let id = base;
  for (let n = 2; document.getElementById(id); n++) id = `${base}-${n}`;
  return id;
}

/**
 * `empty-tortilla-table-of-contents` — headless scroll-spy contents list.
 *
 * Renders a `<nav>` of links to the headings in a document and marks the one currently in view.
 *
 * ```html
 * <empty-tortilla-table-of-contents content="article" levels="2,3">
 * </empty-tortilla-table-of-contents>
 * ```
 *
 * Either give it `items` directly, or point `content` at the container to read headings from —
 * in which case it also assigns an `id` to any heading missing one, since a contents list is
 * useless if it cannot link to its targets. The id is the heading's text as a slug, in any
 * script (`Привет мир` → `привет-мир`, `Café` → `cafe`), with `-2`, `-3`… only when it is
 * already taken, so a shared link to a section keeps working when headings are added above it.
 *
 * ## `aria-current="location"`, not `"page"`
 * The active entry is a position *within* the current page, and `page` means "this link points
 * at the page you are on" — a whole-page claim that is false for every entry here, including
 * the active one. Screen readers announce them differently, so the distinction is audible.
 *
 * ## Why the observer uses a top-anchored margin
 * A plain `IntersectionObserver` marks a heading active as soon as any part of it enters the
 * viewport, so scrolling down activates the *next* heading while the previous section still
 * fills the screen. The root margin collapses the viewport to a band near the top, which is
 * where "the section you are reading" actually is. `scrollOffset` shifts that band down past a
 * sticky header. On every change the active entry is worked out from all the headings, not
 * just the ones that crossed: the topmost heading in the band, else the last one above it (a
 * heading leaving the band downward, as you scroll back up, hands the location back to the
 * section you are now reading), else the first.
 *
 * ## Nested, because the depth is real
 * Entries are nested in `<ol>`s by heading level rather than flattened with an indent class:
 * the nesting is what tells a screen reader that "Installation" sits under "Getting started".
 * A jump in depth (h2 straight to h4) nests one level, not two — the gap is an authoring
 * artefact, not extra structure.
 *
 * ## Slots
 * - `label` — heading rendered above the list; point `ariaLabelledby` at it to name the `<nav>`
 *   by it (else `ariaLabel` names it)
 *
 * ## Styling
 * - **Tailwind**: `outerClass`, `listClass`, `itemClass`, `linkClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="table-of-contents"]`,
 *   `[data-part="list"]`, `[data-part="item"]`, `[data-part="link"]`
 * - **State CSS**: `[data-part="link"][data-state="active"]`, and `[data-level]` on each item
 *
 * The outer element (the `<nav>`) carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="table-of-contents"]` or the
 * `empty-tortilla-table-of-contents` tag.
 * @part list - Each `<ol>`; the outermost one and every nested one
 * @part item - An `<li>`
 * @part link - The `<a>`
 */
@Component({
  tag: 'empty-tortilla-table-of-contents',
  shadow: false,
})
export class EmptyTortillaTableOfContents {
  @Element() host!: HTMLElement;

  private observer?: IntersectionObserver;
  private stopWatching?: () => void;
  /** The headings the spy watches, in document order. */
  private targets: HTMLElement[] = [];
  /** `items` changed: re-arm once the new entries have rendered. */
  private itemsChanged = false;

  /**
   * The heading collection, its mutation watcher and the scroll-spy, as one wiring: a DOM move
   * re-arms all three, and a prop that changes what is watched (`content`, `levels`, `items`,
   * `scrollOffset`, `manualActive`) rebuilds them through `restart()`.
   */
  private wiring = whileConnected(() => {
    this.collect();
    this.observe();
    this.watchContent();
    return () => {
      this.observer?.disconnect();
      this.observer = undefined;
      this.stopWatching?.();
      this.stopWatching = undefined;
    };
  });

  /** Entries to render. When unset, they are read from `content`. */
  @Prop() items?: TocItem[];

  /** CSS selector for the container whose headings become the entries. */
  @Prop() content?: string;

  /** Heading levels to include, as a comma-separated list. */
  @Prop() levels: string = '2,3';

  /** Controlled id of the active entry. Leave unset to let the scroll-spy drive it. */
  @Prop({ mutable: true }) activeId?: string;

  /** Turn off the scroll-spy and drive `activeId` yourself. */
  @Prop() manualActive: boolean = false;

  /** Pixels to shift the detection band down, to clear a sticky header. */
  @Prop() scrollOffset: number = 0;

  /** Accessible name for the `<nav>`. A host `aria-label` moves here. */
  @Prop({ mutable: true }) ariaLabel: string | null = 'Table of contents';

  /**
   * Id(s) of the element(s) that name the `<nav>` (a visible heading). A host `aria-labelledby`
   * moves here.
   */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** CSS class(es) on the `<nav>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on every `<ol>`. */
  @Prop() listClass?: string;

  /** CSS class(es) on every `<li>`. */
  @Prop() itemClass?: string;

  /** CSS class(es) on every `<a>`. */
  @Prop() linkClass?: string;

  /** Fires when the active entry changes, with its id. */
  @Event() emptyTortillaTableOfContentsChange!: EventEmitter<string>;

  @State() private collected: TocItem[] = [];

  componentWillLoad() {
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  componentDidLoad() {
    this.wiring.start();
  }

  connectedCallback() {
    this.wiring.resume();
  }

  disconnectedCallback() {
    this.wiring.stop();
  }

  componentDidRender() {
    if (!this.itemsChanged) return;
    this.itemsChanged = false;
    this.wiring.restart();
  }

  @Watch('content')
  @Watch('levels')
  @Watch('scrollOffset')
  @Watch('manualActive')
  onSourceChange() {
    this.wiring.restart();
  }

  @Watch('items')
  onItemsChange() {
    // After the render, so headings a framework renders alongside the new items exist.
    this.itemsChanged = true;
  }

  private get levelList(): number[] {
    return (this.levels ?? '2,3')
      .split(',')
      .map((l) => Number(l.trim()))
      .filter((l) => Number.isFinite(l));
  }

  /**
   * The entries actually rendered — the prop wins, so a consumer can bypass collection.
   *
   * `?? []` on the state too: a class-field initializer on @State is not applied on
   * newSpecPage()'s first pass any more than one on @Prop is, so `collected` reads as
   * undefined there and the first render throws on `.length`.
   */
  private get entries(): TocItem[] {
    return this.items ?? this.collected ?? [];
  }

  private collect() {
    if (this.items || !this.content || typeof document === 'undefined') return;
    const container = document.querySelector(this.content);
    if (!container) {
      if (this.collected?.length) this.collected = [];
      return;
    }
    // Paused while collecting: assigning a missing `id` below mutates the very subtree being
    // watched, and re-entering here from our own writes is an unbounded loop that takes the
    // page down rather than failing a test.
    this.stopWatching?.();
    const selector = this.levelList.map((l) => `h${l}`).join(',');
    if (!selector) {
      this.collected = [];
      return;
    }
    const headings = Array.from(container.querySelectorAll<HTMLElement>(selector));
    const next = headings.map((heading) => {
      // A heading with no id cannot be linked to, and a contents list whose links go nowhere is
      // worse than none — so one is assigned rather than the entry silently dropped.
      if (!heading.id) heading.id = uniqueSlug(heading.textContent ?? '');
      return {
        id: heading.id,
        text: (heading.textContent ?? '').trim(),
        level: Number(heading.tagName.slice(1)) || 2,
      };
    });

    // Only assign when something actually differs: a fresh array of identical entries is still
    // a new @State value, so it re-renders, and on a MutationObserver that is a treadmill.
    const current = this.collected ?? [];
    const same =
      current.length === next.length &&
      next.every((entry, i) => {
        const prev = current[i];
        return prev?.id === entry.id && prev.text === entry.text && prev.level === entry.level;
      });
    if (!same) this.collected = next;

    this.resumeWatching(container);
  }

  /** Re-arms the mutation observer after `collect()` has finished writing. */
  private resumeWatching(container: Element) {
    if (this.items) return;
    this.stopWatching?.();
    this.stopWatching = observeChildren(
      container,
      () => {
        this.collect();
        this.observe();
      },
      { subtree: true },
    );
  }

  /** Re-collects when the document's headings change, so a TOC over dynamic content stays true. */
  private watchContent() {
    if (this.items || !this.content || typeof document === 'undefined') return;
    const container = document.querySelector(this.content);
    if (container) this.resumeWatching(container);
  }

  private observe() {
    this.observer?.disconnect();
    this.observer = undefined;
    this.targets = [];
    if (this.manualActive || typeof IntersectionObserver !== 'function') return;
    const targets = this.entries
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => !!el);
    if (targets.length === 0) return;
    this.targets = targets;

    const offset = this.scrollOffset ?? 0;
    const observer = new IntersectionObserver(
      (records) => {
        // From every heading, not the batch: a batch holds only the headings that crossed, and
        // one leaving the band downward (scrolling back up) must still move the location.
        const band = records.find((r) => r.rootBounds)?.rootBounds;
        const id = this.locate(band?.top ?? offset, band?.bottom ?? window.innerHeight * 0.2);
        if (id) this.setActive(id);
      },
      {
        // A band near the top of the viewport, not the whole viewport: otherwise a heading
        // becomes active the moment it appears at the bottom, while its section is still
        // entirely off screen.
        rootMargin: `-${offset}px 0px -80% 0px`,
        threshold: 0,
      },
    );
    this.observer = observer;
    targets.forEach((el) => observer.observe(el));
  }

  /**
   * The heading being read: the topmost one inside the band (`top`–`bottom`, viewport px),
   * else the last one above the band, else the first.
   */
  private locate(top: number, bottom: number): string | undefined {
    let inBand: { id: string; top: number } | undefined;
    let above: string | undefined;
    for (const el of this.targets) {
      if (!el.isConnected) continue;
      const rect = el.getBoundingClientRect();
      if (rect.bottom > top && rect.top < bottom) {
        if (!inBand || rect.top < inBand.top) inBand = { id: el.id, top: rect.top };
      } else if (rect.bottom <= top) above = el.id;
    }
    return inBand?.id ?? above ?? this.targets[0]?.id;
  }

  private setActive(id: string) {
    if (this.activeId === id) return;
    this.activeId = id;
    this.emptyTortillaTableOfContentsChange.emit(id);
  }

  /**
   * Groups the flat entry list into a tree by heading level.
   *
   * A stack rather than recursion over indices: the input is a flat sequence and the only
   * question at each entry is "how far back up does this belong", which a stack answers
   * directly. A jump in depth (h2 straight to h4) nests one level, not two — the gap is an
   * authoring artefact, and honouring it literally would render a list with an empty rung.
   *
   * An entry shallower than the first one still lands at the top level rather than being
   * dropped, so a document that opens with an h3 before its h2 keeps every link.
   */
  private buildTree(entries: TocItem[]): TocNode[] {
    const roots: TocNode[] = [];
    const stack: TocNode[] = [];

    for (const entry of entries) {
      const node: TocNode = { entry, children: [] };
      let parent = stack[stack.length - 1];
      while (parent && parent.entry.level >= entry.level) {
        stack.pop();
        parent = stack[stack.length - 1];
      }
      if (parent) parent.children.push(node);
      else roots.push(node);
      stack.push(node);
    }
    return roots;
  }

  private renderList(nodes: TocNode[]): unknown {
    return (
      <ol data-part="list" class={this.listClass}>
        {nodes.map((node) => (
          <li data-part="item" data-level={node.entry.level} class={this.itemClass}>
            {this.renderLink(node.entry)}
            {node.children.length > 0 && this.renderList(node.children)}
          </li>
        ))}
      </ol>
    );
  }

  private renderLink(entry: TocItem) {
    const active = this.activeId === entry.id;
    return (
      <a
        data-part="link"
        data-state={active ? 'active' : 'default'}
        class={this.linkClass}
        href={`#${entry.id}`}
        // "location", not "page": this points at a position *within* the current page, and
        // `page` would claim the link targets the page you are already on.
        aria-current={active ? 'location' : undefined}
        onClick={() => this.setActive(entry.id)}
      >
        {entry.text}
      </a>
    );
  }

  render() {
    const entries = this.entries;
    return (
      <nav
        data-empty-tortilla-component-name="table-of-contents"
        class={this.outerClass}
        aria-label={this.ariaLabelledby ? undefined : (this.ariaLabel ?? 'Table of contents')}
        aria-labelledby={this.ariaLabelledby}
      >
        <slot name="label" />
        {entries.length > 0 && this.renderList(this.buildTree(entries))}
      </nav>
    );
  }
}
