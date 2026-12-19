import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaWatermark } from './watermark';

const make = (html: string) => newSpecPage({ components: [EmptyTortillaWatermark], html });

/** Pulls the SVG source back out of the overlay's background-image data URI. */
const tileSvg = (root: Element): string => {
  const overlay = root.querySelector<HTMLElement>('[data-part="overlay"]')!;
  const match = /url\("data:image\/svg\+xml;charset=utf-8,([^"]*)"\)/.exec(
    overlay.style.backgroundImage,
  );
  if (!match) return '';
  return decodeURIComponent(match[1]!);
};

describe('empty-tortilla-watermark', () => {
  it('renders the slotted content and an overlay sibling', async () => {
    const page = await make(
      `<empty-tortilla-watermark text="DRAFT"><p id="doc">Body</p></empty-tortilla-watermark>`,
    );
    expect(page.root!.querySelector('#doc')).not.toBeNull();
    expect(page.root!.querySelector('[data-part="overlay"]')).not.toBeNull();
  });

  it('never intercepts pointer events, so the content underneath stays usable', async () => {
    const page = await make(`<empty-tortilla-watermark text="DRAFT"></empty-tortilla-watermark>`);
    const overlay = page.root!.querySelector<HTMLElement>('[data-part="overlay"]')!;
    expect(overlay.style.pointerEvents).toBe('none');
    expect(overlay.style.position).toBe('absolute');
    expect(overlay.style.inset).toBe('0');
  });

  it('hides the overlay from assistive tech', async () => {
    const page = await make(`<empty-tortilla-watermark text="DRAFT"></empty-tortilla-watermark>`);
    const overlay = page.root!.querySelector('[data-part="overlay"]')!;
    expect(overlay.getAttribute('aria-hidden')).toBe('true');
  });

  it('positions the outer element so the overlay has something to anchor to', async () => {
    const page = await make(`<empty-tortilla-watermark text="DRAFT"></empty-tortilla-watermark>`);
    const root = page.root!.querySelector<HTMLElement>(
      '[data-empty-tortilla-component-name="watermark"]',
    )!;
    expect(root.style.position).toBe('relative');
  });

  it('draws the text into a rotated SVG tile', async () => {
    const page = await make(
      `<empty-tortilla-watermark text="DRAFT" rotate="-30" gap-x="200" gap-y="100"></empty-tortilla-watermark>`,
    );
    const svg = tileSvg(page.root!);
    expect(svg).toContain('width="200"');
    expect(svg).toContain('height="100"');
    // Rotation lives inside the tile, so the layer itself is never transformed.
    expect(svg).toContain('rotate(-30)');
    expect(svg).toContain('translate(100 50)');
    expect(svg).toContain('DRAFT');
  });

  it('renders one tspan per line for multi-line text, centred as a block', async () => {
    const page = await make(`<empty-tortilla-watermark></empty-tortilla-watermark>`);
    page.rootInstance.texts = ['Acme Corp', 'Confidential'];
    await page.waitForChanges();
    const svg = tileSvg(page.root!);
    expect(svg.match(/<tspan/g)).toHaveLength(2);
    expect(svg).toContain('Acme Corp');
    expect(svg).toContain('Confidential');
    // Two lines at 16px * 1.25 = 20px line height, so the block starts 10px above centre.
    expect(svg).toContain('dy="-10"');
  });

  it('prefers texts over text', async () => {
    const page = await make(`<empty-tortilla-watermark text="ignored"></empty-tortilla-watermark>`);
    page.rootInstance.texts = ['used'];
    await page.waitForChanges();
    const svg = tileSvg(page.root!);
    expect(svg).toContain('used');
    expect(svg).not.toContain('ignored');
  });

  it('escapes XML metacharacters rather than emitting a broken tile', async () => {
    const page = await make(
      `<empty-tortilla-watermark text="Tom &amp; Jerry <draft>"></empty-tortilla-watermark>`,
    );
    const svg = tileSvg(page.root!);
    expect(svg).toContain('Tom &amp; Jerry &lt;draft&gt;');
    // The ampersand replacement must run first, or "&lt;" would become "&amp;lt;".
    expect(svg).not.toContain('&amp;lt;');
  });

  it('encodes a hex colour so the URL is not truncated at the fragment', async () => {
    const page = await make(
      `<empty-tortilla-watermark text="X" color="#ff0000"></empty-tortilla-watermark>`,
    );
    const overlay = page.root!.querySelector<HTMLElement>('[data-part="overlay"]')!;
    // A literal '#' in a data URI starts the fragment and would drop the rest of the SVG.
    expect(overlay.style.backgroundImage).not.toContain('#ff0000');
    expect(overlay.style.backgroundImage).toContain('%23ff0000');
    expect(tileSvg(page.root!)).toContain('fill="#ff0000"');
  });

  it('draws no tile at all when there is nothing to draw', async () => {
    const page = await make(`<empty-tortilla-watermark></empty-tortilla-watermark>`);
    const overlay = page.root!.querySelector<HTMLElement>('[data-part="overlay"]')!;
    expect(overlay.style.backgroundImage).toBe('');
  });

  it('uses a data: image directly, without a fetch', async () => {
    const uri = 'data:image/png;base64,iVBORw0KGgo=';
    const page = await make(`<empty-tortilla-watermark></empty-tortilla-watermark>`);
    page.rootInstance.image = uri;
    page.rootInstance.resolveImage();
    await page.waitForChanges();
    const svg = tileSvg(page.root!);
    expect(svg).toContain('<image');
    expect(svg).toContain(uri);
  });

  it('lets the image replace the text rather than drawing both', async () => {
    const page = await make(`<empty-tortilla-watermark text="DRAFT"></empty-tortilla-watermark>`);
    page.rootInstance.image = 'data:image/png;base64,iVBORw0KGgo=';
    page.rootInstance.resolveImage();
    await page.waitForChanges();
    const svg = tileSvg(page.root!);
    expect(svg).toContain('<image');
    expect(svg).not.toContain('<text');
  });

  it('applies offset, opacity and z-index to the overlay layer', async () => {
    const page = await make(
      `<empty-tortilla-watermark text="X" offset-x="10" offset-y="20" opacity="0.5" z-index="3"></empty-tortilla-watermark>`,
    );
    const overlay = page.root!.querySelector<HTMLElement>('[data-part="overlay"]')!;
    expect(overlay.style.backgroundPosition).toBe('10px 20px');
    expect(overlay.style.opacity).toBe('0.5');
    expect(overlay.style.zIndex).toBe('3');
  });

  it('announces the watermark by default, visually hidden', async () => {
    const page = await make(
      `<empty-tortilla-watermark text="CONFIDENTIAL"></empty-tortilla-watermark>`,
    );
    const note = page.root!.querySelector<HTMLElement>('[data-part="announcement"]')!;
    expect(note.textContent).toBe('Watermark: CONFIDENTIAL');
    // Clipped, not display:none — the point is that it stays in the accessibility tree.
    expect(note.style.clip).toBe('rect(0, 0, 0, 0)');
    expect(note.style.display).not.toBe('none');
  });

  it('joins multiple lines into one announcement', async () => {
    const page = await make(`<empty-tortilla-watermark></empty-tortilla-watermark>`);
    page.rootInstance.texts = ['Acme Corp', 'Confidential'];
    await page.waitForChanges();
    expect(page.root!.querySelector('[data-part="announcement"]')!.textContent).toBe(
      'Watermark: Acme Corp Confidential',
    );
  });

  it('can be silenced for a decorative watermark', async () => {
    const page = await make(
      `<empty-tortilla-watermark text="DRAFT" announce="false"></empty-tortilla-watermark>`,
    );
    expect(page.root!.querySelector('[data-part="announcement"]')).toBeNull();
  });

  it('announces nothing for an image-only watermark, having no text to read', async () => {
    const page = await make(`<empty-tortilla-watermark></empty-tortilla-watermark>`);
    page.rootInstance.image = 'data:image/png;base64,iVBORw0KGgo=';
    page.rootInstance.resolveImage();
    await page.waitForChanges();
    expect(page.root!.querySelector('[data-part="announcement"]')).toBeNull();
  });

  it('passes axe', async () => {
    const page = await make(
      `<empty-tortilla-watermark text="CONFIDENTIAL"><p>Body</p></empty-tortilla-watermark>`,
    );
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });
});
