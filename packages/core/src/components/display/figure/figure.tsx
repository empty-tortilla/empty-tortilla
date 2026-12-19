import { Component, Element, Prop, h } from '@stencil/core';
import { hasSlotContent } from '../../../utils/slots';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';
import { uniqueId } from '../../../utils/id';
import { type LiveMode } from '../../../utils/live';
import { adoptHostAria } from '../../../utils/form-control';
import { jsonProp } from '../../../utils/prop-value';

/** One row of the tabular alternative. Values are rendered as-is via `String()`. */
export interface FigureTableRow {
  [key: string]: string | number | null | undefined;
}

/** A column of the tabular alternative: which key to read, and what to head it with. */
export interface FigureTableColumn {
  /** Key to read from each row. */
  key: string;
  /** Column header text. Defaults to `key` when omitted. */
  label?: string;
}

/**
 * `empty-tortilla-figure` — headless figure frame.
 *
 * A `<figure>` and everything that makes one legible: the title/description/caption wiring,
 * a named graphic, an optional fixed-ratio box, loading and empty states, and an optional
 * tabular alternative for screen readers. It frames content; it never draws any.
 *
 * Its first use is charts — hand it a Recharts/D3/Chart.js/ECharts render or hand-written SVG
 * and it supplies the semantics that charting libraries reliably leave out — but nothing here
 * is chart-specific. The same frame fits a diagram, a map, a photo, a schematic, or a code
 * listing. Scales, axes, marks, colours and tooltips are the renderer's business, always.
 *
 * ```html
 * <empty-tortilla-figure
 *   heading="Revenue by month"
 *   description="Monthly recurring revenue for 2026, in thousands of dollars."
 *   ratio="16 / 9"
 * >
 *   <svg viewBox="0 0 640 360"><!-- your renderer's output --></svg>
 * </empty-tortilla-figure>
 * ```
 *
 * ## Why the table
 * A chart's SVG is, to a screen reader, a pile of stray tick labels in DOM order — technically
 * readable and practically useless; a diagram or a map is worse. The accepted fix is to mark
 * the graphic as a single image with a real name, then offer the underlying values as a table.
 * Pass `tableData` and this component builds that table for you, visually hidden by default and
 * referenced from the graphic's own `aria-describedby`, so the numbers are one keystroke away
 * without changing the design. Set `tableVisible` to show it — a "view as table" toggle is a
 * common and welcome affordance, and the markup is already being produced either way.
 *
 * `tableData` is named for what it does. It populates the table and nothing else: this
 * component never reads it to draw anything, and a figure with no tabular form behind it
 * simply omits it.
 *
 * ## Slots
 * - _(default)_ — the content itself: your renderer's `<svg>`/`<canvas>`/`<img>`/markup
 * - `title` — the heading; falls back to the `heading` prop
 * - `description` — supporting text; falls back to the `description` prop
 * - `caption` — visible `<figcaption>` content; falls back to the `caption` prop
 * - `legend` — a legend or key, rendered after the content
 * - `empty` — replaces the built-in `empty-tortilla-empty-state` when `empty` is set
 * - `loading` — replaces the built-in `empty-tortilla-spinner` when `loading` is set
 *
 * ## Styling
 * - **Tailwind**: `outerClass`/`headerClass`/`titleClass`/`descriptionClass`/`contentClass`/
 *   `legendClass`/`captionClass`/`tableClass`
 * - **CSS**: target `[data-part="..."]`
 * - **State CSS**: `[data-empty-tortilla-component-name="figure"][data-state="loading"|"empty"|"loaded"]`
 *
 * Composes `empty-tortilla-aspect-ratio` (when `ratio` is set), `empty-tortilla-spinner` (when
 * `loading`) and `empty-tortilla-empty-state` (when `empty`), each one level deeper under its
 * own component name, so `[data-empty-tortilla-component-name="figure"]` reaches only the
 * figure's own root.
 *
 * The outer element (outer `<figure>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="figure"]` or the `empty-tortilla-figure` tag.
 * @part header - `<div>` wrapping title + description, only rendered when either has content
 * @part title - Title `<div>`, only rendered when it has content
 * @part description - Description `<div>`, only rendered when it has content
 * @part content - The content's own container. While the graphic shows (`data-state="loaded"`)
 *   it carries `role="img"` and the accessible name (`ariaLabel`, else the visible title through
 *   `aria-labelledby`); while loading or empty it carries neither, so the spinner or the empty
 *   state (and any control in the `empty` slot) is ordinary content, not part of an image
 * @part legend - `<div>` wrapping the `legend` slot, only rendered when that slot has content
 * @part caption - `<figcaption>`, only rendered when it has content
 * @part table - `<div>` wrapping the generated tabular alternative
 */
