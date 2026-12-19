#!/usr/bin/env node
/**
 * Component scaffold generator.
 *
 * Usage:
 *   node scripts/generate.mjs <component-name> [--type primitive|interactive|form|composite]
 *   pnpm generate <component-name> [--type primitive|interactive|form|composite]
 *
 * Types:
 *   primitive   (default) — static display component with label + outerClass
 *   interactive — adds disabled state, click/focus/blur events (button-like)
 *   form        — form-associated field with value, validation, input/change events
 *   composite   — two-component scaffold: <name> parent + <name>-item child
 *
 * Examples:
 *   node scripts/generate.mjs alert
 *   node scripts/generate.mjs icon-button --type interactive
 *   node scripts/generate.mjs email-field --type form
 *   node scripts/generate.mjs tabs --type composite
 *
 * Creates:
 *   packages/core/src/components/<category>/<name>/
 *     <name>.tsx           — Stencil component stub
 *     <name>.spec.ts       — Vitest + axe unit test stub
 *     <name>.e2e.ts        — Playwright E2E test stub
 *     <name>.stories.ts    — Storybook story stub
 *     index.ts             — Re-export
 *
 *   composite also creates:
 *     <name>-item.tsx      — Child component stub
 *
 * Then adds the export to:
 *   packages/core/src/components/<category>/index.ts
 *
 * Type → folder/Storybook category mapping:
 *   primitive   → display     / Display/
 *   interactive → interactive / Interactive/
 *   form        → form        / Form/
 *   composite   → interactive / Interactive/
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join, resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const COMPONENTS_DIR = join(ROOT, 'packages/core/src/components');

/** Maps generate type → the target folder under COMPONENTS_DIR */
const TYPE_FOLDER = {
  primitive: 'display',
  interactive: 'interactive',
  form: 'form',
  composite: 'interactive',
};

/** Maps generate type → Storybook title prefix */
const TYPE_STORY_PREFIX = {
  primitive: 'Display',
  interactive: 'Interactive',
  form: 'Form',
  composite: 'Interactive',
};

const VALID_TYPES = ['primitive', 'interactive', 'form', 'composite'];

// ---------------------------------------------------------------------------
// CLI parsing
// ---------------------------------------------------------------------------

const args = process.argv.slice(2);
const name = args.find((a) => !a.startsWith('--'));
const typeFlag = args.indexOf('--type');
const type = typeFlag !== -1 ? args[typeFlag + 1] : 'primitive';

if (!name) {
  console.error(
    'Usage: node scripts/generate.mjs <component-name> [--type primitive|interactive|form|composite]',
  );
  console.error('Example: node scripts/generate.mjs alert --type interactive');
  process.exit(1);
}

if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) {
  console.error(`Invalid component name: "${name}". Use kebab-case (e.g. "my-component").`);
  process.exit(1);
}

