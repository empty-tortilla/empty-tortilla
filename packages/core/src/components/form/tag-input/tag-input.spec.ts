import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaTagInput } from './tag-input';
import { COMMIT_SETTLE_MS } from '../../../utils/announcer';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaLabel } from '../label/label';
import { EmptyTortillaChip } from '../../display/chip/chip';

/** Types `text` into the field and presses Enter, as a user adds a tag. */
async function typeTag(page: any, text: string) {
  const input = page.root!.querySelector('[data-part="input"]') as HTMLInputElement;
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
  );
  await page.waitForChanges();
}

describe('empty-tortilla-tag-input', () => {
  describe('rendering', () => {
    it('renders root, tags-wrapper, and input parts', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="Tags"></empty-tortilla-tag-input>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="tag-input"]'),
      ).not.toBeNull();
      expect(page.root!.querySelector('[data-part="tags-wrapper"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="input"]')).not.toBeNull();
    });

    it('renders label linked to input via htmlFor/id', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="Skills"></empty-tortilla-tag-input>`,
      });
      const label = page.root!.querySelector<HTMLLabelElement>('label')!;
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      expect(label.textContent).toContain('Skills');
      expect(label.htmlFor).toBe(input.id);
    });

    it('renders placeholder only when no tags', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T" placeholder="Add a tag"></empty-tortilla-tag-input>`,
      });
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      expect(input.placeholder).toBe('Add a tag');
    });

    it('hides placeholder when tags are present', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T" placeholder="Add a tag"></empty-tortilla-tag-input>`,
      });
      const instance = page.rootInstance as EmptyTortillaTagInput;
      await instance.addTag('React');
      await page.waitForChanges();
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      expect(input.placeholder).toBeFalsy();
    });

    it('pre-populates tags from defaultValue', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`,
      });
      const instance = page.rootInstance as any;
      instance.defaultValue = ['React', 'Vue'];
      // Manually set _tags to simulate componentWillLoad behaviour in spec
      instance._tags = ['React', 'Vue'];
      await page.waitForChanges();
      const tags = page.root!.querySelectorAll('[data-part="tag"]');
      expect(tags).toHaveLength(2);
    });

    it('renders a remove button for each tag', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`,
      });
      const instance = page.rootInstance as EmptyTortillaTagInput;
      await instance.addTag('a');
      await instance.addTag('b');
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('[data-part="close-button"]')).toHaveLength(2);
    });

    it('applies class props to parts', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `
          <empty-tortilla-tag-input
            label="T"
            outer-class="r"
            label-class="l"
            tags-wrapper-class="w"
            input-class="i"
          ></empty-tortilla-tag-input>
        `,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="tag-input"]')!
          .classList.contains('r'),
      ).toBe(true);
      expect(page.root!.querySelector('label')!.classList.contains('l')).toBe(true);
      expect(page.root!.querySelector('[data-part="tags-wrapper"]')!.classList.contains('w')).toBe(
        true,
      );
      expect(page.root!.querySelector('[data-part="input"]')!.classList.contains('i')).toBe(true);
    });
  });

  describe('tag management', () => {
    it('addTag() adds a tag', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`,
      });
      await (page.rootInstance as EmptyTortillaTagInput).addTag('React');
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="tag-text"]')!.textContent).toBe('React');
    });

    it('addTag() ignores duplicate values', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`,
      });
      const instance = page.rootInstance as EmptyTortillaTagInput;
      await instance.addTag('React');
      await instance.addTag('React');
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('[data-part="tag"]')).toHaveLength(1);
    });

    it('addTag() respects maxTags', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T" max-tags="2"></empty-tortilla-tag-input>`,
      });
      const instance = page.rootInstance as EmptyTortillaTagInput;
      await instance.addTag('a');
      await instance.addTag('b');
      await instance.addTag('c');
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('[data-part="tag"]')).toHaveLength(2);
    });

    it('at maxTags the input stays enabled and a further tag is refused with maxTagsText', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T" max-tags="1" locale="ar-EG" max-tags-text="Höchstens {max}"></empty-tortilla-tag-input>`,
      });
      const instance = page.rootInstance as EmptyTortillaTagInput;
      const reject = vi.fn();
      page.root!.addEventListener('emptyTortillaTagInputReject', (e: any) => reject(e.detail));
      await instance.addTag('a');
      // From script a refused tag is just not added; typed, it is announced.
      expect(await instance.addTag('c')).toBe(false);
      await typeTag(page, 'c');
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      expect(input.disabled).toBe(false);
      // The limit is a number in the reader's locale.
      expect(reject).toHaveBeenLastCalledWith({ tag: 'c', reason: 'max', message: 'Höchstens ١' });
      expect(page.root!.querySelector('[data-part="announcer"]')!.textContent).toBe('Höchstens ١');
    });

    it('removeTag() removes by value', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`,
      });
      const instance = page.rootInstance as EmptyTortillaTagInput;
      await instance.addTag('React');
      await instance.addTag('Vue');
      await instance.removeTag('React');
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('[data-part="tag"]')).toHaveLength(1);
      expect(page.root!.querySelector('[data-part="tag-text"]')!.textContent).toBe('Vue');
    });

    it('clearTags() removes all tags', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`,
      });
      const instance = page.rootInstance as EmptyTortillaTagInput;
      await instance.addTag('a');
      await instance.addTag('b');
      await instance.clearTags();
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('[data-part="tag"]')).toHaveLength(0);
    });

    it('getTags() returns current tags snapshot', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`,
      });
      const instance = page.rootInstance as EmptyTortillaTagInput;
      await instance.addTag('x');
      expect(await instance.getTags()).toEqual(['x']);
    });
  });

  describe('keyboard interactions', () => {
    it('Enter commits the current input value as a tag', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`,
      });
      const instance = page.rootInstance as any;
      instance._inputValue = 'TypeScript';
      instance._handleKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }));
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="tag-text"]')!.textContent).toBe('TypeScript');
    });

    it('Enter on empty input does nothing', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`,
      });
      const instance = page.rootInstance as any;
      instance._inputValue = '';
      instance._handleKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }));
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('[data-part="tag"]')).toHaveLength(0);
    });

    it('Backspace on empty input removes last tag', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`,
      });
      const instance = page.rootInstance as EmptyTortillaTagInput;
      await instance.addTag('first');
      await instance.addTag('second');
      const raw = instance as any;
      raw._inputValue = '';
      raw._handleKeyDown(new KeyboardEvent('keydown', { key: 'Backspace' }));
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('[data-part="tag"]')).toHaveLength(1);
      expect(page.root!.querySelector('[data-part="tag-text"]')!.textContent).toBe('first');
    });

    it('Tab commits the current value when addOnTab=true (default)', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`,
      });
      const instance = page.rootInstance as any;
      instance._inputValue = 'node';
      instance._handleKeyDown(new KeyboardEvent('keydown', { key: 'Tab' }));
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="tag-text"]')!.textContent).toBe('node');
    });

    it('Tab does NOT commit when addOnTab=false', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T" add-on-tab="false"></empty-tortilla-tag-input>`,
      });
      const instance = page.rootInstance as any;
      instance.addOnTab = false;
      instance._inputValue = 'node';
      instance._handleKeyDown(new KeyboardEvent('keydown', { key: 'Tab' }));
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('[data-part="tag"]')).toHaveLength(0);
    });
  });

  describe('delimiter', () => {
    it('typing a comma triggers tag creation', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`,
      });
      const instance = page.rootInstance as any;
      const fakeInput = { value: 'css,' } as HTMLInputElement;
      instance._handleInput({ target: fakeInput } as unknown as InputEvent);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="tag-text"]')!.textContent).toBe('css');
    });

    it('a bare delimiter character is ignored (no empty tag)', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`,
      });
      const instance = page.rootInstance as any;
      const fakeInput = { value: ',' } as HTMLInputElement;
      instance._handleInput({ target: fakeInput } as unknown as InputEvent);
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('[data-part="tag"]')).toHaveLength(0);
    });
  });

  describe('events', () => {
    it('emits emptyTortillaTagInputAdd when a tag is added', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTagInputAdd', spy);
      await typeTag(page, 'go');
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toBe('go');
      // A tag added from script fires nothing.
      await (page.rootInstance as EmptyTortillaTagInput).addTag('quiet');
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('emits emptyTortillaTagInputRemove when a tag is removed', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`,
      });
      const instance = page.rootInstance as EmptyTortillaTagInput;
      await instance.addTag('rust');
      await page.waitForChanges();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTagInputRemove', spy);
      // Backspace in the empty input removes the last tag.
      page
        .root!.querySelector('[data-part="input"]')!
        .dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }),
        );
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toBe('rust');
      await instance.addTag('go');
      await instance.removeTag('go');
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('emits emptyTortillaTagInputChange after add with updated array', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTagInputChange', spy);
      await typeTag(page, 'a');
      await typeTag(page, 'b');
      expect(spy).toHaveBeenCalledTimes(2);
      expect(spy.mock.calls[1][0].detail).toEqual(['a', 'b']);
    });

    it('clearTags empties the tags and fires nothing', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`,
      });
      const instance = page.rootInstance as EmptyTortillaTagInput;
      await instance.addTag('x');
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTagInputChange', spy);
      await instance.clearTags();
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
      expect(await instance.getTags()).toEqual([]);
    });
  });

  describe('disabled', () => {
    it('disables the input when disabled prop is set', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T" disabled></empty-tortilla-tag-input>`,
      });
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      expect(input.disabled).toBe(true);
    });

    it('disable state is reflected on root via data-state', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T" disabled></empty-tortilla-tag-input>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="tag-input"]')!
          .getAttribute('data-state'),
      ).toBe('disabled');
    });
  });

  describe('invalid state', () => {
    it('shows error part when invalid', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T" invalid error-text="Required"></empty-tortilla-tag-input>`,
      });
      expect(page.root!.querySelector('[data-part="error"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="error"]')!.textContent).toContain('Required');
    });

    it('sets aria-invalid on input when invalid', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T" invalid></empty-tortilla-tag-input>`,
      });
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      expect(input.getAttribute('aria-invalid')).toBe('true');
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — empty', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="Skills"></empty-tortilla-tag-input>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — with tags', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="Skills"></empty-tortilla-tag-input>`,
      });
      const instance = page.rootInstance as EmptyTortillaTagInput;
      await instance.addTag('React');
      await instance.addTag('Vue');
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — invalid with error', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="Skills" invalid error-text="At least one tag required"></empty-tortilla-tag-input>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('remove button has accessible label for each tag', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`,
      });
      const instance = page.rootInstance as EmptyTortillaTagInput;
      await instance.addTag('GraphQL');
      await page.waitForChanges();
      const removeBtn = page.root!.querySelector<HTMLButtonElement>('[data-part="close-button"]')!;
      expect(removeBtn.getAttribute('aria-label')).toBe('Remove GraphQL');
    });
  });
  describe('form-level disable', () => {
    // Regression: formDisabledCallback used to write the reflected `disabled` prop,
    // which left a `disabled` attribute on the host — indistinguishable from one the
    // consumer set — so the platform never reported the change back and re-enabling
    // the surrounding <fieldset>/form left the control disabled forever.
    it('applies and then releases a disable coming from the form', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input label="Tags"></empty-tortilla-tag-input>`,
      });
      const instance = page.rootInstance as { formDisabledCallback(disabled: boolean): void };

      instance.formDisabledCallback(true);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-state="disabled"]')).not.toBeNull();
      // The prop stays the consumer's alone — no attribute left on the host.
      expect(page.root!.hasAttribute('disabled')).toBe(false);

      instance.formDisabledCallback(false);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-state="disabled"]')).toBeNull();
    });

    it('stays disabled while the disabled prop is set, whatever the form says', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaTagInput,
          EmptyTortillaChip,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-tag-input disabled label="Tags"></empty-tortilla-tag-input>`,
      });
      const instance = page.rootInstance as { formDisabledCallback(disabled: boolean): void };
      instance.formDisabledCallback(true);
      await page.waitForChanges();
      instance.formDisabledCallback(false);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-state="disabled"]')).not.toBeNull();
    });
  });

  describe('keyboard between tags, paste, duplicates, validation, editing', () => {
    const COMPONENTS = [
      EmptyTortillaTagInput,
      EmptyTortillaChip,
      EmptyTortillaLabel,
      EmptyTortillaField,
    ];
    const make = (attrs = '') =>
      newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-tag-input label="Tags" ${attrs}></empty-tortilla-tag-input>`,
      });
    const withTags = async (tags: string[], attrs = '') => {
      const page = await make(attrs);
      for (const t of tags) await (page.root as any).addTag(t);
      await page.waitForChanges();
      return page;
    };
    // Synchronous frames, so focus moves scheduled after a render are observable.
    let raf: typeof requestAnimationFrame;
    beforeEach(() => {
      raf = globalThis.requestAnimationFrame;
      globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => {
        cb(0);
        return 0;
      }) as typeof requestAnimationFrame;
    });
    afterEach(() => {
      globalThis.requestAnimationFrame = raf;
    });
    const texts = (page: any) =>
      Array.from(page.root.querySelectorAll('[data-part="tag-text"]')).map(
        (t: any) => t.textContent,
      );
    const key = (el: Element, k: string) => {
      const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
      el.dispatchEvent(ev);
      return ev;
    };

    it('tags are reachable by script but not by Tab', async () => {
      const page = await withTags(['a', 'b']);
      const tags = page.root!.querySelectorAll('[data-part="tag-text"]');
      expect(tags[0].getAttribute('tabindex')).toBe('-1');
      expect(tags[1].getAttribute('tabindex')).toBe('-1');
    });

    it('ArrowLeft at the start of the input focuses the last tag', async () => {
      const page = await withTags(['a', 'b']);
      const last = page.root!.querySelectorAll<HTMLElement>('[data-part="tag-text"]')[1];
      const focus = vi.spyOn(last, 'focus');
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.setSelectionRange?.(0, 0);
      const ev = key(input, 'ArrowLeft');
      expect(ev.defaultPrevented).toBe(true);
      expect(focus).toHaveBeenCalled();
    });

    it('ArrowLeft/ArrowRight move between tags; ArrowRight past the last returns to the input', async () => {
      const page = await withTags(['a', 'b']);
      const tags = page.root!.querySelectorAll<HTMLElement>('[data-part="tag-text"]');
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      const first = vi.spyOn(tags[0], 'focus');
      const second = vi.spyOn(tags[1], 'focus');
      const inp = vi.spyOn(input, 'focus');
      key(tags[1], 'ArrowLeft');
      expect(first).toHaveBeenCalled();
      key(tags[0], 'ArrowRight');
      expect(second).toHaveBeenCalled();
      key(tags[1], 'ArrowRight');
      expect(inp).toHaveBeenCalled();
    });

    it('Delete removes the focused tag and focuses the next; Backspace focuses the previous', async () => {
      const page = await withTags(['a', 'b', 'c']);
      const removed = vi.fn();
      page.root!.addEventListener('emptyTortillaTagInputRemove', (e: any) => removed(e.detail));
      key(page.root!.querySelectorAll('[data-part="tag-text"]')[1], 'Delete');
      await page.waitForChanges();
      expect(removed).toHaveBeenCalledWith('b');
      expect(texts(page)).toEqual(['a', 'c']);
      key(page.root!.querySelectorAll('[data-part="tag-text"]')[1], 'Backspace');
      await page.waitForChanges();
      expect(texts(page)).toEqual(['a']);
      await new Promise((r) => setTimeout(r, COMMIT_SETTLE_MS + 50));
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="announcer"]')!.textContent).toBe('c removed');
    });

    it('a removal that moves focus is said COMMIT_SETTLE_MS later, after the new focus is read', async () => {
      // Every reader presents the tag (or input) focus moves to, and drops a message written in
      // that moment: Orca never said "b removed" when it came with the focus move.
      const page = await withTags(['a', 'b', 'c']);
      const said = () => page.root!.querySelector('[data-part="announcer"]')!.textContent;
      key(page.root!.querySelectorAll('[data-part="tag-text"]')[1], 'Delete');
      await page.waitForChanges();
      expect(texts(page)).toEqual(['a', 'c']);
      await new Promise((r) => setTimeout(r, 200));
      await page.waitForChanges();
      expect(said()).toBe('');
      await new Promise((r) => setTimeout(r, COMMIT_SETTLE_MS));
      await page.waitForChanges();
      expect(said()).toBe('b removed');
    });

    it('a removal that keeps focus where it is (Backspace in the empty input) is said at once', async () => {
      const page = await withTags(['a', 'b']);
      const instance = page.rootInstance as any;
      instance._handleKeyDown(new KeyboardEvent('keydown', { key: 'Backspace' }));
      await page.waitForChanges();
      expect(texts(page)).toEqual(['a']);
      expect(page.root!.querySelector('[data-part="announcer"]')!.textContent).toBe('b removed');
    });

    it('a read-only field lets the arrows move but never removes a tag', async () => {
      const page = await withTags(['a', 'b']);
      page.root!.setAttribute('readonly', '');
      await page.waitForChanges();
      key(page.root!.querySelectorAll('[data-part="tag-text"]')[0], 'Delete');
      await page.waitForChanges();
      expect(texts(page)).toEqual(['a', 'b']);
    });

    it('a paste with delimiters or line breaks adds one tag per piece', async () => {
      const page = await make();
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      const paste = new Event('paste', { bubbles: true, cancelable: true }) as any;
      paste.clipboardData = { getData: () => 'red, green\nblue' };
      input.dispatchEvent(paste);
      await page.waitForChanges();
      expect(paste.defaultPrevented).toBe(true);
      expect(texts(page)).toEqual(['red', 'green', 'blue']);
    });

    it('a paste with nothing to split is left to the browser; addOnPaste="false" never splits', async () => {
      const page = await make();
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      const plain = new Event('paste', { bubbles: true, cancelable: true }) as any;
      plain.clipboardData = { getData: () => 'single' };
      input.dispatchEvent(plain);
      expect(plain.defaultPrevented).toBe(false);
      (page.root as any).addOnPaste = false;
      await page.waitForChanges();
      const split = new Event('paste', { bubbles: true, cancelable: true }) as any;
      split.clipboardData = { getData: () => 'a,b' };
      input.dispatchEvent(split);
      expect(split.defaultPrevented).toBe(false);
    });

    it('a duplicate is refused: the text stays, the event fires, the refusal is announced', async () => {
      const page = await withTags(['react']);
      const reject = vi.fn();
      page.root!.addEventListener('emptyTortillaTagInputReject', (e: any) => reject(e.detail));
      const instance = page.rootInstance as any;
      instance._inputValue = 'react';
      instance._inputEl.value = 'react';
      instance._handleKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }));
      await page.waitForChanges();
      expect(texts(page)).toEqual(['react']);
      expect(instance._inputEl.value).toBe('react');
      expect(reject).toHaveBeenCalledWith({
        tag: 'react',
        reason: 'duplicate',
        message: 'react is already added',
      });
      expect(page.root!.querySelector('[data-part="announcer"]')!.textContent).toBe(
        'react is already added',
      );
    });

    it('allowDuplicates lets the same text in twice', async () => {
      const page = await withTags(['x', 'x'], 'allow-duplicates');
      expect(texts(page)).toEqual(['x', 'x']);
    });

    it('validate refuses with its own message, or invalidTagText for false', async () => {
      const page = await make();
      const reject = vi.fn();
      page.root!.addEventListener('emptyTortillaTagInputReject', (e: any) => reject(e.detail));
      (page.root as any).validate = (t: string) =>
        t.includes('@') ? true : t === 'nope' ? false : 'Enter an email address';
      await page.waitForChanges();
      await typeTag(page, 'bob');
      await typeTag(page, 'nope');
      const input = page.root!.querySelector('[data-part="input"]') as HTMLInputElement;
      expect(input.value).toBe('nope');
      await typeTag(page, 'a@b.c');
      expect(texts(page)).toEqual(['a@b.c']);
      expect(reject).toHaveBeenNthCalledWith(1, {
        tag: 'bob',
        reason: 'invalid',
        message: 'Enter an email address',
      });
      expect(reject).toHaveBeenNthCalledWith(2, {
        tag: 'nope',
        reason: 'invalid',
        message: 'nope is not valid',
      });
    });

    it('a refused delimiter-typed tag stays in the input without the delimiter', async () => {
      const page = await withTags(['a']);
      const input = page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;
      input.value = 'a,';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect(input.value).toBe('a');
      expect(texts(page)).toEqual(['a']);
    });

    it('editable: Enter on a tag opens the editor, Enter commits and fires emptyTortillaTagInputEdit', async () => {
      const page = await withTags(['alpha', 'beta'], 'editable');
      const edit = vi.fn();
      page.root!.addEventListener('emptyTortillaTagInputEdit', (e: any) => edit(e.detail));
      key(page.root!.querySelectorAll('[data-part="tag-text"]')[0], 'Enter');
      await page.waitForChanges();
      const editor = page.root!.querySelector<HTMLInputElement>('[data-part="tag-edit-input"]')!;
      expect(editor).not.toBeNull();
      editor.value = 'gamma';
      key(editor, 'Enter');
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="tag-edit-input"]')).toBeNull();
      expect(texts(page)).toEqual(['gamma', 'beta']);
      expect(edit).toHaveBeenCalledWith({ index: 0, from: 'alpha', to: 'gamma' });
    });

    it('editable: Escape cancels, an empty commit removes, a duplicate edit stays open', async () => {
      const page = await withTags(['alpha', 'beta'], 'editable');
      const tagAt = (i: number) => page.root!.querySelectorAll('[data-part="tag-text"]')[i];
      const editor = () =>
        page.root!.querySelector<HTMLInputElement>('[data-part="tag-edit-input"]')!;

      key(tagAt(0), 'F2');
      await page.waitForChanges();
      editor().value = 'changed';
      key(editor(), 'Escape');
      await page.waitForChanges();
      expect(texts(page)).toEqual(['alpha', 'beta']);

      key(tagAt(1), 'Enter');
      await page.waitForChanges();
      editor().value = 'alpha';
      key(editor(), 'Enter');
      await page.waitForChanges();
      expect(editor()).not.toBeNull();
      expect(texts(page)).toEqual(['alpha']);

      editor().value = '  ';
      key(editor(), 'Enter');
      await page.waitForChanges();
      expect(editor()).toBeNull();
      expect(texts(page)).toEqual(['alpha']);
    });

    it('without editable, Enter on a tag does nothing', async () => {
      const page = await withTags(['alpha']);
      key(page.root!.querySelector('[data-part="tag-text"]')!, 'Enter');
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="tag-edit-input"]')).toBeNull();
    });

    it('passes axe with the announcer and an open editor', async () => {
      const page = await withTags(['alpha'], 'editable');
      key(page.root!.querySelector('[data-part="tag-text"]')!, 'Enter');
      await page.waitForChanges();
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });

  describe('description, tag role, editor name, styling hook', () => {
    const COMPONENTS = [
      EmptyTortillaTagInput,
      EmptyTortillaChip,
      EmptyTortillaLabel,
      EmptyTortillaField,
    ];
    const make = async (html: string, tags: string[] = []) => {
      const page = await newSpecPage({ components: COMPONENTS, html });
      for (const t of tags) await (page.root as any).addTag(t);
      await page.waitForChanges();
      return page;
    };
    const input = (page: any) => page.root.querySelector('[data-part="input"]') as HTMLInputElement;

    it('an error from the error slot is in aria-describedby, and ariaDescribedby is appended', async () => {
      const page = await make(
        `<empty-tortilla-tag-input label="T" input-id="t" helper-text="Hint" invalid aria-describedby="extra">
           <span slot="error">Too many tags</span>
         </empty-tortilla-tag-input>`,
      );
      expect(input(page).getAttribute('aria-describedby')).toBe('t-helper t-error extra');
      expect(page.root!.querySelector('#t-error')!.textContent).toContain('Too many tags');
    });

    it('each tag text is a grid cell described by one hint per field', async () => {
      const page = await make(
        `<empty-tortilla-tag-input label="T" input-id="t"></empty-tortilla-tag-input>`,
        ['a', 'b'],
      );
      const tagTexts = () => Array.from(page.root!.querySelectorAll('[data-part="tag-text"]'));
      // A cell of the tags' grid, editable or not (a role-less focus target
      // made readers leave focus mode); the hint says which keys work.
      for (const tag of tagTexts()) {
        expect(tag.getAttribute('role')).toBe('gridcell');
        expect(tag.getAttribute('aria-describedby')).toBe('t-tag-hint');
      }
      (page.root as any).editable = true;
      await page.waitForChanges();
      for (const tag of tagTexts()) {
        expect(tag.getAttribute('role')).toBe('gridcell');
        expect(tag.getAttribute('aria-describedby')).toBe('t-tag-hint');
      }
      // Read-only: no key does anything, so no hint.
      (page.root as any).readonly = true;
      await page.waitForChanges();
      for (const tag of tagTexts()) {
        expect(tag.getAttribute('role')).toBe('gridcell');
        expect(tag.getAttribute('aria-describedby')).toBeNull();
      }
      (page.root as any).editable = false;
      (page.root as any).readonly = false;
      await page.waitForChanges();
      const hints = page.root!.querySelectorAll('[data-part="tag-hint"]');
      expect(hints).toHaveLength(1);
      expect(hints[0].id).toBe('t-tag-hint');
      expect(hints[0].textContent).toBe('Delete or Backspace removes the tag');
      // Read only as a description: hidden, so no line of its own for a reader that walks
      // the page.
      expect(hints[0].hasAttribute('hidden')).toBe(true);
      expect(hints[0].hasAttribute('style')).toBe(false);
    });

    it('editable fields describe the edit keys; the hint text is a prop', async () => {
      const page = await make(
        `<empty-tortilla-tag-input label="T" editable editable-tag-hint-text="Entrée modifie"></empty-tortilla-tag-input>`,
        ['a'],
      );
      expect(page.root!.querySelector('[data-part="tag-hint"]')!.textContent).toBe(
        'Entrée modifie',
      );
      (page.root as any).editable = false;
      (page.root as any).tagHintText = 'Suppr supprime';
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="tag-hint"]')!.textContent).toBe(
        'Suppr supprime',
      );
    });

    it('the editor is named through the editTagLabel template', async () => {
      const raf = globalThis.requestAnimationFrame;
      globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => {
        cb(0);
        return 0;
      }) as typeof requestAnimationFrame;
      try {
        const page = await make(
          `<empty-tortilla-tag-input label="Skills" editable edit-tag-label="Modifier {tag} ({label})"></empty-tortilla-tag-input>`,
          ['go'],
        );
        page
          .root!.querySelector('[data-part="tag-text"]')!
          .dispatchEvent(new KeyboardEvent('keydown', { key: 'F2', bubbles: true }));
        await page.waitForChanges();
        expect(
          page.root!.querySelector('[data-part="tag-edit-input"]')!.getAttribute('aria-label'),
        ).toBe('Modifier go (Skills)');
      } finally {
        globalThis.requestAnimationFrame = raf;
      }
    });

    it('the documented pill selector reaches every tag', async () => {
      const page = await make(`<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`, [
        'a',
        'b',
      ]);
      expect(
        page.root!.querySelectorAll(
          '[data-part="tag"] [data-empty-tortilla-component-name="chip"]',
        ),
      ).toHaveLength(2);
    });

    it('required with no tags reports valueMissing through requiredMessage', async () => {
      const page = await make(
        `<empty-tortilla-tag-input label="T" required required-message="Au moins une"></empty-tortilla-tag-input>`,
      );
      const instance = page.rootInstance as any;
      expect(instance._ownValidity()).toEqual({
        flags: { valueMissing: true },
        message: 'Au moins une',
      });
      await (page.root as any).addTag('x');
      await page.waitForChanges();
      expect(instance._ownValidity()).toBeUndefined();
    });
  });
});

describe('empty-tortilla-tag-input — the tags are a grid', () => {
  const COMPONENTS = [
    EmptyTortillaTagInput,
    EmptyTortillaChip,
    EmptyTortillaLabel,
    EmptyTortillaField,
  ];
  const make = async (html: string, tags: string[] = []) => {
    const page = await newSpecPage({ components: COMPONENTS, html });
    for (const t of tags) await (page.root as any).addTag(t);
    await page.waitForChanges();
    return page;
  };
  let raf: typeof requestAnimationFrame;
  beforeEach(() => {
    raf = globalThis.requestAnimationFrame;
    globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => {
      cb(0);
      return 0;
    }) as typeof requestAnimationFrame;
  });
  afterEach(() => {
    globalThis.requestAnimationFrame = raf;
  });
  const key = (el: Element, k: string) => {
    const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    el.dispatchEvent(ev);
    return ev;
  };
  const cells = (page: any) =>
    Array.from(page.root.querySelectorAll('[data-part="tag-text"]')) as HTMLElement[];
  const input = (page: any) => page.root.querySelector('[data-part="input"]') as HTMLInputElement;

  it('a named grid of rows, each a text cell and a cell holding the remove button; the input stays outside', async () => {
    const page = await make(
      `<empty-tortilla-tag-input label="Skills"></empty-tortilla-tag-input>`,
      ['react', 'vue'],
    );
    const grid = page.root!.querySelector('[role="grid"]')!;
    expect(grid.getAttribute('data-part')).toBe('tags');
    expect(grid.getAttribute('aria-label')).toBe('Skills tags');
    expect(grid.contains(input(page))).toBe(false);
    const rows = Array.from(grid.querySelectorAll('[role="row"]'));
    expect(rows).toHaveLength(2);
    rows.forEach((row, i) => {
      expect(row.getAttribute('data-part')).toBe('tag');
      const rowCells = Array.from(row.querySelectorAll('[role="gridcell"]'));
      expect(rowCells).toHaveLength(2);
      expect(rowCells[0].getAttribute('data-part')).toBe('tag-text');
      expect(rowCells[0].textContent).toBe(['react', 'vue'][i]);
      expect(rowCells[0].getAttribute('tabindex')).toBe('-1');
      const remove = rowCells[1].querySelector('button')!;
      expect(remove.getAttribute('data-part')).toBe('close-button');
      expect(remove.getAttribute('aria-label')).toBe(`Remove ${['react', 'vue'][i]}`);
      expect(remove.getAttribute('tabindex')).toBe('-1');
    });
    expect(await axe(page.root as HTMLElement)).toHaveNoViolations();
  });

  it('no tags, no grid (a grid with no rows is invalid)', async () => {
    const page = await make(`<empty-tortilla-tag-input label="Skills"></empty-tortilla-tag-input>`);
    expect(page.root!.querySelector('[role="grid"]')).toBeNull();
  });

  it('the grid name is the tagsLabel template, from the label or the aria-label', async () => {
    const page = await make(
      `<empty-tortilla-tag-input label="Compétences" tags-label="Étiquettes : {label}"></empty-tortilla-tag-input>`,
      ['go'],
    );
    expect(page.root!.querySelector('[role="grid"]')!.getAttribute('aria-label')).toBe(
      'Étiquettes : Compétences',
    );
    const unlabelled = await make(
      `<empty-tortilla-tag-input aria-label="Skills"></empty-tortilla-tag-input>`,
      ['go'],
    );
    expect(unlabelled.root!.querySelector('[role="grid"]')!.getAttribute('aria-label')).toBe(
      'Skills tags',
    );
  });

  it('read-only: the grid is aria-readonly and no row has a remove cell; disabled: aria-disabled, nothing focusable', async () => {
    const page = await make(`<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`, [
      'a',
    ]);
    (page.root as any).readonly = true;
    await page.waitForChanges();
    const grid = () => page.root!.querySelector('[role="grid"]')!;
    expect(grid().getAttribute('aria-readonly')).toBe('true');
    expect(grid().querySelectorAll('[role="gridcell"]')).toHaveLength(1);
    (page.root as any).readonly = false;
    (page.root as any).disabled = true;
    await page.waitForChanges();
    expect(grid().getAttribute('aria-disabled')).toBe('true');
    expect(cells(page)[0].hasAttribute('tabindex')).toBe(false);
  });

  it('a tag cell is a gridcell even when editable (Enter or F2 edits it, as a grid cell does)', async () => {
    const page = await make(
      `<empty-tortilla-tag-input label="T" editable></empty-tortilla-tag-input>`,
      ['a'],
    );
    expect(cells(page)[0].getAttribute('role')).toBe('gridcell');
  });

  it('Home and End go to the first and last tag; Up and Down move as Left and Right', async () => {
    const page = await make(`<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`, [
      'a',
      'b',
      'c',
    ]);
    const [a, b, c] = cells(page);
    const spies = [a, b, c].map((el) => vi.spyOn(el, 'focus'));
    const inp = vi.spyOn(input(page), 'focus');
    expect(key(a, 'End').defaultPrevented).toBe(true);
    expect(spies[2]).toHaveBeenCalledTimes(1);
    expect(inp).not.toHaveBeenCalled();
    key(c, 'Home');
    expect(spies[0]).toHaveBeenCalledTimes(1);
    expect(key(a, 'ArrowDown').defaultPrevented).toBe(true);
    expect(spies[1]).toHaveBeenCalledTimes(1);
    key(b, 'ArrowUp');
    expect(spies[0]).toHaveBeenCalledTimes(2);
    key(c, 'ArrowDown');
    expect(inp).toHaveBeenCalledTimes(1);
  });

  it('Escape on a tag returns to the input and goes no further', async () => {
    const page = await make(`<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`, [
      'a',
    ]);
    const outside = vi.fn();
    page.doc.addEventListener('keydown', outside);
    const inp = vi.spyOn(input(page), 'focus');
    const ev = key(cells(page)[0], 'Escape');
    expect(ev.defaultPrevented).toBe(true);
    expect(inp).toHaveBeenCalled();
    expect(outside).not.toHaveBeenCalled();
  });

  it('Delete on the last tag focuses its neighbour before it; the input only once none is left', async () => {
    const page = await make(`<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`, [
      'a',
      'b',
    ]);
    const inp = vi.spyOn(input(page), 'focus');
    const a = vi.spyOn(cells(page)[0], 'focus');
    key(cells(page)[1], 'Delete');
    await page.waitForChanges();
    expect(a).toHaveBeenCalled();
    expect(inp).not.toHaveBeenCalled();
    key(cells(page)[0], 'Delete');
    await page.waitForChanges();
    expect(inp).toHaveBeenCalled();
  });

  it('a tag keeps its element when another is removed (its key is its text, not its place)', async () => {
    const page = await make(
      `<empty-tortilla-tag-input label="T" allow-duplicates></empty-tortilla-tag-input>`,
      ['a', 'b', 'a', 'c'],
    );
    const keys = () => cells(page).map((c) => c.getAttribute('data-tag-key'));
    expect(keys()).toEqual(['0-a', '0-b', '1-a', '0-c']);
    const [, , secondA, c] = cells(page);
    // The neighbour takes focus before the render that takes the tag away.
    const next = vi.spyOn(secondA, 'focus');
    key(cells(page)[1], 'Delete');
    expect(next).toHaveBeenCalledTimes(1);
    await page.waitForChanges();
    expect(keys()).toEqual(['0-a', '1-a', '0-c']);
    expect(cells(page)[1]).toBe(secondA);
    expect(cells(page)[2]).toBe(c);
    // A key pressed before the next render is still its tag's: the tag is found by its key.
    key(cells(page)[2], 'Delete');
    key(cells(page)[0], 'Delete');
    await page.waitForChanges();
    expect(cells(page).map((cell) => cell.textContent)).toEqual(['a']);
  });

  it('the remove button removes its tag and hands focus to the input', async () => {
    const page = await make(`<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`, [
      'a',
      'b',
    ]);
    const inp = vi.spyOn(input(page), 'focus');
    const removed = vi.fn();
    page.root!.addEventListener('emptyTortillaTagInputRemove', (e: any) => removed(e.detail));
    page.root!.querySelectorAll<HTMLButtonElement>('[data-part="close-button"]')[0].click();
    await page.waitForChanges();
    expect(removed).toHaveBeenCalledWith('a');
    expect(cells(page).map((c) => c.textContent)).toEqual(['b']);
    expect(inp).toHaveBeenCalled();
  });
});

describe('empty-tortilla-tag-input — value model', () => {
  const COMPONENTS = [
    EmptyTortillaTagInput,
    EmptyTortillaChip,
    EmptyTortillaLabel,
    EmptyTortillaField,
  ];
  const load = (attrs = '') =>
    newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-tag-input label="Tags" ${attrs}></empty-tortilla-tag-input>`,
    });
  const tagTexts = (page: any) =>
    Array.from(page.root.querySelectorAll('[data-part="tag-text"]')).map((t: any) => t.textContent);

  it('value takes a comma list or a JSON array in HTML, and wins over defaultValue', async () => {
    const page = await load(`value="red, blue" default-value="green"`);
    expect(tagTexts(page)).toEqual(['red', 'blue']);
    const json = await load(`default-value='["a,b","c"]'`);
    expect(tagTexts(json)).toEqual(['a,b', 'c']);
  });

  it('a prevented Change puts the previous tags back and fires no Add', async () => {
    const page = await load(`value="red"`);
    const add = vi.fn();
    page.root!.addEventListener('emptyTortillaTagInputChange', (e) => e.preventDefault());
    page.root!.addEventListener('emptyTortillaTagInputAdd', add);
    await typeTag(page, 'blue');
    expect(tagTexts(page)).toEqual(['red']);
    expect((page.root as any).value).toEqual(['red']);
    expect(add).not.toHaveBeenCalled();
  });

  it('reset returns to defaultValue (else the loaded tags) and fires Change only when changed', async () => {
    const page = await load(`value="a"`);
    const seen: string[][] = [];
    page.root!.addEventListener('emptyTortillaTagInputChange', (e: any) => seen.push(e.detail));
    const instance = page.rootInstance as any;
    instance.formResetCallback();
    expect(seen).toEqual([]);
    await typeTag(page, 'b');
    instance.formResetCallback();
    await page.waitForChanges();
    expect(seen).toEqual([['a', 'b'], ['a']]);
    expect(tagTexts(page)).toEqual(['a']);
  });

  it('a restored state puts the tags back, with no event', async () => {
    const page = await load();
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaTagInputChange', change);
    (page.rootInstance as any).formStateRestoreCallback(JSON.stringify(['x', 'y']));
    await page.waitForChanges();
    expect(tagTexts(page)).toEqual(['x', 'y']);
    expect(change).not.toHaveBeenCalled();
  });

  it('the input is described by a summary of the tags, and an added tag is announced', async () => {
    const page = await load(`value="red,blue" locale="en"`);
    const input = page.root!.querySelector('[data-part="input"]')!;
    const ids = input.getAttribute('aria-describedby')!.split(' ');
    const summary = page.root!.querySelector('[data-part="tags-summary"]')!;
    expect(ids).toContain(summary.id);
    expect(summary.textContent).toContain('2 tags: red and blue');
    expect(summary.textContent).toContain('Arrow back');
    // Read only as the input's description: hidden, so no line of its own after the field.
    expect(summary.hasAttribute('hidden')).toBe(true);
    expect(summary.hasAttribute('style')).toBe(false);
    await typeTag(page, 'green');
    expect(page.root!.querySelector('[data-part="announcer"]')!.textContent).toBe('green added');
    const one = await load(`value="red" locale="en"`);
    expect(one.root!.querySelector('[data-part="tags-summary"]')!.textContent).toContain(
      '1 tag: red',
    );
  });

  it('a host aria-label moves to the input; the input has no name', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-tag-input aria-label="Skills" name="s"></empty-tortilla-tag-input>`,
    });
    const input = page.root!.querySelector('[data-part="input"]')!;
    expect(page.root!.hasAttribute('aria-label')).toBe(false);
    expect(input.getAttribute('aria-label')).toBe('Skills');
    expect(input.hasAttribute('name')).toBe(false);
  });

  it('fires no event at load', async () => {
    const seen: string[] = [];
    const listen = (e: Event) => seen.push(e.type);
    document.addEventListener('emptyTortillaTagInputChange', listen, true);
    await load(`default-value="a,b"`);
    document.removeEventListener('emptyTortillaTagInputChange', listen, true);
    expect(seen).toEqual([]);
  });

  it('setFocus focuses the input', async () => {
    const page = await load();
    const input = page.root!.querySelector<HTMLElement>('[data-part="input"]')!;
    const focus = vi.fn();
    input.focus = focus;
    await (page.root as any).setFocus();
    expect(focus).toHaveBeenCalled();
  });
});
