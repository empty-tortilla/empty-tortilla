import { newSpecPage } from '@stencil/core/testing';
import { describe, expect, it } from 'vitest';
import { hasDefaultSlotContent, hasSlotContent } from './slots';

const host = async (html: string) => {
  const page = await newSpecPage({ components: [], html: `<div id="h">${html}</div>` });
  return page.doc.querySelector<HTMLElement>('#h')!;
};

describe('slots', async () => {
  it('hasSlotContent finds a named slot', async () => {
    expect(hasSlotContent(await host('<span slot="label">A</span>'), 'label')).toBe(true);
    expect(hasSlotContent(await host('<span>A</span>'), 'label')).toBe(false);
  });

  it('hasDefaultSlotContent: an unslotted element or non-blank text', async () => {
    expect(hasDefaultSlotContent(await host('<b></b>'))).toBe(true);
    expect(hasDefaultSlotContent(await host('Drop'))).toBe(true);
    expect(hasDefaultSlotContent(await host(' '))).toBe(false);
    expect(hasDefaultSlotContent(await host('<span slot="label">A</span>'))).toBe(false);
  });

  it('hasDefaultSlotContent skips the rendered root after load', async () => {
    const h = await host('<div data-root></div> ');
    const root = h.querySelector('[data-root]')!;
    expect(hasDefaultSlotContent(h)).toBe(true);
    expect(hasDefaultSlotContent(h, root)).toBe(false);
    h.append('Drop here');
    expect(hasDefaultSlotContent(h, root)).toBe(true);
  });
});