@Component({
  tag: 'empty-tortilla-figure',
  shadow: false,
})
export class EmptyTortillaFigure {
  @Element() host!: HTMLElement;

  private _generatedId!: string;

  constructor() {
    this._generatedId = uniqueId('empty-tortilla-figure');
  }

  componentWillLoad() {
    // A host aria-label names a role-less custom element: it moves to the graphic.
    const aria = adoptHostAria(this.host, { ariaLabel: this.ariaLabel ?? undefined });
    if (aria.ariaLabel) this.ariaLabel = aria.ariaLabel;
  }

  // --- Content ---

  /** Title text fallback when no `title` slot content is provided. */
  @Prop() heading?: string;

  /** Description text fallback when no `description` slot content is provided. */
  @Prop() description?: string;

  /** Visible `<figcaption>` text fallback when no `caption` slot content is provided. */
  @Prop() caption?: string;

  /**
   * Accessible name for the graphic itself. Defaults to `heading`. Set this when the visible
   * title is too terse to stand alone out of context ("Q3" → "Revenue by month, Q3 2026"). An
   * `aria-label` on the host is moved here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  // --- Layout ---

  /**
   * Aspect ratio for the content box, as a CSS `aspect-ratio` value (`"16 / 9"`, `"4 / 3"`, `1.5`).
   * When set, the content is wrapped in `empty-tortilla-aspect-ratio` so the figure keeps its
   * shape as the container resizes — the usual reason a responsive chart needs a fixed box
   * before its renderer can measure one. Leave unset to size the content with your own CSS.
   */
  @Prop() ratio?: string | number;

  // --- State ---

  /** Replaces the graphic with a spinner (or the `loading` slot). */
  @Prop({ reflect: true }) loading?: boolean;

  /** Replaces the graphic with an empty state (or the `empty` slot). */
  @Prop({ reflect: true }) empty?: boolean;

  /** Heading for the built-in empty state. Ignored when the `empty` slot is used. */
  @Prop() emptyHeading: string = 'No data';

  /** Description for the built-in empty state. Ignored when the `empty` slot is used. */
  @Prop() emptyDescription?: string;

  /** Label announced by the built-in spinner. Ignored when the `loading` slot is used. */
  @Prop() loadingLabel: string = 'Loading';

  // --- Tabular alternative ---

  /**
   * Rows behind the figure. When provided, a `<table>` of these values is rendered and wired
   * into the graphic's `aria-describedby` — visually hidden unless `tableVisible` is set. In
   * HTML, a JSON attribute: `table-data='[{"month":"Jan","revenue":42}]'`.
   */
  @Prop() tableData?: FigureTableRow[] | string;

  /**
   * Columns of the generated table. Omit to derive them from the keys of the first row, in
   * their own insertion order, using each key as its own header. In HTML, a JSON attribute:
   * `table-columns='[{"key":"month","label":"Month"}]'`.
   */
  @Prop() tableColumns?: FigureTableColumn[] | string;

  /** `tableData` as rows, whether it came as a property or a JSON attribute. */
  private get rows(): FigureTableRow[] {
    const rows = jsonProp<FigureTableRow[]>(this.tableData);
    return Array.isArray(rows) ? rows : [];
  }

  /** Shows the generated table instead of hiding it visually. */
  @Prop({ reflect: true }) tableVisible?: boolean;

  /** `<caption>` for the generated table. Defaults to `heading`, then a generic fallback. */
  @Prop() tableCaption?: string;

  // --- Semantics ---

  /**
   * `role` on the content box. `img` (the default) is what stops a screen reader crawling an
   * SVG's tick labels one by one and instead announces the figure once, by name. Override it
   * (`'group'`, `'presentation'`, `''` for none) when the graphic carries its own real
   * accessibility tree that should be reachable.
   */
  @Prop() contentRole: string = 'img';

