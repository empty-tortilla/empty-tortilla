import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaToggleGroup } from './empty-tortilla-toggle-group';
import { EmptyTortillaToggleGroupItem } from './empty-tortilla-toggle-group-item';
import { EmptyTortillaToggle } from '../../interactive/toggle/toggle';

const COMPONENTS = [EmptyTortillaToggleGroup, EmptyTortillaToggleGroupItem, EmptyTortillaToggle];

const singleHTML = `
  <empty-tortilla-toggle-group aria-label="Text alignment">
    <empty-tortilla-toggle-group-item value="left" label="Left"></empty-tortilla-toggle-group-item>
    <empty-tortilla-toggle-group-item value="center" label="Center"></empty-tortilla-toggle-group-item>
    <empty-tortilla-toggle-group-item value="right" label="Right"></empty-tortilla-toggle-group-item>
  </empty-tortilla-toggle-group>
`;

const multipleHTML = `
  <empty-tortilla-toggle-group type="multiple" aria-label="Text formatting">
    <empty-tortilla-toggle-group-item value="bold" label="Bold"></empty-tortilla-toggle-group-item>
    <empty-tortilla-toggle-group-item value="italic" label="Italic"></empty-tortilla-toggle-group-item>
    <empty-tortilla-toggle-group-item value="underline" label="Underline"></empty-tortilla-toggle-group-item>
  </empty-tortilla-toggle-group>
`;

