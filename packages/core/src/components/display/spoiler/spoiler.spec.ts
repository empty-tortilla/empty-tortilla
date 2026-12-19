import { newSpecPage, type SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaSpoiler } from './spoiler';

const make = (html: string) => newSpecPage({ components: [EmptyTortillaSpoiler], html });

const trigger = (page: SpecPage) =>
  page.root!.querySelector<HTMLButtonElement>('[data-part="trigger"]');
const content = (page: SpecPage) => page.root!.querySelector<HTMLElement>('[data-part="content"]')!;

describe('empty-tortilla-spoiler', () => {
  it('starts concealed', async () => {
    const page = await make(`<empty-tortilla-spoiler>secret</empty-tortilla-spoiler>`);
    const root = page.root!.querySelector('[data-empty-tortilla-component-name="spoiler"]')!;
    expect(root.getAttribute('data-state')).toBe('concealed');
    expect(content(page).getAttribute('data-state')).toBe('concealed');
  });

  it('honours defaultRevealed', async () => {
    const page = await make(
      `<empty-tortilla-spoiler default-revealed>secret</empty-tortilla-spoiler>`,
    );
    expect(
      page
        .root!.querySelector('[data-empty-tortilla-component-name="spoiler"]')!
        .getAttribute('data-state'),
    ).toBe('revealed');
  });

  it('takes concealment past the blur: inert, aria-hidden and unselectable', async () => {
    const page = await make(`<empty-tortilla-spoiler>secret</empty-tortilla-spoiler>`);
    const el = content(page);
    // The blur alone would leave the text readable by a screen reader, tabbable, and
    // selectable-and-copyable. All three have to be closed, not just the visual one.
    expect(el.hasAttribute('inert')).toBe(true);
    expect(el.getAttribute('aria-hidden')).toBe('true');
    expect(el.style.userSelect).toBe('none');
    expect(el.style.pointerEvents).toBe('none');
    expect(el.style.filter).toBe('blur(8px)');
  });

  it('lifts every one of those on reveal, not just the blur', async () => {
    const page = await make(`<empty-tortilla-spoiler>secret</empty-tortilla-spoiler>`);
    trigger(page)!.click();
    await page.waitForChanges();
    const el = content(page);
    expect(el.hasAttribute('inert')).toBe(false);
    expect(el.hasAttribute('aria-hidden')).toBe(false);
    expect(el.style.userSelect).toBe('');
    expect(el.style.pointerEvents).toBe('');
    expect(el.style.filter).toBe('');
  });

  it('uses the configured blur radius', async () => {
    const page = await make(
      `<empty-tortilla-spoiler blur-radius="20">secret</empty-tortilla-spoiler>`,
    );
    expect(content(page).style.filter).toBe('blur(20px)');
  });

  it('renders a real button wired to the content', async () => {
    const page = await make(`<empty-tortilla-spoiler>secret</empty-tortilla-spoiler>`);
    const btn = trigger(page)!;
    expect(btn.tagName.toLowerCase()).toBe('button');
    expect(btn.getAttribute('type')).toBe('button');
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    expect(btn.getAttribute('aria-controls')).toBe(content(page).id);
    expect(content(page).id).not.toBe('');
  });

  it('covers the content while concealed so any click on the blur reveals it', async () => {
    const page = await make(`<empty-tortilla-spoiler>secret</empty-tortilla-spoiler>`);
    const btn = trigger(page)!;
    expect(btn.style.position).toBe('absolute');
    expect(btn.style.inset).toBe('0');
    // …and drops back into normal flow once revealed, rather than sitting over the content.
    btn.click();
    await page.waitForChanges();
    expect(trigger(page)!.style.position).toBe('');
  });

  it('never nests the content inside the button', async () => {
    const page = await make(
      `<empty-tortilla-spoiler>secret <a href="/x">link</a></empty-tortilla-spoiler>`,
    );
    // Interactive content inside a <button> is invalid, and the link would be unreachable.
    expect(trigger(page)!.querySelector('[data-part="content"]')).toBeNull();
    expect(trigger(page)!.querySelector('a')).toBeNull();
  });

  it('keeps one label; aria-expanded alone says the state', async () => {
    const page = await make(`<empty-tortilla-spoiler label="Ending">x</empty-tortilla-spoiler>`);
    expect(trigger(page)!.textContent!.trim()).toBe('Ending');
    expect(trigger(page)!.getAttribute('aria-expanded')).toBe('false');
    trigger(page)!.click();
    await page.waitForChanges();
    // A label that swapped with the state ("Hide ending") said the state a second time.
    expect(trigger(page)!.textContent!.trim()).toBe('Ending');
    expect(trigger(page)!.getAttribute('aria-expanded')).toBe('true');
  });

  it('the default label names the content, not the action: "Spoiler"', async () => {
    const page = await make(`<empty-tortilla-spoiler>x</empty-tortilla-spoiler>`);
    expect(trigger(page)!.textContent!.trim()).toBe('Spoiler');
    trigger(page)!.click();
    await page.waitForChanges();
    expect(trigger(page)!.textContent!.trim()).toBe('Spoiler');
  });

  it('removes the trigger entirely when there is no way back', async () => {
    const page = await make(
      `<empty-tortilla-spoiler re-hideable="false">secret</empty-tortilla-spoiler>`,
    );
    trigger(page)!.click();
    await page.waitForChanges();
    // A button that does nothing is worse in the tab order than no button.
    expect(trigger(page)).toBeNull();
  });

  it('toggles back and forth when re-hideable', async () => {
    const page = await make(`<empty-tortilla-spoiler>secret</empty-tortilla-spoiler>`);
    trigger(page)!.click();
    await page.waitForChanges();
    expect(content(page).getAttribute('data-state')).toBe('revealed');
    trigger(page)!.click();
    await page.waitForChanges();
    expect(content(page).getAttribute('data-state')).toBe('concealed');
    expect(content(page).hasAttribute('inert')).toBe(true);
  });

  it('emits change and reveal on reveal, change and hide on conceal', async () => {
    const page = await make(`<empty-tortilla-spoiler>secret</empty-tortilla-spoiler>`);
    const seen: string[] = [];
    page.root!.addEventListener('emptyTortillaSpoilerChange', (e: Event) =>
      seen.push(`change:${(e as CustomEvent<boolean>).detail}`),
    );
    page.root!.addEventListener('emptyTortillaSpoilerReveal', () => seen.push('reveal'));
    page.root!.addEventListener('emptyTortillaSpoilerHide', () => seen.push('hide'));

    trigger(page)!.click();
    await page.waitForChanges();
    trigger(page)!.click();
    await page.waitForChanges();
    expect(seen).toEqual(['change:true', 'reveal', 'change:false', 'hide']);
  });

  it('emits nothing at load, with a listener attached before the element exists', async () => {
    const page = await make(``);
    const seen: string[] = [];
    for (const name of ['Change', 'Reveal', 'Hide'])
      page.doc.addEventListener(`emptyTortillaSpoiler${name}`, () => seen.push(name));
    page.body.innerHTML = `<empty-tortilla-spoiler>x</empty-tortilla-spoiler><empty-tortilla-spoiler default-revealed>y</empty-tortilla-spoiler>`;
    await page.waitForChanges();
    // Settling the initial state is not a user action and must not look like one.
    expect(seen).toEqual([]);
  });

  it('emits nothing for a change made from script', async () => {
    const page = await make(`<empty-tortilla-spoiler>secret</empty-tortilla-spoiler>`);
    const seen: string[] = [];
    for (const name of ['Change', 'Reveal', 'Hide'])
      page.root!.addEventListener(`emptyTortillaSpoiler${name}`, () => seen.push(name));
    await page.rootInstance.reveal();
    await page.rootInstance.toggle();
    (page.root as HTMLElement & { revealed?: boolean }).revealed = true;
    await page.waitForChanges();
    expect(content(page).getAttribute('data-state')).toBe('revealed');
    expect(seen).toEqual([]);
  });

  it('exposes reveal, hide and toggle as methods', async () => {
    const page = await make(`<empty-tortilla-spoiler>secret</empty-tortilla-spoiler>`);
    await page.rootInstance.reveal();
    await page.waitForChanges();
    expect(content(page).getAttribute('data-state')).toBe('revealed');
    await page.rootInstance.hide();
    await page.waitForChanges();
    expect(content(page).getAttribute('data-state')).toBe('concealed');
    await page.rootInstance.toggle();
    await page.waitForChanges();
    expect(content(page).getAttribute('data-state')).toBe('revealed');
  });

  it('accepts rich trigger content through the label slot', async () => {
    const page = await make(
      `<empty-tortilla-spoiler><span slot="label">Reveal <b>answer</b></span>secret</empty-tortilla-spoiler>`,
    );
    expect(trigger(page)!.textContent).toContain('answer');
    // Stencil's shadow:false slot polyfill keeps the fallback in the DOM as a hidden
    // <slot-fb> rather than removing it, so textContent still contains it — check the marker
    // is the "label" slot's, the way label.spec.ts does, instead of asserting on text.
    const fb = trigger(page)!.querySelector('slot-fb');
    expect(fb?.getAttribute('name')).toBe('label');
  });

  it('forwards class props to the parts they name', async () => {
    const page = await make(
      `<empty-tortilla-spoiler outer-class="r" trigger-class="t" content-class="c">x</empty-tortilla-spoiler>`,
    );
    expect(
      page.root!.querySelector('[data-empty-tortilla-component-name="spoiler"]')!.className,
    ).toContain('r');
    expect(trigger(page)!.className).toContain('t');
    expect(content(page).className).toContain('c');
  });

  describe('custom trigger', () => {
    const withCustom = (inner: string) =>
      make(
        `<empty-tortilla-spoiler>
           ${inner}
           <p>secret</p>
         </empty-tortilla-spoiler>`,
      );

    it('replaces the built-in button entirely', async () => {
      const page = await withCustom(`<button slot="trigger" id="mine">Reveal</button>`);
      expect(page.root!.querySelector('[data-part="trigger"]')).toBeNull();
      expect(page.root!.querySelector('[data-part="trigger-slot"]')).not.toBeNull();
      expect(page.root!.querySelector('#mine')).not.toBeNull();
    });

    it('reveals when the slotted trigger is clicked', async () => {
      const page = await withCustom(`<button slot="trigger" id="mine">Reveal</button>`);
      page.root!.querySelector<HTMLElement>('#mine')!.click();
      await page.waitForChanges();
      expect(content(page).getAttribute('data-state')).toBe('revealed');
      expect(content(page).hasAttribute('inert')).toBe(false);
    });

    it('wires aria to the slotted trigger and keeps it current', async () => {
      const page = await withCustom(`<button slot="trigger" id="mine">Reveal</button>`);
      const btn = page.root!.querySelector('#mine')!;
      expect(btn.getAttribute('aria-controls')).toBe(content(page).id);
      expect(btn.getAttribute('aria-expanded')).toBe('false');
      page.root!.querySelector<HTMLElement>('#mine')!.click();
      await page.waitForChanges();
      expect(page.root!.querySelector('#mine')!.getAttribute('aria-expanded')).toBe('true');
    });

    it('puts aria on the real focusable descendant, not the wrapper', async () => {
      const page = await withCustom(
        `<span slot="trigger" id="wrap"><button id="inner">Reveal</button></span>`,
      );
      // A screen reader reports expanded state for the focusable element, so that is where it
      // has to go — a custom-element wrapper is not what gets focused.
      expect(page.root!.querySelector('#inner')!.getAttribute('aria-expanded')).toBe('false');
      expect(page.root!.querySelector('#wrap')!.hasAttribute('aria-expanded')).toBe(false);
    });

    it('reveals from a click on a button nested inside a wrapper', async () => {
      const page = await withCustom(
        `<span slot="trigger" id="wrap"><button id="inner">Reveal</button></span>`,
      );
      page.root!.querySelector<HTMLElement>('#inner')!.click();
      await page.waitForChanges();
      // click bubbles to the slotted host, which is where the listener lives.
      expect(content(page).getAttribute('data-state')).toBe('revealed');
    });

    it('never positions a custom trigger over the content', async () => {
      const page = await withCustom(`<button slot="trigger" id="mine">Reveal</button>`);
      const wrapper = page.root!.querySelector<HTMLElement>('[data-part="trigger-slot"]')!;
      // Covering the blur is a default for a bare button, not something to impose on a
      // component that has its own box.
      expect(wrapper.style.position).toBe('');
      expect(wrapper.style.inset).toBe('');
    });

    it('hides rather than deletes a one-way custom trigger', async () => {
      const page = await make(
        `<empty-tortilla-spoiler re-hideable="false">
           <button slot="trigger" id="mine">Reveal</button>
           <p>secret</p>
         </empty-tortilla-spoiler>`,
      );
      page.root!.querySelector<HTMLElement>('#mine')!.click();
      await page.waitForChanges();
      const wrapper = page.root!.querySelector<HTMLElement>('[data-part="trigger-slot"]')!;
      // The element belongs to the consumer; removing it from their DOM would be rude, and
      // would strand any reference they hold.
      expect(wrapper.hasAttribute('hidden')).toBe(true);
      expect(page.root!.querySelector('#mine')).not.toBeNull();
    });

    it('ignores the label slot when a trigger is slotted', async () => {
      const page = await withCustom(
        `<button slot="trigger" id="mine">Reveal</button><span slot="label">unused</span>`,
      );
      expect(page.root!.querySelector('[data-part="trigger"]')).toBeNull();
    });

    it('passes axe with a custom trigger', async () => {
      const page = await withCustom(`<button slot="trigger">Reveal ending</button>`);
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });

  it('passes axe while concealed', async () => {
    const page = await make(`<empty-tortilla-spoiler>The butler did it.</empty-tortilla-spoiler>`);
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });

  // One axe() call per test: the helper mounts its markup into a shared document, so two calls
  // in one test leave two <main> landmarks behind and trip landmark-no-duplicate-main.
  it('passes axe once revealed', async () => {
    const page = await make(`<empty-tortilla-spoiler>The butler did it.</empty-tortilla-spoiler>`);
    trigger(page)!.click();
    await page.waitForChanges();
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });
});