  // --- Class props ---

  /** CSS class(es) on the outer `<figure>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the header `<div>`. */
  @Prop() headerClass?: string;

  /** CSS class(es) on the title `<div>`. */
  @Prop() titleClass?: string;

  /** CSS class(es) on the description `<div>`. */
  @Prop() descriptionClass?: string;

  /** CSS class(es) on the content `<div>`. */
  @Prop() contentClass?: string;

  /** CSS class(es) on the legend `<div>`. */
  @Prop() legendClass?: string;

  /** CSS class(es) on the `<figcaption>`. */
  @Prop() captionClass?: string;

  /** CSS class(es) on the table wrapper `<div>`. */
  @Prop() tableClass?: string;

  /**
   * How urgently a screen reader hears the loading label while the content loads: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() loadingLive: LiveMode = 'polite';

  /**
   * How urgently a screen reader hears the empty state when there is nothing to show: `'off'` (default) says nothing, `'polite'` waits for a pause, `'assertive'` interrupts.
   */
  @Prop() emptyLive: LiveMode = 'off';

  // --- Helpers ---

  private get hasTitle(): boolean {
    return !!this.heading || hasSlotContent(this.host, 'title');
  }

  private get hasDescription(): boolean {
    return !!this.description || hasSlotContent(this.host, 'description');
  }

  private get hasCaption(): boolean {
    return !!this.caption || hasSlotContent(this.host, 'caption');
  }

  private get columns(): FigureTableColumn[] {
    const columns = jsonProp<FigureTableColumn[]>(this.tableColumns);
    if (Array.isArray(columns) && columns.length) return columns;
    const first = this.rows[0];
    if (!first) return [];
    return Object.keys(first).map((key) => ({ key }));
  }

  private get hasDataTable(): boolean {
    return this.rows.length > 0 && this.columns.length > 0;
  }

  private getState(): string {
    if (this.loading) return 'loading';
    if (this.empty) return 'empty';
    return 'loaded';
  }

  /**
   * The graphic's `aria-describedby`: the description, then the data table. Both are optional,
   * and an empty string would be worse than no attribute at all (some screen readers announce
   * a dangling reference), so this collapses to `undefined` when there is nothing to point at.
   */
  private buildDescribedby(): string | undefined {
    const ids: string[] = [];
    if (this.hasDescription) ids.push(`${this._generatedId}-desc`);
    if (this.hasDataTable) ids.push(`${this._generatedId}-table`);
    return ids.join(' ') || undefined;
  }