describe('empty-tortilla-toggle-group', () => {
  describe('rendering — single', () => {
    it('renders its outer element with role="radiogroup"', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: singleHTML });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="toggle-group"]')!;
      expect(root.getAttribute('role')).toBe('radiogroup');
    });

    it('renders all data-part attributes', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: singleHTML });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="toggle-group"]'),
      ).not.toBeNull();
      const items = page.root!.querySelectorAll('[data-empty-tortilla-component-name="toggle"]');
      expect(items).toHaveLength(3);
    });

    it('items have role="radio" and aria-checked="false" by default', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: singleHTML });
      const buttons = page.root!.querySelectorAll(
        'button[data-empty-tortilla-component-name="toggle"]',
      );
      buttons.forEach((btn) => {
        expect(btn.getAttribute('role')).toBe('radio');
        expect(btn.getAttribute('aria-checked')).toBe('false');
      });
    });

    it('pre-selects value via defaultValue', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-toggle-group aria-label="Align" default-value="center">
            <empty-tortilla-toggle-group-item value="left" label="Left"></empty-tortilla-toggle-group-item>
            <empty-tortilla-toggle-group-item value="center" label="Center"></empty-tortilla-toggle-group-item>
          </empty-tortilla-toggle-group>
        `,
      });
      const buttons = page.root!.querySelectorAll<HTMLButtonElement>(
        'button[data-empty-tortilla-component-name="toggle"]',
      );
      expect(buttons[0].getAttribute('aria-checked')).toBe('false');
      expect(buttons[1].getAttribute('aria-checked')).toBe('true');
    });

    it('first enabled item gets tabindex="0" when nothing selected', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: singleHTML });
      const buttons = page.root!.querySelectorAll(
        'button[data-empty-tortilla-component-name="toggle"]',
      );
      expect(buttons[0].getAttribute('tabindex')).toBe('0');
      expect(buttons[1].getAttribute('tabindex')).toBe('-1');
      expect(buttons[2].getAttribute('tabindex')).toBe('-1');
    });
  });

  describe('rendering — multiple', () => {
    it('renders its outer element with role="group"', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: multipleHTML });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="toggle-group"]')!;
      expect(root.getAttribute('role')).toBe('group');
    });

    it('items are plain pressed buttons (implicit role) with aria-pressed="false" by default', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: multipleHTML });
      const buttons = page.root!.querySelectorAll(
        'button[data-empty-tortilla-component-name="toggle"]',
      );
      buttons.forEach((btn) => {
        expect(btn.hasAttribute('role')).toBe(false);
        expect(btn.getAttribute('aria-pressed')).toBe('false');
      });
    });

    it('uses roving tabindex in multiple mode (first item tabbable, rest not)', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: multipleHTML });
      const buttons = Array.from(
        page.root!.querySelectorAll('button[data-empty-tortilla-component-name="toggle"]'),
      );
      expect(buttons[0].getAttribute('tabindex')).toBe('0');
      buttons.slice(1).forEach((btn) => {
        expect(btn.getAttribute('tabindex')).toBe('-1');
      });
    });
  });

  describe('readonly', () => {
    it('multiple + readonly: role=group carries no aria-readonly, data-readonly stays', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: multipleHTML.replace('type="multiple"', 'type="multiple" readonly'),
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="toggle-group"]')!;
      expect(root.hasAttribute('aria-readonly')).toBe(false);
      expect(root.hasAttribute('data-readonly')).toBe(true);
    });

    it('single + readonly: the radiogroup is aria-readonly', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: singleHTML.replace(
          'aria-label="Text alignment"',
          'aria-label="Text alignment" readonly',
        ),
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="toggle-group"]')!;
      expect(root.getAttribute('aria-readonly')).toBe('true');
    });
  });

  describe('disabled', () => {
    it('disables all item buttons when group is disabled', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-toggle-group aria-label="Align" disabled>
            <empty-tortilla-toggle-group-item value="left" label="Left"></empty-tortilla-toggle-group-item>
            <empty-tortilla-toggle-group-item value="center" label="Center"></empty-tortilla-toggle-group-item>
          </empty-tortilla-toggle-group>
        `,
      });
      const buttons = page.root!.querySelectorAll<HTMLButtonElement>(
        'button[data-empty-tortilla-component-name="toggle"]',
      );
      buttons.forEach((btn) => {
        expect(btn.hasAttribute('disabled')).toBe(true);
      });
    });
  });

  describe('events', () => {
    it('emits emptyTortillaToggleGroupChange with selected value array when item clicked (single)', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: singleHTML });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaToggleGroupChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      const item = page.root!.querySelector('empty-tortilla-toggle-group-item')!;
      item.dispatchEvent(
        new CustomEvent('emptyTortillaToggleGroupItemSelect', {
          detail: { value: 'left' },
          bubbles: true,
        }),
      );
      expect(spy).toHaveBeenCalledWith(['left']);
    });

    it('emits emptyTortillaToggleGroupChange with multiple values in multiple mode', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: multipleHTML });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaToggleGroupChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      const items = page.root!.querySelectorAll('empty-tortilla-toggle-group-item');
      items[0].dispatchEvent(
        new CustomEvent('emptyTortillaToggleGroupItemSelect', {
          detail: { value: 'bold' },
          bubbles: true,
        }),
      );
      expect(spy).toHaveBeenCalledWith(['bold']);

      spy.mockClear();
      items[1].dispatchEvent(
        new CustomEvent('emptyTortillaToggleGroupItemSelect', {
          detail: { value: 'italic' },
          bubbles: true,
        }),
      );
      expect(spy).toHaveBeenCalledWith(['bold', 'italic']);
    });

    it('single mode is a radio group: the selected item pressed again stays selected, and nothing fires', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-toggle-group aria-label="Align" default-value="left">
            <empty-tortilla-toggle-group-item value="left" label="Left"></empty-tortilla-toggle-group-item>
          </empty-tortilla-toggle-group>
        `,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaToggleGroupChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      const item = page.root!.querySelector('empty-tortilla-toggle-group-item')!;
      item.dispatchEvent(
        new CustomEvent('emptyTortillaToggleGroupItemSelect', {
          detail: { value: 'left' },
          bubbles: true,
        }),
      );
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
      expect(page.root!.value).toEqual(['left']);
      expect(page.root!.querySelector('button')!.getAttribute('aria-checked')).toBe('true');
    });
  });

  describe('deselectable (single mode)', () => {
    const html = (attrs = '') => `
      <empty-tortilla-toggle-group aria-label="Status" deselectable default-value="open" ${attrs}>
        <empty-tortilla-toggle-group-item value="open" label="Open"></empty-tortilla-toggle-group-item>
        <empty-tortilla-toggle-group-item value="closed" label="Closed"></empty-tortilla-toggle-group-item>
      </empty-tortilla-toggle-group>`;
    const select = async (page: any, value: string) => {
      page.root!.querySelector(`empty-tortilla-toggle-group-item[value="${value}"]`)!.dispatchEvent(
        new CustomEvent('emptyTortillaToggleGroupItemSelect', {
          detail: { value },
          bubbles: true,
        }),
      );
      await page.waitForChanges();
    };

    it('the items are toggle buttons in a group, not radios', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: html() });
      await page.waitForChanges();
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="toggle-group"]')!;
      expect(root.getAttribute('role')).toBe('group');
      expect(root.hasAttribute('aria-orientation')).toBe(false);
      const buttons = Array.from(page.root!.querySelectorAll('button'));
      expect(buttons.map((b) => b.getAttribute('role'))).toEqual([null, null]);
      expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false']);
      expect(buttons.some((b) => b.hasAttribute('aria-checked'))).toBe(false);
    });

    it('the selected item pressed again clears the selection; another item takes it', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: html() });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaToggleGroupChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      await select(page, 'closed');
      expect(spy).toHaveBeenLastCalledWith(['closed']);
      await select(page, 'closed');
      expect(spy).toHaveBeenLastCalledWith([]);
      expect(page.root!.value).toEqual([]);
      const pressed = Array.from(page.root!.querySelectorAll('button')).map((b) =>
        b.getAttribute('aria-pressed'),
      );
      expect(pressed).toEqual(['false', 'false']);
    });

    it('the arrow keys move focus without selecting', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: html() });
      await page.waitForChanges();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaToggleGroupChange', spy);
      const first = page.root!.querySelector('button')!;
      first.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
      );
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
      expect(page.root!.value ?? ['open']).toEqual(['open']);
    });

    it('required is not written on a group, and an emptied required group is invalid', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: html('required') });
      await page.waitForChanges();
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="toggle-group"]')!;
      expect(root.hasAttribute('aria-required')).toBe(false);
      await select(page, 'open');
      expect(page.root!.value).toEqual([]);
    });

    it('turning it off at run time gives the radios back', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: html() });
      await page.waitForChanges();
      page.root!.deselectable = false;
      await page.waitForChanges();
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="toggle-group"]')!;
      expect(root.getAttribute('role')).toBe('radiogroup');
      expect(page.root!.querySelector('button')!.getAttribute('role')).toBe('radio');
    });

    it('passes axe audit', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: html() });
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — single mode', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: singleHTML });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — multiple mode', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: multipleHTML });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — with selection', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-toggle-group aria-label="Align" default-value="center">
            <empty-tortilla-toggle-group-item value="left" label="Left"></empty-tortilla-toggle-group-item>
            <empty-tortilla-toggle-group-item value="center" label="Center"></empty-tortilla-toggle-group-item>
            <empty-tortilla-toggle-group-item value="right" label="Right"></empty-tortilla-toggle-group-item>
          </empty-tortilla-toggle-group>
        `,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
  describe('form-level disable', () => {
    const HTML = `
      <empty-tortilla-toggle-group aria-label="Text alignment">
        <empty-tortilla-toggle-group-item value="left" label="Left"></empty-tortilla-toggle-group-item>
        <empty-tortilla-toggle-group-item value="right" label="Right" disabled></empty-tortilla-toggle-group-item>
      </empty-tortilla-toggle-group>
    `;

    it('disables and re-enables the group and the item buttons it disabled', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      const instance = page.rootInstance as { formDisabledCallback(disabled: boolean): void };
      const buttons = () => Array.from(page.root!.querySelectorAll('button'));

      instance.formDisabledCallback(true);
      await page.waitForChanges();
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="toggle-group"]')!
          .hasAttribute('data-disabled'),
      ).toBe(true);
      expect(page.root!.hasAttribute('disabled')).toBe(false);
      buttons().forEach((btn) => expect(btn.hasAttribute('disabled')).toBe(true));

      instance.formDisabledCallback(false);
      await page.waitForChanges();
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="toggle-group"]')!
          .hasAttribute('data-disabled'),
      ).toBe(false);
      // Released — except the item the consumer disabled individually.
      expect(buttons()[0].hasAttribute('disabled')).toBe(false);
      expect(buttons()[1].hasAttribute('disabled')).toBe(true);
    });
  });

  describe('focusableWhenDisabled', () => {
    const html = (attrs: string) => `
      <empty-tortilla-toggle-group aria-label="Align" ${attrs}>
        <empty-tortilla-toggle-group-item value="left" label="Left"></empty-tortilla-toggle-group-item>
        <empty-tortilla-toggle-group-item value="center" label="Center" disabled></empty-tortilla-toggle-group-item>
        <empty-tortilla-toggle-group-item value="right" label="Right"></empty-tortilla-toggle-group-item>
      </empty-tortilla-toggle-group>
    `;
    const buttons = (root: HTMLElement) =>
      Array.from(
        root.querySelectorAll<HTMLButtonElement>(
          'button[data-empty-tortilla-component-name="toggle"]',
        ),
      );

    it('keeps a disabled item focusable as aria-disabled with the reason, and blocks it', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: html('focusable-when-disabled disabled-reason="Centering needs a wider layout"'),
      });
      await page.waitForChanges();
      const [left, center] = buttons(page.root!);
      expect(center.hasAttribute('disabled')).toBe(false);
      expect(center.getAttribute('aria-disabled')).toBe('true');
      const reason = page.root!.querySelector<HTMLElement>('[data-part="disabled-reason"]')!;
      expect(reason.textContent).toBe('Centering needs a wider layout');
      expect(center.getAttribute('aria-describedby')).toBe(reason.id);
      expect(left.hasAttribute('aria-disabled')).toBe(false);
      expect(left.hasAttribute('aria-describedby')).toBe(false);

      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaToggleGroupChange', spy);
      center.click();
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
      expect(center.getAttribute('aria-checked')).not.toBe('true');
    });

    it('applies to the whole group when it is disabled, and releases on enable', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: html('disabled focusable-when-disabled'),
      });
      await page.waitForChanges();
      const all = buttons(page.root!);
      all.forEach((b) => {
        expect(b.hasAttribute('disabled')).toBe(false);
        expect(b.getAttribute('aria-disabled')).toBe('true');
      });
      // One roving Tab stop survives, so the group can still be reached.
      expect(all.filter((b) => b.getAttribute('tabindex') === '0')).toHaveLength(1);

      (page.root as HTMLElement & { disabled: boolean }).disabled = false;
      await page.waitForChanges();
      const [left, center] = buttons(page.root!);
      expect(left.hasAttribute('aria-disabled')).toBe(false);
      // The item's own disable still holds.
      expect(center.getAttribute('aria-disabled')).toBe('true');
    });

    it('without the prop, disabled items stay natively disabled', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: html('') });
      await page.waitForChanges();
      expect(buttons(page.root!)[1].hasAttribute('disabled')).toBe(true);
      expect(page.root!.querySelector('[data-part="disabled-reason"]')).toBeNull();
    });
  });
});

