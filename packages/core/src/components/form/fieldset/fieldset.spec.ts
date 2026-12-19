import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaFieldset } from './fieldset';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaLabel } from '../label/label';

describe('empty-tortilla-fieldset', () => {
  describe('rendering', () => {
    it('renders its outer element as a native <fieldset> element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset label="Address"></empty-tortilla-fieldset>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="fieldset"]');
      expect(root).not.toBeNull();
      expect(root!.tagName).toBe('FIELDSET');
    });

    it('renders legend part as a native <legend> element with the label fallback', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset label="Address"></empty-tortilla-fieldset>`,
      });
      const legend = page.root!.querySelector('legend');
      expect(legend).not.toBeNull();
      expect(legend!.tagName).toBe('LEGEND');
      expect(legend!.textContent).toBe('Address');
    });

    it('defaults to data-state="default"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset label="Address"></empty-tortilla-fieldset>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="fieldset"]')!
          .getAttribute('data-state'),
      ).toBe('default');
    });

    it('reflects disabled to the native attribute and data-state', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset label="Address" disabled></empty-tortilla-fieldset>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="fieldset"]')!;
      expect(root.hasAttribute('disabled')).toBe(true);
      expect(root.getAttribute('data-state')).toBe('disabled');
    });

    it('explicitly sets the disabled attribute on descendant native form controls', async () => {
      // Chromium's native <fieldset disabled> cascade correctly blocks interaction and
      // matches :disabled in CSS, but a plain <input>'s own .disabled JS property never
      // flips to true unless it has its own disabled attribute — this component sets it
      // directly to close that gap. See the class doc comment for the full explanation.
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset label="Address" disabled>
          <label>Street<input type="text" name="street" /></label>
          <select name="country"><option>US</option></select>
        </empty-tortilla-fieldset>`,
      });
      const input = page.root!.querySelector('input[name="street"]')!;
      const select = page.root!.querySelector('select[name="country"]')!;
      expect(input.hasAttribute('disabled')).toBe(true);
      expect(select.hasAttribute('disabled')).toBe(true);
    });

    it('does not set disabled on controls when the fieldset is not disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset label="Address">
          <label>Street<input type="text" name="street" /></label>
        </empty-tortilla-fieldset>`,
      });
      expect(page.root!.querySelector('input[name="street"]')!.hasAttribute('disabled')).toBe(
        false,
      );
    });

    it('re-enabling the group only touches controls it disabled itself', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset label="Address" disabled>
          <label>Street<input type="text" name="street" /></label>
          <label>City<input type="text" name="city" disabled /></label>
        </empty-tortilla-fieldset>`,
      });
      const fieldset = page.root!;
      const streetInput = fieldset.querySelector('input[name="street"]')!;
      const cityInput = fieldset.querySelector('input[name="city"]')!;
      expect(streetInput.hasAttribute('disabled')).toBe(true);
      expect(cityInput.hasAttribute('disabled')).toBe(true);

      fieldset.disabled = false;
      await page.waitForChanges();

      // Re-enabled: this component set it.
      expect(streetInput.hasAttribute('disabled')).toBe(false);
      // Left alone: the consumer disabled it individually, before the group ever touched it.
      expect(cityInput.hasAttribute('disabled')).toBe(true);
    });

    it('applies outerClass and legendClass', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset label="Address" outer-class="my-fieldset" legend-class="my-legend"></empty-tortilla-fieldset>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="fieldset"]')!.className,
      ).toBe('my-fieldset');
      expect(page.root!.querySelector('legend')!.className).toBe('my-legend');
    });
  });

  describe('accessibility', () => {
    it('passes axe audit', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset label="Address"><label>Street<input type="text" /></label></empty-tortilla-fieldset>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset label="Address" disabled><label>Street<input type="text" /></label></empty-tortilla-fieldset>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
  describe('readonly', () => {
    const HTML = `<empty-tortilla-fieldset label="Order" readonly>
      <empty-tortilla-text-field label="Street"></empty-tortilla-text-field>
      <input type="text" class="plain" />
      <textarea class="area"></textarea>
      <select class="sel"><option value="a">A</option></select>
      <input type="checkbox" class="box" />
      <button class="btn">Go</button>
    </empty-tortilla-fieldset>`;

    it('marks the group read-only without disabling anything', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: HTML,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="fieldset"]')!;
      expect(root.hasAttribute('data-readonly')).toBe(true);
      // Read-only is not disabled: nothing in the group may carry that attribute.
      expect(page.root!.querySelectorAll('[disabled]')).toHaveLength(0);
      expect(root.getAttribute('data-state')).toBe('default');
    });

    it('sets the real readonly attribute where the platform enforces it', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: HTML,
      });
      expect(page.root!.querySelector('.plain')!.hasAttribute('readonly')).toBe(true);
      expect(page.root!.querySelector('.area')!.hasAttribute('readonly')).toBe(true);
      // …and on this library's own readonly-capable components, via their prop.
      expect(page.root!.querySelector('empty-tortilla-text-field')!.hasAttribute('readonly')).toBe(
        true,
      );
    });

    it('marks aria-readonly only where the role allows it', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: HTML,
      });
      expect(page.root!.querySelector('.sel')!.getAttribute('aria-readonly')).toBe('true');
      expect(page.root!.querySelector('.box')!.getAttribute('aria-readonly')).toBe('true');
      // A plain button has role="button", which does not take aria-readonly — marking
      // it would be an aria-allowed-attr violation.
      expect(page.root!.querySelector('.btn')!.hasAttribute('aria-readonly')).toBe(false);
    });

    it('releases only what it set when readonly is cleared', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset label="Order" readonly>
          <input type="text" class="plain" />
          <input type="text" class="own" readonly />
        </empty-tortilla-fieldset>`,
      });
      expect(page.root!.querySelector('.plain')!.hasAttribute('readonly')).toBe(true);

      (page.root as HTMLEmptyTortillaFieldsetElement).readonly = false;
      await page.waitForChanges();
      expect(page.root!.querySelector('.plain')!.hasAttribute('readonly')).toBe(false);
      // The one the consumer marked read-only itself is left alone — same rule as the
      // disabled path's WeakSet.
      expect(page.root!.querySelector('.own')!.hasAttribute('readonly')).toBe(true);
    });

    it('is independent of disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset label="Order" readonly disabled>
          <input type="text" class="plain" />
        </empty-tortilla-fieldset>`,
      });
      const input = page.root!.querySelector('.plain')!;
      expect(input.hasAttribute('readonly')).toBe(true);
      expect(input.hasAttribute('disabled')).toBe(true);
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="fieldset"]')!
          .getAttribute('data-state'),
      ).toBe('disabled');
    });
  });

  describe('legend slot and single-control grouping (formerly empty-tortilla-field as="fieldset")', () => {
    it('renders a <fieldset> root and the nested label as a legend', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset label="Shipping"><input type="text" /></empty-tortilla-fieldset>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="fieldset"]')!;
      expect(root.tagName).toBe('FIELDSET');
      const labelRoot = page.root!.querySelector(
        'empty-tortilla-label [data-empty-tortilla-component-name="label"]',
      )!;
      expect(labelRoot.tagName).toBe('LEGEND');
      expect(labelRoot.hasAttribute('for')).toBe(false);
    });

    it('forwards content through the legend slot', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset>
          <span slot="legend">Shipping address</span>
          <input type="text" />
        </empty-tortilla-fieldset>`,
      });
      const labelRoot = page.root!.querySelector(
        'empty-tortilla-label [data-empty-tortilla-component-name="label"]',
      )!;
      expect(labelRoot.tagName).toBe('LEGEND');
      expect(labelRoot.textContent).toContain('Shipping address');
    });

    it('passes axe audit — multiple labeled controls', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset label="Shipping">
          <label for="street">Street</label>
          <input id="street" type="text" />
        </empty-tortilla-fieldset>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  describe('helper / error / required / groupRole', () => {
    it('renders helper and error text and describes the group with them', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset label="Plan" helper-text="Hint" invalid error-text="Bad"><input type="text" /></empty-tortilla-fieldset>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="fieldset"]')!;
      const helper = page.root!.querySelector('[data-part="helper"]')!;
      const error = page.root!.querySelector('[data-part="error"]')!;
      expect(helper.textContent).toContain('Hint');
      expect(error.textContent).toContain('Bad');
      expect(error.getAttribute('role')).toBe('alert');
      expect(root.getAttribute('aria-describedby')).toBe(`${helper.id} ${error.id}`);
      expect(root.getAttribute('data-state')).toBe('invalid');
    });

    it('error is only rendered when invalid is set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset label="Plan" error-text="Bad"><input type="text" /></empty-tortilla-fieldset>`,
      });
      expect(page.root!.querySelector('[data-part="error"]')).toBeNull();
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="fieldset"]')!
          .hasAttribute('aria-describedby'),
      ).toBe(false);
    });

    it('required shows the legend indicator; aria-required only with a role that takes it', async () => {
      const plain = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset label="Plan" required><input type="text" /></empty-tortilla-fieldset>`,
      });
      expect(plain.root!.querySelector('[data-part="required-indicator"]')).not.toBeNull();
      expect(
        plain
          .root!.querySelector('[data-empty-tortilla-component-name="fieldset"]')!
          .hasAttribute('aria-required'),
      ).toBe(false);

      const radios = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset label="Plan" required group-role="radiogroup"><input type="radio" /></empty-tortilla-fieldset>`,
      });
      const root = radios.root!.querySelector('[data-empty-tortilla-component-name="fieldset"]')!;
      expect(root.getAttribute('role')).toBe('radiogroup');
      expect(root.getAttribute('aria-required')).toBe('true');
    });

    it('passes axe audit — helper, error, required and role', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset label="Plan" required invalid helper-text="Pick one" error-text="Required" group-role="radiogroup">
          <label><input type="radio" name="p" value="a" /> A</label>
          <label><input type="radio" name="p" value="b" /> B</label>
        </empty-tortilla-fieldset>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  describe('accessible name (the legend must name the <fieldset>)', () => {
    const fieldsetOf = (page: { root?: Element | null }) =>
      page.root!.querySelector('[data-empty-tortilla-component-name="fieldset"]')!;

    it('points aria-labelledby at the legend when the label prop is set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset label="Shipping address"></empty-tortilla-fieldset>`,
      });
      const legend = page.root!.querySelector('legend')!;
      expect(legend.id).toMatch(/-legend$/);
      expect(fieldsetOf(page).getAttribute('aria-labelledby')).toBe(legend.id);
    });

    it('points aria-labelledby at the legend for a slotted legend', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset><span slot="legend">Shipping address</span></empty-tortilla-fieldset>`,
      });
      const legend = page.root!.querySelector('legend')!;
      expect(fieldsetOf(page).getAttribute('aria-labelledby')).toBe(legend.id);
    });

    it('has no aria-labelledby with neither a label nor a legend slot', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-fieldset><input /></empty-tortilla-fieldset>`,
      });
      expect(fieldsetOf(page).hasAttribute('aria-labelledby')).toBe(false);
    });
  });

  describe('readonly reaches every component with a readonly prop', () => {
    // Components that declare `readonly` but are deliberately not given it by the group.
    const EXEMPT = new Set([
      // A nested group: the outer one already reaches its whole subtree.
      'empty-tortilla-fieldset',
      // Renders aria-readonly on a plain button (not allowed for the role); the group's
      // click / Enter / Space guard already keeps a toggle from changing.
      'empty-tortilla-toggle',
    ]);

    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
        d.isDirectory()
          ? walk(join(dir, d.name))
          : d.name.endsWith('.tsx')
            ? [join(dir, d.name)]
            : [],
      );

    it('READONLY_AWARE lists every tag whose source declares a readonly @Prop', () => {
      const root = join(process.cwd(), 'src/components');
      const declaring = walk(root)
        .map((file) => readFileSync(file, 'utf8'))
        .filter((src) => /@Prop\([^)]*\)\s*readonly[?!]?\s*:/.test(src))
        .map((src) => /tag:\s*'([a-z-]+)'/.exec(src)?.[1])
        .filter((tag): tag is string => !!tag && !EXEMPT.has(tag));
      expect(declaring.length).toBeGreaterThan(20);
      const aware = String(
        (EmptyTortillaFieldset as unknown as { READONLY_AWARE: string }).READONLY_AWARE,
      )
        .split(',')
        .map((t) => t.trim());
      const missing = declaring.filter((tag) => !aware.includes(tag));
      expect(missing).toEqual([]);
    });
  });

  describe('required text', () => {
    it('a required plain group says "required" in its legend', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel],
        html: `<empty-tortilla-fieldset label="Toppings" required></empty-tortilla-fieldset>`,
      });
      expect(page.root!.querySelector('[data-part="required-text"]')?.textContent).toBe(
        ' required',
      );
    });

    it('a required radiogroup uses aria-required, not the words', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel],
        html: `<empty-tortilla-fieldset label="Size" required group-role="radiogroup"></empty-tortilla-fieldset>`,
      });
      expect(page.root!.querySelector('[data-part="required-text"]')).toBeNull();
      expect(page.root!.querySelector('fieldset')!.getAttribute('aria-required')).toBe('true');
    });

    it('requiredText translates the words', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel],
        html: `<empty-tortilla-fieldset label="Garnitures" required required-text="obligatoire"></empty-tortilla-fieldset>`,
      });
      expect(page.root!.querySelector('[data-part="required-text"]')?.textContent).toBe(
        ' obligatoire',
      );
    });
  });

  describe('read-only buttons', () => {
    it('marks a plain button aria-disabled while read-only and leaves summary and exempt ones', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaFieldset, EmptyTortillaLabel],
        html: `<empty-tortilla-fieldset label="Order" readonly>
                 <button id="go" type="button">Go</button>
                 <details><summary id="s">More</summary></details>
                 <div data-readonly-exempt><button id="help" type="button">Help</button></div>
               </empty-tortilla-fieldset>`,
      });
      const go = page.body.querySelector('#go')!;
      const help = page.body.querySelector('#help')!;
      expect(go.getAttribute('aria-disabled')).toBe('true');
      expect(help.hasAttribute('aria-disabled')).toBe(false);
      let helped = 0;
      help.addEventListener('click', () => helped++);
      help.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      expect(helped).toBe(1);
      (page.root as HTMLElement & { readonly: boolean }).readonly = false;
      await page.waitForChanges();
      expect(go.hasAttribute('aria-disabled')).toBe(false);
    });
  });
});
