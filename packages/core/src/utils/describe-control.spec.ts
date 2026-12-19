import { newSpecPage } from '@stencil/core/testing';
import { isForwardingControl, writeDescription } from './describe-control';

describe('writeDescription', () => {
  const page = (html: string) => newSpecPage({ components: [], html });

  it('appends after the ids the control had, and replaces only its own on the next write', async () => {
    const { doc } = await page(`<input id="c" aria-describedby="consumer">`);
    const input = doc.getElementById('c')!;
    writeDescription(input, new Set(), ['c-helper']);
    expect(input.getAttribute('aria-describedby')).toBe('consumer c-helper');
    writeDescription(input, new Set(['c-helper', 'c-error']), ['c-error']);
    expect(input.getAttribute('aria-describedby')).toBe('consumer c-error');
    writeDescription(input, new Set(['c-error']), []);
    expect(input.getAttribute('aria-describedby')).toBe('consumer');
  });

  it('removes the attribute when nothing is left', async () => {
    const { doc } = await page(`<input id="c" aria-describedby="c-helper">`);
    const input = doc.getElementById('c')!;
    writeDescription(input, new Set(['c-helper']), []);
    expect(input.hasAttribute('aria-describedby')).toBe(false);
  });

  it('a library control is written through its ariaDescribedby prop, never its host attribute', async () => {
    const { doc } = await page(`<empty-tortilla-fake id="c"></empty-tortilla-fake>`);
    const el = doc.getElementById('c')! as HTMLElement & Record<string, unknown>;
    el.ariaLabelledby = undefined;
    el.ariaDescribedby = 'consumer';
    expect(isForwardingControl(el)).toBe(true);
    writeDescription(el, new Set(), ['c-helper']);
    expect(el.ariaDescribedby).toBe('consumer c-helper');
    expect(el.hasAttribute('aria-describedby')).toBe(false);
    // A plain custom element is not one of ours.
    const other = doc.createElement('my-widget');
    expect(isForwardingControl(other)).toBe(false);
  });
});
