import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaMarquee } from './marquee';

describe('empty-tortilla-marquee', () => {
  describe('rendering', () => {
    it('renders root, track, and content parts', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaMarquee],
        html: `<empty-tortilla-marquee><span>Hello</span></empty-tortilla-marquee>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="marquee"]'),
      ).not.toBeNull();
      expect(page.root!.querySelector('[data-part="track"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="content"]')).not.toBeNull();
    });

    it('renders the slotted content', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaMarquee],
        html: `<empty-tortilla-marquee><span>Breaking news</span></empty-tortilla-marquee>`,
      });
      expect(page.root!.textContent).toContain('Breaking news');
    });

    it('data-state is "animating" by default (no reduced-motion, not disabled)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaMarquee],
        html: `<empty-tortilla-marquee><span>Hello</span></empty-tortilla-marquee>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="marquee"]')!
          .getAttribute('data-state'),
      ).toBe('animating');
    });

    it('data-state is "static" when disableAnimations is set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaMarquee],
        html: `<empty-tortilla-marquee disable-animations><span>Hello</span></empty-tortilla-marquee>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="marquee"]')!
          .getAttribute('data-state'),
      ).toBe('static');
    });
  });

  describe('cloning (the seamless-loop technique)', () => {
    it('creates an aria-hidden clone of the content when animating', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaMarquee],
        html: `<empty-tortilla-marquee><span>Hello</span></empty-tortilla-marquee>`,
      });
      const clone = page.root!.querySelector('[data-part="content-clone"]');
      expect(clone).not.toBeNull();
      expect(clone!.getAttribute('aria-hidden')).toBe('true');
      expect(clone!.textContent).toContain('Hello');
    });

    it('makes the clone inert and strips ids and id references from it', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaMarquee],
        html: `<empty-tortilla-marquee><a id="l1" href="#a" aria-describedby="d1">Acme</a><label for="f1">N</label><input id="f1" name="n"></empty-tortilla-marquee>`,
      });
      const clone = page.root!.querySelector('[data-part="content-clone"]')!;
      expect(clone.hasAttribute('inert')).toBe(true);
      expect(clone.querySelectorAll('[id], [for], [name], [aria-describedby]')).toHaveLength(0);
      // The real content keeps them.
      expect(page.root!.querySelector('[data-part="content"] #l1')).not.toBeNull();
    });

    it('does not create a clone when disableAnimations is set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaMarquee],
        html: `<empty-tortilla-marquee disable-animations><span>Hello</span></empty-tortilla-marquee>`,
      });
      expect(page.root!.querySelector('[data-part="content-clone"]')).toBeNull();
    });

    // The `prefers-reduced-motion` OS-preference path itself is covered by
    // `marquee.e2e.ts` instead, via Playwright's own `page.emulateMedia()` —
    // mocking `window.matchMedia` here doesn't work: `newSpecPage()` creates its
    // own fresh mock-doc `window` internally, which discards any mock set on the
    // ambient global beforehand (confirmed empirically: the mock was never
    // actually invoked). A real browser's media-query emulation is both the more
    // reliable and the more honest way to verify this behavior anyway.

    it('removes the clone if disableAnimations is set after the fact', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaMarquee],
        html: `<empty-tortilla-marquee><span>Hello</span></empty-tortilla-marquee>`,
      });
      expect(page.root!.querySelector('[data-part="content-clone"]')).not.toBeNull();

      // Set via the real element (a genuine external consumer write), not
      // rootInstance — @Prop() without {mutable:true} only blocks the
      // component's *own* internal code from reassigning it, not this.
      (page.root as unknown as { disableAnimations?: boolean }).disableAnimations = true;
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="content-clone"]')).toBeNull();
    });
  });

  describe('class props', () => {
    it('applies outerClass/trackClass/playPauseButtonClass to their parts', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaMarquee],
        html: `<empty-tortilla-marquee controls outer-class="r" track-class="t" play-pause-button-class="b"><span>Hi</span></empty-tortilla-marquee>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="marquee"]')!
          .classList.contains('r'),
      ).toBe(true);
      expect(page.root!.querySelector('[data-part="track"]')!.classList.contains('t')).toBe(true);
      const button = page.root!.querySelector<HTMLElement>('[data-part="play-pause-button"]')!;
      expect(button.classList.contains('b')).toBe(true);
      // Above the moving track, whatever the consumer's styles.
      expect(button.style.position).toBe('relative');
      expect(button.style.zIndex).toBe('1');
    });
  });

  describe('pausing', () => {
    it('controls renders a play/pause button that writes paused and reports it', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaMarquee],
        html: `<empty-tortilla-marquee controls><span>Hi</span></empty-tortilla-marquee>`,
      });
      const events: boolean[] = [];
      page.root!.addEventListener('emptyTortillaMarqueePauseChange', (e: any) =>
        events.push(e.detail),
      );
      const button = () =>
        page.root!.querySelector<HTMLButtonElement>('[data-part="play-pause-button"]')!;
      expect(button().getAttribute('aria-label')).toBe('Pause');
      expect(button().getAttribute('data-state')).toBe('playing');
      button().click();
      await page.waitForChanges();
      expect((page.root as any).paused).toBe(true);
      expect(button().getAttribute('aria-label')).toBe('Play');
      expect(button().getAttribute('data-state')).toBe('paused');
      expect(events).toEqual([true]);
    });

    it('puts play-pause-button slot content in the button instead of the glyph', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaMarquee],
        html: `<empty-tortilla-marquee controls><span slot="play-pause-button" class="icons">II</span><span class="ticker">Hi</span></empty-tortilla-marquee>`,
      });
      const button = page.root!.querySelector<HTMLButtonElement>(
        '[data-part="play-pause-button"]',
      )!;
      expect(button.querySelector('.icons')).not.toBeNull();
      // The glyph is the slot's fallback: hidden (not removed) once content is slotted.
      expect(button.querySelector('slot-fb')!.hasAttribute('hidden')).toBe(true);
      // The slotted control content is not part of the scrolling content.
      expect(page.root!.querySelector('[data-part="content"] .icons')).toBeNull();
      expect(page.root!.querySelector('[data-part="content"] .ticker')).not.toBeNull();
    });

    it('renders no button without controls, nor in the static state', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaMarquee],
        html: `<empty-tortilla-marquee><span>A</span></empty-tortilla-marquee>
          <empty-tortilla-marquee controls disable-animations><span>B</span></empty-tortilla-marquee>`,
      });
      expect(page.body.querySelector('[data-part="play-pause-button"]')).toBeNull();
    });

    it('moves a host aria-label into the prop', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaMarquee],
        html: `<empty-tortilla-marquee aria-label="Headlines"><span>Hi</span></empty-tortilla-marquee>`,
      });
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
      expect((page.root as any).ariaLabel).toBe('Headlines');
    });
  });

  describe('cleanup', () => {
    it('does not throw on disconnectedCallback', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaMarquee],
        html: `<empty-tortilla-marquee><span>Hi</span></empty-tortilla-marquee>`,
      });
      expect(() => page.root!.remove()).not.toThrow();
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — animating', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaMarquee],
        html: `<empty-tortilla-marquee><span>Hello</span></empty-tortilla-marquee>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — static', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaMarquee],
        html: `<empty-tortilla-marquee disable-animations><span>Hello</span></empty-tortilla-marquee>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
