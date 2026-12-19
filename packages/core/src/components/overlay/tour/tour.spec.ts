import { newSpecPage } from '@stencil/core/testing';
import { vi } from 'vitest';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaTour } from './tour';
import { EmptyTortillaTourStep } from './tour-step';
import { EmptyTortillaPopover } from '../popover/popover';

const COMPONENTS = [EmptyTortillaTour, EmptyTortillaTourStep, EmptyTortillaPopover];

const STEPS = `
  <empty-tortilla-tour-step target="#a" heading="First" description="Step one." value="one"></empty-tortilla-tour-step>
  <empty-tortilla-tour-step target="#b" heading="Second" description="Step two." value="two"></empty-tortilla-tour-step>
  <empty-tortilla-tour-step target="#c" heading="Third" description="Step three." value="three"></empty-tortilla-tour-step>
`;

type TourEl = HTMLElement & {
  open: boolean;
  step: number;
  next(): Promise<void>;
  previous(): Promise<void>;
  goTo(i: number): Promise<void>;
  start(at?: number): Promise<void>;
  finish(): Promise<void>;
  skip(): Promise<void>;
};

async function makeTour(attrs = '', steps = STEPS) {
  return newSpecPage({
    components: COMPONENTS,
    html: `<empty-tortilla-tour ${attrs}>${steps}</empty-tortilla-tour>`,
  });
}

function stepEls(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>('empty-tortilla-tour-step'));
}

/** Which step index is currently the visible one, or -1 when none is. */
function activeIndex(root: HTMLElement): number {
  return stepEls(root).findIndex(
    (el) =>
      el
        .querySelector('[data-empty-tortilla-component-name="tour-step"]')
        ?.hasAttribute('hidden') === false,
  );
}