if (!VALID_TYPES.includes(type)) {
  console.error(`Invalid type: "${type}". Must be one of: ${VALID_TYPES.join(', ')}.`);
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** "my-component" → "MyComponent" */
function toPascalCase(kebab) {
  return kebab
    .split('-')
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join('');
}

/** "my-component" → "My Component" */
function toTitle(kebab) {
  return kebab
    .split('-')
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join(' ');
}

/**
 * An event's prefix: "my-component" → "emptyTortillaMyComponent". Every event is this prefix
 * plus the action (`emptyTortillaMyComponentChange`), so no two components share an event name
 * (docs/architecture.md "Event names"; `pnpm audit:events` gates it).
 */
function toEventName(kebab) {
  const pascal = toPascalCase(kebab);
  return `emptyTortilla${pascal}`;
}

// ---------------------------------------------------------------------------
// Templates — primitive
// ---------------------------------------------------------------------------

function primitiveComponentTemplate(name) {
  const pascal = toPascalCase(name);
  return `import { Component, Element, Prop, h } from '@stencil/core';

/**
 * \`empty-tortilla-${name}\` — accessible headless ${toTitle(name).toLowerCase()}.
 *
 * ## Slots
 * - (default) — content; falls back to the \`label\` prop
 *
 * ## Styling
 * - **Tailwind**: use \`outerClass\` prop
 * - **CSS**: target \`[data-empty-tortilla-component-name="${name}"]\`
 *
 * The outer element carries no \`data-part\`; select it with
 * \`[data-empty-tortilla-component-name="${name}"]\` or the \`empty-tortilla-${name}\` tag.
 */
@Component({
  tag: 'empty-tortilla-${name}',
  shadow: false,
})
export class EmptyTortilla${pascal} {
  @Element() host!: HTMLElement;

  // --- Content ---

  /** Text content fallback when no slot content is provided. */
  @Prop() label?: string;

  // --- Class props ---

  /** CSS class(es) on the outer element. */
  @Prop() outerClass?: string;

  render() {
    return (
      <div data-empty-tortilla-component-name="${name}" class={this.outerClass}>
        <slot>{this.label}</slot>
      </div>
    );
  }
}
`;
}

function primitiveIndexTemplate(name) {
  const pascal = toPascalCase(name);
  return `export { EmptyTortilla${pascal} } from './${name}';

export interface ${pascal}Props {
  label?: string;
  outerClass?: string;
}
`;
}

// ---------------------------------------------------------------------------
// Templates — interactive
// ---------------------------------------------------------------------------

function interactiveComponentTemplate(name) {
  const pascal = toPascalCase(name);
  const clickEvent = toEventName(name) + 'Click';
  const focusEvent = toEventName(name) + 'Focus';
  const blurEvent = toEventName(name) + 'Blur';
  return `import { Component, Element, Event, EventEmitter, Prop, h } from '@stencil/core';

/**
 * \`empty-tortilla-${name}\` — accessible headless ${toTitle(name).toLowerCase()}.
 *
 * ## Slots
 * - (default) — content; falls back to the \`label\` prop
 *
 * ## Styling
 * - **Tailwind**: use \`outerClass\` prop
 * - **CSS**: target \`[data-empty-tortilla-component-name="${name}"]\`
 * - **State CSS**: \`[data-empty-tortilla-component-name="${name}"][data-state="disabled"]\`
 *
 * The outer element carries no \`data-part\`; select it with
 * \`[data-empty-tortilla-component-name="${name}"]\` or the \`empty-tortilla-${name}\` tag.
 */
@Component({
  tag: 'empty-tortilla-${name}',
  shadow: false,
})
export class EmptyTortilla${pascal} {
  @Element() host!: HTMLElement;

  // --- Content ---

  /** Text content fallback when no slot content is provided. */
  @Prop() label?: string;

  // --- State ---

  /** Disables interaction. Sets \`disabled\`, \`aria-disabled\`, and \`data-state="disabled"\`. */
  @Prop({ reflect: true }) disabled?: boolean;

  // --- ARIA ---

  /** Accessible label. Use when the component has no visible text (e.g. icon-only). */
  @Prop({ mutable: true }) ariaLabel?: string;

  // --- Class props ---

  /** CSS class(es) on the outer element. */
  @Prop() outerClass?: string;

  // --- Events ---

  /** Fires when the element is clicked (not fired when disabled). */
  @Event() ${clickEvent}!: EventEmitter<MouseEvent>;

  /** Fires when the element gains focus. */
  @Event() ${focusEvent}!: EventEmitter<FocusEvent>;

  /** Fires when the element loses focus. */
  @Event() ${blurEvent}!: EventEmitter<FocusEvent>;

  componentWillLoad() {
    const ariaLabel = this.ariaLabel ?? this.host.getAttribute('aria-label');
    this.host.removeAttribute('aria-label');
    if (ariaLabel) this.ariaLabel = ariaLabel;
  }

  private handleClick = (e: MouseEvent) => {
    if (this.disabled) return;
    this.${clickEvent}.emit(e);
  };

  private handleFocus = (e: FocusEvent) => {
    this.${focusEvent}.emit(e);
  };

  private handleBlur = (e: FocusEvent) => {
    this.${blurEvent}.emit(e);
  };

  render() {
    const state = this.disabled ? 'disabled' : 'enabled';

    return (
      <button
        data-empty-tortilla-component-name="${name}"
        data-state={state}
        class={this.outerClass}
        type="button"
        disabled={this.disabled}
        aria-label={this.ariaLabel}
        aria-disabled={this.disabled ? 'true' : undefined}
        onClick={this.handleClick}
        onFocus={this.handleFocus}
        onBlur={this.handleBlur}
      >
        <slot>{this.label}</slot>
      </button>
    );
  }
}
`;
}

function interactiveIndexTemplate(name) {
  const pascal = toPascalCase(name);
  return `export { EmptyTortilla${pascal} } from './${name}';

export interface ${pascal}Props {
  label?: string;
  disabled?: boolean;
  ariaLabel?: string;
  outerClass?: string;
}
`;
}

// ---------------------------------------------------------------------------
// Templates — form
// ---------------------------------------------------------------------------

function formComponentTemplate(name) {
  const pascal = toPascalCase(name);
  const inputEvent = toEventName(name) + 'Input';
  const changeEvent = toEventName(name) + 'Change';
  const focusEvent = toEventName(name) + 'Focus';
  const blurEvent = toEventName(name) + 'Blur';
  return `import { Component, Element, Event, EventEmitter, Prop, State, Watch, h } from '@stencil/core';
import { uniqueId } from '../../../utils/id';

/**
 * \`empty-tortilla-${name}\` — accessible headless ${toTitle(name).toLowerCase()} field.
 *
 * ## Slots
 * - \`label\`  — label text; falls back to the \`label\` prop
 * - \`helper\` — helper text below the field; falls back to the \`helperText\` prop
 * - \`error\`  — error message; only rendered when \`invalid\` is set; falls back to \`errorText\`
 *
 * ## Styling
 * - **Tailwind**: use \`*Class\` props
 * - **CSS**: target \`[data-part="..."]\` selectors
 * - **State CSS**: \`[data-part="input"][data-state="invalid"]\`, \`[data-state="disabled"]\`
 *
 * The outer element carries no \`data-part\`; select it with
 * \`[data-empty-tortilla-component-name="${name}"]\` or the \`empty-tortilla-${name}\` tag.
 * @part label         - The \`<label>\` element
 * @part input-wrapper - \`<div>\` wrapping the input
 * @part input         - The \`<input>\` element
 * @part helper        - Helper text \`<span>\`
 * @part error         - Error message \`<span>\`
 */
@Component({
  tag: 'empty-tortilla-${name}',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortilla${pascal} {
  @Element() host!: HTMLElement;

  private _generatedId: string;
  private internals?: ElementInternals;

  constructor() {
    this._generatedId = uniqueId('empty-tortilla-${name}');
  }

  // --- Content ---

  /** Label text fallback (use \`label\` slot for rich content). */
  @Prop() label?: string;

  /** Helper text shown below the field. */
  @Prop() helperText?: string;

  /** Error message shown when \`invalid\` is set. */
  @Prop() errorText?: string;

  /** Placeholder text. */
  @Prop() placeholder?: string;

  /** Controlled value. */
  @Prop({ mutable: true }) value?: string;

  // --- State ---

  /** Marks the field as invalid, showing the error slot/message. */
  @Prop({ reflect: true }) invalid?: boolean;

  /** Disables the field. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** Marks the field as required. */
  @Prop() required?: boolean;

  /** Makes the field read-only. */
  @Prop() readonly?: boolean;

  // --- Form ---

  /** \`name\` attribute for form submission. */
  @Prop() name?: string;

  // --- ARIA ---

  /** Overrides the auto-generated id used to link label and input. */
  @Prop() inputId?: string;

  /** Additional description element IDs (space-separated). */
  @Prop() ariaDescribedby?: string;

  // --- Class props ---

  /** CSS class(es) on the outer \`<div>\`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the \`<label>\`. */
  @Prop() labelClass?: string;

  /** CSS class(es) on the input wrapper \`<div>\`. */
  @Prop() inputWrapperClass?: string;

  /** CSS class(es) on the \`<input>\`. */
  @Prop() inputClass?: string;

  /** CSS class(es) on the helper \`<span>\`. */
  @Prop() helperClass?: string;

  /** CSS class(es) on the error \`<span>\`. */
  @Prop() errorClass?: string;

  // --- Events ---

  /** Fires on every input change with the current value. */
  @Event() ${inputEvent}!: EventEmitter<string>;

  /** Fires when the committed value changes (e.g. on Enter or blur). */
  @Event() ${changeEvent}!: EventEmitter<string>;

  /** Fires when the field gains focus. */
  @Event() ${focusEvent}!: EventEmitter<FocusEvent>;

  /** Fires when the field loses focus. */
  @Event() ${blurEvent}!: EventEmitter<FocusEvent>;

  @State() private focused = false;

  connectedCallback() {
    this.internals = (this.host as any).attachInternals?.();
    this.syncValidity();
  }

  @Watch('invalid')
  syncValidity() {
    if (!this.internals) return;
    if (this.invalid) {
      this.internals.setValidity({ customError: true }, this.errorText || 'This field is invalid');
    } else {
      this.internals.setValidity({});
    }
  }

  private resolvedId(): string {
    return this.inputId ?? this._generatedId;
  }

  private buildDescribedby(): string | undefined {
    const ids: string[] = [];
    if (this.helperText) ids.push(\`\${this.resolvedId()}-helper\`);
    if (this.invalid) ids.push(\`\${this.resolvedId()}-error\`);
    if (this.ariaDescribedby) ids.push(this.ariaDescribedby);
    return ids.join(' ') || undefined;
  }

  private getState(): string {
    if (this.disabled) return 'disabled';
    if (this.invalid) return 'invalid';
    if (this.focused) return 'focused';
    return 'default';
  }

  private handleInput = (e: InputEvent) => {
    const target = e.target as HTMLInputElement;
    this.value = target.value;
    this.${inputEvent}.emit(target.value);
  };

  private handleChange = (e: Event) => {
    const target = e.target as HTMLInputElement;
    this.${changeEvent}.emit(target.value);
  };

  private handleFocus = (e: FocusEvent) => {
    this.focused = true;
    this.${focusEvent}.emit(e);
  };

  private handleBlur = (e: FocusEvent) => {
    this.focused = false;
    this.${blurEvent}.emit(e);
  };

  render() {
    const id = this.resolvedId();
    const state = this.getState();
    const describedby = this.buildDescribedby();

    return (
      <div
        data-empty-tortilla-component-name="${name}"
        data-state={state}
        class={this.outerClass}
      >
        <label
          data-part="label"
          data-state={state}
          class={this.labelClass}
          htmlFor={id}
        >
          <slot name="label">{this.label}</slot>
        </label>

        <div data-part="input-wrapper" data-state={state} class={this.inputWrapperClass}>
          <input
            data-part="input"
            data-state={state}
            class={this.inputClass}
            id={id}
            name={this.name}
            value={this.value}
            placeholder={this.placeholder}
            disabled={this.disabled}
            required={this.required}
            readOnly={this.readonly}
            aria-invalid={this.invalid ? 'true' : undefined}
            aria-required={this.required ? 'true' : undefined}
            aria-describedby={describedby}
            onInput={this.handleInput}
            onChange={this.handleChange}
            onFocus={this.handleFocus}
            onBlur={this.handleBlur}
          />
        </div>

        <span
          data-part="helper"
          data-state={state}
          class={this.helperClass}
          id={\`\${id}-helper\`}
        >
          <slot name="helper">{this.helperText}</slot>
        </span>

        {this.invalid && (
          <span
            data-part="error"
            data-state="invalid"
            class={this.errorClass}
            id={\`\${id}-error\`}
            role="alert"
            aria-live="polite"
          >
            <slot name="error">{this.errorText}</slot>
          </span>
        )}
      </div>
    );
  }
}
`;
}

function formIndexTemplate(name) {
  const pascal = toPascalCase(name);
  return `export { EmptyTortilla${pascal} } from './${name}';

export interface ${pascal}Props {
  label?: string;
  helperText?: string;
  errorText?: string;
  placeholder?: string;
  value?: string;
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
  readonly?: boolean;
  name?: string;
  inputId?: string;
  ariaDescribedby?: string;
  outerClass?: string;
  labelClass?: string;
  inputWrapperClass?: string;
  inputClass?: string;
  helperClass?: string;
  errorClass?: string;
}
`;
}

// ---------------------------------------------------------------------------
// Templates — composite
// ---------------------------------------------------------------------------

function compositeParentTemplate(name) {
  const pascal = toPascalCase(name);
  const triggerEvent = toEventName(name + '-item') + 'Trigger';
  return `import { Component, Element, Listen, Prop, State, h } from '@stencil/core';

/**
 * \`empty-tortilla-${name}\` — accessible headless ${toTitle(name).toLowerCase()} container.
 *
 * Use with \`empty-tortilla-${name}-item\` children:
 * \`\`\`html
 * <empty-tortilla-${name}>
 *   <empty-tortilla-${name}-item value="item-1">
 *     <span slot="trigger">Section 1</span>
 *     <div slot="content">Content 1</div>
 *   </empty-tortilla-${name}-item>
 * </empty-tortilla-${name}>
 * \`\`\`
 *
 * The outer element carries no \`data-part\`; select it with
 * \`[data-empty-tortilla-component-name="${name}"]\` or the \`empty-tortilla-${name}\` tag.
 */
@Component({
  tag: 'empty-tortilla-${name}',
  shadow: false,
})
export class EmptyTortilla${pascal} {
  @Element() host!: HTMLElement;

  // --- Behavior ---

  /**
   * Allow multiple items to be open simultaneously.
   * Defaults to \`false\` (only one item open at a time).
   */
  @Prop() multiple: boolean = false;

  /** The \`value\` of the initially open item (single mode). */
  @Prop() defaultValue?: string;

  /** CSS class(es) on the outer \`<div>\`. */
  @Prop() outerClass?: string;

  @State() private openValues: Set<string> = new Set();

  componentWillLoad() {
    // Settled explicitly: a class-field initializer on @State is not applied on
    // newSpecPage()'s first pass, so \`openValues\` reads as undefined and every
    // \`.has()\` below throws.
    this.openValues = this.defaultValue ? new Set([this.defaultValue]) : (this.openValues ?? new Set());
  }

  componentDidLoad() {
    if (this.defaultValue) {
      this.notifyChildren();
    }
  }

  @Listen('${triggerEvent}')
  handleItemTrigger(event: CustomEvent<{ value: string }>) {
    const { value } = event.detail;

    if (this.multiple) {
      const next = new Set(this.openValues);
      if (next.has(value)) {
        next.delete(value);
      } else {
        next.add(value);
      }
      this.openValues = next;
    } else {
      this.openValues = this.openValues.has(value) ? new Set() : new Set([value]);
    }

    this.notifyChildren();
  }

  private notifyChildren() {
    const items = this.host.querySelectorAll('empty-tortilla-${name}-item');
    items.forEach((item: any) => {
      const val = item.getAttribute('value') || item.value;
      if (val) item.open = this.openValues.has(val);
    });
  }

  render() {
    return (
      <div data-empty-tortilla-component-name="${name}" class={this.outerClass}>
        <slot />
      </div>
    );
  }
}
`;
}

function compositeItemTemplate(name) {
  const itemPascal = toPascalCase(name + '-item');
  const triggerEvent = toEventName(name + '-item') + 'Trigger';
  return `import { Component, Element, Event, EventEmitter, Prop, Watch, h } from '@stencil/core';

/**
 * \`empty-tortilla-${name}-item\` — individual item within \`empty-tortilla-${name}\`.
 *
 * ## Slots
 * - \`trigger\` — the clickable header that toggles the item
 * - \`content\` — the collapsible content
 *
 * ## Styling
 * - **CSS**: target \`[data-empty-tortilla-component-name="${name}-item"]\`,
 *   \`[data-part="trigger"]\`, \`[data-part="content"]\`
 * - **State CSS**: \`[data-part="content"][data-state="open"]\`, \`[data-state="closed"]\`
 *
 * The outer element carries no \`data-part\`; select it with
 * \`[data-empty-tortilla-component-name="${name}-item"]\` or the
 * \`empty-tortilla-${name}-item\` tag.
 * @part trigger - The trigger \`<button>\`
 * @part content - The collapsible content \`<div>\`
 */
@Component({
  tag: 'empty-tortilla-${name}-item',
  shadow: false,
})
export class EmptyTortilla${itemPascal} {
  @Element() host!: HTMLElement;

  // --- Identity ---

  /** Unique value identifying this item within the parent. */
  @Prop() value!: string;

  // --- State ---

  /** Whether this item is currently open. Managed by the parent. */
  @Prop({ mutable: true }) open: boolean = false;

  /** Disables this item. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** Trigger text fallback (use \`trigger\` slot for rich content). */
  @Prop() triggerText?: string;

  // --- Class props ---

  /** CSS class(es) on the outer \`<div>\`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the trigger \`<button>\`. */
  @Prop() triggerClass?: string;

  /** CSS class(es) on the content \`<div>\`. */
  @Prop() contentClass?: string;

  // --- Events ---

  /** Fires when the trigger is activated. The parent \`empty-tortilla-${name}\` listens for this. */
  @Event() ${triggerEvent}!: EventEmitter<{ value: string }>;

  @Watch('open')
  onOpenChange(open: boolean) {
    this.host.setAttribute('data-state', open ? 'open' : 'closed');
  }

  componentWillLoad() {
    this.host.setAttribute('data-state', this.open ? 'open' : 'closed');
  }

  private handleTrigger = () => {
    if (this.disabled) return;
    this.${triggerEvent}.emit({ value: this.value });
  };

  render() {
    const state = this.open ? 'open' : 'closed';

    return (
      <div
        data-empty-tortilla-component-name="${name}-item"
        data-state={state}
        class={this.outerClass}
      >
        <button
          data-part="trigger"
          data-state={state}
          class={this.triggerClass}
          type="button"
          disabled={this.disabled}
          aria-expanded={this.open ? 'true' : 'false'}
          onClick={this.handleTrigger}
        >
          <slot name="trigger">{this.triggerText}</slot>
        </button>

        <div
          data-part="content"
          data-state={state}
          class={this.contentClass}
          hidden={!this.open}
          role="region"
        >
          <slot name="content" />
        </div>
      </div>
    );
  }
}
`;
}

function compositeIndexTemplate(name) {
  const pascal = toPascalCase(name);
  const itemPascal = toPascalCase(name + '-item');
  return `export { EmptyTortilla${pascal} } from './${name}';
export { EmptyTortilla${itemPascal} } from './${name}-item';

export interface ${pascal}Props {
  multiple?: boolean;
  defaultValue?: string;
  outerClass?: string;
}

export interface ${itemPascal}Props {
  value: string;
  open?: boolean;
  disabled?: boolean;
  triggerText?: string;
  outerClass?: string;
  triggerClass?: string;
  contentClass?: string;
}
`;
}

// ---------------------------------------------------------------------------
// Templates — shared (spec, e2e, stories)
// ---------------------------------------------------------------------------

function specTemplate(name, type) {
  const pascal = toPascalCase(name);
  const componentImports =
    type === 'composite'
      ? `import { EmptyTortilla${pascal} } from './${name}';\nimport { EmptyTortilla${toPascalCase(name + '-item')} } from './${name}-item';`
      : `import { EmptyTortilla${pascal} } from './${name}';`;

  const components =
    type === 'composite'
      ? `[EmptyTortilla${pascal}, EmptyTortilla${toPascalCase(name + '-item')}]`
      : `[EmptyTortilla${pascal}]`;

  const renderHtml =
    type === 'composite'
      ? `\`<empty-tortilla-${name}><empty-tortilla-${name}-item value="a" trigger-text="Item A"><div slot="content">Content A</div></empty-tortilla-${name}-item></empty-tortilla-${name}>\``
      : type === 'form'
        ? `\`<empty-tortilla-${name} label="Test"></empty-tortilla-${name}>\``
        : `\`<empty-tortilla-${name} label="Test"></empty-tortilla-${name}>\``;

  const extraTests =
    type === 'interactive'
      ? `
  describe('interaction', () => {
    it('does not fire click event when disabled', async () => {
      const page = await newSpecPage({
        components: ${components},
        html: \`<empty-tortilla-${name} label="Test" disabled></empty-tortilla-${name}>\`,
      });
      const handler = vi.fn();
      page.root!.addEventListener('${toEventName(name)}Click', handler);
      (page.root!.querySelector('[data-empty-tortilla-component-name="${name}"]') as HTMLElement)?.click();
      expect(handler).not.toHaveBeenCalled();
    });
  });`
      : type === 'form'
        ? `
  describe('form', () => {
    it('reflects invalid state', async () => {
      const page = await newSpecPage({
        components: ${components},
        html: \`<empty-tortilla-${name} label="Test" invalid error-text="Required"></empty-tortilla-${name}>\`,
      });
      expect(page.root!.querySelector('[data-part="error"]')).not.toBeNull();
    });
  });`
        : type === 'composite'
          ? `
  describe('composite', () => {
    it('toggles item open on trigger click', async () => {
      const page = await newSpecPage({
        components: ${components},
        html: \`<empty-tortilla-${name}><empty-tortilla-${name}-item value="a" trigger-text="A"><div slot="content">C</div></empty-tortilla-${name}-item></empty-tortilla-${name}>\`,
      });
      const trigger = page.root!.querySelector('[data-part="trigger"]') as HTMLElement;
      trigger.click();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="content"]')?.getAttribute('data-state')).toBe('open');
    });
  });`
          : '';

  const importLine = type === 'interactive' ? `\nimport { vi } from 'vitest';` : '';

  return `import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';${importLine}
${componentImports}

describe('empty-tortilla-${name}', () => {
  describe('rendering', () => {
    it('renders its outer element', async () => {
      const page = await newSpecPage({
        components: ${components},
        html: ${renderHtml},
      });
      expect(page.root!.querySelector('[data-empty-tortilla-component-name="${name}"]')).not.toBeNull();
    });
  });
${extraTests}
  describe('accessibility', () => {
    it('passes axe audit', async () => {
      const page = await newSpecPage({
        components: ${components},
        html: ${renderHtml},
      });
      const results = await axe(\`<main>\${page.root!.outerHTML}</main>\`);
      expect(results).toHaveNoViolations();
    });
  });
});
`;
}

function e2eTemplate(name, type) {
  const isComposite = type === 'composite';
  const setContentArg = isComposite
    ? `\`<empty-tortilla-${name}><empty-tortilla-${name}-item value="a" trigger-text="Item A"><div slot="content">Content A</div></empty-tortilla-${name}-item></empty-tortilla-${name}>\``
    : `\`<empty-tortilla-${name} label="Test"></empty-tortilla-${name}>\``;

  const extraTests = isComposite
    ? `
  test('toggles item on trigger click', async ({ page }) => {
    await setContent(page, ${setContentArg});
    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="content"]')).toHaveAttribute('data-state', 'open');
  });`
    : type === 'interactive'
      ? `
  test('fires click event', async ({ page }) => {
    await setContent(page, ${setContentArg});
    const events: unknown[] = [];
    await page.exposeFunction('recordClick', (e: unknown) => events.push(e));
    await page.evaluate(() => {
      document.querySelector('empty-tortilla-${name}')?.addEventListener('${toEventName(name)}Click', (e: any) => (window as any).recordClick(e.detail));
    });
    await page.locator('[data-empty-tortilla-component-name="${name}"]').click();
    expect(events).toHaveLength(1);
  });`
      : '';

  return `import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

test.describe('empty-tortilla-${name}', () => {
  test('renders its outer element', async ({ page }) => {
    await setContent(page, ${setContentArg});
    await expect(page.locator('[data-empty-tortilla-component-name="${name}"]')).toBeVisible();
  });
${extraTests}
  test('axe audit passes', async ({ page }) => {
    await setContent(page, ${setContentArg});
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual snapshot — default', async ({ page }) => {
    await setContent(page, ${setContentArg});
    await expect(page.locator('[data-empty-tortilla-component-name="${name}"]')).toHaveScreenshot();
  });
});
`;
}

function storiesTemplate(name, type) {
  const title = toTitle(name);
  const storyPrefix = TYPE_STORY_PREFIX[type];
  const isComposite = type === 'composite';

  const argTypes = isComposite
    ? `    multiple: { control: 'boolean' },
    defaultValue: { control: 'text' },`
    : type === 'form'
      ? `    label: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    placeholder: { control: 'text' },
    invalid: { control: 'boolean' },
    disabled: { control: 'boolean' },
    required: { control: 'boolean' },`
      : type === 'interactive'
        ? `    label: { control: 'text' },
    disabled: { control: 'boolean' },
    ariaLabel: { control: 'text' },`
        : `    label: { control: 'text' },
    outerClass: { control: 'text' },`;

  const defaultArgs = isComposite ? `{}` : `{ label: 'Example' }`;

  const renderFn = isComposite
    ? `  render: (args) => {
    const root = document.createElement('empty-tortilla-${name}');
    if (args.multiple) root.setAttribute('multiple', '');
    if (args.defaultValue) root.setAttribute('default-value', args.defaultValue);

    ['Item A', 'Item B', 'Item C'].forEach((label, i) => {
      const item = document.createElement('empty-tortilla-${name}-item');
      item.setAttribute('value', \`item-\${i + 1}\`);

      const trigger = document.createElement('span');
      trigger.slot = 'trigger';
      trigger.textContent = label;

      const content = document.createElement('div');
      content.slot = 'content';
      content.textContent = \`Content for \${label}\`;

      item.appendChild(trigger);
      item.appendChild(content);
      root.appendChild(item);
    });

    return root;
  },`
    : type === 'form'
      ? `  render: (args) => {
    const el = document.createElement('empty-tortilla-${name}');
    if (args.label) el.setAttribute('label', args.label);
    if (args.helperText) el.setAttribute('helper-text', args.helperText);
    if (args.errorText) el.setAttribute('error-text', args.errorText);
    if (args.placeholder) el.setAttribute('placeholder', args.placeholder);
    if (args.invalid) el.setAttribute('invalid', '');
    if (args.disabled) el.setAttribute('disabled', '');
    if (args.required) el.setAttribute('required', '');
    return el;
  },`
      : `  render: (args) => {
    const el = document.createElement('empty-tortilla-${name}');
    el.setAttribute('label', args.label ?? 'Example');
    if (args.disabled) el.setAttribute('disabled', '');
    return el;
  },`;

  const playFn = isComposite
    ? `  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Item A')).toBeInTheDocument();
  },`
    : type === 'form'
      ? `  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Example')).toBeInTheDocument();
  },`
      : `  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Example')).toBeInTheDocument();
  },`;

  const tailwindStory = isComposite
    ? ''
    : `
// ── Tailwind styled ────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  args: {
    label: 'Tailwind styled',
    outerClass: 'inline-flex items-center px-3 py-1 rounded bg-blue-100 text-blue-800 text-sm font-medium',
  },
  render: (args) => {
    const el = document.createElement('empty-tortilla-${name}');
    el.setAttribute('label', args.label ?? 'Tailwind styled');
    el.setAttribute('outer-class', args.outerClass ?? '');
    return el;
  },
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  decorators: [
    (story) => {
      const wrapper = document.createElement('div');
      const style = document.createElement('style');
      style.textContent = \`
        [data-empty-tortilla-component-name="${name}"] {
          display: inline-flex;
          align-items: center;
          padding: 0.25rem 0.75rem;
          border-radius: 9999px;
          background: #e0e7ff;
          color: #3730a3;
          font-size: 0.875rem;
          font-weight: 500;
        }
      \`;
      wrapper.appendChild(style);
      wrapper.appendChild(story() as Node);
      return wrapper;
    },
  ],
  args: { label: 'CSS styled' },
  render: (args) => {
    const el = document.createElement('empty-tortilla-${name}');
    el.setAttribute('label', args.label ?? 'CSS styled');
    return el;
  },
};`;

  const disabledStory =
    type === 'interactive'
      ? `
// ── Disabled ───────────────────────────────────────────────────────────────

export const Disabled: Story = {
  args: { label: 'Disabled', disabled: true },
  render: (args) => {
    const el = document.createElement('empty-tortilla-${name}');
    el.setAttribute('label', args.label ?? 'Disabled');
    el.setAttribute('disabled', '');
    return el;
  },
};`
      : '';

  const invalidStory =
    type === 'form'
      ? `
// ── Invalid ────────────────────────────────────────────────────────────────

export const Invalid: Story = {
  args: { label: 'Example', invalid: true, errorText: 'This field is required.' },
  render: (args) => {
    const el = document.createElement('empty-tortilla-${name}');
    el.setAttribute('label', args.label ?? 'Example');
    el.setAttribute('invalid', '');
    el.setAttribute('error-text', args.errorText ?? 'This field is required.');
    return el;
  },
};`
      : '';

  return `import type { Meta, StoryObj } from '@storybook/web-components';
import { expect, within } from 'storybook/test';

const meta: Meta = {
  title: '${storyPrefix}/${title}',
  component: 'empty-tortilla-${name}',
  tags: ['autodocs'],
  argTypes: {
${argTypes}
  },
};

export default meta;
type Story = StoryObj;

// ── Default ────────────────────────────────────────────────────────────────

export const Default: Story = {
  args: ${defaultArgs},
${renderFn}
${playFn}
};
${tailwindStory}${disabledStory}${invalidStory}
`;
}

// ---------------------------------------------------------------------------
// Build file list by type
// ---------------------------------------------------------------------------

function buildFiles(name, type) {
  const dir = join(COMPONENTS_DIR, TYPE_FOLDER[type], name);

  switch (type) {
    case 'primitive':
      return [
        [join(dir, `${name}.tsx`), primitiveComponentTemplate(name)],
        [join(dir, `index.ts`), primitiveIndexTemplate(name)],
        [join(dir, `${name}.spec.ts`), specTemplate(name, type)],
        [join(dir, `${name}.e2e.ts`), e2eTemplate(name, type)],
        [join(dir, `${name}.stories.ts`), storiesTemplate(name, type)],
      ];

    case 'interactive':
      return [
        [join(dir, `${name}.tsx`), interactiveComponentTemplate(name)],
        [join(dir, `index.ts`), interactiveIndexTemplate(name)],
        [join(dir, `${name}.spec.ts`), specTemplate(name, type)],
        [join(dir, `${name}.e2e.ts`), e2eTemplate(name, type)],
        [join(dir, `${name}.stories.ts`), storiesTemplate(name, type)],
      ];

    case 'form':
      return [
        [join(dir, `${name}.tsx`), formComponentTemplate(name)],
        [join(dir, `index.ts`), formIndexTemplate(name)],
        [join(dir, `${name}.spec.ts`), specTemplate(name, type)],
        [join(dir, `${name}.e2e.ts`), e2eTemplate(name, type)],
        [join(dir, `${name}.stories.ts`), storiesTemplate(name, type)],
      ];

    case 'composite':
      return [
        [join(dir, `${name}.tsx`), compositeParentTemplate(name)],
        [join(dir, `${name}-item.tsx`), compositeItemTemplate(name)],
        [join(dir, `index.ts`), compositeIndexTemplate(name)],
        [join(dir, `${name}.spec.ts`), specTemplate(name, type)],
        [join(dir, `${name}.e2e.ts`), e2eTemplate(name, type)],
        [join(dir, `${name}.stories.ts`), storiesTemplate(name, type)],
      ];

    default:
      throw new Error(`Unknown type: ${type}`);
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

const folder = TYPE_FOLDER[type];
const dir = join(COMPONENTS_DIR, folder, name);
const categoryIndex = join(COMPONENTS_DIR, folder, 'index.ts');

if (existsSync(dir)) {
  console.error(`Directory already exists: ${dir}`);
  process.exit(1);
}

mkdirSync(dir, { recursive: true });

const files = buildFiles(name, type);

for (const [path, content] of files) {
  writeFileSync(path, content, 'utf8');
  console.log(`  created  ${path.replace(ROOT + '/', '')}`);
}

// Add export to the category index.ts
const indexContent = readFileSync(categoryIndex, 'utf8');
const exportLine = `export * from './${name}';\n`;

if (indexContent.includes(exportLine)) {
  console.log(`  skipped  components/${folder}/index.ts (export already present)`);
} else {
  const lines = indexContent.split('\n');
  const exportLines = lines.filter((l) => l.startsWith("export * from './"));
  const insertBefore = exportLines.find((l) => l > exportLine);
  let newContent;
  if (insertBefore) {
    newContent = indexContent.replace(insertBefore, exportLine + insertBefore);
  } else {
    const lastExport = exportLines[exportLines.length - 1];
    newContent = indexContent.replace(lastExport, lastExport + '\n' + exportLine.trimEnd());
  }
  writeFileSync(categoryIndex, newContent, 'utf8');
  console.log(`  updated  packages/core/src/components/${folder}/index.ts`);
}

console.log(`\nScaffolded empty-tortilla-${name} (${type}) successfully.`);
console.log(`Next steps:`);
console.log(`  1. Edit packages/core/src/components/${folder}/${name}/${name}.tsx`);
console.log(`  2. Run: pnpm --filter @empty-tortilla/core build`);
console.log(`  3. Run: pnpm --filter @empty-tortilla/core test`);
