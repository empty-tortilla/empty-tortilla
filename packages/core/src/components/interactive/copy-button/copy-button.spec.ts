import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaCopyButton } from './copy-button';
import { EmptyTortillaButton } from '../button/button';

const COMPONENTS = [EmptyTortillaCopyButton, EmptyTortillaButton];

describe('empty-tortilla-copy-button', () => {
  describe('rendering', () => {
    it('composes an inner empty-tortilla-button', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-copy-button value="hello"></empty-tortilla-copy-button>`,
      });
      expect(page.root!.querySelector('empty-tortilla-button')).not.toBeNull();
      expect(page.root!.querySelector('button')).not.toBeNull();
    });

    it('shows the label prop as fallback content', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-copy-button value="hello" label="Copy link"></empty-tortilla-copy-button>`,
      });
      expect(page.root!.querySelector('button')!.textContent).toContain('Copy link');
    });

    it('defaults label to "Copy" when unset', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-copy-button value="hello"></empty-tortilla-copy-button>`,
      });
      expect(page.root!.querySelector('button')!.textContent).toContain('Copy');
    });

    it('sets data-empty-tortilla-component-name on the host', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-copy-button value="hello"></empty-tortilla-copy-button>`,
      });
      expect(page.root!.getAttribute('data-empty-tortilla-component-name')).toBe('copy-button');
    });

    it('data-state is "default" initially', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-copy-button value="hello"></empty-tortilla-copy-button>`,
      });
      expect(page.root!.getAttribute('data-state')).toBe('default');
    });

    it('data-state is "disabled" when disabled', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-copy-button value="hello" disabled></empty-tortilla-copy-button>`,
      });
      expect(page.root!.getAttribute('data-state')).toBe('disabled');
      expect(page.root!.querySelector('button')!.hasAttribute('disabled')).toBe(true);
    });
  });

  describe('copy behavior', () => {
    const mockClipboard = () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      Object.assign(navigator, { clipboard: { writeText } });
      return writeText;
    };

    it('writes the value to the clipboard on click', async () => {
      const writeText = mockClipboard();
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-copy-button value="npm install foo"></empty-tortilla-copy-button>`,
      });
      page.root!.querySelector<HTMLButtonElement>('button')!.click();
      await page.waitForChanges();
      expect(writeText).toHaveBeenCalledWith('npm install foo');
    });

    it('emits emptyTortillaCopyButtonCopy with the copied value on success', async () => {
      mockClipboard();
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-copy-button value="hello"></empty-tortilla-copy-button>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCopyButtonCopy', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      page.root!.querySelector<HTMLButtonElement>('button')!.click();
      await page.waitForChanges();
      // clipboard.writeText resolves on a microtask; flush before asserting.
      await Promise.resolve();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledWith('hello');
    });

    it('switches to the copied state after a successful copy', async () => {
      mockClipboard();
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-copy-button value="hello" copied-label="Copied!"></empty-tortilla-copy-button>`,
      });
      page.root!.querySelector<HTMLButtonElement>('button')!.click();
      await page.waitForChanges();
      await Promise.resolve();
      await page.waitForChanges();
      expect(page.root!.getAttribute('data-state')).toBe('copied');
      expect(page.root!.querySelector('button')!.textContent).toContain('Copied!');
    });

    it('reverts to the default state after resetDelay', async () => {
      vi.useFakeTimers();
      mockClipboard();
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-copy-button value="hello" reset-delay="1000"></empty-tortilla-copy-button>`,
      });
      page.root!.querySelector<HTMLButtonElement>('button')!.click();
      await page.waitForChanges();
      await Promise.resolve();
      await page.waitForChanges();
      expect(page.root!.getAttribute('data-state')).toBe('copied');

      vi.advanceTimersByTime(1000);
      await page.waitForChanges();
      expect(page.root!.getAttribute('data-state')).toBe('default');
      vi.useRealTimers();
    });

    it('does not instantly revert when resetDelay is assigned undefined via property', async () => {
      // A consumer/story binding this prop via property syntax even when its own
      // value is undefined (e.g. lit's `.resetDelay=${args.resetDelay}`) clobbers
      // the class-field default of 2000 the moment it assigns — and
      // setTimeout(fn, undefined) coerces to a 0ms delay, so without the inline
      // fallback the "copied" state reverted before it could ever be observed.
      vi.useFakeTimers();
      mockClipboard();
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-copy-button value="hello"></empty-tortilla-copy-button>`,
      });
      (page.root as unknown as { resetDelay?: number }).resetDelay = undefined;
      await page.waitForChanges();

      page.root!.querySelector<HTMLButtonElement>('button')!.click();
      await page.waitForChanges();
      await Promise.resolve();
      await page.waitForChanges();
      expect(page.root!.getAttribute('data-state')).toBe('copied');

      // Still well within the real 2000ms default — must still read "copied".
      vi.advanceTimersByTime(1900);
      await page.waitForChanges();
      expect(page.root!.getAttribute('data-state')).toBe('copied');

      vi.advanceTimersByTime(200);
      await page.waitForChanges();
      expect(page.root!.getAttribute('data-state')).toBe('default');
      vi.useRealTimers();
    });

    it('does not copy when disabled', async () => {
      const writeText = mockClipboard();
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-copy-button value="hello" disabled></empty-tortilla-copy-button>`,
      });
      page.root!.querySelector<HTMLButtonElement>('button')!.click();
      await page.waitForChanges();
      expect(writeText).not.toHaveBeenCalled();
    });

    it('emits emptyTortillaCopyButtonError when clipboard.writeText rejects', async () => {
      const writeText = vi.fn().mockRejectedValue(new Error('denied'));
      Object.assign(navigator, { clipboard: { writeText } });
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-copy-button value="hello"></empty-tortilla-copy-button>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCopyButtonError', spy);
      page.root!.querySelector<HTMLButtonElement>('button')!.click();
      await page.waitForChanges();
      await Promise.resolve();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalled();
      expect(page.root!.getAttribute('data-state')).toBe('default');
    });

    it('emits emptyTortillaCopyButtonError when the Clipboard API is unavailable', async () => {
      Object.assign(navigator, { clipboard: undefined });
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-copy-button value="hello"></empty-tortilla-copy-button>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCopyButtonError', spy);
      page.root!.querySelector<HTMLButtonElement>('button')!.click();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalled();
    });

    it('renders real slotted "copied" content once copied, not just the fallback prop', async () => {
      // A real, previously-shipped-but-untested bug: Stencil's light-DOM slot
      // polyfill maps a slot's real assigned children once, at the render
      // where that <slot> tag first appears in the vdom — a slot that
      // doesn't exist yet at mount (only rendered once `copied` first becomes
      // true) never got its real assigned content mapped, and silently fell
      // back to the `copiedLabel` prop text forever instead. Fixed by always
      // mounting both slots and toggling visibility instead of vdom presence.
      mockClipboard();
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-copy-button value="hello">
          Copy
          <span slot="copied" data-testid="real-copied-content">Done!</span>
        </empty-tortilla-copy-button>`,
      });
      expect(page.root!.querySelector('[data-testid="real-copied-content"]')).not.toBeNull();

      page.root!.querySelector<HTMLButtonElement>('button')!.click();
      await page.waitForChanges();
      await Promise.resolve();
      await page.waitForChanges();

      expect(page.root!.textContent).toContain('Done!');
    });
  });

  describe('class props', () => {
    it('forwards outerClass/labelClass to the inner button', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-copy-button value="hello" outer-class="my-root" label-class="my-label"></empty-tortilla-copy-button>`,
      });
      const btn = page.root!.querySelector('button')!;
      expect(btn.classList.contains('my-root')).toBe(true);
      expect(page.root!.querySelector('[data-part="label"]')!.classList.contains('my-label')).toBe(
        true,
      );
    });
  });

  describe('accessibility', () => {
    it('passes axe audit', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-copy-button value="hello" label="Copy link"></empty-tortilla-copy-button>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  describe('announcements and naming', () => {
    const settle = async (page: any) => {
      await page.waitForChanges();
      await Promise.resolve();
      await page.waitForChanges();
    };

    it('announces the copied label in a status region outside the button, cleared after resetDelay', async () => {
      vi.useFakeTimers();
      Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
      try {
        const page = await newSpecPage({
          components: COMPONENTS,
          html: `<empty-tortilla-copy-button value="hello" copied-label="Copied!" reset-delay="1000"></empty-tortilla-copy-button>`,
        });
        const status = () => page.root!.querySelector('[role="status"]');
        expect(status()).not.toBeNull();
        expect(status()!.closest('button')).toBeNull();
        expect(status()!.textContent).toBe('');
        page.root!.querySelector<HTMLButtonElement>('button')!.click();
        await settle(page);
        expect(status()!.textContent).toBe('Copied!');
        vi.advanceTimersByTime(1000);
        await page.waitForChanges();
        expect(status()!.textContent).toBe('');
      } finally {
        vi.useRealTimers();
      }
    });

    it('announces a second copy inside resetDelay with a changed text', async () => {
      vi.useFakeTimers();
      Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
      try {
        const page = await newSpecPage({
          components: COMPONENTS,
          html: `<empty-tortilla-copy-button value="hello" copied-label="Copied" reset-delay="1000"></empty-tortilla-copy-button>`,
        });
        const status = () => page.root!.querySelector('[role="status"]')!.textContent;
        page.root!.querySelector<HTMLButtonElement>('button')!.click();
        await settle(page);
        const first = status();
        page.root!.querySelector<HTMLButtonElement>('button')!.click();
        await settle(page);
        expect(first?.trim()).toBe('Copied');
        expect(status()?.trim()).toBe('Copied');
        expect(status()).not.toBe(first);
      } finally {
        vi.useRealTimers();
      }
    });

    it('a move while copied still reverts after resetDelay', async () => {
      vi.useFakeTimers();
      Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
      try {
        const page = await newSpecPage({
          components: COMPONENTS,
          html: `<div id="a"><empty-tortilla-copy-button value="hello" reset-delay="1000"></empty-tortilla-copy-button></div><div id="b"></div>`,
        });
        const host = page.body.querySelector('empty-tortilla-copy-button')!;
        host.querySelector<HTMLButtonElement>('button')!.click();
        await settle(page);
        expect(host.getAttribute('data-state')).toBe('copied');
        page.body.querySelector('#b')!.appendChild(host);
        await page.waitForChanges();
        vi.advanceTimersByTime(1000);
        await page.waitForChanges();
        expect(host.getAttribute('data-state')).toBe('default');
      } finally {
        vi.useRealTimers();
      }
    });

    it('announces errorLabel when the copy fails', async () => {
      Object.assign(navigator, {
        clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
      });
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-copy-button value="hello" error-label="Could not copy"></empty-tortilla-copy-button>`,
      });
      page.root!.querySelector<HTMLButtonElement>('button')!.click();
      await settle(page);
      expect(page.root!.querySelector('[role="status"]')!.textContent).toBe('Could not copy');
    });

    it('moves aria-label and aria-describedby from the host onto the inner button', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-copy-button value="hello" aria-label="Copy code" aria-describedby="hint"><svg></svg></empty-tortilla-copy-button><p id="hint">Hint</p>`,
      });
      const button = page.root!.querySelector('button')!;
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
      expect(page.root!.hasAttribute('aria-describedby')).toBe(false);
      expect(button.getAttribute('aria-label')).toBe('Copy code');
      expect(button.getAttribute('aria-describedby')).toBe('hint');
    });

    it('forwards an ariaLabel set as a property (a framework binding) to the inner button', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: '<div></div>' });
      const el = page.doc.createElement('empty-tortilla-copy-button') as HTMLElement & {
        value: string;
        ariaLabel: string;
      };
      el.value = 'hello';
      el.ariaLabel = 'Copy command';
      el.innerHTML = '<svg aria-hidden="true"></svg>';
      page.body.appendChild(el);
      await page.waitForChanges();
      expect(el.querySelector('button')!.getAttribute('aria-label')).toBe('Copy command');
    });

    it('an icon-only button keeps its name while copied: the status says "Copied"', async () => {
      Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-copy-button value="hello" aria-label="Copy code"><svg></svg></empty-tortilla-copy-button>`,
      });
      const button = page.root!.querySelector('button')!;
      button.click();
      await settle(page);
      expect(button.getAttribute('aria-label')).toBe('Copy code');
      expect(page.root!.querySelector('[role="status"]')!.textContent).toBe('Copied');
    });

    it('a text button keeps its name while copied: the default text stays in the tree, the "Copied" swap is hidden from it', async () => {
      Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-copy-button value="hello"></empty-tortilla-copy-button>`,
      });
      const button = page.root!.querySelector('button')!;
      const [normal, copied] = Array.from(
        button.querySelectorAll('[data-part="copy-label"], [data-part="copied-label"]'),
      );
      expect(copied.getAttribute('aria-hidden')).toBe('true');
      button.click();
      await settle(page);
      // Shown "Copied", named "Copy": the name never changes, so it is never re-read.
      expect(normal.getAttribute('style') ?? '').not.toMatch(/display:\s*none/);
      expect(normal.getAttribute('style') ?? '').toMatch(/clip/);
      expect(copied.getAttribute('aria-hidden')).toBe('true');
      expect(copied.getAttribute('style') ?? '').not.toMatch(/display:\s*none/);
    });

    it('passes axe as an icon-only button named by aria-label', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-copy-button value="hello" aria-label="Copy code"><svg aria-hidden="true"></svg></empty-tortilla-copy-button>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