describe('empty-tortilla-tour', () => {
  // ── Rendering ───────────────────────────────────────────────────────────

  describe('rendering', () => {
    it('renders the outer element closed by default', async () => {
      const page = await makeTour();
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="tour"]')!;
      expect(root.getAttribute('data-empty-tortilla-component-name')).toBe('tour');
      expect(root.getAttribute('data-state')).toBe('closed');
      expect((page.root as TourEl).open).toBe(false);
    });

    it('hides every step while closed', async () => {
      const page = await makeTour();
      expect(activeIndex(page.root as HTMLElement)).toBe(-1);
    });

    it('starts open with defaultOpen, showing only the first step', async () => {
      const page = await makeTour('default-open');
      await page.waitForChanges();
      expect((page.root as TourEl).open).toBe(true);
      expect(activeIndex(page.root as HTMLElement)).toBe(0);
    });

    it('honours defaultStep', async () => {
      const page = await makeTour('default-open default-step="1"');
      await page.waitForChanges();
      expect(activeIndex(page.root as HTMLElement)).toBe(1);
    });

    it('composes empty-tortilla-popover rather than positioning itself', async () => {
      const page = await makeTour('default-open');
      await page.waitForChanges();
      expect(page.root!.querySelector('empty-tortilla-popover')).not.toBeNull();
    });

    it('gives the panel a dialog role and an accessible name', async () => {
      const page = await makeTour('default-open label="Welcome tour"');
      await page.waitForChanges();
      const panel = page.root!.querySelector('[data-part="step-panel"]')!;
      expect(panel.getAttribute('role')).toBe('dialog');
      expect(panel.getAttribute('aria-label')).toBe('Welcome tour');
      // A hidden copy of the step's heading and text, then its place.
      const description = page.root!.querySelector(
        `[id="${panel.getAttribute('aria-describedby')}"]`,
      )!;
      expect(description.hasAttribute('hidden')).toBe(true);
      expect(description.textContent).toBe('First Step one. 1 of 3');
    });

    it('renders step content from props', async () => {
      const page = await makeTour('default-open');
      await page.waitForChanges();
      const first = stepEls(page.root as HTMLElement)[0]!;
      expect(first.querySelector('[data-part="title"]')!.textContent).toContain('First');
      expect(first.querySelector('[data-part="description"]')!.textContent).toContain('Step one.');
    });
  });

  // ── Navigation ──────────────────────────────────────────────────────────

  describe('navigation', () => {
    it('advances and goes back', async () => {
      const page = await makeTour('default-open');
      await page.waitForChanges();
      const el = page.root as TourEl;

      await el.next();
      await page.waitForChanges();
      expect(activeIndex(page.root as HTMLElement)).toBe(1);

      await el.previous();
      await page.waitForChanges();
      expect(activeIndex(page.root as HTMLElement)).toBe(0);
    });

    it('is a no-op going back from the first step', async () => {
      const page = await makeTour('default-open');
      await page.waitForChanges();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTourChange', spy);

      await (page.root as TourEl).previous();
      await page.waitForChanges();

      expect(activeIndex(page.root as HTMLElement)).toBe(0);
      expect(spy).not.toHaveBeenCalled();
    });

    it('jumps with goTo, clamping out-of-range indices', async () => {
      const page = await makeTour('default-open');
      await page.waitForChanges();
      const el = page.root as TourEl;

      await el.goTo(2);
      await page.waitForChanges();
      expect(activeIndex(page.root as HTMLElement)).toBe(2);

      await el.goTo(99);
      await page.waitForChanges();
      expect(activeIndex(page.root as HTMLElement)).toBe(2);

      await el.goTo(-5);
      await page.waitForChanges();
      expect(activeIndex(page.root as HTMLElement)).toBe(0);
    });

    it('emits change with index, total and the step value', async () => {
      const page = await makeTour('default-open');
      await page.waitForChanges();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTourChange', spy);

      await (page.root as TourEl).next();
      await page.waitForChanges();

      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toEqual({ index: 1, total: 3, value: 'two' });
    });

    it('falls back to the index when a step has no value', async () => {
      const page = await makeTour(
        'default-open',
        `<empty-tortilla-tour-step heading="A"></empty-tortilla-tour-step>
         <empty-tortilla-tour-step heading="B"></empty-tortilla-tour-step>`,
      );
      await page.waitForChanges();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTourChange', spy);

      await (page.root as TourEl).next();
      await page.waitForChanges();

      expect(spy.mock.calls[0][0].detail.value).toBe('1');
    });

    it('clicking Next walks forward', async () => {
      const page = await makeTour('default-open');
      await page.waitForChanges();
      page
        .root!.querySelector('[data-part="next-button"]')!
        .dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      expect(activeIndex(page.root as HTMLElement)).toBe(1);
    });

    it('disables Back on the first step, and enables it after', async () => {
      const page = await makeTour('default-open');
      await page.waitForChanges();
      expect(
        page.root!.querySelector('[data-part="previous-button"]')!.hasAttribute('disabled'),
      ).toBe(true);

      await (page.root as TourEl).next();
      await page.waitForChanges();
      expect(
        page.root!.querySelector('[data-part="previous-button"]')!.hasAttribute('disabled'),
      ).toBe(false);
    });
  });

  // ── Finishing / skipping ────────────────────────────────────────────────

  describe('finishing and skipping', () => {
    it('shows the finish label on the last step', async () => {
      const page = await makeTour(
        'default-open default-step="2" next-label="Next" finish-label="Done"',
      );
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="next-button"]')!.textContent).toContain('Done');
    });

    it('finishes past the last step, emitting finish then close', async () => {
      const page = await makeTour('default-open default-step="2"');
      await page.waitForChanges();
      const order: string[] = [];
      page.root!.addEventListener('emptyTortillaTourFinish', () => order.push('finish'));
      // The composed popover's own emptyTortillaPopoverClose is stopped at the popover; only
      // the tour's close reaches this host.
      page.root!.addEventListener('emptyTortillaTourClose', () => order.push('close'));
      page.root!.addEventListener('emptyTortillaPopoverClose', () => order.push('popover'));

      await (page.root as TourEl).next();
      await page.waitForChanges();

      expect(order).toEqual(['finish', 'close']);
      expect((page.root as TourEl).open).toBe(false);
      expect(activeIndex(page.root as HTMLElement)).toBe(-1);
    });

    it('wraps instead of finishing when loop is set', async () => {
      const page = await makeTour('default-open default-step="2" loop');
      await page.waitForChanges();
      const finish = vi.fn();
      page.root!.addEventListener('emptyTortillaTourFinish', finish);

      await (page.root as TourEl).next();
      await page.waitForChanges();

      expect(finish).not.toHaveBeenCalled();
      expect(activeIndex(page.root as HTMLElement)).toBe(0);
      expect((page.root as TourEl).open).toBe(true);
    });

    it('wraps backwards from the first step when loop is set', async () => {
      const page = await makeTour('default-open loop');
      await page.waitForChanges();
      await (page.root as TourEl).previous();
      await page.waitForChanges();
      expect(activeIndex(page.root as HTMLElement)).toBe(2);
    });

    it('skip emits the step it was abandoned on, then closes', async () => {
      const page = await makeTour('default-open default-step="1"');
      await page.waitForChanges();
      const skip = vi.fn();
      page.root!.addEventListener('emptyTortillaTourSkip', skip);

      page
        .root!.querySelector('[data-part="skip-button"]')!
        .dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();

      expect(skip).toHaveBeenCalledTimes(1);
      expect(skip.mock.calls[0][0].detail).toEqual({ index: 1 });
      expect((page.root as TourEl).open).toBe(false);
    });

    it('distinguishes finishing from skipping — finish never emits skip', async () => {
      const page = await makeTour('default-open default-step="2"');
      await page.waitForChanges();
      const skip = vi.fn();
      page.root!.addEventListener('emptyTortillaTourSkip', skip);
      await (page.root as TourEl).finish();
      await page.waitForChanges();
      expect(skip).not.toHaveBeenCalled();
    });

    it('hides the Skip button with hideSkip', async () => {
      const page = await makeTour('default-open hide-skip');
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="skip-button"]')).toBeNull();
    });
  });

  // ── Progress ────────────────────────────────────────────────────────────

  describe('progress', () => {
    it('reads "n of m", one-based', async () => {
      const page = await makeTour('default-open default-step="1"');
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="progress"]')!.textContent).toContain('2 of 3');
    });

    it('can be hidden', async () => {
      const page = await makeTour('default-open hide-progress');
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="progress"]')).toBeNull();
    });
  });

  // ── Targets ─────────────────────────────────────────────────────────────

  describe('targets', () => {
    it('reports a target selector that matches nothing, once per step shown', async () => {
      const page = await makeTour(
        '',
        `<empty-tortilla-tour-step target="#nowhere" heading="A"></empty-tortilla-tour-step>
         <empty-tortilla-tour-step target="#gone" heading="B"></empty-tortilla-tour-step>`,
      );
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTourTargetMissing', spy);
      await (page.root as TourEl).start();
      await page.waitForChanges();
      expect(spy.mock.calls.map((c) => c[0].detail)).toEqual([
        { index: 0, target: '#nowhere', reason: 'not-found' },
      ]);
      // Re-renders do not report it again: the event is not a render side effect.
      (page.root as any).nextLabel = 'Onward';
      await page.waitForChanges();
      page.rootInstance.render();
      expect(spy).toHaveBeenCalledTimes(1);
      // Showing the next step reports that one.
      await (page.root as TourEl).next();
      await page.waitForChanges();
      expect(spy.mock.calls.map((c) => c[0].detail.index)).toEqual([0, 1]);
    });

    it('stays silent for a step that deliberately has no target', async () => {
      const page = await makeTour(
        'default-open',
        `<empty-tortilla-tour-step heading="Welcome"></empty-tortilla-tour-step>`,
      );
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTourTargetMissing', spy);
      page.rootInstance.render();
      await page.waitForChanges();

      // An unanchored step is a supported state, not a broken selector — conflating the two
      // would make every welcome card look like a bug to a consumer listening for this.
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('announcements', () => {
    it('renders a polite live region, empty until the arrow keys step', async () => {
      const page = await makeTour('default-open');
      await page.waitForChanges();
      const status = page.root!.querySelector('[data-part="status"]')!;
      expect(status.getAttribute('role')).toBe('status');
      expect(status.textContent).toBe('');
    });

    it("the default announcement is the title, the place, then the rest of the step's text", async () => {
      const page = await makeTour('default-open');
      await page.waitForChanges();
      const first = stepEls(page.root!)[0]!;
      const title = (first.getAttribute('heading') ?? '').trim();
      const text = Array.from(
        first.querySelector('[data-empty-tortilla-component-name="tour-step"]')!.children,
      )
        .filter((el) => el.getAttribute('data-part') !== 'title')
        .map((el) => el.textContent!.replace(/\s+/g, ' ').trim())
        .filter(Boolean)
        .join(' ');
      expect(title).not.toBe('');
      expect(page.rootInstance.stepText()).toBe(`${title}, 1 of 3. ${text}`.trim());
    });

    it('the dialog is described by the step and, unless hidden, its progress', async () => {
      const described = (page: Awaited<ReturnType<typeof makeTour>>) => {
        const panel = page.root!.querySelector('[data-part="step-panel"]')!;
        return page.root!.querySelector(`[id="${panel.getAttribute('aria-describedby')}"]`)!
          .textContent;
      };
      const page = await makeTour('default-open');
      await page.waitForChanges();
      expect(described(page)).toBe('First Step one. 1 of 3');
      // A step set with focus outside the panel: the description follows.
      (page.root as TourEl).step = 1;
      await page.waitForChanges();
      expect(described(page)).toBe('Second Step two. 2 of 3');
      const bare = await makeTour('default-open hide-progress');
      await bare.waitForChanges();
      expect(described(bare)).toBe('First Step one.');
    });

    it('stepAnnouncement fills title, step and total in the locale', async () => {
      const page = await makeTour(
        'default-open locale="ar-EG" step-announcement="{step}/{total}: {title}"',
      );
      await page.waitForChanges();
      expect(page.rootInstance.stepText()).toBe('١/٣: First');
    });
  });

  // ── Backdrop ────────────────────────────────────────────────────────────

  describe('backdrop', () => {
    it('is absent by default', async () => {
      const page = await makeTour('default-open');
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="backdrop"]')).toBeNull();
    });

    it('renders a fixed full-viewport dimmer when opted in', async () => {
      const page = await makeTour('default-open backdrop');
      await page.waitForChanges();
      const backdrop = page.root!.querySelector('[data-part="backdrop"]') as HTMLElement;
      expect(backdrop).not.toBeNull();
      // Geometry inline rather than via backdropClass: a backdrop that does not cover the
      // viewport is worse than none, so it cannot depend on consumer CSS existing.
      expect(backdrop.style.position).toBe('fixed');
      expect(backdrop.style.inset).toBe('0');
    });

    it('disappears again when the tour closes', async () => {
      const page = await makeTour('default-open backdrop');
      await page.waitForChanges();
      (page.root as TourEl).open = false;
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="backdrop"]')).toBeNull();
    });
  });

  // ── The spotlit target's size ───────────────────────────────────────────

  describe('a target that changes size', () => {
    /** A `ResizeObserver` that reports when the test says so. */
    class FakeObserver {
      static made: FakeObserver[] = [];
      watched = new Set<Element>();
      constructor(public report: () => void) {
        FakeObserver.made.push(this);
      }
      observe(el: Element) {
        this.watched.add(el);
      }
      unobserve(el: Element) {
        this.watched.delete(el);
      }
      disconnect() {
        this.watched.clear();
      }
    }
    /** The observer watching `el` and nothing else: the tour's own (the popover's has its panel too). */
    const onlyWatching = (el: Element) =>
      FakeObserver.made.find((o) => o.watched.size === 1 && o.watched.has(el));

    beforeEach(() => {
      FakeObserver.made = [];
      vi.stubGlobal('ResizeObserver', FakeObserver);
    });
    afterEach(() => vi.unstubAllGlobals());

    const page = (attrs: string) =>
      newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-tour ${attrs}>${STEPS}</empty-tortilla-tour>
          <button id="a">A</button><button id="b">B</button><button id="c">C</button>`,
      });

    it('is watched while it is spotlit: the watch moves with the step and ends on close', async () => {
      const p = await page('default-open backdrop');
      await p.waitForChanges();
      const [a, b] = ['#a', '#b'].map((sel) => p.doc.querySelector(sel)!);
      const own = onlyWatching(a)!;
      expect(own).toBeDefined();

      await (p.root as TourEl).next();
      await p.waitForChanges();
      expect(Array.from(own.watched)).toEqual([b]);

      (p.root as TourEl).open = false;
      await p.waitForChanges();
      expect(own.watched.size).toBe(0);
      expect(FakeObserver.made.every((o) => o.watched.size === 0)).toBe(true);

      // Open again: a new watch, on the step it opens at.
      await (p.root as TourEl).start(0);
      await p.waitForChanges();
      expect(onlyWatching(a)).toBeDefined();
    });

    it('a step with no target has nothing to watch: the watch on the last one ends', async () => {
      const p = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-tour default-open backdrop>
            <empty-tortilla-tour-step target="#a" heading="First"></empty-tortilla-tour-step>
            <empty-tortilla-tour-step heading="That is all"></empty-tortilla-tour-step>
          </empty-tortilla-tour>
          <button id="a">A</button>`,
      });
      await p.waitForChanges();
      const own = onlyWatching(p.doc.querySelector('#a')!)!;
      await (p.root as TourEl).next();
      await p.waitForChanges();
      expect(own.watched.size).toBe(0);
    });

    it('a report measures the spotlight again', async () => {
      const p = await page('default-open backdrop');
      await p.waitForChanges();
      const a = p.doc.querySelector('#a') as HTMLElement;
      a.getBoundingClientRect = () => ({ top: 30, left: 40, width: 100, height: 20 }) as DOMRect;
      onlyWatching(a)!.report();
      await new Promise((resolve) => requestAnimationFrame(resolve));
      await p.waitForChanges();
      const spotlight = p.root!.querySelector('[data-part="spotlight"]') as HTMLElement;
      expect([spotlight.style.left, spotlight.style.width, spotlight.style.height]).toEqual([
        '32px',
        '116px',
        '36px',
      ]);
    });

    it('is not watched with no spotlight to draw', async () => {
      const p = await page('default-open');
      await p.waitForChanges();
      expect(onlyWatching(p.doc.querySelector('#a')!)).toBeUndefined();
    });
  });

  // ── Keyboard ────────────────────────────────────────────────────────────

  describe('keyboard', () => {
    it('leaves an Escape another layer already handled', async () => {
      const page = await makeTour('default-open');
      await page.waitForChanges();
      const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      e.preventDefault();
      page.doc.dispatchEvent(e);
      await new Promise((r) => setTimeout(r, 0));
      await page.waitForChanges();
      expect((page.root as TourEl).open).toBe(true);
    });

    it('Escape skips the tour', async () => {
      const page = await makeTour('default-open');
      await page.waitForChanges();
      const skip = vi.fn();
      page.root!.addEventListener('emptyTortillaTourSkip', skip);

      // page.doc, not the module-global document: newSpecPage builds an isolated window and
      // the component's Escape @Listen({ target: 'document', capture: true }) is wired to it.
      page.doc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      // Decided once the key's dispatch has finished (another layer may take it first).
      await new Promise((r) => setTimeout(r, 0));
      await page.waitForChanges();

      expect(skip).toHaveBeenCalledTimes(1);
      expect((page.root as TourEl).open).toBe(false);
    });

    it('leaves Escape alone when closeOnEscape is off', async () => {
      const page = await makeTour('default-open close-on-escape="false"');
      await page.waitForChanges();
      // page.doc, not the module-global document: newSpecPage builds an isolated window and
      // the component's Escape @Listen({ target: 'document', capture: true }) is wired to it.
      page.doc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      // Decided once the key's dispatch has finished (another layer may take it first).
      await new Promise((r) => setTimeout(r, 0));
      await page.waitForChanges();
      expect((page.root as TourEl).open).toBe(true);
    });

    // ArrowRight/ArrowLeft are asserted in tour.e2e.ts, not here. The handler is gated on
    // focus being inside the tour, and mock-doc does not track document.activeElement — so the
    // positive case cannot be driven, and both negative cases ("navigation off", "focus
    // outside") would pass vacuously for the wrong reason, which is worse than no test.

    it('ignores Escape entirely while closed', async () => {
      const page = await makeTour();
      const skip = vi.fn();
      page.root!.addEventListener('emptyTortillaTourSkip', skip);
      // page.doc, not the module-global document: newSpecPage builds an isolated window and
      // the component's Escape @Listen({ target: 'document', capture: true }) is wired to it.
      page.doc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      // Decided once the key's dispatch has finished (another layer may take it first).
      await new Promise((r) => setTimeout(r, 0));
      await page.waitForChanges();
      expect(skip).not.toHaveBeenCalled();
    });
  });

  // ── Axe ─────────────────────────────────────────────────────────────────

  describe('accessibility audits', () => {
    it('passes axe — open', async () => {
      const page = await makeTour('default-open');
      await page.waitForChanges();
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('passes axe — open with a backdrop', async () => {
      const page = await makeTour('default-open backdrop');
      await page.waitForChanges();
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('passes axe — closed', async () => {
      const page = await makeTour();
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });

  describe('locale', () => {
    it('formats the progress numbers for the locale', async () => {
      const page = await makeTour('default-open default-step="1" locale="ar-EG"');
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="progress"]')!.textContent).toContain('٢ of ٣');
    });
  });
});