  private renderDataTable() {
    const cols = this.columns;
    const rows = this.rows;
    const caption = this.tableCaption ?? this.heading ?? 'Data';

    return (
      <div
        data-part="table"
        id={`${this._generatedId}-table`}
        class={this.tableClass}
        // Inline, not a class: this is the difference between the numbers being available to
        // a screen reader and not, so it cannot depend on the consumer having shipped a
        // `.sr-only` rule. The clip-rect recipe (rather than display:none or visibility:hidden)
        // is the one that keeps the table in the accessibility tree while taking it out of the
        // visual flow. `tableVisible` opts out entirely for a "view as table" toggle.
        style={this.tableVisible ? undefined : SR_ONLY_STYLE}
      >
        <table>
          <caption>{caption}</caption>
          <thead>
            <tr>
              {cols.map((col) => (
                <th key={col.key} scope="col">
                  {col.label ?? col.key}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {cols.map((col, colIndex) => {
                  const value = row[col.key];
                  const text = value === null || value === undefined ? '' : String(value);
                  // The first cell of each row is its header — that is what lets a screen
                  // reader announce "March, revenue, 42" instead of a bare "42" when the user
                  // navigates the table by cell.
                  return colIndex === 0 ? (
                    <th key={col.key} scope="row">
                      {text}
                    </th>
                  ) : (
                    <td key={col.key}>{text}</td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  private renderContent() {
    if (this.loading) {
      return hasSlotContent(this.host, 'loading') ? (
        <slot name="loading" />
      ) : (
        <empty-tortilla-spinner
          live={this.loadingLive}
          loadingLabel={this.loadingLabel ?? 'Loading'}
        />
      );
    }
    if (this.empty) {
      return hasSlotContent(this.host, 'empty') ? (
        <slot name="empty" />
      ) : (
        <empty-tortilla-empty-state
          live={this.emptyLive}
          heading={this.emptyHeading ?? 'No data'}
          description={this.emptyDescription}
        />
      );
    }
    return <slot />;
  }

  render() {
    const id = this._generatedId;
    const state = this.getState();
    const ready = state === 'loaded';
    // `?? 'img'` is not belt-and-braces: a non-mutable @Prop()'s class-field default is
    // clobbered to undefined on newSpecPage()'s first pass, and without the inline
    // fallback the content box rendered as a bare <div> still carrying aria-label — which axe
    // correctly flags as aria-prohibited-attr, since a generic div cannot be named.
    // An explicit empty contentRole still means "no role", and survives the ?? untouched.
    // Only while the graphic shows: `img` makes its children presentational, so a spinner's
    // status or an empty state's "Import" button inside it would be swallowed (axe:
    // nested-interactive), and the name would describe a chart that is not there.
    const roleAttr = ready ? (this.contentRole ?? 'img') || undefined : undefined;
    // Named by `ariaLabel`, else by the visible title (the `heading` prop or the `title` slot),
    // so the name always matches what is on screen. With neither it stays unnamed: an image
    // labelled with nothing would be worse than none.
    const labelledBy = roleAttr && !this.ariaLabel && this.hasTitle ? `${id}-title` : undefined;

    const contentInner = this.renderContent();

    return (
      <figure
        data-empty-tortilla-component-name="figure"
        data-state={state}
        class={this.outerClass}
        // Deliberately reset: a <figure> carries UA margin, which is invisible until someone
        // drops this into a card and wonders where the extra 40px came from. Everything else
        // about the box is the consumer's.
        style={{ margin: '0' }}
      >
        {(this.hasTitle || this.hasDescription) && (
          <div data-part="header" class={this.headerClass}>
            {this.hasTitle && (
              <div data-part="title" id={`${id}-title`} class={this.titleClass}>
                <slot name="title">{this.heading}</slot>
              </div>
            )}
            {this.hasDescription && (
              <div data-part="description" id={`${id}-desc`} class={this.descriptionClass}>
                <slot name="description">{this.description}</slot>
              </div>
            )}
          </div>
        )}

        <div
          data-part="content"
          class={this.contentClass}
          data-state={state}
          role={roleAttr}
          // Paired with the role deliberately: aria-label on a roleless generic div is a
          // prohibited attribute, so opting out of the role opts out of the name with it.
          aria-label={roleAttr ? this.ariaLabel || undefined : undefined}
          aria-labelledby={labelledBy}
          aria-describedby={ready ? this.buildDescribedby() : undefined}
          // Never aria-busy: a screen reader holds back announcements inside a busy region,
          // which would silence the spinner (or the `loading` slot's own status) in it.
        >
          {/* The ratio wrapper is only introduced when asked for — an unconditional wrapper
              would force every consumer's own height/flex rules through an extra box. */}
          {this.ratio !== undefined && this.ratio !== null && this.ratio !== '' ? (
            <empty-tortilla-aspect-ratio ratio={this.ratio}>
              {contentInner}
            </empty-tortilla-aspect-ratio>
          ) : (
            contentInner
          )}
        </div>

        {/* While loading or empty the graphic is not shown, but it stays in a hidden holder:
            a light-DOM child whose slot is not rendered would sit under the host, outside the
            figure and visible (an <svg> ignores the `hidden` the slot polyfill sets). */}
        {!ready && (
          <div hidden style={{ display: 'none' }}>
            <slot />
          </div>
        )}

        {hasSlotContent(this.host, 'legend') && (
          <div data-part="legend" class={this.legendClass}>
            <slot name="legend" />
          </div>
        )}

        {this.hasDataTable && this.renderDataTable()}

        {this.hasCaption && (
          <figcaption data-part="caption" class={this.captionClass}>
            <slot name="caption">{this.caption}</slot>
          </figcaption>
        )}
      </figure>
    );
  }
}
