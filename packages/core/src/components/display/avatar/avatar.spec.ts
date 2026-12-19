import { newSpecPage } from '@stencil/core/testing';
import { vi } from 'vitest';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaAvatar } from './avatar';
import { EmptyTortillaImage } from '../image/image';

describe('empty-tortilla-avatar', () => {
  describe('rendering', () => {
    it('renders its outer element with role="img"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAvatar, EmptyTortillaImage],
        html: `<empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="avatar"]')!;
      expect(root.getAttribute('role')).toBe('img');
    });

    it('has no role and is hidden when it has neither alt nor name nor fallback text', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAvatar, EmptyTortillaImage],
        html: `<empty-tortilla-avatar></empty-tortilla-avatar>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="avatar"]')!;
      expect(root.hasAttribute('role')).toBe(false);
      expect(root.hasAttribute('aria-label')).toBe(false);
      expect(root.getAttribute('aria-hidden')).toBe('true');
    });

    it('is decorative with slotted fallback but no alt or name', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAvatar, EmptyTortillaImage],
        html: `<empty-tortilla-avatar><span>AL</span></empty-tortilla-avatar>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="avatar"]')!;
      expect(root.hasAttribute('role')).toBe(false);
      expect(root.getAttribute('aria-hidden')).toBe('true');
      expect(root.textContent).toContain('AL');
    });

    it('uses alt prop as aria-label when provided', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAvatar, EmptyTortillaImage],
        html: `<empty-tortilla-avatar name="Ada" alt="Ada avatar"></empty-tortilla-avatar>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="avatar"]')!;
      expect(root.getAttribute('aria-label')).toBe('Ada avatar');
    });

    it('falls back to name as aria-label when no alt', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAvatar, EmptyTortillaImage],
        html: `<empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="avatar"]')!;
      expect(root.getAttribute('aria-label')).toBe('Ada Lovelace');
    });

    it('renders fallback initials when name is set and no src', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAvatar, EmptyTortillaImage],
        html: `<empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>`,
      });
      const fallback = page.root!.querySelector('[data-part="fallback"]')!;
      expect(fallback.textContent).toContain('AL');
    });

    it('limits initials to initialsMax', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAvatar, EmptyTortillaImage],
        html: `<empty-tortilla-avatar name="Jean Luc Picard" initials-max="3"></empty-tortilla-avatar>`,
      });
      expect(page.root!.querySelector('[data-part="fallback"]')!.textContent).toContain('JLP');
    });

    it('takes whole characters, not UTF-16 halves, for initials', async () => {
      for (const [name, initials] of [
        ['\u{20BB7}田 太郎', '\u{20BB7}太'],
        ['\u{1F600} Smiley', '\u{1F600}S'],
        ['\u{1F469}\u200D\u{1F4BB} Dev', '\u{1F469}\u200D\u{1F4BB}D'],
      ]) {
        const page = await newSpecPage({
          components: [EmptyTortillaAvatar, EmptyTortillaImage],
          html: `<empty-tortilla-avatar></empty-tortilla-avatar>`,
        });
        page.root!.setAttribute('name', name);
        await page.waitForChanges();
        const text = page.root!.querySelector('[data-part="fallback"]')!.textContent!.trim();
        expect(Array.from(text)).toEqual(Array.from(initials));
        // No lone surrogate: every code point is a whole character.
        expect(
          /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(text),
        ).toBe(false);
      }
    });

    it('renders image when src is set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAvatar, EmptyTortillaImage],
        html: `<empty-tortilla-avatar src="https://example.com/a.png" alt="A"></empty-tortilla-avatar>`,
      });
      expect(page.root!.querySelector('[data-part="image"]')).not.toBeNull();
    });

    it('starts with data-state="loading" when src is set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAvatar, EmptyTortillaImage],
        html: `<empty-tortilla-avatar src="https://example.com/a.png" alt="A"></empty-tortilla-avatar>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="avatar"]')!
          .getAttribute('data-state'),
      ).toBe('loading');
    });

    it('starts with data-state="error" when no src (collapsed from the old distinct "fallback" value)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAvatar, EmptyTortillaImage],
        html: `<empty-tortilla-avatar name="Ada"></empty-tortilla-avatar>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="avatar"]')!
          .getAttribute('data-state'),
      ).toBe('error');
    });

    it('applies class props', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAvatar, EmptyTortillaImage],
        html: `<empty-tortilla-avatar name="Ada" outer-class="r" fallback-class="f"></empty-tortilla-avatar>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="avatar"]')!
          .classList.contains('r'),
      ).toBe(true);
      expect(page.root!.querySelector('[data-part="fallback"]')!.classList.contains('f')).toBe(
        true,
      );
    });

    it('fallback is aria-hidden so the host label is the only announcement', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAvatar, EmptyTortillaImage],
        html: `<empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>`,
      });
      expect(page.root!.querySelector('[data-part="fallback"]')!.getAttribute('aria-hidden')).toBe(
        'true',
      );
    });
  });

  describe('nested empty-tortilla-image composition', () => {
    it('passes imageClass/fallbackClass straight through to the nested image', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAvatar, EmptyTortillaImage],
        html: `<empty-tortilla-avatar name="Ada" image-class="ic" fallback-class="fc" src="https://example.com/a.png" alt="A"></empty-tortilla-avatar>`,
      });
      expect(page.root!.querySelector('[data-part="image"]')!.classList.contains('ic')).toBe(true);

      const noSrcPage = await newSpecPage({
        components: [EmptyTortillaAvatar, EmptyTortillaImage],
        html: `<empty-tortilla-avatar name="Ada" fallback-class="fc"></empty-tortilla-avatar>`,
      });
      expect(
        noSrcPage.root!.querySelector('[data-part="fallback"]')!.classList.contains('fc'),
      ).toBe(true);
    });

    it('forwards showSkeleton + a hardcoded "circle" skeletonVariant to the nested image', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAvatar, EmptyTortillaImage],
        html: `<empty-tortilla-avatar name="Ada" src="https://example.com/a.png" alt="A" show-skeleton></empty-tortilla-avatar>`,
      });
      const inner = page.root!.querySelector('empty-tortilla-image') as any;
      expect(inner.showSkeleton).toBe(true);
      expect(inner.skeletonVariant).toBe('circle');
    });

    it('the nested image always gets alt="" — the accessible label lives on avatar\'s own root', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAvatar, EmptyTortillaImage],
        html: `<empty-tortilla-avatar name="Ada" src="https://example.com/a.png" alt="Ada avatar"></empty-tortilla-avatar>`,
      });
      const img = page.root!.querySelector('[data-part="image"]')!;
      expect(img.getAttribute('alt')).toBe('');
    });

    it("emits emptyTortillaAvatarLoad exactly once (the inner image's own is stopped) when the nested image loads", async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAvatar, EmptyTortillaImage],
        html: `<empty-tortilla-avatar name="Ada" src="https://example.com/a.png" alt="A"></empty-tortilla-avatar>`,
      });
      const avatarSpy = vi.fn();
      const aboveSpy = vi.fn();
      page.root!.addEventListener('emptyTortillaAvatarLoad', avatarSpy);
      // Above the host: the avatar's own passes; the inner image's `emptyTortillaImageLoad` is
      // stopped at the image element and never bubbles up here.
      page.body.addEventListener('emptyTortillaAvatarLoad', aboveSpy);
      const innerSpy = vi.fn();
      page.body.addEventListener('emptyTortillaImageLoad', innerSpy);

      const img = page.root!.querySelector('[data-part="image"]') as HTMLImageElement;
      img.dispatchEvent(new Event('load'));
      await page.waitForChanges();

      expect(avatarSpy).toHaveBeenCalledTimes(1);
      expect(aboveSpy).toHaveBeenCalledTimes(1);
      expect(innerSpy).not.toHaveBeenCalled();
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="avatar"]')!
          .getAttribute('data-state'),
      ).toBe('loaded');
    });

    it("emits emptyTortillaAvatarError exactly once (the inner image's own is stopped) when the nested image errors", async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAvatar, EmptyTortillaImage],
        html: `<empty-tortilla-avatar name="Ada" src="https://example.com/broken.png" alt="A"></empty-tortilla-avatar>`,
      });
      const avatarSpy = vi.fn();
      const aboveSpy = vi.fn();
      page.root!.addEventListener('emptyTortillaAvatarError', avatarSpy);
      page.body.addEventListener('emptyTortillaAvatarError', aboveSpy);
      const innerSpy = vi.fn();
      page.body.addEventListener('emptyTortillaImageError', innerSpy);

      const img = page.root!.querySelector('[data-part="image"]') as HTMLImageElement;
      img.dispatchEvent(new Event('error'));
      await page.waitForChanges();

      expect(avatarSpy).toHaveBeenCalledTimes(1);
      expect(aboveSpy).toHaveBeenCalledTimes(1);
      expect(innerSpy).not.toHaveBeenCalled();
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="avatar"]')!
          .getAttribute('data-state'),
      ).toBe('error');
    });
  });

  describe('visible label', () => {
    const COMPONENTS = [EmptyTortillaAvatar, EmptyTortillaImage];

    it('renders no wrapper and no label when labelPlacement is unset', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>`,
      });
      expect(page.root!.querySelector('[data-part="wrapper"]')).toBeNull();
      expect(page.root!.querySelector('[data-part="label"]')).toBeNull();
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="avatar"]')!;
      expect(root.getAttribute('aria-label')).toBe('Ada Lovelace');
      expect(root.hasAttribute('aria-hidden')).toBe(false);
    });

    it('renders the name as the label and marks the circle decorative', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar name="Ada Lovelace" label-placement="right"></empty-tortilla-avatar>`,
      });
      const wrapper = page.root!.querySelector('[data-part="wrapper"]')!;
      expect(wrapper.getAttribute('data-placement')).toBe('right');
      expect(wrapper.querySelector('[data-part="label"]')!.textContent).toBe('Ada Lovelace');
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="avatar"]')!;
      expect(root.getAttribute('aria-hidden')).toBe('true');
      expect(root.hasAttribute('aria-label')).toBe(false);
      // Initials are still rendered inside the circle.
      expect(root.textContent).toContain('AL');
    });

    it.each([
      ['top', 'label'],
      ['start', 'label'],
      ['left', 'label'],
      ['bottom', 'avatar'],
      ['end', 'avatar'],
      ['right', 'avatar'],
    ])('places the label first in the DOM for %s → %s', async (placement, first) => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar name="Ada Lovelace" label-placement="${placement}"></empty-tortilla-avatar>`,
      });
      const wrapper = page.root!.querySelector('[data-part="wrapper"]')!;
      const el = wrapper.children[0];
      // The avatar's own root carries no `data-part` — it is identified by component name —
      // so this reads whichever identifier the element actually has.
      const identity =
        el.getAttribute('data-part') ?? el.getAttribute('data-empty-tortilla-component-name');
      expect(identity).toBe(first);
    });

    it.each([
      ['start', 'label'],
      ['end', 'avatar'],
      ['left', 'avatar'],
      ['right', 'label'],
    ])('in RTL, %s puts %s first in the DOM', async (placement, first) => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<div dir="rtl"><empty-tortilla-avatar name="Ada Lovelace" label-placement="${placement}"></empty-tortilla-avatar></div>`,
      });
      const el = page.body.querySelector('[data-part="wrapper"]')!.children[0];
      const identity =
        el.getAttribute('data-part') ?? el.getAttribute('data-empty-tortilla-component-name');
      expect(identity).toBe(first);
    });

    it('label prop overrides the name', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar name="Ada Lovelace" label="Ada" label-placement="bottom"></empty-tortilla-avatar>`,
      });
      expect(page.root!.querySelector('[data-part="label"]')!.textContent).toBe('Ada');
      // …and does not change the initials, which still come from `name`.
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="avatar"]')!.textContent,
      ).toContain('AL');
    });

    it('keeps unslotted children as circle fallback content, not label content', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar name="Ada Lovelace" label="Ada" label-placement="bottom">
          <b>Countess Lovelace</b>
        </empty-tortilla-avatar>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="avatar"]')!.textContent,
      ).toContain('Countess Lovelace');
      expect(page.root!.querySelector('[data-part="label"]')!.textContent).toBe('Ada');
    });

    it('a slot="label" child fills the label, leaving the initials alone', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar name="Ada Lovelace" label="Ada" label-placement="bottom">
          <b slot="label">Countess Lovelace</b>
        </empty-tortilla-avatar>`,
      });
      expect(page.root!.querySelector('[data-part="label"]')!.textContent).toContain(
        'Countess Lovelace',
      );
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="avatar"]')!.textContent,
      ).toContain('AL');
    });

    it('applies wrapperClass and labelClass', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar
          name="Ada Lovelace"
          label-placement="left"
          wrapper-class="wrap-x"
          label-class="label-x"
        ></empty-tortilla-avatar>`,
      });
      expect(page.root!.querySelector('[data-part="wrapper"]')!.className).toBe('wrap-x');
      expect(page.root!.querySelector('[data-part="label"]')!.className).toBe('label-x');
    });

    it('adding labelPlacement at runtime renders the label', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>`,
      });
      (page.root as HTMLEmptyTortillaAvatarElement).labelPlacement = 'right';
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="label"]')!.textContent).toBe('Ada Lovelace');
    });
  });

  describe('accessibility', () => {
    it('passes axe — fallback initials', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAvatar, EmptyTortillaImage],
        html: `<empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — with a visible label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAvatar, EmptyTortillaImage],
        html: `<empty-tortilla-avatar name="Ada Lovelace" label-placement="right"></empty-tortilla-avatar>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — with src + alt', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAvatar, EmptyTortillaImage],
        html: `<empty-tortilla-avatar src="https://example.com/a.png" alt="Ada Lovelace"></empty-tortilla-avatar>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
