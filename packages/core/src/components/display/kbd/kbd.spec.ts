import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaKbd } from './kbd';

describe('empty-tortilla-kbd', () => {
  describe('rendering', () => {
    it('renders its outer element as a native <kbd> element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaKbd],
        html: `<empty-tortilla-kbd label="Test"></empty-tortilla-kbd>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="kbd"]');
      expect(root).not.toBeNull();
      expect(root!.tagName).toBe('KBD');
    });

    it('falls back to the label prop when no slot content is provided', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaKbd],
        html: `<empty-tortilla-kbd label="⌘K"></empty-tortilla-kbd>`,
      });
      expect(page.root!.textContent).toBe('⌘K');
    });

    // No "slotted content wins over label fallback" test here: with shadow: false
    // there's no real shadow root, so `<slot>{fallback}</slot>` never actually hides
    // the fallback when light-DOM children are also present — both end up in the
    // tree (matches link.e2e.ts's `toContainText`, not `toHaveText`, precedent).
    // Real usage passes either `label` or slotted children, never both; see
    // kbd.e2e.ts for the equivalent real-browser check.

    it('applies outerClass to the outer element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaKbd],
        html: `<empty-tortilla-kbd label="Test" outer-class="my-kbd"></empty-tortilla-kbd>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="kbd"]')!.className,
      ).toBe('my-kbd');
    });

    it('gives the spoken form as text, never as aria-label on the role-less <kbd>', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaKbd],
        html: `<empty-tortilla-kbd label="⌘K" aria-label="Command K"></empty-tortilla-kbd>`,
      });
      const kbd = page.root!.querySelector('[data-empty-tortilla-component-name="kbd"]')!;
      expect(kbd.hasAttribute('aria-label')).toBe(false);
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
      const keys = kbd.querySelector('[data-part="keys"]')!;
      expect(keys.getAttribute('aria-hidden')).toBe('true');
      expect(keys.textContent).toBe('⌘K');
      const spoken = kbd.querySelector<HTMLElement>('[data-part="spoken-label"]')!;
      expect(spoken.textContent).toBe('Command K');
      expect(spoken.style.position).toBe('absolute');
    });

    it('does the same for an ariaLabel set as a property', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaKbd],
        html: `<empty-tortilla-kbd label="⌘K"></empty-tortilla-kbd>`,
      });
      (page.root as any).ariaLabel = 'Command K';
      await page.waitForChanges();
      const kbd = page.root!.querySelector('[data-empty-tortilla-component-name="kbd"]')!;
      expect(kbd.hasAttribute('aria-label')).toBe(false);
      expect(kbd.querySelector('[data-part="spoken-label"]')!.textContent).toBe('Command K');
    });

    it('moves an aria-label attribute set after load off the host too', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaKbd],
        html: `<empty-tortilla-kbd label="⌘K" aria-label="Command K"></empty-tortilla-kbd>`,
      });
      page.root!.setAttribute('aria-label', 'Control K');
      await page.waitForChanges();
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
      expect(page.root!.querySelector('[data-part="spoken-label"]')!.textContent).toBe('Control K');
    });

    it('omits aria-label when not provided', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaKbd],
        html: `<empty-tortilla-kbd label="Esc"></empty-tortilla-kbd>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="kbd"]')!
          .hasAttribute('aria-label'),
      ).toBe(false);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaKbd],
        html: `<empty-tortilla-kbd label="Test"></empty-tortilla-kbd>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit with aria-label set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaKbd],
        html: `<empty-tortilla-kbd label="⌘K" aria-label="Command K"></empty-tortilla-kbd>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
