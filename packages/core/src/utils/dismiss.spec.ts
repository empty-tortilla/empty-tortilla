import { newSpecPage } from '@stencil/core/testing';
import { onPointerDownOutside } from './dismiss';

async function setup() {
  const page = await newSpecPage({
    components: [],
    html: `<div id="host"><button id="in">In</button></div><p id="out">Out</p>`,
  });
  const host = page.doc.querySelector('#host') as HTMLElement;
  const inside = page.doc.querySelector('#in') as HTMLElement;
  const outside = page.doc.querySelector('#out') as HTMLElement;
  const calls: string[] = [];
  const stop = onPointerDownOutside(host, (e) => calls.push(e.type));
  return { page, inside, outside, calls, stop };
}

/** A pointer event as mock-doc can carry one: a plain Event with the pointer fields on it. */
function pointer(type: string, pointerType: string, pointerId = 1): Event {
  const e = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(e, { pointerType, pointerId, isPrimary: true, button: 0 });
  return e;
}

const click = () => new Event('click', { bubbles: true, cancelable: true });

describe('onPointerDownOutside', () => {
  it('a mouse or pen press outside dismisses at once', async () => {
    const { outside, calls } = await setup();
    outside.dispatchEvent(pointer('pointerdown', 'mouse'));
    outside.dispatchEvent(pointer('pointerdown', 'pen'));
    expect(calls).toEqual(['pointerdown', 'pointerdown']);
  });

  it('a press inside never dismisses', async () => {
    const { inside, calls } = await setup();
    inside.dispatchEvent(pointer('pointerdown', 'mouse'));
    inside.dispatchEvent(pointer('pointerdown', 'touch'));
    inside.dispatchEvent(click());
    expect(calls).toEqual([]);
  });

  it('a touch outside waits for the tap to finish: the click that follows dismisses', async () => {
    const { outside, calls } = await setup();
    outside.dispatchEvent(pointer('pointerdown', 'touch'));
    expect(calls).toEqual([]);
    outside.dispatchEvent(pointer('pointerup', 'touch'));
    outside.dispatchEvent(click());
    expect(calls).toEqual(['pointerdown']);
  });

  it('a touch outside that becomes a scroll (pointercancel) does not dismiss', async () => {
    const { outside, calls } = await setup();
    outside.dispatchEvent(pointer('pointerdown', 'touch'));
    outside.dispatchEvent(pointer('pointercancel', 'touch'));
    outside.dispatchEvent(click());
    expect(calls).toEqual([]);
  });

  it('a click without a touch press before it (keyboard, mouse) is not a dismissal', async () => {
    const { outside, calls } = await setup();
    outside.dispatchEvent(click());
    expect(calls).toEqual([]);
  });

  it('the teardown stops both halves', async () => {
    const { outside, calls, stop } = await setup();
    outside.dispatchEvent(pointer('pointerdown', 'touch'));
    stop();
    outside.dispatchEvent(click());
    outside.dispatchEvent(pointer('pointerdown', 'mouse'));
    expect(calls).toEqual([]);
  });

  it('another finger lifting does not settle the pending touch', async () => {
    const { outside, calls } = await setup();
    outside.dispatchEvent(pointer('pointerdown', 'touch', 1));
    outside.dispatchEvent(pointer('pointerup', 'touch', 2));
    expect(calls).toEqual([]);
    outside.dispatchEvent(pointer('pointerup', 'touch', 1));
    expect(calls).toEqual(['pointerdown']);
  });

  it('is a no-op without a document (server rendering)', () => {
    vi.stubGlobal('document', undefined);
    try {
      const stop = onPointerDownOutside({} as Element, () => {});
      expect(() => stop()).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