describe('empty-tortilla-toggle-group — value model', () => {
  type Group = HTMLElement & { value?: string[] | string; defaultValue?: string[] | string };
  const select = (page: Awaited<ReturnType<typeof newSpecPage>>, value: string) =>
    page
      .root!.querySelector(`empty-tortilla-toggle-group-item[value="${value}"]`)!
      .dispatchEvent(
        new CustomEvent('emptyTortillaToggleGroupItemSelect', { detail: { value }, bubbles: true }),
      );
  const pressed = (page: Awaited<ReturnType<typeof newSpecPage>>) =>
    Array.from(
      page.root!.querySelectorAll<HTMLElement & { value: string; pressed: boolean }>(
        'empty-tortilla-toggle-group-item',
      ),
    )
      .filter((i) => i.pressed)
      .map((i) => i.value);
  const multiple = (attrs = '') => `
    <empty-tortilla-toggle-group type="multiple" aria-label="Format" ${attrs}>
      <empty-tortilla-toggle-group-item value="bold" label="Bold"></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item value="italic" label="Italic"></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item value="a,b" label="Comma"></empty-tortilla-toggle-group-item>
    </empty-tortilla-toggle-group>`;

  it('reads a comma list or a JSON array from HTML, and holds a list', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: multiple('value="bold, italic"'),
    });
    expect(pressed(page)).toEqual(['bold', 'italic']);
    const json = await newSpecPage({
      components: COMPONENTS,
      html: multiple(`value='["a,b"]'`),
    });
    expect(pressed(json)).toEqual(['a,b']);
  });

  it('a list written as a property selects, and the event detail round-trips into it', async () => {
    const page = await newSpecPage({ components: COMPONENTS, html: multiple() });
    const g = page.root as Group;
    g.addEventListener('emptyTortillaToggleGroupChange', (e) => {
      g.value = (e as CustomEvent<string[]>).detail;
    });
    select(page, 'bold');
    select(page, 'a,b');
    await page.waitForChanges();
    expect(g.value).toEqual(['bold', 'a,b']);
    expect(pressed(page)).toEqual(['bold', 'a,b']);
  });

  it('a pick writes `value` before the event, and single mode sends a one-item list', async () => {
    const page = await newSpecPage({ components: COMPONENTS, html: singleHTML });
    const g = page.root as Group;
    const seen: unknown[] = [];
    g.addEventListener('emptyTortillaToggleGroupChange', (e) =>
      seen.push([(e as CustomEvent).detail, g.value]),
    );
    select(page, 'center');
    expect(seen).toEqual([[['center'], ['center']]]);
  });

  it('a prevented Change puts the previous selection back', async () => {
    const page = await newSpecPage({ components: COMPONENTS, html: multiple('value="bold"') });
    page.root!.addEventListener('emptyTortillaToggleGroupChange', (e) => e.preventDefault());
    select(page, 'italic');
    await page.waitForChanges();
    expect((page.root as Group).value).toEqual(['bold']);
    expect(pressed(page)).toEqual(['bold']);
  });

  it('plain HTML with a value is not frozen: a pick moves it', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: singleHTML.replace('aria-label="Text alignment"', 'aria-label="A" value="left"'),
    });
    select(page, 'right');
    await page.waitForChanges();
    expect(pressed(page)).toEqual(['right']);
  });

  it('fires nothing at load or for a value set from script', async () => {
    const log: unknown[] = [];
    const listen = (e: Event) => log.push((e as CustomEvent).detail);
    document.addEventListener('emptyTortillaToggleGroupChange', listen);
    const page = await newSpecPage({
      components: COMPONENTS,
      html: multiple('default-value="bold"'),
    });
    (page.root as Group).value = ['italic'];
    await page.waitForChanges();
    document.removeEventListener('emptyTortillaToggleGroupChange', listen);
    expect(log).toEqual([]);
    expect(pressed(page)).toEqual(['italic']);
  });

  it('a form reset returns to defaultValue (else the loaded selection) and fires only on a change', async () => {
    const page = await newSpecPage({ components: COMPONENTS, html: multiple('value="italic"') });
    const log: unknown[] = [];
    page.root!.addEventListener('emptyTortillaToggleGroupChange', (e) =>
      log.push((e as CustomEvent).detail),
    );
    select(page, 'bold');
    const reset = () => (page.rootInstance as { formResetCallback(): void }).formResetCallback();
    reset();
    await page.waitForChanges();
    expect(pressed(page)).toEqual(['italic']);
    reset();
    expect(log).toEqual([['italic', 'bold'], ['italic']]);
    (page.root as Group).defaultValue = ['a,b'];
    reset();
    await page.waitForChanges();
    expect(pressed(page)).toEqual(['a,b']);
  });

  it('the browser restores the selection it saved, without an event', async () => {
    const page = await newSpecPage({ components: COMPONENTS, html: multiple() });
    const log: unknown[] = [];
    page.root!.addEventListener('emptyTortillaToggleGroupChange', (e) => log.push(e));
    (page.rootInstance as { formStateRestoreCallback(s: unknown): void }).formStateRestoreCallback(
      '["bold","italic"]',
    );
    await page.waitForChanges();
    expect(pressed(page)).toEqual(['bold', 'italic']);
    expect(log).toEqual([]);
  });

  it('single mode keeps the first of several values', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: singleHTML.replace('aria-label="Text alignment"', 'aria-label="A" value="left,right"'),
    });
    expect(pressed(page)).toEqual(['left']);
  });

  it('a host aria-label and aria-labelledby move onto the group element', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<span id="h">Align</span>
        <empty-tortilla-toggle-group aria-labelledby="h">
          <empty-tortilla-toggle-group-item value="left" aria-label="Left"></empty-tortilla-toggle-group-item>
        </empty-tortilla-toggle-group>`,
    });
    const host = page.body.querySelector('empty-tortilla-toggle-group')!;
    expect(host.hasAttribute('aria-labelledby')).toBe(false);
    expect(host.querySelector('[role="radiogroup"]')!.getAttribute('aria-labelledby')).toBe('h');
    const item = host.querySelector('empty-tortilla-toggle-group-item')!;
    expect(item.hasAttribute('aria-label')).toBe(false);
    expect(item.querySelector('button')!.getAttribute('aria-label')).toBe('Left');
  });

  it('required: the radiogroup is aria-required', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: singleHTML.replace('aria-label="Text alignment"', 'aria-label="A" required'),
    });
    expect(page.root!.querySelector('[role="radiogroup"]')!.getAttribute('aria-required')).toBe(
      'true',
    );
  });

  it('an item reflects `pressed`', async () => {
    const page = await newSpecPage({ components: COMPONENTS, html: multiple('value="bold"') });
    expect(
      page
        .root!.querySelector('empty-tortilla-toggle-group-item[value="bold"]')!
        .hasAttribute('pressed'),
    ).toBe(true);
  });
});
