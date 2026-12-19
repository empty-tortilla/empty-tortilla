import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaBackgroundImage } from './background-image';

const make = (html: string) => newSpecPage({ components: [EmptyTortillaBackgroundImage], html });

/**
 * mock-doc's Image() never fires load or error on its own, so every test that needs a
 * resolved state drives the preloader by hand. `instance` exposes the one currently in flight.
 */
const stateOf = (page: any): string | null =>
  page.root!.querySelector('[data-part="image"]')!.getAttribute('data-state');

const settle = async (page: any, outcome: 'load' | 'error') => {
  const preloader = page.rootInstance.preloader as HTMLImageElement | undefined;
  expect(preloader).toBeDefined();
  if (outcome === 'load') preloader!.onload!(new Event('load'));
  else preloader!.onerror!(new Event('error'));
  await page.waitForChanges();
};

describe('empty-tortilla-background-image', () => {
  it('layers image, overlay and content as siblings', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/a.jpg" overlay="linear-gradient(black, white)">
         <h2 id="title">Hi</h2>
       </empty-tortilla-background-image>`,
    );
    expect(page.root!.querySelector('[data-part="image"]')).not.toBeNull();
    expect(page.root!.querySelector('[data-part="overlay"]')).not.toBeNull();
    expect(page.root!.querySelector('[data-part="content"] #title')).not.toBeNull();
  });

  it('omits the overlay layer entirely when none is asked for', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/a.jpg"></empty-tortilla-background-image>`,
    );
    expect(page.root!.querySelector('[data-part="overlay"]')).toBeNull();
  });

  it('starts in the loading state and paints nothing yet', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/a.jpg"></empty-tortilla-background-image>`,
    );
    const layer = page.root!.querySelector<HTMLElement>('[data-part="image"]')!;
    expect(layer.getAttribute('data-state')).toBe('loading');
    // The background is only painted once the preload resolves, so there is no flash of a
    // half-decoded image behind the content.
    expect(layer.style.backgroundImage).toBe('');
  });

  it('paints the image and emits load once the preload resolves', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/a.jpg"></empty-tortilla-background-image>`,
    );
    const loads: unknown[] = [];
    page.root!.addEventListener('emptyTortillaBackgroundImageLoad', () => loads.push(1));
    await settle(page, 'load');
    const layer = page.root!.querySelector<HTMLElement>('[data-part="image"]')!;
    expect(layer.getAttribute('data-state')).toBe('loaded');
    expect(layer.style.backgroundImage).toBe('url("/a.jpg")');
    expect(loads).toHaveLength(1);
  });

  it('publishes the state on the outer element as well as the layer', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/a.jpg"></empty-tortilla-background-image>`,
    );
    await settle(page, 'load');
    expect(
      page
        .root!.querySelector('[data-empty-tortilla-component-name="background-image"]')!
        .getAttribute('data-state'),
    ).toBe('loaded');
  });

  it('emits the failing URL and lands in the error state with no fallback', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/missing.jpg"></empty-tortilla-background-image>`,
    );
    const errors: string[] = [];
    page.root!.addEventListener('emptyTortillaBackgroundImageError', (e: Event) =>
      errors.push((e as CustomEvent<string>).detail),
    );
    await settle(page, 'error');
    expect(errors).toEqual(['/missing.jpg']);
    const layer = page.root!.querySelector<HTMLElement>('[data-part="image"]')!;
    expect(layer.getAttribute('data-state')).toBe('error');
    expect(layer.style.backgroundImage).toBe('');
  });

  it('retries onto the fallback and recovers to loaded', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/missing.jpg" fallback-src="/fallback.jpg"></empty-tortilla-background-image>`,
    );
    await settle(page, 'error');
    // The failure starts a second preload rather than settling into error.
    expect(stateOf(page)).toBe('loading');
    await settle(page, 'load');
    const layer = page.root!.querySelector<HTMLElement>('[data-part="image"]')!;
    expect(layer.getAttribute('data-state')).toBe('loaded');
    expect(layer.style.backgroundImage).toBe('url("/fallback.jpg")');
  });

  it('does not loop when the fallback fails too', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/a.jpg" fallback-src="/b.jpg"></empty-tortilla-background-image>`,
    );
    const errors: string[] = [];
    page.root!.addEventListener('emptyTortillaBackgroundImageError', (e: Event) =>
      errors.push((e as CustomEvent<string>).detail),
    );
    await settle(page, 'error');
    await settle(page, 'error');
    expect(errors).toEqual(['/a.jpg', '/b.jpg']);
    expect(stateOf(page)).toBe('error');
    // Nothing left in flight — a third attempt would mean an infinite retry.
    expect(page.rootInstance.preloader).toBeUndefined();
  });

  it('does not retry when the fallback is the same URL as the src', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/a.jpg" fallback-src="/a.jpg"></empty-tortilla-background-image>`,
    );
    await settle(page, 'error');
    expect(stateOf(page)).toBe('error');
    expect(page.rootInstance.preloader).toBeUndefined();
  });

  it('stays out of the accessibility tree when no alt is given', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/a.jpg"></empty-tortilla-background-image>`,
    );
    const layer = page.root!.querySelector('[data-part="image"]')!;
    // Decorative by default: a background image has no implicit role, and none is added.
    expect(layer.hasAttribute('role')).toBe(false);
    expect(layer.hasAttribute('aria-label')).toBe(false);
  });

  it('labels the image layer, never the content wrapper, when alt is given', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/a.jpg" alt="Vineyard"><h2>Harvest</h2></empty-tortilla-background-image>`,
    );
    const layer = page.root!.querySelector('[data-part="image"]')!;
    expect(layer.getAttribute('role')).toBe('img');
    expect(layer.getAttribute('aria-label')).toBe('Vineyard');
    // role="img" makes its subtree presentational, so the heading must not be inside it.
    expect(layer.querySelector('h2')).toBeNull();
    expect(page.root!.querySelector('[data-part="content"] h2')).not.toBeNull();
  });

  it('forwards the CSS background props to the layer', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/a.jpg" size="contain" position="top left" repeat="repeat-x" min-height="320px"></empty-tortilla-background-image>`,
    );
    const layer = page.root!.querySelector<HTMLElement>('[data-part="image"]')!;
    expect(layer.style.backgroundSize).toBe('contain');
    expect(layer.style.backgroundPosition).toBe('top left');
    expect(layer.style.backgroundRepeat).toBe('repeat-x');
    const root = page.root!.querySelector<HTMLElement>(
      '[data-empty-tortilla-component-name="background-image"]',
    )!;
    expect(root.style.minHeight).toBe('320px');
  });

  it('stacks content above the layers without a z-index war', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/a.jpg"></empty-tortilla-background-image>`,
    );
    const content = page.root!.querySelector<HTMLElement>('[data-part="content"]')!;
    // Positioned and later in DOM order beats the absolutely-positioned layers on its own.
    expect(content.style.position).toBe('relative');
    expect(content.style.zIndex).toBe('');
  });

  it('keeps the overlay from swallowing clicks meant for the content', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/a.jpg" overlay="black"></empty-tortilla-background-image>`,
    );
    const overlay = page.root!.querySelector<HTMLElement>('[data-part="overlay"]')!;
    expect(overlay.style.pointerEvents).toBe('none');
    expect(overlay.getAttribute('aria-hidden')).toBe('true');
  });

  it('restarts the load when src changes', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/a.jpg"></empty-tortilla-background-image>`,
    );
    await settle(page, 'load');
    page.rootInstance.src = '/b.jpg';
    page.rootInstance.onSrcChange();
    await page.waitForChanges();
    expect(stateOf(page)).toBe('loading');
    await settle(page, 'load');
    expect(
      page.root!.querySelector<HTMLElement>('[data-part="image"]')!.style.backgroundImage,
    ).toBe('url("/b.jpg")');
  });

  it('does nothing at all without a src', async () => {
    const page = await make(`<empty-tortilla-background-image></empty-tortilla-background-image>`);
    expect(page.rootInstance.preloader).toBeUndefined();
    expect(
      page.root!.querySelector<HTMLElement>('[data-part="image"]')!.style.backgroundImage,
    ).toBe('');
  });

  it('reports error, not a permanent loading, without a src — and shows no skeleton', async () => {
    const page = await make(
      `<empty-tortilla-background-image show-skeleton alt="Cover"></empty-tortilla-background-image>`,
    );
    expect(stateOf(page)).toBe('error');
    expect(page.root!.querySelector('[data-part="skeleton"]')).toBeNull();
    expect(page.root!.querySelector('[data-part="image"]')!.hasAttribute('aria-hidden')).toBe(
      false,
    );
  });

  it('loads the fallback when there is no src', async () => {
    const page = await make(
      `<empty-tortilla-background-image fallback-src="/fallback.jpg"></empty-tortilla-background-image>`,
    );
    expect(stateOf(page)).toBe('loading');
    await settle(page, 'load');
    expect(stateOf(page)).toBe('loaded');
    expect(
      page.root!.querySelector<HTMLElement>('[data-part="image"]')!.style.backgroundImage,
    ).toBe('url("/fallback.jpg")');
  });

  it('clearing src mid-load cancels the pending load', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/slow.jpg"></empty-tortilla-background-image>`,
    );
    const img = page.rootInstance.preloader as HTMLImageElement;
    expect(img).toBeDefined();
    page.root!.src = undefined;
    await page.waitForChanges();
    img.onload?.(new Event('load'));
    await page.waitForChanges();
    expect(stateOf(page)).toBe('error');
    expect(
      page.root!.querySelector<HTMLElement>('[data-part="image"]')!.style.backgroundImage,
    ).toBe('');
  });

  it('restarts a pending load after a DOM move, and leaves a loaded one alone', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/a.jpg"></empty-tortilla-background-image>`,
    );
    page.rootInstance.disconnectedCallback();
    expect(page.rootInstance.preloader).toBeUndefined();
    page.rootInstance.connectedCallback?.();
    expect(page.rootInstance.preloader).toBeDefined();
    await settle(page, 'load');
    expect(stateOf(page)).toBe('loaded');
    page.rootInstance.disconnectedCallback();
    page.rootInstance.connectedCallback?.();
    expect(page.rootInstance.preloader).toBeUndefined();
    expect(stateOf(page)).toBe('loaded');
  });

  it('renders no skeleton unless asked', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/a.jpg"></empty-tortilla-background-image>`,
    );
    expect(page.root!.querySelector('[data-part="skeleton"]')).toBeNull();
  });

  it('shows a skeleton while loading and removes it once loaded', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/a.jpg" show-skeleton></empty-tortilla-background-image>`,
    );
    const skeleton = page.root!.querySelector<HTMLElement>('[data-part="skeleton"]')!;
    expect(skeleton).not.toBeNull();
    // Positioned to fill the wrapper without the consumer having to do it.
    expect(skeleton.style.position).toBe('absolute');
    expect(skeleton.style.inset).toBe('0');
    expect(skeleton.querySelector('empty-tortilla-skeleton')).not.toBeNull();

    await settle(page, 'load');
    expect(page.root!.querySelector('[data-part="skeleton"]')).toBeNull();
  });

  it('removes the skeleton on error too, rather than leaving it spinning forever', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/missing.jpg" show-skeleton></empty-tortilla-background-image>`,
    );
    await settle(page, 'error');
    expect(page.root!.querySelector('[data-part="skeleton"]')).toBeNull();
    expect(stateOf(page)).toBe('error');
  });

  it('forwards the skeleton variant and class', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/a.jpg" show-skeleton skeleton-variant="circle" skeleton-class="sk"></empty-tortilla-background-image>`,
    );
    // Assert what reached the child, not what the child rendered: a nested Stencil component
    // does not render its own output within this page's flushes, so image.spec.ts checks the
    // same boundary. The child's own rendering is covered by skeleton's own spec, and the
    // composed result end-to-end by the e2e.
    const child = page.root!.querySelector<HTMLElement>(
      '[data-part="skeleton"] > empty-tortilla-skeleton',
    )!;
    expect(child).not.toBeNull();
    // Read back as attributes: the child is not upgraded in this page, so the props Stencil
    // set on it are visible there rather than as instance properties.
    expect(child.getAttribute('variant')).toBe('circle');
    expect(child.getAttribute('outerclass')).toBe('sk');
  });

  it('silences the labelled image layer while the skeleton speaks for it', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/a.jpg" alt="Vineyard" show-skeleton></empty-tortilla-background-image>`,
    );
    const layer = page.root!.querySelector('[data-part="image"]')!;
    // Otherwise a screen reader announces a labelled image that has not arrived, alongside
    // the skeleton's own "loading" status.
    expect(layer.getAttribute('aria-hidden')).toBe('true');
    await settle(page, 'load');
    expect(page.root!.querySelector('[data-part="image"]')!.hasAttribute('aria-hidden')).toBe(
      false,
    );
  });

  it('passes axe with the skeleton showing', async () => {
    const page = await make(
      `<empty-tortilla-background-image src="/a.jpg" alt="Vineyard" show-skeleton><p>Body</p></empty-tortilla-background-image>`,
    );
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });

  it('passes axe, decorative and labelled alike', async () => {
    const decorative = await make(
      `<empty-tortilla-background-image src="/a.jpg"><p>Body</p></empty-tortilla-background-image>`,
    );
    expect(await axe(`<main>${decorative.root!.outerHTML}</main>`)).toHaveNoViolations();

    const labelled = await make(
      `<empty-tortilla-background-image src="/a.jpg" alt="Vineyard"><p>Body</p></empty-tortilla-background-image>`,
    );
    expect(await axe(`<main>${labelled.root!.outerHTML}</main>`)).toHaveNoViolations();
  });
});
