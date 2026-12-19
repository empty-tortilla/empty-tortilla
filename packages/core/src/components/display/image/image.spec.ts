import { newSpecPage } from '@stencil/core/testing';
import { vi } from 'vitest';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaImage } from './image';
import { EmptyTortillaSkeleton } from '../../feedback/skeleton/skeleton';

describe('empty-tortilla-image', () => {
  describe('rendering', () => {
    it('renders its outer element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaImage],
        html: `<empty-tortilla-image src="/photo.jpg" alt="A photo"></empty-tortilla-image>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="image"]'),
      ).not.toBeNull();
    });

    it('renders an <img> when src is set, with data-state="loading" initially', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaImage],
        html: `<empty-tortilla-image src="/photo.jpg" alt="A photo"></empty-tortilla-image>`,
      });
      const img = page.root!.querySelector('[data-part="image"]') as HTMLImageElement;
      expect(img).not.toBeNull();
      expect(img.getAttribute('src')).toBe('/photo.jpg');
      expect(img.getAttribute('alt')).toBe('A photo');
      expect(img.getAttribute('data-state')).toBe('loading');
      expect(page.root!.querySelector('[data-part="fallback"]')).toBeNull();
    });

    it('renders the fallback part instead of <img> when src is absent', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaImage],
        html: `<empty-tortilla-image alt="Missing"></empty-tortilla-image>`,
      });
      expect(page.root!.querySelector('[data-part="image"]')).toBeNull();
      const fallback = page.root!.querySelector('[data-part="fallback"]')!;
      expect(fallback).not.toBeNull();
      expect(fallback.getAttribute('data-state')).toBe('error');
    });

    it('renders fallback slot content when provided', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaImage],
        html: `<empty-tortilla-image alt="Missing"><span class="placeholder">?</span></empty-tortilla-image>`,
      });
      const fallback = page.root!.querySelector('[data-part="fallback"]')!;
      expect(fallback.querySelector('.placeholder')).not.toBeNull();
    });

    it('applies imageClass and fallbackClass', async () => {
      const withSrc = await newSpecPage({
        components: [EmptyTortillaImage],
        html: `<empty-tortilla-image src="/photo.jpg" alt="A photo" image-class="rounded-full"></empty-tortilla-image>`,
      });
      expect(withSrc.root!.querySelector('[data-part="image"]')!.getAttribute('class')).toBe(
        'rounded-full',
      );

      const withoutSrc = await newSpecPage({
        components: [EmptyTortillaImage],
        html: `<empty-tortilla-image alt="Missing" fallback-class="bg-gray-200"></empty-tortilla-image>`,
      });
      expect(withoutSrc.root!.querySelector('[data-part="fallback"]')!.getAttribute('class')).toBe(
        'bg-gray-200',
      );
    });

    it('applies outerClass to the outer element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaImage],
        html: `<empty-tortilla-image src="/photo.jpg" alt="A photo" outer-class="w-10 h-10"></empty-tortilla-image>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="image"]')!
          .getAttribute('class'),
      ).toBe('w-10 h-10');
    });
  });

  describe('load/error state', () => {
    it('transitions to data-state="loaded" and emits emptyTortillaImageLoad on img load', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaImage],
        html: `<empty-tortilla-image src="/photo.jpg" alt="A photo"></empty-tortilla-image>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaImageLoad', spy);

      const img = page.root!.querySelector('[data-part="image"]') as HTMLImageElement;
      img.dispatchEvent(new Event('load'));
      await page.waitForChanges();

      expect(spy).toHaveBeenCalledTimes(1);
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="image"]')!
          .getAttribute('data-state'),
      ).toBe('loaded');
      expect(page.root!.querySelector('[data-part="image"]')).not.toBeNull();
    });

    it('transitions to data-state="error" and swaps to fallback on img error', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaImage],
        html: `<empty-tortilla-image src="/broken.jpg" alt="Broken"></empty-tortilla-image>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaImageError', spy);

      const img = page.root!.querySelector('[data-part="image"]') as HTMLImageElement;
      img.dispatchEvent(new Event('error'));
      await page.waitForChanges();

      expect(spy).toHaveBeenCalledTimes(1);
      expect(page.root!.querySelector('[data-part="image"]')).toBeNull();
      const fallback = page.root!.querySelector('[data-part="fallback"]')!;
      expect(fallback.getAttribute('data-state')).toBe('error');
    });

    it('resets to loading state when src changes', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaImage],
        html: `<empty-tortilla-image src="/a.jpg" alt="A"></empty-tortilla-image>`,
      });
      const img = page.root!.querySelector('[data-part="image"]') as HTMLImageElement;
      img.dispatchEvent(new Event('load'));
      await page.waitForChanges();
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="image"]')!
          .getAttribute('data-state'),
      ).toBe('loaded');

      page.root!.setAttribute('src', '/b.jpg');
      await page.waitForChanges();
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="image"]')!
          .getAttribute('data-state'),
      ).toBe('loading');
    });
  });

  describe('accessible fallback', () => {
    it('gives the fallback role="img" + aria-label when alt is non-empty', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaImage],
        html: `<empty-tortilla-image alt="A missing photo"></empty-tortilla-image>`,
      });
      const fallback = page.root!.querySelector('[data-part="fallback"]')!;
      expect(fallback.getAttribute('role')).toBe('img');
      expect(fallback.getAttribute('aria-label')).toBe('A missing photo');
      expect(fallback.hasAttribute('aria-hidden')).toBe(false);
    });

    it('marks the fallback aria-hidden when alt is empty (decorative)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaImage],
        html: `<empty-tortilla-image></empty-tortilla-image>`,
      });
      const fallback = page.root!.querySelector('[data-part="fallback"]')!;
      expect(fallback.getAttribute('aria-hidden')).toBe('true');
      expect(fallback.hasAttribute('role')).toBe(false);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit (image loaded)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaImage],
        html: `<empty-tortilla-image src="/photo.jpg" alt="A photo"></empty-tortilla-image>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit (fallback, with accessible label)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaImage],
        html: `<empty-tortilla-image alt="A missing photo"></empty-tortilla-image>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  describe('skeleton', () => {
    it('renders the skeleton part while loading when showSkeleton is true', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaImage, EmptyTortillaSkeleton],
        html: `<empty-tortilla-image src="/photo.jpg" alt="A photo" show-skeleton></empty-tortilla-image>`,
      });
      const skeleton = page.root!.querySelector('[data-part="skeleton"]');
      expect(skeleton).not.toBeNull();
      expect(skeleton!.querySelector('empty-tortilla-skeleton')).not.toBeNull();
    });

    it('does not render the skeleton part when showSkeleton is false (default)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaImage, EmptyTortillaSkeleton],
        html: `<empty-tortilla-image src="/photo.jpg" alt="A photo"></empty-tortilla-image>`,
      });
      expect(page.root!.querySelector('[data-part="skeleton"]')).toBeNull();
    });

    it('removes the skeleton once loading finishes (load)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaImage, EmptyTortillaSkeleton],
        html: `<empty-tortilla-image src="/photo.jpg" alt="A photo" show-skeleton></empty-tortilla-image>`,
      });
      expect(page.root!.querySelector('[data-part="skeleton"]')).not.toBeNull();

      const img = page.root!.querySelector('[data-part="image"]') as HTMLImageElement;
      img.dispatchEvent(new Event('load'));
      await page.waitForChanges();

      expect(page.root!.querySelector('[data-part="skeleton"]')).toBeNull();
    });

    it('removes the skeleton once loading finishes (error)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaImage, EmptyTortillaSkeleton],
        html: `<empty-tortilla-image src="/broken.jpg" alt="Broken" show-skeleton></empty-tortilla-image>`,
      });
      expect(page.root!.querySelector('[data-part="skeleton"]')).not.toBeNull();

      const img = page.root!.querySelector('[data-part="image"]') as HTMLImageElement;
      img.dispatchEvent(new Event('error'));
      await page.waitForChanges();

      expect(page.root!.querySelector('[data-part="skeleton"]')).toBeNull();
    });

    it('never shows the skeleton with no src (immediately "error", never "loading")', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaImage, EmptyTortillaSkeleton],
        html: `<empty-tortilla-image alt="Missing" show-skeleton></empty-tortilla-image>`,
      });
      expect(page.root!.querySelector('[data-part="skeleton"]')).toBeNull();
    });

    it('forwards skeletonVariant and skeletonClass to the nested skeleton', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaImage, EmptyTortillaSkeleton],
        html: `<empty-tortilla-image src="/photo.jpg" alt="A photo" show-skeleton skeleton-variant="circle" skeleton-class="w-10 h-10"></empty-tortilla-image>`,
      });
      const skeletonEl = page.root!.querySelector('empty-tortilla-skeleton') as any;
      // Sibling components in the same package are wired via JS properties,
      // not reflected HTML attributes (neither `variant` nor `outerClass` on
      // empty-tortilla-skeleton use `reflect: true`).
      expect(skeletonEl.variant).toBe('circle');
      expect(skeletonEl.outerClass).toBe('w-10 h-10');
    });

    it('hides the <img> from assistive tech (aria-hidden) while the skeleton is shown', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaImage, EmptyTortillaSkeleton],
        html: `<empty-tortilla-image src="/photo.jpg" alt="A photo" show-skeleton></empty-tortilla-image>`,
      });
      const img = page.root!.querySelector('[data-part="image"]')!;
      expect(img.getAttribute('aria-hidden')).toBe('true');
    });

    it('does not hide the <img> when showSkeleton is false', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaImage, EmptyTortillaSkeleton],
        html: `<empty-tortilla-image src="/photo.jpg" alt="A photo"></empty-tortilla-image>`,
      });
      const img = page.root!.querySelector('[data-part="image"]')!;
      expect(img.hasAttribute('aria-hidden')).toBe(false);
    });
  });
});
