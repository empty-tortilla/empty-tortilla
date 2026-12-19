import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaButtonGroup } from './button-group';
import { EmptyTortillaButton } from '../button/button';

const COMPONENTS = [EmptyTortillaButtonGroup, EmptyTortillaButton];

describe('empty-tortilla-button-group', () => {
  describe('rendering', () => {
    it('renders its outer element with role="group"', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-button-group>
          <empty-tortilla-button label="Left"></empty-tortilla-button>
          <empty-tortilla-button label="Right"></empty-tortilla-button>
        </empty-tortilla-button-group>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="button-group"]')!;
      expect(root).not.toBeNull();
      expect(root.getAttribute('role')).toBe('group');
    });

    it('defaults to data-orientation="horizontal"', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-button-group>
          <empty-tortilla-button label="Left"></empty-tortilla-button>
        </empty-tortilla-button-group>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="button-group"]')!;
      expect(root.getAttribute('data-orientation')).toBe('horizontal');
    });

    it('reflects orientation="vertical" to data-orientation, without aria-orientation (role="group" doesn\'t support it — axe aria-allowed-attr)', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-button-group orientation="vertical">
          <empty-tortilla-button label="Left"></empty-tortilla-button>
        </empty-tortilla-button-group>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="button-group"]')!;
      expect(root.getAttribute('data-orientation')).toBe('vertical');
      expect(root.hasAttribute('aria-orientation')).toBe(false);
    });

    it('applies aria-label', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-button-group aria-label="Text alignment">
          <empty-tortilla-button label="Left"></empty-tortilla-button>
        </empty-tortilla-button-group>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="button-group"]')!
          .getAttribute('aria-label'),
      ).toBe('Text alignment');
    });

    it('does not disable child buttons by default', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-button-group>
          <empty-tortilla-button label="Left"></empty-tortilla-button>
          <empty-tortilla-button label="Right"></empty-tortilla-button>
        </empty-tortilla-button-group>`,
      });
      const buttons = page.root!.querySelectorAll('empty-tortilla-button');
      buttons.forEach((btn) => expect(btn.hasAttribute('disabled')).toBe(false));
    });

    it('disables every child button when disabled is set', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-button-group disabled>
          <empty-tortilla-button label="Left"></empty-tortilla-button>
          <empty-tortilla-button label="Right"></empty-tortilla-button>
        </empty-tortilla-button-group>`,
      });
      const buttons = Array.from(page.root!.querySelectorAll('empty-tortilla-button'));
      buttons.forEach((btn) => expect(btn.hasAttribute('disabled')).toBe(true));
    });

    it('re-enables the buttons it disabled when disabled is cleared', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-button-group disabled>
          <empty-tortilla-button label="Left"></empty-tortilla-button>
          <empty-tortilla-button label="Own" disabled></empty-tortilla-button>
        </empty-tortilla-button-group>`,
      });
      (page.root as HTMLElement & { disabled: boolean }).disabled = false;
      await page.waitForChanges();
      const buttons = Array.from(page.root!.querySelectorAll('empty-tortilla-button'));
      expect(buttons[0].hasAttribute('disabled')).toBe(false);
      expect(buttons[1].hasAttribute('disabled')).toBe(true);
    });

    it('moves a host aria-labelledby to the group', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<span id="h">Alignment</span><empty-tortilla-button-group aria-labelledby="h"></empty-tortilla-button-group>`,
      });
      const host = page.body.querySelector('empty-tortilla-button-group')!;
      expect(host.hasAttribute('aria-labelledby')).toBe(false);
      expect(host.querySelector('[role="group"]')!.getAttribute('aria-labelledby')).toBe('h');
    });

    it('does not un-disable a button the consumer disabled individually', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-button-group>
          <empty-tortilla-button label="Left" disabled></empty-tortilla-button>
          <empty-tortilla-button label="Right"></empty-tortilla-button>
        </empty-tortilla-button-group>`,
      });
      const buttons = Array.from(page.root!.querySelectorAll('empty-tortilla-button'));
      expect(buttons[0].hasAttribute('disabled')).toBe(true);
      expect(buttons[1].hasAttribute('disabled')).toBe(false);
    });

    it('applies outerClass', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-button-group outer-class="root-x">
          <empty-tortilla-button label="Left"></empty-tortilla-button>
        </empty-tortilla-button-group>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="button-group"]')!.className,
      ).toBe('root-x');
    });
  });

  describe('accessibility', () => {
    it('passes axe audit', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-button-group aria-label="Text alignment">
          <empty-tortilla-button label="Left"></empty-tortilla-button>
          <empty-tortilla-button label="Center"></empty-tortilla-button>
          <empty-tortilla-button label="Right"></empty-tortilla-button>
        </empty-tortilla-button-group>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit when disabled', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-button-group aria-label="Text alignment" disabled>
          <empty-tortilla-button label="Left"></empty-tortilla-button>
          <empty-tortilla-button label="Right"></empty-tortilla-button>
        </empty-tortilla-button-group>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
