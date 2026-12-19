import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaCarousel } from './carousel';
import { EmptyTortillaCarouselSlide } from './carousel-slide';

const COMPONENTS = [EmptyTortillaCarousel, EmptyTortillaCarouselSlide];

function threeSlideHtml(extra = '') {
  return `
    <empty-tortilla-carousel aria-label="Test carousel" ${extra}>
      <empty-tortilla-carousel-slide>Slide 1</empty-tortilla-carousel-slide>
      <empty-tortilla-carousel-slide>Slide 2</empty-tortilla-carousel-slide>
      <empty-tortilla-carousel-slide>Slide 3</empty-tortilla-carousel-slide>
    </empty-tortilla-carousel>
  `;
}

describe('empty-tortilla-carousel', () => {
  describe('rendering', () => {
    it('renders root, viewport, prev/next buttons, and indicators', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      const root = page.root!;
      expect(root.querySelector('[data-empty-tortilla-component-name="carousel"]')).not.toBeNull();
      expect(root.querySelector('[data-part="viewport"]')).not.toBeNull();
      expect(root.querySelector('[data-part="previous-button"]')).not.toBeNull();
      expect(root.querySelector('[data-part="next-button"]')).not.toBeNull();
      expect(root.querySelector('[data-part="indicators"]')).not.toBeNull();
    });

    it('renders one indicator per slide', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      const indicators = page.root!.querySelectorAll('[data-part="indicator"]');
      expect(indicators).toHaveLength(3);
    });

    it('does not render play-pause-button without autoplay prop', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      expect(page.root!.querySelector('[data-part="play-pause-button"]')).toBeNull();
    });

    it('renders play-pause-button when autoplay prop is set', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml('autoplay') });
      expect(page.root!.querySelector('[data-part="play-pause-button"]')).not.toBeNull();
    });
  });

  describe('ARIA', () => {
    it('root has role=region, aria-roledescription=carousel, and aria-label', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="carousel"]')!;
      expect(root.getAttribute('role')).toBe('region');
      expect(root.getAttribute('aria-roledescription')).toBe('carousel');
      expect(root.getAttribute('aria-label')).toBe('Test carousel');
    });

    it('moves a host aria-label onto the region and off the host', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
      expect((page.root as any).ariaLabel).toBe('Test carousel');
    });

    it('names the region by ariaLabelledby when set', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<h2 id="t">Deals</h2><empty-tortilla-carousel aria-labelledby="t"><empty-tortilla-carousel-slide>S</empty-tortilla-carousel-slide></empty-tortilla-carousel>`,
      });
      const carousel = page.body.querySelector('empty-tortilla-carousel')!;
      const region = carousel.querySelector('[data-empty-tortilla-component-name="carousel"]')!;
      expect(carousel.hasAttribute('aria-labelledby')).toBe(false);
      expect(region.getAttribute('aria-labelledby')).toBe('t');
      expect(region.hasAttribute('aria-label')).toBe(false);
    });

    it('viewport is a named, described group and one Tab stop', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      const viewport = page.root!.querySelector('[data-part="viewport"]')!;
      expect(viewport.getAttribute('tabindex')).toBe('0');
      expect(viewport.getAttribute('role')).toBe('group');
      expect(viewport.getAttribute('aria-label')).toBe('Slides');
      const hint = page.root!.querySelector(`#${viewport.getAttribute('aria-describedby')}`)!;
      expect(hint.textContent).toBe('Use the arrow keys to change slide');
    });

    it('renders the play/pause button before the viewport', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml('autoplay') });
      const parts = Array.from(page.root!.querySelectorAll('[data-part]')).map((el) =>
        el.getAttribute('data-part'),
      );
      expect(parts.indexOf('play-pause-button')).toBeLessThan(parts.indexOf('viewport'));
      page.root!.remove();
    });

    it('indicators are a toolbar', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      expect(page.root!.querySelector('[data-part="indicators"]')!.getAttribute('role')).toBe(
        'toolbar',
      );
    });

    it('uses mirrored arrow glyphs', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      expect(page.root!.querySelector('[data-part="previous-button"]')!.textContent).toBe('\u2039');
      expect(page.root!.querySelector('[data-part="next-button"]')!.textContent).toBe('\u203A');
    });

    it('first indicator is in tab order (tabindex=0), others are not (-1)', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      const indicators = page.root!.querySelectorAll('[data-part="indicator"]');
      expect(indicators[0].getAttribute('tabindex')).toBe('0');
      expect(indicators[1].getAttribute('tabindex')).toBe('-1');
      expect(indicators[2].getAttribute('tabindex')).toBe('-1');
    });

    it('active indicator has aria-pressed=true', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      const indicators = page.root!.querySelectorAll('[data-part="indicator"]');
      expect(indicators[0].getAttribute('aria-pressed')).toBe('true');
      expect(indicators[1].getAttribute('aria-pressed')).toBe('false');
    });

    it('makes inactive slides inert and never the active one', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      await page.waitForChanges();
      const slides = page.root!.querySelectorAll('empty-tortilla-carousel-slide');
      expect(slides[0].hasAttribute('inert')).toBe(false);
      expect(slides[1].hasAttribute('inert')).toBe(true);
      expect(slides[2].hasAttribute('inert')).toBe(true);
    });

    it('inactive slides have aria-hidden=true on the host element', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      const slides = page.root!.querySelectorAll('empty-tortilla-carousel-slide');
      expect(slides[0].getAttribute('aria-hidden')).toBe('false');
      expect(slides[1].getAttribute('aria-hidden')).toBe('true');
      expect(slides[2].getAttribute('aria-hidden')).toBe('true');
    });

    it('slide root has role=group and aria-roledescription=slide', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      const slideRoot = page.root!.querySelector(
        'empty-tortilla-carousel-slide [data-empty-tortilla-component-name="carousel-slide"]',
      )!;
      expect(slideRoot.getAttribute('role')).toBe('group');
      expect(slideRoot.getAttribute('aria-roledescription')).toBe('slide');
    });

    it('slide label reflects position within carousel', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      const slides = page.root!.querySelectorAll(
        'empty-tortilla-carousel-slide [data-empty-tortilla-component-name="carousel-slide"]',
      );
      expect(slides[0].getAttribute('aria-label')).toBe('1 of 3');
      expect(slides[1].getAttribute('aria-label')).toBe('2 of 3');
      expect(slides[2].getAttribute('aria-label')).toBe('3 of 3');
    });
  });

  describe('navigation', () => {
    it('first slide is active by default', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      const slides = page.root!.querySelectorAll(
        'empty-tortilla-carousel-slide [data-empty-tortilla-component-name="carousel-slide"]',
      );
      expect(slides[0].getAttribute('data-state')).toBe('active');
      expect(slides[1].getAttribute('data-state')).toBe('inactive');
    });

    it('clicking next-button advances to slide 2', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      const next = page.root!.querySelector<HTMLButtonElement>('[data-part="next-button"]')!;
      next.click();
      await page.waitForChanges();
      const slides = page.root!.querySelectorAll(
        'empty-tortilla-carousel-slide [data-empty-tortilla-component-name="carousel-slide"]',
      );
      expect(slides[1].getAttribute('data-state')).toBe('active');
    });

    it('clicking previous-button wraps to last slide from first (loop=true)', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      const prev = page.root!.querySelector<HTMLButtonElement>('[data-part="previous-button"]')!;
      prev.click();
      await page.waitForChanges();
      const slides = page.root!.querySelectorAll(
        'empty-tortilla-carousel-slide [data-empty-tortilla-component-name="carousel-slide"]',
      );
      expect(slides[2].getAttribute('data-state')).toBe('active');
    });

    it('previous-button is disabled when loop=false and on first slide', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: threeSlideHtml('loop="false"'),
      });
      const prev = page.root!.querySelector('[data-part="previous-button"]')!;
      // aria-disabled, not disabled: a focused arrow keeps focus at the end (APG Carousel).
      expect(prev.hasAttribute('disabled')).toBe(false);
      expect(prev.getAttribute('aria-disabled')).toBe('true');
      expect(prev.getAttribute('data-state')).toBe('disabled');
      expect(
        page.root!.querySelector('[data-part="next-button"]')!.hasAttribute('aria-disabled'),
      ).toBe(false);
    });

    it('next-button is disabled when loop=false and on last slide', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: threeSlideHtml('loop="false"'),
      });
      // advance to last slide
      const el = page.root as any;
      el.querySelector('[data-part="next-button"]').click();
      await page.waitForChanges();
      el.querySelector('[data-part="next-button"]').click();
      await page.waitForChanges();
      const next = page.root!.querySelector('[data-part="next-button"]')!;
      expect(next.hasAttribute('disabled')).toBe(false);
      expect(next.getAttribute('aria-disabled')).toBe('true');
      // Pressing it at the end is a no-op.
      (next as HTMLButtonElement).click();
      await page.waitForChanges();
      const slides = page.root!.querySelectorAll(
        'empty-tortilla-carousel-slide [data-empty-tortilla-component-name="carousel-slide"]',
      );
      expect(slides[2].getAttribute('data-state')).toBe('active');
    });

    it('clicking an indicator navigates to that slide', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      const indicators = page.root!.querySelectorAll<HTMLButtonElement>('[data-part="indicator"]');
      indicators[2].click();
      await page.waitForChanges();
      const slides = page.root!.querySelectorAll(
        'empty-tortilla-carousel-slide [data-empty-tortilla-component-name="carousel-slide"]',
      );
      expect(slides[2].getAttribute('data-state')).toBe('active');
    });

    it('emits emptyTortillaCarouselChange with new index on navigation', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      const events: unknown[] = [];
      page.root!.addEventListener('emptyTortillaCarouselChange', (e: any) => events.push(e.detail));
      page.root!.querySelector<HTMLButtonElement>('[data-part="next-button"]')!.click();
      await page.waitForChanges();
      expect(events).toEqual([1]);
    });

    it('moves with the viewport ArrowDown / ArrowUp keys and emits for them', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      const events: unknown[] = [];
      page.root!.addEventListener('emptyTortillaCarouselChange', (e: any) => events.push(e.detail));
      const viewport = page.root!.querySelector<HTMLElement>('[data-part="viewport"]')!;
      const press = (key: string) =>
        viewport.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      press('ArrowDown');
      await page.waitForChanges();
      press('ArrowDown');
      await page.waitForChanges();
      press('ArrowUp');
      await page.waitForChanges();
      expect(events).toEqual([1, 2, 1]);
    });

    it('emits nothing for goToSlide(), previous() and next() calls', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      const events: unknown[] = [];
      page.root!.addEventListener('emptyTortillaCarouselChange', (e: any) => events.push(e.detail));
      const el = page.root as any;
      await el.goToSlide(2);
      await el.previous();
      await el.next();
      await page.waitForChanges();
      expect(events).toEqual([]);
      const slides = page.root!.querySelectorAll('empty-tortilla-carousel-slide');
      expect(slides[2].hasAttribute('active')).toBe(true);
    });

    it('emits nothing at load', async () => {
      const events: unknown[] = [];
      const page = await newSpecPage({ components: COMPONENTS, html: '<div></div>' });
      page.doc.addEventListener('emptyTortillaCarouselChange', (e: any) => events.push(e.detail));
      page.body.innerHTML = threeSlideHtml();
      await page.waitForChanges();
      expect(events).toEqual([]);
    });
  });

  describe('slides moved', () => {
    const slideLabels = (page: any) =>
      Array.from(
        page.root!.querySelectorAll('[data-empty-tortilla-component-name="carousel-slide"]'),
      ).map((s: any) => s.getAttribute('aria-label'));

    it('follows the shown slide when the slides are reordered', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      const events: unknown[] = [];
      page.root!.addEventListener('emptyTortillaCarouselChange', (e: any) => events.push(e.detail));
      const first = page.root!.querySelector('empty-tortilla-carousel-slide')!;
      first.parentElement!.appendChild(first);
      // mock-doc has no MutationObserver: run what the slide observer runs (e2e covers the observer).
      (page.rootInstance as any).syncSlides();
      await page.waitForChanges();
      const slides = page.root!.querySelectorAll('empty-tortilla-carousel-slide');
      expect(slides[2]).toBe(first);
      expect(first.hasAttribute('active')).toBe(true);
      expect(slideLabels(page)).toEqual(['1 of 3', '2 of 3', '3 of 3']);
      const indicators = page.root!.querySelectorAll('[data-part="indicator"]');
      expect(indicators[2].getAttribute('aria-pressed')).toBe('true');
      expect(events).toEqual([]);
    });

    it('keeps the shown slide when a slide before it is removed', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      await (page.root as any).goToSlide(2);
      await page.waitForChanges();
      const slides = page.root!.querySelectorAll('empty-tortilla-carousel-slide');
      slides[0].remove();
      (page.rootInstance as any).syncSlides();
      await page.waitForChanges();
      expect(slides[2].hasAttribute('active')).toBe(true);
      expect(
        page.root!.querySelectorAll('[data-part="indicator"]')[1].getAttribute('aria-pressed'),
      ).toBe('true');
    });
  });

  describe('destination labels', () => {
    const names = (page: any) => [
      page.root!.querySelector('[data-part="previous-button"]')!.getAttribute('aria-label'),
      page.root!.querySelector('[data-part="next-button"]')!.getAttribute('aria-label'),
    ];

    it('keeps the plain names by default', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      expect(names(page)).toEqual(['Previous slide', 'Next slide']);
    });

    it('names each arrow by its destination, wrapping when looping', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: threeSlideHtml('destination-labels'),
      });
      expect(names(page)).toEqual(['Previous slide, 3 of 3', 'Next slide, 2 of 3']);
      page.root!.querySelector<HTMLButtonElement>('[data-part="next-button"]')!.click();
      await page.waitForChanges();
      expect(names(page)).toEqual(['Previous slide, 1 of 3', 'Next slide, 3 of 3']);
    });

    it('keeps the plain name on an arrow that cannot move, and formats for the locale', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: threeSlideHtml(
          'destination-labels loop="false" locale="ar-EG" next-destination-label="التالي {index}/{total}"',
        ),
      });
      expect(names(page)).toEqual(['Previous slide', 'التالي ٢/٣']);
    });
  });

  describe('outerClass / class props', () => {
    it('applies outerClass to the outer element', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-carousel aria-label="Test" outer-class="my-root"><empty-tortilla-carousel-slide>S</empty-tortilla-carousel-slide></empty-tortilla-carousel>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="carousel"]')!
          .classList.contains('my-root'),
      ).toBe(true);
    });

    it('applies indicatorClass and playPauseButtonClass to their parts', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: threeSlideHtml('autoplay indicator-class="dot" play-pause-button-class="pp"'),
      });
      const dots = page.root!.querySelectorAll('[data-part="indicator"]');
      expect(Array.from(dots).every((d) => d.classList.contains('dot'))).toBe(true);
      expect(
        page.root!.querySelector('[data-part="play-pause-button"]')!.classList.contains('pp'),
      ).toBe(true);
    });

    it('applies previousButtonClass to the previous button', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-carousel aria-label="Test" previous-button-class="pb-cls"><empty-tortilla-carousel-slide>S</empty-tortilla-carousel-slide></empty-tortilla-carousel>`,
      });
      expect(
        page.root!.querySelector('[data-part="previous-button"]')!.classList.contains('pb-cls'),
      ).toBe(true);
    });
  });

  describe('accessibility', () => {
    it('passes axe — single slide', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-carousel aria-label="Test"><empty-tortilla-carousel-slide>Slide</empty-tortilla-carousel-slide></empty-tortilla-carousel>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — three slides', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — with autoplay', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml('autoplay') });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  describe('role descriptions', () => {
    it('defaults to "carousel" and "slide"', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml() });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="carousel"]')!
          .getAttribute('aria-roledescription'),
      ).toBe('carousel');
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="carousel-slide"]')!
          .getAttribute('aria-roledescription'),
      ).toBe('slide');
    });

    it('translates both through roleDescription and slideRoleDescription', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: threeSlideHtml('role-description="carrousel" slide-role-description="diapositive"'),
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="carousel"]')!
          .getAttribute('aria-roledescription'),
      ).toBe('carrousel');
      const slides = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="carousel-slide"]',
      );
      expect(Array.from(slides).map((s) => s.getAttribute('aria-roledescription'))).toEqual([
        'diapositive',
        'diapositive',
        'diapositive',
      ]);
    });
  });

  describe('play/pause button', () => {
    it('has no aria-pressed; its label follows the state and a focusout does not flip it', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: threeSlideHtml('autoplay') });
      const btn = () =>
        page.root!.querySelector<HTMLButtonElement>('[data-part="play-pause-button"]')!;
      expect(btn().hasAttribute('aria-pressed')).toBe(false);
      expect(btn().getAttribute('aria-label')).toBe('Pause autoplay');
      expect(btn().getAttribute('data-state')).toBe('playing');
      btn().click();
      await page.waitForChanges();
      expect(btn().getAttribute('aria-label')).toBe('Start autoplay');
      expect(btn().getAttribute('data-state')).toBe('paused');
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="carousel"]')!;
      root.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
      root.dispatchEvent(new Event('mouseleave'));
      await page.waitForChanges();
      expect(btn().getAttribute('aria-label')).toBe('Start autoplay');
      page.root!.remove();
    });

    it('stops the timer when autoplay is turned off after load', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: threeSlideHtml('autoplay autoplay-interval="20"'),
      });
      (page.root as any).autoplay = false;
      await page.waitForChanges();
      await new Promise((r) => setTimeout(r, 80));
      await page.waitForChanges();
      const slides = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="carousel-slide"]',
      );
      expect(slides[0].getAttribute('data-state')).toBe('active');
      page.root!.remove();
    });
  });

  describe('locale', () => {
    it('formats the slide announcement and position labels for the locale', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: threeSlideHtml('locale="ar-EG"'),
      });
      page.root!.querySelector<HTMLButtonElement>('[data-part="next-button"]')!.click();
      await page.waitForChanges();
      expect(page.root!.querySelector('[role="status"]')!.textContent).toBe('Slide ٢ of ٣');
    });
  });
});
