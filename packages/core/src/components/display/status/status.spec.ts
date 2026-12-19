import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaStatus } from './status';

const make = (html: string) => newSpecPage({ components: [EmptyTortillaStatus], html });

describe('empty-tortilla-status', () => {
  it('reflects the status onto data-state', async () => {
    const page = await make(`<empty-tortilla-status status="online"></empty-tortilla-status>`);
    expect(
      page
        .root!.querySelector('[data-empty-tortilla-component-name="status"]')!
        .getAttribute('data-state'),
    ).toBe('online');
  });

  it('accepts a status outside the conventional set', async () => {
    // The listed values are conventions, not a closed enum — a domain vocabulary must style
    // the same way without patching the component.
    const page = await make(`<empty-tortilla-status status="quarantined"></empty-tortilla-status>`);
    expect(
      page
        .root!.querySelector('[data-empty-tortilla-component-name="status"]')!
        .getAttribute('data-state'),
    ).toBe('quarantined');
  });

  it('keeps the dot decorative — the colour is never the message', async () => {
    const page = await make(`<empty-tortilla-status status="online"></empty-tortilla-status>`);
    expect(page.root!.querySelector('[data-part="dot"]')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('falls back to a visually-hidden label so a bare dot is still announced', async () => {
    const page = await make(`<empty-tortilla-status status="online"></empty-tortilla-status>`);
    const label = page.root!.querySelector('[data-part="label"]') as HTMLElement;
    expect(label.textContent).toContain('online');
    expect(label.style.clip).toBe('rect(0, 0, 0, 0)');
    // Clipped, not removed: display:none would take it out of the accessibility tree.
    expect(label.style.display).not.toBe('none');
  });

  it('shows the label visibly when one is given', async () => {
    const page = await make(
      `<empty-tortilla-status status="online" label="Online now"></empty-tortilla-status>`,
    );
    const label = page.root!.querySelector('[data-part="label"]') as HTMLElement;
    expect(label.textContent).toContain('Online now');
    expect(label.style.clip).toBe('');
  });

  it('lets the hidden label be worded independently of the status token', async () => {
    const page = await make(
      `<empty-tortilla-status status="ok" status-label="All systems normal"></empty-tortilla-status>`,
    );
    expect(page.root!.querySelector('[data-part="label"]')!.textContent).toContain(
      'All systems normal',
    );
  });

  it('is not a live region by default', async () => {
    const page = await make(`<empty-tortilla-status status="online"></empty-tortilla-status>`);
    const root = page.root!.querySelector('[data-empty-tortilla-component-name="status"]')!;
    expect(root.hasAttribute('role')).toBe(false);
    expect(root.hasAttribute('aria-live')).toBe(false);
  });

  it('announces changes when live is polite', async () => {
    const page = await make(
      `<empty-tortilla-status status="online" live="polite"></empty-tortilla-status>`,
    );
    const root = page.root!.querySelector('[data-empty-tortilla-component-name="status"]')!;
    expect(root.getAttribute('role')).toBe('status');
    expect(root.getAttribute('aria-live')).toBe('polite');
  });

  describe('indicator mode', () => {
    it('renders no anchor and no positioning when inline', async () => {
      const page = await make(`<empty-tortilla-status status="online"></empty-tortilla-status>`);
      expect(page.root!.querySelector('[data-part="anchor"]')).toBeNull();
      const root = page.root!.querySelector(
        '[data-empty-tortilla-component-name="status"]',
      ) as HTMLElement;
      const dot = page.root!.querySelector('[data-part="dot"]') as HTMLElement;
      expect(root.style.position).toBe('');
      expect(dot.style.position).toBe('');
    });

    it('wraps the slotted content and pins the dot to its corner', async () => {
      const page = await make(
        `<empty-tortilla-status indicator status="online"><img alt="Ada" /></empty-tortilla-status>`,
      );
      expect(page.root!.querySelector('[data-part="anchor"]')).not.toBeNull();
      const root = page.root!.querySelector(
        '[data-empty-tortilla-component-name="status"]',
      ) as HTMLElement;
      const dot = page.root!.querySelector('[data-part="dot"]') as HTMLElement;
      // The root must be a containing block or the dot escapes to the page — which is why
      // this is set inline rather than left to consumer CSS.
      expect(root.style.position).toBe('relative');
      expect(dot.style.position).toBe('absolute');
    });

    it('defaults to the bottom-end corner', async () => {
      const page = await make(
        `<empty-tortilla-status indicator status="online"><img alt="Ada" /></empty-tortilla-status>`,
      );
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="status"]')!;
      const dot = page.root!.querySelector('[data-part="dot"]') as HTMLElement;
      expect(root.getAttribute('data-placement')).toBe('bottom-end');
      expect(dot.style.insetBlockEnd).toBe('0px');
      expect(dot.style.insetInlineEnd).toBe('0px');
    });

    it('uses logical insets, so the corner mirrors under rtl without a second rule', async () => {
      const page = await make(
        `<empty-tortilla-status indicator status="online" placement="top-start"><img alt="Ada" /></empty-tortilla-status>`,
      );
      const dot = page.root!.querySelector('[data-part="dot"]') as HTMLElement;
      expect(dot.style.insetBlockStart).toBe('0px');
      expect(dot.style.insetInlineStart).toBe('0px');
      // Never physical left/right/top/bottom — those would pin the dot to the wrong corner in
      // an RTL layout.
      expect(dot.style.left).toBe('');
      expect(dot.style.right).toBe('');
    });

    it('straddles the edge rather than sitting inside it', async () => {
      const page = await make(
        `<empty-tortilla-status indicator status="online" placement="bottom-end"><img alt="Ada" /></empty-tortilla-status>`,
      );
      const dot = page.root!.querySelector('[data-part="dot"]') as HTMLElement;
      // A percentage of the dot's own size, so it stays right at any size the consumer picks.
      expect(dot.style.transform).toBe('translate(50%, 50%)');
    });

    it('flips the outward nudge under rtl, since translate has no logical form', async () => {
      // The logical insets mirror on their own; `translate` does not. Without this flip the
      // dot is pushed *into* the avatar in RTL instead of out past its corner — mirroring
      // half a positioning scheme is worse than mirroring none of it.
      const page = await make(
        `<div dir="rtl"><empty-tortilla-status indicator status="online" placement="bottom-end"><img alt="Ada" /></empty-tortilla-status></div>`,
      );
      const dot = page.body.querySelector('[data-part="dot"]') as HTMLElement;
      expect(dot.style.transform).toBe('translate(-50%, 50%)');
    });

    it('translates towards whichever corner was asked for', async () => {
      for (const [placement, transform] of [
        ['top-start', 'translate(-50%, -50%)'],
        ['top-end', 'translate(50%, -50%)'],
        ['bottom-start', 'translate(-50%, 50%)'],
        ['bottom-end', 'translate(50%, 50%)'],
      ] as const) {
        const page = await make(
          `<empty-tortilla-status indicator status="online" placement="${placement}"><img alt="Ada" /></empty-tortilla-status>`,
        );
        const dot = page.root!.querySelector('[data-part="dot"]') as HTMLElement;
        expect(dot.style.transform).toBe(transform);
      }
    });

    it('accepts an offset in any CSS unit', async () => {
      const page = await make(
        `<empty-tortilla-status indicator status="online" offset="2px"><img alt="Ada" /></empty-tortilla-status>`,
      );
      const dot = page.root!.querySelector('[data-part="dot"]') as HTMLElement;
      expect(dot.style.insetBlockEnd).toBe('2px');
    });

    it('still keeps the meaning in text, not in the dot', async () => {
      const page = await make(
        `<empty-tortilla-status indicator status="online"><img alt="Ada" /></empty-tortilla-status>`,
      );
      expect(page.root!.querySelector('[data-part="dot"]')!.getAttribute('aria-hidden')).toBe(
        'true',
      );
      expect(page.root!.querySelector('[data-part="label"]')!.textContent).toContain('online');
    });

    it('passes axe in indicator mode', async () => {
      const page = await make(
        `<empty-tortilla-status indicator status="online" status-label="Ada is online"><img alt="Ada Lovelace" src="a.jpg" /></empty-tortilla-status>`,
      );
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });

  it('passes axe', async () => {
    const page = await make(
      `<empty-tortilla-status status="online" label="Online"></empty-tortilla-status>`,
    );
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });
});
