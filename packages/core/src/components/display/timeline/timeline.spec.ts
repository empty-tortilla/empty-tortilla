import { newSpecPage } from '@stencil/core/testing';
import { vi } from 'vitest';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaTimeline } from './timeline';
import { EmptyTortillaTimelineItem } from './timeline-item';
import { COMMIT_SETTLE_MS } from '../../../utils/announcer';

const THREE_ITEMS = `
  <empty-tortilla-timeline-item value="placed" label="Order placed"></empty-tortilla-timeline-item>
  <empty-tortilla-timeline-item value="shipped" label="Shipped"></empty-tortilla-timeline-item>
  <empty-tortilla-timeline-item value="delivered" label="Delivered"></empty-tortilla-timeline-item>
`;

describe('empty-tortilla-timeline', () => {
  describe('rendering', () => {
    it('renders its outer element and list parts', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTimeline, EmptyTortillaTimelineItem],
        html: `<empty-tortilla-timeline aria-label="History">${THREE_ITEMS}</empty-tortilla-timeline>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="timeline"]'),
      ).not.toBeNull();
      const list = page.root!.querySelector('[data-part="list"]')!;
      expect(list.getAttribute('role')).toBe('list');
      expect(list.getAttribute('aria-label')).toBe('History');
    });

    it('defaults orientation to vertical', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTimeline, EmptyTortillaTimelineItem],
        html: `<empty-tortilla-timeline>${THREE_ITEMS}</empty-tortilla-timeline>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="timeline"]')!
          .getAttribute('data-orientation'),
      ).toBe('vertical');
    });

    it('applies outerClass and listClass', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTimeline, EmptyTortillaTimelineItem],
        html: `<empty-tortilla-timeline outer-class="border" list-class="gap-4">${THREE_ITEMS}</empty-tortilla-timeline>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="timeline"]')!
          .getAttribute('class'),
      ).toBe('border');
      expect(page.root!.querySelector('[data-part="list"]')!.getAttribute('class')).toBe('gap-4');
    });

    it('renders each item as a real button with role="listitem" on the host', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTimeline, EmptyTortillaTimelineItem],
        html: `<empty-tortilla-timeline>${THREE_ITEMS}</empty-tortilla-timeline>`,
      });
      const itemHosts = page.root!.querySelectorAll('empty-tortilla-timeline-item');
      expect(itemHosts).toHaveLength(3);
      itemHosts.forEach((item) => {
        expect(item.getAttribute('role')).toBe('listitem');
        expect(item.querySelector('[data-part="item"]')!.tagName).toBe('BUTTON');
      });
    });
  });

  describe('item content', () => {
    it('falls back to label when no default slot content is provided', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTimeline, EmptyTortillaTimelineItem],
        html: `<empty-tortilla-timeline><empty-tortilla-timeline-item value="a" label="Order placed"></empty-tortilla-timeline-item></empty-tortilla-timeline>`,
      });
      expect(page.root!.querySelector('[data-part="content"]')!.textContent).toContain(
        'Order placed',
      );
    });

    it('prefers slotted default content over the label fallback', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTimeline, EmptyTortillaTimelineItem],
        html: `<empty-tortilla-timeline><empty-tortilla-timeline-item value="a" label="Fallback">Slotted text</empty-tortilla-timeline-item></empty-tortilla-timeline>`,
      });
      expect(page.root!.querySelector('[data-part="content"]')!.textContent).toContain(
        'Slotted text',
      );
    });

    it('names the button by the event and describes it by its time, never the two run together', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTimeline, EmptyTortillaTimelineItem],
        html: `<empty-tortilla-timeline>
          <empty-tortilla-timeline-item value="a" label-class="ev"><span slot="time">Mon 9:41 AM</span>Order placed</empty-tortilla-timeline-item>
          <empty-tortilla-timeline-item value="b" label="Shipped"><time slot="time" id="mine">Tue</time></empty-tortilla-timeline-item>
          <empty-tortilla-timeline-item value="c"><span slot="time">Wed</span></empty-tortilla-timeline-item>
        </empty-tortilla-timeline>`,
      });
      const [a, b, c] = Array.from(page.root!.querySelectorAll('[data-part="item"]'));
      const text = (ids: string | null) =>
        (ids ?? '')
          .split(' ')
          .map((id) => page.root!.querySelector(`[id="${id}"]`)!.textContent)
          .join(' ');
      expect(text(a.getAttribute('aria-labelledby'))).toBe('Order placed');
      expect(text(a.getAttribute('aria-describedby'))).toBe('Mon 9:41 AM');
      expect(a.querySelector('[data-part="label"]')!.className).toBe('ev');
      // A time element's own id is kept.
      expect(b.getAttribute('aria-describedby')).toBe('mine');
      expect(text(b.getAttribute('aria-labelledby'))).toBe('Shipped');
      // No event text: the time is the name, from the content, as before.
      expect(c.hasAttribute('aria-labelledby')).toBe(false);
      expect(c.hasAttribute('aria-describedby')).toBe(false);
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('renders marker and content parts', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTimeline, EmptyTortillaTimelineItem],
        html: `<empty-tortilla-timeline><empty-tortilla-timeline-item value="a" label="Order placed"></empty-tortilla-timeline-item></empty-tortilla-timeline>`,
      });
      expect(page.root!.querySelector('[data-part="marker"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="content"]')).not.toBeNull();
    });
  });

  describe('connector (last-item detection)', () => {
    it('renders a connector on every item except the last', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTimeline, EmptyTortillaTimelineItem],
        html: `<empty-tortilla-timeline>${THREE_ITEMS}</empty-tortilla-timeline>`,
      });
      await page.waitForChanges();
      const itemHosts = Array.from(page.root!.querySelectorAll('empty-tortilla-timeline-item'));
      expect(itemHosts).toHaveLength(3);
      itemHosts.forEach((item, i) => {
        const connector = item.querySelector('[data-part="connector"]');
        if (i === itemHosts.length - 1) {
          expect(connector).toBeNull();
        } else {
          expect(connector).not.toBeNull();
        }
      });
    });

    it('a single item gets no connector', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTimeline, EmptyTortillaTimelineItem],
        html: `<empty-tortilla-timeline><empty-tortilla-timeline-item value="a" label="Only event"></empty-tortilla-timeline-item></empty-tortilla-timeline>`,
      });
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="connector"]')).toBeNull();
    });

    it('marks the last item root with data-last', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTimeline, EmptyTortillaTimelineItem],
        html: `<empty-tortilla-timeline>${THREE_ITEMS}</empty-tortilla-timeline>`,
      });
      await page.waitForChanges();
      const roots = Array.from(page.root!.querySelectorAll('empty-tortilla-timeline-item')).map(
        (item) => item.querySelector('[data-empty-tortilla-component-name="timeline-item"]')!,
      );
      expect(roots[0].hasAttribute('data-last')).toBe(false);
      expect(roots[1].hasAttribute('data-last')).toBe(false);
      expect(roots[2].hasAttribute('data-last')).toBe(true);
    });
  });

  describe('selection (consumer-controlled)', () => {
    it('reflects the `selected` prop directly, with no coordination from the parent', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTimeline, EmptyTortillaTimelineItem],
        html: `<empty-tortilla-timeline>
          <empty-tortilla-timeline-item value="a" label="Placed"></empty-tortilla-timeline-item>
          <empty-tortilla-timeline-item value="b" label="Shipped" selected></empty-tortilla-timeline-item>
        </empty-tortilla-timeline>`,
      });
      const buttons = page.root!.querySelectorAll('[data-part="item"]');
      expect(buttons[1].getAttribute('aria-current')).toBe('true');
      expect(buttons[1].getAttribute('data-state')).toBe('selected');
      expect(buttons[0].getAttribute('aria-current')).toBe('false');
      expect(buttons[0].getAttribute('data-state')).toBe('default');
    });

    it('emits emptyTortillaTimelineChange with {value, label} on click, without changing aria-current itself', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTimeline, EmptyTortillaTimelineItem],
        html: `<empty-tortilla-timeline>${THREE_ITEMS}</empty-tortilla-timeline>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTimelineChange', spy);
      const buttons = page.root!.querySelectorAll('[data-part="item"]');
      buttons[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
      expect((spy.mock.calls[0][0] as CustomEvent).detail).toEqual({
        value: 'shipped',
        label: 'Shipped',
      });
      // The component never sets aria-current itself — only the `selected`
      // prop does, and nothing set it here.
      expect(buttons[1].getAttribute('aria-current')).toBe('false');
    });

    it('does not emit on a disabled item click', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTimeline, EmptyTortillaTimelineItem],
        html: `<empty-tortilla-timeline>
          <empty-tortilla-timeline-item value="a" label="Placed"></empty-tortilla-timeline-item>
          <empty-tortilla-timeline-item value="b" label="Shipped" disabled></empty-tortilla-timeline-item>
        </empty-tortilla-timeline>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTimelineChange', spy);
      const buttons = page.root!.querySelectorAll('[data-part="item"]');
      buttons[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('tab stops', () => {
    it('every enabled item is a Tab stop (a list is not a composite widget)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTimeline, EmptyTortillaTimelineItem],
        html: `<empty-tortilla-timeline>${THREE_ITEMS}</empty-tortilla-timeline>`,
      });
      const buttons = page.root!.querySelectorAll('[data-part="item"]');
      buttons.forEach((b) => expect(b.hasAttribute('tabindex')).toBe(false));
    });
  });

  describe('keyboard: modified keys are the browser’s', () => {
    it('Alt/Meta/Ctrl + an arrow or Home moves nothing and is not cancelled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTimeline, EmptyTortillaTimelineItem],
        html: `<empty-tortilla-timeline orientation="horizontal">${THREE_ITEMS}</empty-tortilla-timeline>`,
      });
      const buttons = Array.from(page.root!.querySelectorAll<HTMLElement>('[data-part="item"]'));
      for (const init of [
        { key: 'ArrowLeft', altKey: true },
        { key: 'ArrowRight', metaKey: true },
        { key: 'Home', ctrlKey: true },
      ]) {
        const ev = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
        buttons[0].dispatchEvent(ev);
        await page.waitForChanges();
        expect(ev.defaultPrevented).toBe(false);
      }
      // The bare arrow still moves.
      const plain = new KeyboardEvent('keydown', {
        key: 'ArrowRight',
        bubbles: true,
        cancelable: true,
      });
      buttons[0].dispatchEvent(plain);
      await page.waitForChanges();
      expect(plain.defaultPrevented).toBe(true);
    });
  });

  describe('disabled state (whole timeline)', () => {
    it('force-disables every item and removes them from the tab order', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTimeline, EmptyTortillaTimelineItem],
        html: `<empty-tortilla-timeline disabled>${THREE_ITEMS}</empty-tortilla-timeline>`,
      });
      const buttons = Array.from(page.root!.querySelectorAll('[data-part="item"]'));
      buttons.forEach((btn) => {
        expect(btn.hasAttribute('disabled')).toBe(true);
        expect(btn.getAttribute('data-state')).toBe('disabled');
      });
    });
  });

  describe('accessibility', () => {
    it('passes axe audit', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTimeline, EmptyTortillaTimelineItem],
        html: `<empty-tortilla-timeline aria-label="History">
          <empty-tortilla-timeline-item value="placed" label="Order placed" selected></empty-tortilla-timeline-item>
          <empty-tortilla-timeline-item value="shipped" label="Shipped"></empty-tortilla-timeline-item>
        </empty-tortilla-timeline>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTimeline, EmptyTortillaTimelineItem],
        html: `<empty-tortilla-timeline aria-label="History" disabled>${THREE_ITEMS}</empty-tortilla-timeline>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});

describe('empty-tortilla-timeline — a selection the user made is confirmed', () => {
  const settle = () => new Promise((r) => setTimeout(r, COMMIT_SETTLE_MS + 50));
  const said = (page: any) => page.root!.querySelector('[data-part="announcer"]')!.textContent;
  const make = (attrs = '') =>
    newSpecPage({
      components: [EmptyTortillaTimeline, EmptyTortillaTimelineItem],
      html: `<empty-tortilla-timeline aria-label="History" ${attrs}>${THREE_ITEMS}</empty-tortilla-timeline>`,
    });
  /** A consumer that marks the clicked item selected, as the Selectable story does. */
  const selectOnChange = (page: any) =>
    page.root!.addEventListener('emptyTortillaTimelineChange', (e: CustomEvent) => {
      for (const item of Array.from<any>(
        page.root!.querySelectorAll('empty-tortilla-timeline-item'),
      ))
        item.selected = item.value === e.detail.value;
    });
  const click = async (page: any, index: number) => {
    (page.root!.querySelectorAll('button[data-part="item"]')[index] as HTMLButtonElement).click();
    await page.waitForChanges();
  };

  it('says "<label> selected" once the consumer has marked the activated item, and not before', async () => {
    const page = await make();
    selectOnChange(page);
    await click(page, 1);
    expect(said(page)).toBe('');
    await settle();
    expect(said(page)).toBe('Shipped selected');
  });

  it('says nothing when the consumer leaves the item unselected', async () => {
    const page = await make();
    await click(page, 1);
    await settle();
    expect(said(page)).toBe('');
  });

  it('says nothing for an item that was selected already, or for a selection set from script', async () => {
    const page = await make();
    selectOnChange(page);
    const items = page.root!.querySelectorAll<any>('empty-tortilla-timeline-item');
    items[2].selected = true;
    await page.waitForChanges();
    await settle();
    expect(said(page)).toBe('');
    await click(page, 2);
    await settle();
    expect(said(page)).toBe('');
  });

  it('a second activation replaces the first: only the item that ended up selected is said', async () => {
    const page = await make();
    selectOnChange(page);
    await click(page, 0);
    await click(page, 2);
    await settle();
    expect(said(page)).toBe('Delivered selected');
  });

  it('uses selectedAnnouncement, the slotted name, and the live lane; off and an empty text say nothing', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaTimeline, EmptyTortillaTimelineItem],
      html: `<empty-tortilla-timeline aria-label="History" live="assertive" selected-announcement="Now showing {label}">
        <empty-tortilla-timeline-item value="a"><b>Order</b> placed<span slot="time">9:41</span></empty-tortilla-timeline-item>
      </empty-tortilla-timeline>`,
    });
    selectOnChange(page);
    await click(page, 0);
    await settle();
    const lane = page.root!.querySelector('[data-part="announcer"] [data-lane="assertive"]')!;
    expect(lane.textContent).toBe('Now showing Order placed');

    for (const attrs of ['live="off"', 'selected-announcement=""']) {
      const quiet = await make(attrs);
      selectOnChange(quiet);
      await click(quiet, 1);
      await settle();
      expect(said(quiet)).toBe('');
    }
  });

  it('a timeline removed before the check says nothing and leaves no timer', async () => {
    const page = await make();
    selectOnChange(page);
    await click(page, 1);
    page.root!.remove();
    await settle();
    expect(said(page)).toBe('');
  });

  it('the announcer keeps the axe audit clean', async () => {
    const page = await make();
    selectOnChange(page);
    await click(page, 1);
    await settle();
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });
});
